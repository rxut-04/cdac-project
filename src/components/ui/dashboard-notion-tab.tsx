"use client";

import * as React from "react";
import { useState, useEffect, useRef } from "react";
import { notionApi, type NotionPageDTO } from "@/lib/api";
import {
  CheckSquare,
  Code2,
  Database,
  FileText,
  Heading1,
  Heading2,
  Heading3,
  Image as ImageIcon,
  Lightbulb,
  List,
  Maximize2,
  Minimize2,
  Minus,
  Plus,
  Quote,
  Search,
  Smile,
  Square,
  Star,
  Table2,
  Trash2,
  Type,
} from "lucide-react";

type BlockType =
  | "paragraph"
  | "h1"
  | "h2"
  | "h3"
  | "todo"
  | "bullet"
  | "code"
  | "quote"
  | "callout"
  | "table"
  | "divider";

interface NotionBlock {
  id: string;
  type: BlockType;
  content: string;
  checked?: boolean;
  rows?: string[][];
}

interface NotionPage {
  id: string;
  dbId?: number;
  title: string;
  icon?: string;
  cover?: string;
  favorite?: boolean;
  fullWidth?: boolean;
  updatedAt: string;
  blocks: NotionBlock[];
}

interface DashboardNotionTabProps {
  currentUsername: string;
}

const ICONS = ["📄", "🚀", "⚡", "🧠", "📌", "🛠️", "📦", "✨", "🔐", "🗺️", "📝", "🎯"];

const COVERS = [
  "linear-gradient(135deg, #8500ff 0%, #c084fc 50%, #f5e8ff 100%)",
  "linear-gradient(135deg, #0f172a 0%, #334155 50%, #64748b 100%)",
  "linear-gradient(135deg, #059669 0%, #10b981 55%, #a7f3d0 100%)",
  "linear-gradient(135deg, #2563eb 0%, #60a5fa 55%, #dbeafe 100%)",
  "linear-gradient(135deg, #ea580c 0%, #fb923c 55%, #ffedd5 100%)",
];

const SLASH_ITEMS: Array<{
  type: BlockType;
  label: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { type: "paragraph", label: "Text", desc: "Plain text paragraph", icon: Type },
  { type: "h1", label: "Heading 1", desc: "Large section heading", icon: Heading1 },
  { type: "h2", label: "Heading 2", desc: "Medium section heading", icon: Heading2 },
  { type: "h3", label: "Heading 3", desc: "Small section heading", icon: Heading3 },
  { type: "todo", label: "To-do list", desc: "Track tasks with checkboxes", icon: CheckSquare },
  { type: "bullet", label: "Bulleted list", desc: "Simple bulleted item", icon: List },
  { type: "table", label: "Table", desc: "Simple editable data table", icon: Table2 },
  { type: "code", label: "Code", desc: "Monospace code snippet", icon: Code2 },
  { type: "quote", label: "Quote", desc: "Highlight a quotation", icon: Quote },
  { type: "callout", label: "Callout", desc: "Highlighted note box", icon: Lightbulb },
  { type: "divider", label: "Divider", desc: "Visual horizontal line", icon: Minus },
];

const uid = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

function defaultTableRows(): string[][] {
  return [
    ["Service", "Port", "Purpose"],
    ["Spring Boot", ":8080 / :9090", "Git Core & gRPC"],
    [".NET 10", ":5000", "Meetings, Whiteboards & AI"],
  ];
}

function createInitialPages(): NotionPage[] {
  return [
    {
      id: uid(),
      title: "mygit Architecture Notes",
      icon: "🚀",
      cover: COVERS[0],
      favorite: true,
      fullWidth: false,
      updatedAt: "Just now",
      blocks: [
        {
          id: uid(),
          type: "callout",
          content: "Type '/' on any line to insert headings, tables, to-dos, code blocks, quotes, or dividers.",
        },
        { id: uid(), type: "h2", content: "Service Ports" },
        { id: uid(), type: "table", content: "", rows: defaultTableRows() },
        { id: uid(), type: "todo", content: "Persisted in PostgreSQL (notion_pages)", checked: true },
        { id: uid(), type: "code", content: "$ mygit push origin main\n✓ 24 SHA-1 objects synced" },
      ],
    },
  ];
}

