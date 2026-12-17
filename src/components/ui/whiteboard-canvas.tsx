import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  Circle,
  Copy,
  Download,
  Frame,
  History,
  Image as ImageIcon,
  Layers,
  Minus,
  MousePointer,
  Pencil,
  Redo2,
  RotateCcw,
  Share2,
  Square,
  Star,
  StickyNote,
  Trash2,
  Type,
  Undo2,
  Upload,
  X,
  Diamond,
  Check,
} from "lucide-react";
import { api, whiteboardApi, type WhiteboardItem, type WhiteboardVersionItem } from "@/lib/api";
import { DitherButton } from "@/components/dithercn/dither-button";

export type WhiteboardTool =
  | "select"
  | "rect"
  | "diamond"
  | "ellipse"
  | "arrow"
  | "line"
  | "freehand"
  | "sticky"
  | "frame"
  | "text"
  | "image";

export interface WhiteboardElement {
  id: string;
  type: Exclude<WhiteboardTool, "select">;
  x: number;
  y: number;
  w: number;
  h: number;
  stroke: string;
  fill: string;
  text?: string;
  points?: Array<{ x: number; y: number }>;
  imageDataUrl?: string;
}

interface RemoteCursor {
  clientId: string;
  username: string;
  x: number;
  y: number;
  color: string;
  updatedAt: number;
}

interface WhiteboardCanvasProps {
  whiteboard: WhiteboardItem;
  shareToken?: string;
  currentUsername?: string;
  readOnly?: boolean;
  onUpdated?: (updated: WhiteboardItem) => void;
  onClose?: () => void;
}

const STROKE_COLORS = ["#f4f4f5", "#60a5fa", "#34d399", "#facc15", "#f87171", "#c084fc"];
const FILL_COLORS = ["transparent", "rgba(96,165,250,0.14)", "rgba(52,211,153,0.14)", "rgba(250,204,21,0.22)", "rgba(248,113,113,0.14)"];
const CURSOR_COLORS = ["#38bdf8", "#34d399", "#fbbf24", "#f472b6", "#a78bfa"];

function parseScene(raw?: string): WhiteboardElement[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed;
    if (Array.isArray(parsed?.elements)) return parsed.elements;
  } catch {
    // ignore malformed scene json
  }
  return [];
}

function getWsUrl(): string {
  const base = (api.defaults.baseURL || "/api").replace(/\/+$/, "");
  const root = base.endsWith("/api") ? base.slice(0, -4) : base;
  if (root.startsWith("https://")) return `wss://${root.slice(8)}/ws-raw`;
  if (root.startsWith("http://")) return `ws://${root.slice(7)}/ws-raw`;
  const proto = window.location.protocol === "https:" ? "wss:" : "ws:";
  return `${proto}//${window.location.host}${root}/ws-raw`;
}

export function WhiteboardCanvas({
  whiteboard,
  shareToken,
  currentUsername = "guest",
  readOnly = false,
  onUpdated,
  onClose,
}: WhiteboardCanvasProps) {
  const [title, setTitle] = useState(whiteboard.title);
  const [favorite, setFavorite] = useState(whiteboard.favorite);
  const [sharePermission, setSharePermission] = useState<"NONE" | "VIEW" | "EDIT">(
    whiteboard.sharePermission || "NONE",
  );
  const [elements, setElements] = useState<WhiteboardElement[]>(() =>
    parseScene(whiteboard.sceneJson),
  );
  const [history, setHistory] = useState<WhiteboardElement[][]>([]);
  const [redoStack, setRedoStack] = useState<WhiteboardElement[][]>([]);
  const [tool, setTool] = useState<WhiteboardTool>("select");
  const [stroke, setStroke] = useState(STROKE_COLORS[0]);
  const [fill, setFill] = useState(FILL_COLORS[0]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [inlineDraft, setInlineDraft] = useState<{
    type: "text" | "sticky";
    x: number;
    y: number;
    value: string;
  } | null>(null);
  const [savingState, setSavingState] = useState<"saved" | "saving" | "dirty">("saved");
  const [showVersions, setShowVersions] = useState(false);
  const [versions, setVersions] = useState<WhiteboardVersionItem[]>([]);
  const [showShareModal, setShowShareModal] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [remoteCursors, setRemoteCursors] = useState<Record<string, RemoteCursor>>({});

  const svgRef = useRef<SVGSVGElement | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const importInputRef = useRef<HTMLInputElement | null>(null);
  const clientIdRef = useRef(`wb-${Math.random().toString(36).slice(2, 9)}`);
  const wsRef = useRef<WebSocket | null>(null);
  const stompReadyRef = useRef(false);
  const dragRef = useRef<{
    mode: "draw" | "move" | "resize";
    startX: number;
    startY: number;
    draftId?: string;
    origX?: number;
    origY?: number;
    origW?: number;
    origH?: number;
  } | null>(null);
  const lastBroadcastRef = useRef(0);
  const skipNextAutosaveRef = useRef(true);

  useEffect(() => {
    setTitle(whiteboard.title);
    setFavorite(whiteboard.favorite);
    setSharePermission(whiteboard.sharePermission || "NONE");
    skipNextAutosaveRef.current = true;
    setElements(parseScene(whiteboard.sceneJson));
    setHistory([]);
    setRedoStack([]);
    setSelectedId(null);
    setSavingState("saved");
  }, [whiteboard.id]);

  const sendStomp = useCallback((destination: string, payload: unknown) => {
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN || !stompReadyRef.current) return;
    const body = JSON.stringify(payload);
    ws.send(`SEND\ndestination:${destination}\ncontent-type:application/json\n\n${body}\0`);
  }, []);

  // Real-time multi-user cursor + scene sync via STOMP over /ws-raw
  useEffect(() => {
    let closed = false;
    let ws: WebSocket | null = null;
    try {
      ws = new WebSocket(getWsUrl());
      wsRef.current = ws;
      ws.onopen = () => {
        if (closed || !ws) return;
        ws.send("CONNECT\naccept-version:1.2\nhost:mygit\n\n\0");
      };
      ws.onmessage = (event) => {
        if (closed || typeof event.data !== "string") return;
        const frames = event.data.split("\0").filter(Boolean);
        for (const frame of frames) {
          if (frame.startsWith("CONNECTED")) {
            stompReadyRef.current = true;
            ws?.send(`SUBSCRIBE\nid:sub-${whiteboard.id}\ndestination:/topic/whiteboard/${whiteboard.id}\n\n\0`);
          } else if (frame.startsWith("MESSAGE")) {
            const splitIdx = frame.indexOf("\n\n");
            if (splitIdx === -1) continue;
            const rawBody = frame.slice(splitIdx + 2).trim();
            try {
              const msg = JSON.parse(rawBody);
              if (msg.clientId === clientIdRef.current) continue;
              if (msg.type === "cursor") {
                const colorIdx =
                  Math.abs(
                    String(msg.clientId || "")
                      .split("")
                      .reduce((a, c) => a + c.charCodeAt(0), 0),
                  ) % CURSOR_COLORS.length;
                setRemoteCursors((prev) => ({
                  ...prev,
                  [msg.clientId]: {
                    clientId: msg.clientId,
                    username: msg.username || "collaborator",
                    x: Number(msg.x) || 0,
                    y: Number(msg.y) || 0,
                    color: CURSOR_COLORS[colorIdx],
                    updatedAt: Date.now(),
                  },
                }));
              } else if (msg.type === "scene" && typeof msg.sceneJson === "string") {
                skipNextAutosaveRef.current = true;
                setElements(parseScene(msg.sceneJson));
              }
            } catch {
              // ignore malformed stomp message
            }
          }
        }
      };
    } catch {
      // WebSocket optional when offline/blocked
    }

    const pruneTimer = window.setInterval(() => {
      const cutoff = Date.now() - 8000;
      setRemoteCursors((prev) => {
        const next: Record<string, RemoteCursor> = {};
        let changed = false;
        for (const [k, v] of Object.entries(prev)) {
          if (v.updatedAt >= cutoff) next[k] = v;
          else changed = true;
        }
        return changed ? next : prev;
      });
    }, 3000);

    return () => {
      closed = true;
      stompReadyRef.current = false;
      window.clearInterval(pruneTimer);
      try {
        ws?.close();
      } catch {
        // ignore
      }
    };
  }, [whiteboard.id]);

  // Debounced autosave
  useEffect(() => {
    if (readOnly) return;
    if (skipNextAutosaveRef.current) {
      skipNextAutosaveRef.current = false;
      return;
    }
    setSavingState("dirty");
    const timer = window.setTimeout(async () => {
      setSavingState("saving");
      try {
        const sceneJson = JSON.stringify({ elements });
        const updated = shareToken
          ? await whiteboardApi.updateByShareToken(shareToken, { sceneJson })
          : await whiteboardApi.update(whiteboard.id, { sceneJson });
        setSavingState("saved");
        onUpdated?.(updated);
      } catch {
        setSavingState("dirty");
      }
    }, 900);
    return () => window.clearTimeout(timer);
  }, [elements, readOnly, shareToken, whiteboard.id]);

  const commitHistory = useCallback((snapshot: WhiteboardElement[]) => {
    setHistory((prev) => [...prev.slice(-39), snapshot]);
    setRedoStack([]);
  }, []);

  const handleUndo = useCallback(() => {
    if (readOnly || history.length === 0) return;
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setRedoStack((r) => [...r, elements]);
    setElements(prev);
  }, [elements, history, readOnly]);

  const handleRedo = useCallback(() => {
    if (readOnly || redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setRedoStack((r) => r.slice(0, -1));
    setHistory((h) => [...h, elements]);
    setElements(next);
  }, [elements, readOnly, redoStack]);

  const getSvgCoords = (e: React.PointerEvent<SVGSVGElement>) => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return {
      x: Math.round(e.clientX - rect.left),
      y: Math.round(e.clientY - rect.top),
    };
  };

  const broadcastScene = useCallback(
    (nextElements: WhiteboardElement[]) => {
      sendStomp(`/app/whiteboard/${whiteboard.id}/scene`, {
        type: "scene",
        clientId: clientIdRef.current,
        sceneJson: JSON.stringify({ elements: nextElements }),
      });
    },
    [sendStomp, whiteboard.id],
  );

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (readOnly) return;
    const { x, y } = getSvgCoords(e);

    if (tool === "select") {
      const selectedEl = selectedId ? elements.find((el) => el.id === selectedId) : null;
      if (
        selectedEl &&
        selectedEl.type !== "freehand" &&
        selectedEl.type !== "line" &&
        selectedEl.type !== "arrow"
      ) {
        const hx = Math.max(selectedEl.x, selectedEl.x + selectedEl.w);
        const hy = Math.max(selectedEl.y, selectedEl.y + selectedEl.h);
        if (Math.abs(x - hx) <= 10 && Math.abs(y - hy) <= 10) {
          commitHistory(elements);
          dragRef.current = {
            mode: "resize",
            startX: x,
            startY: y,
            draftId: selectedEl.id,
            origW: selectedEl.w,
            origH: selectedEl.h,
          };
          return;
        }
      }

      // Hit test from top-most element down
      const hit = [...elements].reverse().find((el) => {
        const minX = Math.min(el.x, el.x + el.w) - 6;
        const maxX = Math.max(el.x, el.x + el.w) + 6;
        const minY = Math.min(el.y, el.y + el.h) - 6;
        const maxY = Math.max(el.y, el.y + el.h) + 6;
        return x >= minX && x <= maxX && y >= minY && y <= maxY;
      });
      if (hit) {
        setSelectedId(hit.id);
        commitHistory(elements);
        dragRef.current = {
          mode: "move",
          startX: x,
          startY: y,
          draftId: hit.id,
          origX: hit.x,
          origY: hit.y,
        };
      } else {
        setSelectedId(null);
      }
      return;
    }

    if (tool === "text" || tool === "sticky") {
      setInlineDraft({ type: tool, x, y, value: "" });
      return;
    }

    if (tool === "image") {
      imageInputRef.current?.click();
      return;
    }

    commitHistory(elements);
    const id = `el-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const draft: WhiteboardElement = {
      id,
      type: tool,
      x,
      y,
      w: tool === "freehand" ? 1 : 0,
      h: tool === "freehand" ? 1 : 0,
      stroke,
      fill,
      points: tool === "freehand" ? [{ x, y }] : undefined,
      text: tool === "frame" ? "Frame" : undefined,
    };
    setElements((prev) => [...prev, draft]);
    setSelectedId(id);
    dragRef.current = { mode: "draw", startX: x, startY: y, draftId: id };
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const { x, y } = getSvgCoords(e);
    const now = Date.now();
    if (now - lastBroadcastRef.current > 45) {
      lastBroadcastRef.current = now;
      sendStomp(`/app/whiteboard/${whiteboard.id}/cursor`, {
        type: "cursor",
        clientId: clientIdRef.current,
        username: currentUsername,
        x,
        y,
      });
    }

    const drag = dragRef.current;
    if (!drag || !drag.draftId || readOnly) return;

    if (drag.mode === "resize") {
      const dx = x - drag.startX;
      const dy = y - drag.startY;
      setElements((prev) =>
        prev.map((el) =>
          el.id === drag.draftId
            ? {
                ...el,
                w: Math.max(24, (drag.origW ?? el.w) + dx),
                h: Math.max(24, (drag.origH ?? el.h) + dy),
              }
            : el,
        ),
      );
      return;
    }

    if (drag.mode === "move") {
      const dx = x - drag.startX;
      const dy = y - drag.startY;
      setElements((prev) =>
        prev.map((el) => {
          if (el.id !== drag.draftId) return el;
          const nextX = (drag.origX ?? el.x) + dx;
          const nextY = (drag.origY ?? el.y) + dy;
          if (el.type === "freehand" && el.points) {
            const deltaX = nextX - el.x;
            const deltaY = nextY - el.y;
            return {
              ...el,
              x: nextX,
              y: nextY,
              points: el.points.map((pt) => ({ x: pt.x + deltaX, y: pt.y + deltaY })),
            };
          }
          return { ...el, x: nextX, y: nextY };
        }),
      );
      return;
    }

    setElements((prev) =>
      prev.map((el) => {
        if (el.id !== drag.draftId) return el;
        if (el.type === "freehand") {
          const pts = [...(el.points || []), { x, y }];
          const xs = pts.map((p) => p.x);
          const ys = pts.map((p) => p.y);
          return {
            ...el,
            x: Math.min(...xs),
            y: Math.min(...ys),
            w: Math.max(1, Math.max(...xs) - Math.min(...xs)),
            h: Math.max(1, Math.max(...ys) - Math.min(...ys)),
            points: pts,
          };
        }
        return {
          ...el,
          w: x - drag.startX,
          h: y - drag.startY,
        };
      }),
    );
  };

  const handlePointerUp = () => {
    if (dragRef.current) {
      dragRef.current = null;
      broadcastScene(elements);
    }
  };

  const handleImageSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || "");
      commitHistory(elements);
      const newEl: WhiteboardElement = {
        id: `el-${Date.now()}`,
        type: "image",
        x: 120,
        y: 100,
        w: 240,
        h: 180,
        stroke: "transparent",
        fill: "transparent",
        imageDataUrl: dataUrl,
      };
      const next = [...elements, newEl];
      setElements(next);
      setSelectedId(newEl.id);
      setTool("select");
      broadcastScene(next);
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleDeleteSelected = () => {
    if (readOnly || !selectedId) return;
    commitHistory(elements);
    const next = elements.filter((el) => el.id !== selectedId);
    setElements(next);
    setSelectedId(null);
    broadcastScene(next);
  };

  const handleSaveSnapshot = async () => {
    if (readOnly) return;
    const label = window.prompt("Version label:", `Snapshot ${new Date().toLocaleTimeString()}`);
    if (label === null) return;
    setSavingState("saving");
    try {
      const updated = await whiteboardApi.update(whiteboard.id, {
        title,
        sceneJson: JSON.stringify({ elements }),
        saveVersion: true,
        versionLabel: label || "Manual snapshot",
      });
      setSavingState("saved");
      onUpdated?.(updated);
      if (showVersions) {
        const list = await whiteboardApi.listVersions(whiteboard.id);
        setVersions(list);
      }
    } catch {
      setSavingState("dirty");
    }
  };

  const handleToggleVersions = async () => {
    const next = !showVersions;
    setShowVersions(next);
    if (next) {
      try {
        const list = await whiteboardApi.listVersions(whiteboard.id);
        setVersions(list);
      } catch {
        setVersions([]);
      }
    }
  };

  const handleRestoreVersion = async (versionId: number) => {
    if (readOnly) return;
    const restored = await whiteboardApi.restoreVersion(whiteboard.id, versionId);
    skipNextAutosaveRef.current = true;
    setElements(parseScene(restored.sceneJson));
    onUpdated?.(restored);
    setShowVersions(false);
  };

  const handleExportJson = () => {
    const blob = new Blob(
      [JSON.stringify({ title, elements }, null, 2)],
      { type: "application/json" },
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${title.toLowerCase().replace(/\s+/g, "-") || "whiteboard"}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || readOnly) return;
    const reader = new FileReader();
    reader.onload = () => {
      const parsed = parseScene(String(reader.result || ""));
      commitHistory(elements);
      setElements(parsed);
      broadcastScene(parsed);
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const handleExportSvg = () => {
    if (!svgRef.current) return;
    const serializer = new XMLSerializer();
    const raw = serializer.serializeToString(svgRef.current);
    const blob = new Blob([raw], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${title.toLowerCase().replace(/\s+/g, "-") || "whiteboard"}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportPng = () => {
    if (!svgRef.current) return;
    const serializer = new XMLSerializer();
    const raw = serializer.serializeToString(svgRef.current);
    const img = new Image();
    const svgBlob = new Blob([raw], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(svgBlob);
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = svgRef.current?.clientWidth || 1200;
      canvas.height = svgRef.current?.clientHeight || 700;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.fillStyle = "#09090b";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0);
        const pngUrl = canvas.toDataURL("image/png");
        const a = document.createElement("a");
        a.href = pngUrl;
        a.download = `${title.toLowerCase().replace(/\s+/g, "-") || "whiteboard"}.png`;
        a.click();
      }
      URL.revokeObjectURL(url);
    };
    img.src = url;
  };

  const handleShareChange = async (perm: "NONE" | "VIEW" | "EDIT") => {
    setSharePermission(perm);
    const updated = await whiteboardApi.update(whiteboard.id, { sharePermission: perm });
    onUpdated?.(updated);
  };

  const shareUrl = useMemo(() => {
    return `${window.location.origin}/#whiteboard/${whiteboard.shareToken}`;
  }, [whiteboard.shareToken]);

  const tools: Array<{ id: WhiteboardTool; label: string; icon: React.ReactNode }> = [
    { id: "select", label: "Select", icon: <MousePointer className="w-4 h-4" /> },
    { id: "rect", label: "Rectangle", icon: <Square className="w-4 h-4" /> },
    { id: "diamond", label: "Diamond", icon: <Diamond className="w-4 h-4" /> },
    { id: "ellipse", label: "Ellipse", icon: <Circle className="w-4 h-4" /> },
    { id: "arrow", label: "Arrow", icon: <ArrowRight className="w-4 h-4" /> },
    { id: "line", label: "Line", icon: <Minus className="w-4 h-4" /> },
    { id: "freehand", label: "Freehand", icon: <Pencil className="w-4 h-4" /> },
    { id: "sticky", label: "Sticky Note", icon: <StickyNote className="w-4 h-4" /> },
    { id: "frame", label: "Frame", icon: <Frame className="w-4 h-4" /> },
    { id: "text", label: "Text", icon: <Type className="w-4 h-4" /> },
    { id: "image", label: "Image", icon: <ImageIcon className="w-4 h-4" /> },
  ];

  return (
    <div className="flex flex-col rounded-2xl border border-zinc-800 bg-zinc-950 overflow-hidden shadow-2xl">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 bg-zinc-900/70 px-4 py-2.5">
        <div className="flex items-center gap-3">
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1 text-xs text-zinc-300 hover:bg-zinc-800"
            >
              ← Back
            </button>
          )}
          <input
            value={title}
            disabled={readOnly}
            onChange={(e) => setTitle(e.target.value)}
            onBlur={async () => {
              if (readOnly || title === whiteboard.title) return;
              const updated = await whiteboardApi.update(whiteboard.id, { title });
              onUpdated?.(updated);
            }}
            className="bg-transparent text-sm font-semibold text-zinc-100 focus:outline-none focus:ring-1 focus:ring-emerald-500 rounded px-1.5 py-0.5"
          />
          <button
            type="button"
            disabled={readOnly}
            onClick={async () => {
              const next = !favorite;
              setFavorite(next);
              const updated = await whiteboardApi.update(whiteboard.id, { favorite: next });
              onUpdated?.(updated);
            }}
            title="Favorite whiteboard"
            className="p-1 text-zinc-400 hover:text-amber-400"
          >
            <Star className={`w-4 h-4 ${favorite ? "fill-amber-400 text-amber-400" : ""}`} />
          </button>
          <span className="text-[11px] text-zinc-500">
            {readOnly ? "Read-only share" : savingState === "saving" ? "Saving..." : savingState === "dirty" ? "Unsaved" : "Saved"}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!readOnly && (
            <>
              <button
                type="button"
                onClick={handleUndo}
                disabled={history.length === 0}
                className="rounded-lg border border-zinc-800 bg-zinc-900 p-1.5 text-zinc-300 hover:bg-zinc-800 disabled:opacity-40"
                title="Undo"
              >
                <Undo2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleRedo}
                disabled={redoStack.length === 0}
                className="rounded-lg border border-zinc-800 bg-zinc-900 p-1.5 text-zinc-300 hover:bg-zinc-800 disabled:opacity-40"
                title="Redo"
              >
                <Redo2 className="w-4 h-4" />
              </button>
              {selectedId && (
                <button
                  type="button"
                  onClick={handleDeleteSelected}
                  className="rounded-lg border border-red-900/50 bg-red-950/30 p-1.5 text-red-400 hover:bg-red-900/40"
                  title="Delete selected"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={handleSaveSnapshot}
                className="inline-flex items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1 text-xs text-zinc-300 hover:bg-zinc-800"
              >
                <Layers className="w-3.5 h-3.5" /> Save Version
              </button>
              <button
                type="button"
                onClick={handleToggleVersions}
                className="inline-flex items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1 text-xs text-zinc-300 hover:bg-zinc-800"
              >
                <History className="w-3.5 h-3.5" /> History
              </button>
              <DitherButton
                size="sm"
                color="green"
                onClick={() => setShowShareModal(true)}
              >
                <Share2 className="w-3.5 h-3.5 mr-1" /> Share
              </DitherButton>
            </>
          )}
          <button
            type="button"
            onClick={handleExportPng}
            className="inline-flex items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-900 px-2 py-1 text-xs text-zinc-300 hover:bg-zinc-800"
          >
            <Download className="w-3.5 h-3.5" /> PNG
          </button>
          <button
            type="button"
            onClick={handleExportSvg}
            className="inline-flex items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-900 px-2 py-1 text-xs text-zinc-300 hover:bg-zinc-800"
          >
            SVG
          </button>
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-900 px-2 py-1 text-xs text-zinc-300 hover:bg-zinc-800"
          >
            JSON
          </button>
          {!readOnly && (
            <button
              type="button"
              onClick={() => importInputRef.current?.click()}
              className="inline-flex items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-900 px-2 py-1 text-xs text-zinc-300 hover:bg-zinc-800"
            >
              <Upload className="w-3.5 h-3.5" /> Import
            </button>
          )}
        </div>
      </div>

      {/* Tool Strip */}
      {!readOnly && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 bg-zinc-950 px-4 py-2">
          <div className="flex flex-wrap items-center gap-1">
            {tools.map((t) => (
              <button
                key={t.id}
                type="button"
                title={t.label}
                onClick={() => {
                  if (t.id === "image") imageInputRef.current?.click();
                  else setTool(t.id);
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs transition ${
                  tool === t.id
                    ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                    : "text-zinc-400 hover:bg-zinc-900 hover:text-zinc-200 border border-transparent"
                }`}
              >
                {t.icon}
                <span className="hidden xl:inline">{t.label}</span>
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1">
              <span className="text-[11px] text-zinc-500 mr-1">Stroke</span>
              {STROKE_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setStroke(c)}
                  style={{ backgroundColor: c }}
                  className={`w-4 h-4 rounded-full border ${
                    stroke === c ? "border-white scale-110" : "border-zinc-700"
                  }`}
                />
              ))}
            </div>
            <div className="flex items-center gap-1">
              <span className="text-[11px] text-zinc-500 mr-1">Fill</span>
              {FILL_COLORS.map((c, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setFill(c)}
                  style={{ backgroundColor: c === "transparent" ? "#18181b" : c }}
                  className={`w-4 h-4 rounded border ${
                    fill === c ? "border-white scale-110" : "border-zinc-700"
                  }`}
                />
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Canvas + Optional Version Drawer */}
      <div className="relative flex h-[560px] w-full bg-[#09090b]">
        <svg
          ref={svgRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          className="h-full w-full cursor-crosshair select-none touch-none"
          style={{
            backgroundImage:
              "radial-gradient(circle, rgba(255,255,255,0.08) 1px, transparent 1px)",
            backgroundSize: "24px 24px",
          }}
        >
          <defs>
            <marker
              id="wb-arrowhead"
              markerWidth="10"
              markerHeight="7"
              refX="9"
              refY="3.5"
              orient="auto"
            >
              <polygon points="0 0, 10 3.5, 0 7" fill="#f4f4f5" />
            </marker>
          </defs>

          {elements.map((el) => {
            const nx = el.w < 0 ? el.x + el.w : el.x;
            const ny = el.h < 0 ? el.y + el.h : el.y;
            const nw = Math.abs(el.w);
            const nh = Math.abs(el.h);
            const isSelected = el.id === selectedId;

            if (el.type === "rect") {
              return (
                <rect
                  key={el.id}
                  x={nx}
                  y={ny}
                  width={nw}
                  height={nh}
                  rx={6}
                  stroke={isSelected ? "#34d399" : el.stroke}
                  strokeWidth={isSelected ? 2.5 : 2}
                  fill={el.fill}
                />
              );
            }
            if (el.type === "frame") {
              return (
                <g key={el.id}>
                  <rect
                    x={nx}
                    y={ny}
                    width={nw}
                    height={nh}
                    rx={8}
                    stroke={isSelected ? "#34d399" : "#52525b"}
                    strokeDasharray="6 4"
                    strokeWidth={1.5}
                    fill="rgba(255,255,255,0.02)"
                  />
                  <text x={nx + 8} y={ny - 6} fill="#a1a1aa" fontSize="11">
                    {el.text || "Frame"}
                  </text>
                </g>
              );
            }
            if (el.type === "diamond") {
              const cx = nx + nw / 2;
              const cy = ny + nh / 2;
              const pts = `${cx},${ny} ${nx + nw},${cy} ${cx},${ny + nh} ${nx},${cy}`;
              return (
                <polygon
                  key={el.id}
                  points={pts}
                  stroke={isSelected ? "#34d399" : el.stroke}
                  strokeWidth={isSelected ? 2.5 : 2}
                  fill={el.fill}
                />
              );
            }
            if (el.type === "ellipse") {
              return (
                <ellipse
                  key={el.id}
                  cx={nx + nw / 2}
                  cy={ny + nh / 2}
                  rx={nw / 2}
                  ry={nh / 2}
                  stroke={isSelected ? "#34d399" : el.stroke}
                  strokeWidth={isSelected ? 2.5 : 2}
                  fill={el.fill}
                />
              );
            }
            if (el.type === "line" || el.type === "arrow") {
              return (
                <line
                  key={el.id}
                  x1={el.x}
                  y1={el.y}
                  x2={el.x + el.w}
                  y2={el.y + el.h}
                  stroke={isSelected ? "#34d399" : el.stroke}
                  strokeWidth={isSelected ? 2.5 : 2}
                  markerEnd={el.type === "arrow" ? "url(#wb-arrowhead)" : undefined}
                />
              );
            }
            if (el.type === "freehand" && el.points && el.points.length > 0) {
              const d = el.points
                .map((p, idx) => `${idx === 0 ? "M" : "L"} ${p.x} ${p.y}`)
                .join(" ");
              return (
                <path
                  key={el.id}
                  d={d}
                  fill="none"
                  stroke={isSelected ? "#34d399" : el.stroke}
                  strokeWidth={2.2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              );
            }
            if (el.type === "sticky") {
              return (
                <g key={el.id}>
                  <rect
                    x={el.x}
                    y={el.y}
                    width={Math.max(60, el.w)}
                    height={Math.max(40, el.h)}
                    rx={8}
                    fill={el.fill}
                    stroke={isSelected ? "#34d399" : el.stroke}
                    strokeWidth={isSelected ? 2 : 1.5}
                  />
                  <foreignObject
                    x={el.x + 10}
                    y={el.y + 8}
                    width={Math.max(40, el.w - 20)}
                    height={Math.max(24, el.h - 16)}
                    className="pointer-events-none"
                  >
                    <div className="h-full w-full overflow-hidden whitespace-pre-wrap break-words text-[13px] leading-snug text-yellow-200">
                      {el.text}
                    </div>
                  </foreignObject>
                </g>
              );
            }
            if (el.type === "text") {
              return (
                <text
                  key={el.id}
                  x={el.x}
                  y={el.y + 18}
                  fill={isSelected ? "#34d399" : el.stroke}
                  fontSize="16"
                  fontWeight="500"
                >
                  {el.text}
                </text>
              );
            }
            if (el.type === "image" && el.imageDataUrl) {
              return (
                <image
                  key={el.id}
                  href={el.imageDataUrl}
                  x={el.x}
                  y={el.y}
                  width={el.w}
                  height={el.h}
                />
              );
            }
            return null;
          })}

          {/* Resize handle on selected resizable shape */}
          {(() => {
            if (readOnly || !selectedId) return null;
            const sel = elements.find((e) => e.id === selectedId);
            if (!sel || sel.type === "freehand" || sel.type === "line" || sel.type === "arrow") return null;
            const hx = Math.max(sel.x, sel.x + sel.w);
            const hy = Math.max(sel.y, sel.y + sel.h);
            return (
              <rect
                x={hx - 5}
                y={hy - 5}
                width={10}
                height={10}
                rx={2}
                fill="#34d399"
                stroke="#09090b"
                strokeWidth={1.5}
                className="cursor-nwse-resize"
              />
            );
          })()}

          {/* Live multi-user cursors */}
          {Object.values(remoteCursors).map((cursor) => (
            <g key={cursor.clientId} transform={`translate(${cursor.x}, ${cursor.y})`}>
              <circle r={4} fill={cursor.color} />
              <rect x={6} y={6} rx={4} width={cursor.username.length * 7 + 12} height={18} fill={cursor.color} />
              <text x={12} y={18} fill="#09090b" fontSize="10" fontWeight="600">
                {cursor.username}
              </text>
            </g>
          ))}
        </svg>

        {inlineDraft && (
          <textarea
            autoFocus
            value={inlineDraft.value}
            onChange={(e) => setInlineDraft({ ...inlineDraft, value: e.target.value })}
            placeholder={inlineDraft.type === "sticky" ? "Write sticky note..." : "Type text..."}
            style={{ left: inlineDraft.x, top: inlineDraft.y }}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                setInlineDraft(null);
              } else if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                const text = inlineDraft.value.trim();
                if (text) {
                  commitHistory(elements);
                  const newEl: WhiteboardElement = {
                    id: `el-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                    type: inlineDraft.type,
                    x: inlineDraft.x,
                    y: inlineDraft.y,
                    w: inlineDraft.type === "sticky" ? 190 : Math.max(90, text.length * 9),
                    h: inlineDraft.type === "sticky" ? 130 : 34,
                    stroke: inlineDraft.type === "sticky" ? "#facc15" : stroke,
                    fill: inlineDraft.type === "sticky" ? "rgba(250,204,21,0.22)" : fill,
                    text,
                  };
                  const next = [...elements, newEl];
                  setElements(next);
                  setSelectedId(newEl.id);
                  broadcastScene(next);
                }
                setInlineDraft(null);
                setTool("select");
              }
            }}
            onBlur={() => {
              const text = inlineDraft.value.trim();
              if (text) {
                commitHistory(elements);
                const newEl: WhiteboardElement = {
                  id: `el-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                  type: inlineDraft.type,
                  x: inlineDraft.x,
                  y: inlineDraft.y,
                  w: inlineDraft.type === "sticky" ? 190 : Math.max(90, text.length * 9),
                  h: inlineDraft.type === "sticky" ? 130 : 34,
                  stroke: inlineDraft.type === "sticky" ? "#facc15" : stroke,
                  fill: inlineDraft.type === "sticky" ? "rgba(250,204,21,0.22)" : fill,
                  text,
                };
                const next = [...elements, newEl];
                setElements(next);
                setSelectedId(newEl.id);
                broadcastScene(next);
              }
              setInlineDraft(null);
              setTool("select");
            }}
            className="absolute z-20 min-w-[160px] rounded-lg border border-emerald-500 bg-zinc-900/95 p-2 text-xs text-zinc-100 shadow-xl focus:outline-none"
          />
        )}

        {showVersions && (
          <div className="w-72 border-l border-zinc-800 bg-zinc-900/95 p-4 overflow-y-auto">
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                Version History
              </h4>
              <button type="button" onClick={() => setShowVersions(false)} className="text-zinc-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            {versions.length === 0 ? (
              <p className="text-xs text-zinc-500">No saved snapshots yet. Click "Save Version" to create one.</p>
            ) : (
              <div className="space-y-2">
                {versions.map((v) => (
                  <div key={v.id} className="rounded-lg border border-zinc-800 bg-zinc-950 p-2.5 text-xs">
                    <div className="font-medium text-zinc-200">{v.label}</div>
                    <div className="text-[11px] text-zinc-500 mt-0.5">
                      {v.savedByUsername} · {new Date(v.createdAt).toLocaleString()}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRestoreVersion(v.id)}
                      className="mt-2 inline-flex items-center gap-1 rounded bg-zinc-800 px-2 py-1 text-[11px] text-emerald-300 hover:bg-zinc-700"
                    >
                      <RotateCcw className="w-3 h-3" /> Restore
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Share Modal */}
      {showShareModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-md rounded-2xl border border-zinc-800 bg-zinc-950 p-5 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-zinc-100">Share Whiteboard</h3>
              <button type="button" onClick={() => setShowShareModal(false)} className="text-zinc-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <label className="block text-zinc-400">Link access permission</label>
              <div className="grid grid-cols-3 gap-2">
                {(["NONE", "VIEW", "EDIT"] as const).map((perm) => (
                  <button
                    key={perm}
                    type="button"
                    onClick={() => handleShareChange(perm)}
                    className={`rounded-lg border px-3 py-2 font-medium ${
                      sharePermission === perm
                        ? "border-emerald-500 bg-emerald-500/20 text-emerald-300"
                        : "border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-zinc-200"
                    }`}
                  >
                    {perm}
                  </button>
                ))}
              </div>
              {sharePermission !== "NONE" && (
                <div className="flex items-center gap-2 pt-2">
                  <input
                    readOnly
                    value={shareUrl}
                    className="flex-1 rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-300"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(shareUrl);
                      setCopiedLink(true);
                      window.setTimeout(() => setCopiedLink(false), 1800);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-2 text-xs text-zinc-200 hover:bg-zinc-700"
                  >
                    {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedLink ? "Copied" : "Copy"}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <input ref={imageInputRef} type="file" accept="image/*" className="hidden" onChange={handleImageSelected} />
      <input ref={importInputRef} type="file" accept="application/json" className="hidden" onChange={handleImportJson} />
    </div>
  );
}