function fromDto(dto: NotionPageDTO): NotionPage {
  let blocks: NotionBlock[] = [{ id: uid(), type: "paragraph", content: "" }];
  try {
    const parsed = JSON.parse(dto.blocksJson || "[]");
    if (Array.isArray(parsed) && parsed.length > 0) blocks = parsed;
  } catch {
    // fallback to single empty block
  }
  return {
    id: String(dto.id),
    dbId: dto.id,
    title: dto.title || "",
    icon: dto.icon || undefined,
    cover: dto.cover || undefined,
    favorite: dto.favorite,
    fullWidth: dto.fullWidth,
    updatedAt: dto.updatedAt
      ? new Date(dto.updatedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
      : "Just now",
    blocks,
  };
}

export function DashboardNotionTab({ currentUsername }: DashboardNotionTabProps) {
  const storageKey = `mygit_notion_pages_${currentUsername || "guest"}`;

  const [pages, setPages] = useState<NotionPage[]>(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    return createInitialPages();
  });

  const [activeId, setActiveId] = useState<string>(() => pages[0]?.id ?? "");
  const [search, setSearch] = useState("");
  const [syncState, setSyncState] = useState<"loading" | "saved" | "saving" | "local">("loading");
  const [showIconPicker, setShowIconPicker] = useState(false);
  const [showCoverPicker, setShowCoverPicker] = useState(false);
  const [slashBlockId, setSlashBlockId] = useState<string | null>(null);
  const [slashQuery, setSlashQuery] = useState("");

  const blockRefs = useRef<Record<string, HTMLInputElement | HTMLTextAreaElement | null>>({});
  const titleRef = useRef<HTMLInputElement | null>(null);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Load pages from PostgreSQL backend on mount
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const remote = await notionApi.list();
        if (cancelled) return;
        if (remote.length > 0) {
          const mapped = remote.map(fromDto);
          setPages(mapped);
          setActiveId((prev) => (mapped.some((p) => p.id === prev) ? prev : mapped[0].id));
          setSyncState("saved");
        } else {
          // Seed initial starter page in DB
          const starter = createInitialPages()[0];
          const created = await notionApi.create({
            title: starter.title,
            icon: starter.icon,
            cover: starter.cover,
            favorite: starter.favorite,
            fullWidth: starter.fullWidth,
            blocksJson: JSON.stringify(starter.blocks),
          });
          if (cancelled) return;
          const mapped = fromDto(created);
          setPages([mapped]);
          setActiveId(mapped.id);
          setSyncState("saved");
        }
      } catch {
        if (!cancelled) setSyncState("local");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Mirror to localStorage for instant reloads
  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(pages));
    } catch {
      // ignore
    }
  }, [pages, storageKey]);

  const activePage = pages.find((p) => p.id === activeId) ?? pages[0];

  const scheduleDbSave = (page: NotionPage) => {
    if (!page.dbId) return;
    setSyncState("saving");
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    const dbId = page.dbId;
    saveTimerRef.current = setTimeout(async () => {
      try {
        await notionApi.update(dbId, {
          title: page.title,
          icon: page.icon ?? null,
          cover: page.cover ?? null,
          favorite: Boolean(page.favorite),
          fullWidth: Boolean(page.fullWidth),
          blocksJson: JSON.stringify(page.blocks),
        });
        setSyncState("saved");
      } catch {
        setSyncState("local");
      }
    }, 500);
  };

  const updateActivePage = (updater: (page: NotionPage) => NotionPage) => {
    if (!activePage) return;
    const updated = {
      ...updater(activePage),
      updatedAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };
    setPages((prev) => prev.map((p) => (p.id === activePage.id ? updated : p)));
    scheduleDbSave(updated);
  };

  const handleCreatePage = async () => {
    const initialBlocks: NotionBlock[] = [{ id: uid(), type: "paragraph", content: "" }];
    try {
      const created = await notionApi.create({
        title: "",
        icon: "📄",
        favorite: false,
        fullWidth: false,
        blocksJson: JSON.stringify(initialBlocks),
      });
      const mapped = fromDto(created);
      setPages((prev) => [mapped, ...prev]);
      setActiveId(mapped.id);
      setSyncState("saved");
    } catch {
      const newPage: NotionPage = {
        id: uid(),
        title: "",
        icon: "📄",
        updatedAt: "Just now",
        blocks: initialBlocks,
      };
      setPages((prev) => [newPage, ...prev]);
      setActiveId(newPage.id);
      setSyncState("local");
    }
    setShowIconPicker(false);
    setShowCoverPicker(false);
    setSlashBlockId(null);
    setTimeout(() => titleRef.current?.focus(), 40);
  };

  const handleDeletePage = async (page: NotionPage) => {
    if (page.dbId) {
      notionApi.delete(page.dbId).catch(() => {});
    }
    setPages((prev) => {
      const next = prev.filter((p) => p.id !== page.id);
      if (next.length === 0) {
        const fallback: NotionPage = {
          id: uid(),
          title: "",
          icon: "📄",
          updatedAt: "Just now",
          blocks: [{ id: uid(), type: "paragraph", content: "" }],
        };
        setActiveId(fallback.id);
        return [fallback];
      }
      if (activeId === page.id) setActiveId(next[0].id);
      return next;
    });
  };

  const updateBlock = (blockId: string, patch: Partial<NotionBlock>) => {
    updateActivePage((page) => ({
      ...page,
      blocks: page.blocks.map((b) => (b.id === blockId ? { ...b, ...patch } : b)),
    }));
  };

  const insertBlockAfter = (blockId: string, type: BlockType = "paragraph") => {
    const created: NotionBlock = {
      id: uid(),
      type,
      content: "",
      checked: type === "todo" ? false : undefined,
      rows: type === "table" ? defaultTableRows() : undefined,
    };
    updateActivePage((page) => {
      const idx = page.blocks.findIndex((b) => b.id === blockId);
      const next = [...page.blocks];
      next.splice(idx + 1, 0, created);
      return { ...page, blocks: next };
    });
    setTimeout(() => blockRefs.current[created.id]?.focus(), 20);
  };

  const removeBlock = (blockId: string) => {
    if (!activePage || activePage.blocks.length <= 1) return;
    const idx = activePage.blocks.findIndex((b) => b.id === blockId);
    const prevBlock = activePage.blocks[Math.max(0, idx - 1)];
    updateActivePage((page) => ({
      ...page,
      blocks: page.blocks.filter((b) => b.id !== blockId),
    }));
    if (prevBlock) setTimeout(() => blockRefs.current[prevBlock.id]?.focus(), 20);
  };

  const applySlashType = (blockId: string, type: BlockType) => {
    updateBlock(blockId, {
      type,
      content: "",
      checked: type === "todo" ? false : undefined,
      rows: type === "table" ? defaultTableRows() : undefined,
    });
    setSlashBlockId(null);
    setSlashQuery("");
    if (type === "divider") {
      insertBlockAfter(blockId, "paragraph");
    } else if (type !== "table") {
      setTimeout(() => blockRefs.current[blockId]?.focus(), 20);
    }
  };

  const filteredPages = pages.filter((p) =>
    (p.title || "Untitled").toLowerCase().includes(search.toLowerCase())
  );

  const filteredSlash = SLASH_ITEMS.filter((item) =>
    item.label.toLowerCase().includes(slashQuery.toLowerCase())
  );

  return (
    <div className="flex flex-col lg:flex-row min-h-[78vh] w-full rounded-xl border border-border bg-background overflow-hidden">
      {/* Notion Page Tree Sidebar */}
      <aside className="w-full lg:w-64 shrink-0 border-b lg:border-b-0 lg:border-r border-border bg-muted/20 flex flex-col">
        <div className="p-3 border-b border-border flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="size-6 rounded bg-[#8500ff] text-white flex items-center justify-center text-xs font-bold shrink-0">
              {(currentUsername?.[0] || "M").toUpperCase()}
            </div>
            <span className="text-xs font-semibold truncate">
              {currentUsername || "Workspace"}&apos;s Notes
            </span>
          </div>
          <button
            type="button"
            onClick={handleCreatePage}
            title="New page"
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-foreground text-background hover:opacity-90 text-[11px] font-medium cursor-pointer shrink-0"
          >
            <Plus className="size-3.5" />
            <span>New</span>
          </button>
        </div>

        <div className="p-2.5 border-b border-border">
          <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-md border border-border bg-background">
            <Search className="size-3.5 text-muted-foreground shrink-0" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search pages..."
              className="w-full bg-transparent text-xs outline-none placeholder:text-muted-foreground"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            Pages ({filteredPages.length})
          </div>
          {filteredPages.map((page) => {
            const isSelected = activePage?.id === page.id;
            return (
              <div
                key={page.id}
                onClick={() => {
                  setActiveId(page.id);
                  setShowIconPicker(false);
                  setShowCoverPicker(false);
                  setSlashBlockId(null);
                }}
                className={`group flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md text-xs cursor-pointer transition-colors ${
                  isSelected
                    ? "bg-accent text-foreground font-medium"
                    : "text-muted-foreground hover:bg-accent/60 hover:text-foreground"
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="shrink-0 text-sm">{page.icon || "📄"}</span>
                  <span className="truncate">{page.title.trim() || "Untitled"}</span>
                </div>
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                  {page.favorite && <Star className="size-3 fill-amber-400 text-amber-400" />}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeletePage(page);
                    }}
                    title="Delete page"
                    className="p-0.5 rounded hover:bg-destructive/15 hover:text-destructive cursor-pointer"
                  >
                    <Trash2 className="size-3" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <div className="p-2.5 border-t border-border">
          <button
            type="button"
            onClick={handleCreatePage}
            className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md text-xs text-muted-foreground hover:text-foreground hover:bg-accent/60 transition-colors cursor-pointer"
          >
            <Plus className="size-3.5" />
            <span>Add a page</span>
          </button>
        </div>
      </aside>

      {/* Main Notion Page Canvas */}
      {activePage && (
        <div className="flex-1 flex flex-col min-w-0 bg-background overflow-y-auto">
          {/* Top Breadcrumb Bar */}
          <div className="h-11 px-4 border-b border-border flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2 text-xs text-muted-foreground min-w-0">
              <FileText className="size-3.5 shrink-0" />
              <span className="truncate">
                {activePage.icon || "📄"} {activePage.title.trim() || "Untitled"}
              </span>
              <span className="hidden sm:inline text-muted-foreground/60">•</span>
              <span className="hidden sm:inline text-[11px] text-muted-foreground/70">
                Edited {activePage.updatedAt}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] border border-border bg-muted/40 text-muted-foreground">
                <Database className="size-3 text-[#8500ff]" />
                {syncState === "saving"
                  ? "Saving..."
                  : syncState === "saved"
                  ? "Saved to PostgreSQL"
                  : syncState === "loading"
                  ? "Syncing..."
                  : "Local mode"}
              </span>
              <button
                type="button"
                onClick={() => updateActivePage((p) => ({ ...p, favorite: !p.favorite }))}
                title="Favorite"
                className="p-1.5 rounded-md hover:bg-accent text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <Star
                  className={`size-3.5 ${
                    activePage.favorite ? "fill-amber-400 text-amber-400" : ""
                  }`}
                />
              </button>
              <button
                type="button"
                onClick={() => updateActivePage((p) => ({ ...p, fullWidth: !p.fullWidth }))}
                title={activePage.fullWidth ? "Standard width" : "Full width"}
                className="p-1.5 rounded-md hover:bg-accent text-muted-foreground hover:text-foreground cursor-pointer"
              >
                {activePage.fullWidth ? (
                  <Minimize2 className="size-3.5" />
                ) : (
                  <Maximize2 className="size-3.5" />
                )}
              </button>
            </div>
          </div>

          {/* Optional Cover Banner */}
          {activePage.cover && (
            <div
              className="relative h-36 sm:h-44 w-full shrink-0 group"
              style={{ background: activePage.cover }}
            >
              <div className="absolute bottom-3 right-4 flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                <button
                  type="button"
                  onClick={() => setShowCoverPicker((v) => !v)}
                  className="px-2.5 py-1 rounded bg-background/90 text-foreground text-xs font-medium shadow-sm cursor-pointer"
                >
                  Change cover
                </button>
                <button
                  type="button"
                  onClick={() => updateActivePage((p) => ({ ...p, cover: undefined }))}
                  className="px-2.5 py-1 rounded bg-background/90 text-foreground text-xs font-medium shadow-sm cursor-pointer"
                >
                  Remove
                </button>
              </div>
            </div>
          )}

          {/* Page Content Container */}
          <div
            className={`w-full mx-auto px-6 sm:px-12 py-8 transition-all ${
              activePage.fullWidth ? "max-w-5xl" : "max-w-3xl"
            }`}
          >
            {/* Hover Controls: Add Icon / Add Cover */}
            <div className="flex flex-wrap items-center gap-2 mb-3 text-xs text-muted-foreground">
              <button
                type="button"
                onClick={() => {
                  setShowIconPicker((v) => !v);
                  setShowCoverPicker(false);
                }}
                className="inline-flex items-center gap-1.5 px-2 py-1 rounded hover:bg-accent hover:text-foreground transition-colors cursor-pointer"
              >
                <Smile className="size-3.5" />
                <span>{activePage.icon ? "Change icon" : "Add icon"}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!activePage.cover) {
                    updateActivePage((p) => ({ ...p, cover: COVERS[0] }));
                  } else {
                    setShowCoverPicker((v) => !v);
                  }
                  setShowIconPicker(false);
                }}
                className="inline-flex items-center gap-1.5 px-2 py-1 rounded hover:bg-accent hover:text-foreground transition-colors cursor-pointer"
              >
                <ImageIcon className="size-3.5" />
                <span>{activePage.cover ? "Change cover" : "Add cover"}</span>
              </button>
            </div>

            {showIconPicker && (
              <div className="mb-4 p-2.5 rounded-lg border border-border bg-popover shadow-md flex flex-wrap gap-1.5 max-w-xs">
                {ICONS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => {
                      updateActivePage((p) => ({ ...p, icon: emoji }));
                      setShowIconPicker(false);
                    }}
                    className="size-8 rounded hover:bg-accent flex items-center justify-center text-lg cursor-pointer"
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            )}

            {showCoverPicker && (
              <div className="mb-4 p-2.5 rounded-lg border border-border bg-popover shadow-md flex flex-wrap gap-2 max-w-sm">
                {COVERS.map((grad, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      updateActivePage((p) => ({ ...p, cover: grad }));
                      setShowCoverPicker(false);
                    }}
                    className="w-16 h-9 rounded border border-border cursor-pointer"
                    style={{ background: grad }}
                  />
                ))}
              </div>
            )}

            {/* Page Icon + Editable Title */}
            <div className="flex items-center gap-3 mb-6">
              {activePage.icon && (
                <button
                  type="button"
                  onClick={() => setShowIconPicker((v) => !v)}
                  className="text-4xl leading-none hover:scale-105 transition-transform cursor-pointer"
                >
                  {activePage.icon}
                </button>
              )}
              <input
                ref={titleRef}
                type="text"
                value={activePage.title}
                onChange={(e) => updateActivePage((p) => ({ ...p, title: e.target.value }))}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && activePage.blocks[0]) {
                    e.preventDefault();
                    blockRefs.current[activePage.blocks[0].id]?.focus();
                  }
                }}
                placeholder="Untitled"
                className="w-full bg-transparent text-3xl sm:text-4xl font-bold tracking-tight text-foreground outline-none placeholder:text-muted-foreground/40"
              />
            </div>

            {/* Blocks */}
            <div className="space-y-2">
              {activePage.blocks.map((block) => {
                const isSlashOpen = slashBlockId === block.id;

                return (
                  <div key={block.id} className="group relative flex items-start gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setSlashBlockId(isSlashOpen ? null : block.id);
                        setSlashQuery("");
                      }}
                      title="Insert block"
                      className="mt-1 p-0.5 rounded opacity-0 group-hover:opacity-100 hover:bg-accent text-muted-foreground hover:text-foreground transition-opacity cursor-pointer shrink-0"
                    >
                      <Plus className="size-3.5" />
                    </button>

                    <div className="flex-1 min-w-0">
                      {block.type === "table" ? (
                        <div className="my-2 rounded-lg border border-border overflow-x-auto bg-background">
                          <table className="w-full text-xs sm:text-sm border-collapse">
                            <tbody>
                              {(block.rows || defaultTableRows()).map((row, rIdx) => (
                                <tr
                                  key={rIdx}
                                  className={rIdx === 0 ? "bg-muted/50 font-semibold" : "border-t border-border"}
                                >
                                  {row.map((cell, cIdx) => (
                                    <td
                                      key={cIdx}
                                      className={cIdx > 0 ? "border-l border-border p-0" : "p-0"}
                                    >
                                      <input
                                        type="text"
                                        value={cell}
                                        onChange={(e) => {
                                          const nextRows = (block.rows || defaultTableRows()).map((r, ri) =>
                                            ri === rIdx
                                              ? r.map((c, ci) => (ci === cIdx ? e.target.value : c))
                                              : r
                                          );
                                          updateBlock(block.id, { rows: nextRows });
                                        }}
                                        className="w-full bg-transparent px-3 py-2 outline-none focus:bg-[#8500ff]/5"
                                      />
                                    </td>
                                  ))}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                          <div className="flex items-center justify-between px-3 py-1.5 border-t border-border bg-muted/20 text-[11px] text-muted-foreground">
                            <div className="flex items-center gap-3">
                              <button
                                type="button"
                                onClick={() => {
                                  const rows = block.rows || defaultTableRows();
                                  const cols = rows[0]?.length || 3;
                                  updateBlock(block.id, {
                                    rows: [...rows, Array.from({ length: cols }, () => "")],
                                  });
                                }}
                                className="hover:text-foreground cursor-pointer"
                              >
                                + Row
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  const rows = block.rows || defaultTableRows();
                                  updateBlock(block.id, {
                                    rows: rows.map((r, i) => [...r, i === 0 ? "Column" : ""]),
                                  });
                                }}
                                className="hover:text-foreground cursor-pointer"
                              >
                                + Column
                              </button>
                            </div>
                            <button
                              type="button"
                              onClick={() => removeBlock(block.id)}
                              className="hover:text-destructive cursor-pointer"
                            >
                              Remove table
                            </button>
                          </div>
                        </div>
                      ) : block.type === "divider" ? (
                        <div className="py-3 flex items-center gap-2">
                          <hr className="flex-1 border-border" />
                          <button
                            type="button"
                            onClick={() => removeBlock(block.id)}
                            className="opacity-0 group-hover:opacity-100 text-[10px] text-muted-foreground hover:text-destructive cursor-pointer"
                          >
                            Remove
                          </button>
                        </div>
                      ) : block.type === "code" ? (
                        <textarea
                          ref={(el) => {
                            blockRefs.current[block.id] = el;
                          }}
                          value={block.content}
                          rows={Math.max(2, block.content.split("\n").length)}
                          onChange={(e) => updateBlock(block.id, { content: e.target.value })}
                          onKeyDown={(e) => {
                            if (e.key === "Backspace" && !block.content) {
                              e.preventDefault();
                              removeBlock(block.id);
                            }
                          }}
                          placeholder="Write code..."
                          className="w-full rounded-lg border border-border bg-muted/50 px-3.5 py-2.5 font-mono text-xs sm:text-sm text-foreground outline-none focus:border-[#8500ff]/50 resize-none"
                        />
                      ) : (
                        <div
                          className={`flex items-start gap-2 ${
                            block.type === "callout"
                              ? "rounded-lg border border-border bg-muted/40 px-3.5 py-2.5"
                              : block.type === "quote"
                              ? "border-l-2 border-[#8500ff] pl-3.5 py-0.5"
                              : ""
                          }`}
                        >
                          {block.type === "todo" && (
                            <button
                              type="button"
                              onClick={() => updateBlock(block.id, { checked: !block.checked })}
                              className="mt-1 text-muted-foreground hover:text-[#8500ff] cursor-pointer shrink-0"
                            >
                              {block.checked ? (
                                <CheckSquare className="size-4 text-[#8500ff]" />
                              ) : (
                                <Square className="size-4" />
                              )}
                            </button>
                          )}
                          {block.type === "bullet" && (
                            <span className="mt-1.5 size-1.5 rounded-full bg-foreground shrink-0" />
                          )}
                          {block.type === "callout" && (
                            <Lightbulb className="mt-0.5 size-4 text-[#8500ff] shrink-0" />
                          )}

                          <input
                            ref={(el) => {
                              blockRefs.current[block.id] = el;
                            }}
                            type="text"
                            value={block.content}
                            onChange={(e) => {
                              const val = e.target.value;
                              updateBlock(block.id, { content: val });
                              if (val.startsWith("/")) {
                                setSlashBlockId(block.id);
                                setSlashQuery(val.slice(1));
                              } else if (isSlashOpen) {
                                setSlashBlockId(null);
                                setSlashQuery("");
                              }
                            }}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                if (isSlashOpen && filteredSlash[0]) {
                                  applySlashType(block.id, filteredSlash[0].type);
                                } else {
                                  insertBlockAfter(
                                    block.id,
                                    block.type === "todo" || block.type === "bullet" ? block.type : "paragraph"
                                  );
                                }
                              } else if (e.key === "Backspace" && !block.content) {
                                e.preventDefault();
                                setSlashBlockId(null);
                                removeBlock(block.id);
                              } else if (e.key === "Escape" && isSlashOpen) {
                                setSlashBlockId(null);
                              }
                            }}
                            placeholder={
                              block.type === "h1"
                                ? "Heading 1"
                                : block.type === "h2"
                                ? "Heading 2"
                                : block.type === "h3"
                                ? "Heading 3"
                                : "Type '/' for commands..."
                            }
                            className={`w-full bg-transparent outline-none placeholder:text-muted-foreground/45 ${
                              block.type === "h1"
                                ? "text-2xl font-bold tracking-tight py-1"
                                : block.type === "h2"
                                ? "text-xl font-semibold tracking-tight py-0.5"
                                : block.type === "h3"
                                ? "text-lg font-medium py-0.5"
                                : block.type === "quote"
                                ? "text-sm italic text-muted-foreground"
                                : block.type === "todo" && block.checked
                                ? "text-sm line-through text-muted-foreground"
                                : "text-sm leading-relaxed py-0.5"
                            }`}
                          />
                        </div>
                      )}

                      {isSlashOpen && (
                        <div className="mt-1.5 w-64 rounded-lg border border-border bg-popover p-1.5 shadow-lg z-20">
                          <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                            Basic blocks
                          </div>
                          {filteredSlash.map((item) => {
                            const Icon = item.icon;
                            return (
                              <button
                                key={item.type}
                                type="button"
                                onClick={() => applySlashType(block.id, item.type)}
                                className="w-full flex items-center gap-2.5 px-2 py-1.5 rounded-md text-left hover:bg-accent transition-colors cursor-pointer"
                              >
                                <div className="size-7 rounded border border-border bg-background flex items-center justify-center shrink-0">
                                  <Icon className="size-3.5 text-foreground" />
                                </div>
                                <div className="min-w-0">
                                  <div className="text-xs font-medium text-foreground">
                                    {item.label}
                                  </div>
                                  <div className="text-[11px] text-muted-foreground truncate">
                                    {item.desc}
                                  </div>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => {
                const last = activePage.blocks[activePage.blocks.length - 1];
                if (last) insertBlockAfter(last.id, "paragraph");
              }}
              className="mt-6 inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground cursor-pointer"
            >
              <Plus className="size-3.5" />
              <span>Click to add a block or press Enter</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
