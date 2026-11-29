"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Box, Eye, FolderGit2, GitBranch, GitCommit, RotateCcw, Workflow, ZoomIn, ZoomOut } from "lucide-react";
import { api } from "@/lib/api";
import { BarsSpinner } from "@/components/bars-spinner";
import { DiffViewer, type FileDiff } from "@/components/ui/diff-viewer";
import WorkflowBlueprint, { type CommitNodeFile, type WorkflowGraph } from "@/components/ui/interactive-workflow-blueprint";

interface CommitRecord {
  id?: number;
  sha: string;
  message: string;
  authorUsername?: string;
  author?: string;
  branch?: string;
  parentSha?: string;
  createdAt?: string;
}

interface ProjectedNode {
  commit: CommitRecord;
  lane: string;
  laneColor: string;
  wx: number;
  wy: number;
  wz: number;
  sx: number;
  sy: number;
  depth: number;
  radius: number;
}

const LANE_COLORS = ["#10b981", "#38bdf8", "#a855f7", "#f59e0b", "#ec4899", "#b8ff3c"];

function project3D(
  x: number,
  y: number,
  z: number,
  yaw: number,
  pitch: number,
  zoom: number,
  cx: number,
  cy: number
) {
  const cosY = Math.cos(yaw);
  const sinY = Math.sin(yaw);
  const x1 = x * cosY - z * sinY;
  const z1 = x * sinY + z * cosY;

  const cosP = Math.cos(pitch);
  const sinP = Math.sin(pitch);
  const y2 = y * cosP - z1 * sinP;
  const z2 = y * sinP + z1 * cosP;

  const fov = 720;
  const perspective = fov / Math.max(120, fov + z2);
  return {
    sx: cx + x1 * perspective * zoom,
    sy: cy + y2 * perspective * zoom,
    depth: z2,
    scale: perspective * zoom,
  };
}

export function Commit3DTimelineTab({
  repos,
  onOpenRepo,
}: {
  repos: Array<{ id: string; name: string; description?: string; isPrivate?: boolean }>;
  onOpenRepo: (repo: any) => void;
}) {
  const [selectedRepoName, setSelectedRepoName] = useState<string>(() => repos[0]?.name || "");
  const [commits, setCommits] = useState<CommitRecord[]>([]);
  const [branches, setBranches] = useState<string[]>(["main"]);
  const [loading, setLoading] = useState(false);

  const [yaw, setYaw] = useState(-0.42);
  const [pitch, setPitch] = useState(0.52);
  const [zoom, setZoom] = useState(1);

  const [selectedSha, setSelectedSha] = useState<string | null>(null);
  const [hoveredSha, setHoveredSha] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<"flow" | "3d">("flow");
  const [filesBySha, setFilesBySha] = useState<Record<string, CommitNodeFile[]>>({});
  const [showDiff, setShowDiff] = useState(false);
  const [diffFiles, setDiffFiles] = useState<FileDiff[]>([]);
  const [loadingDiff, setLoadingDiff] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const projectedRef = useRef<ProjectedNode[]>([]);
  const dragRef = useRef<{ active: boolean; lastX: number; lastY: number; moved: boolean }>({
    active: false,
    lastX: 0,
    lastY: 0,
    moved: false,
  });

  useEffect(() => {
    if (!selectedRepoName && repos.length > 0) {
      setSelectedRepoName(repos[0].name);
    }
  }, [repos, selectedRepoName]);

  useEffect(() => {
    if (!selectedRepoName) return;
    let active = true;
    setLoading(true);
    setSelectedSha(null);
    setShowDiff(false);
    setDiffFiles([]);

    Promise.all([
      api.get(`/repos/${encodeURIComponent(selectedRepoName)}/commits`).catch(() => ({ data: [] })),
      api.get(`/repos/${encodeURIComponent(selectedRepoName)}/branches`).catch(() => ({ data: ["main"] })),
    ])
      .then(([commitsRes, branchesRes]) => {
        if (!active) return;
        const list = Array.isArray(commitsRes.data) ? commitsRes.data : [];
        // Normalize commitSha / sha and order chronologically (oldest left -> newest right)
        const normalized: CommitRecord[] = list.map((c: any, idx: number) => ({
          ...c,
          sha: String(c.sha || c.commitSha || c.hash || c.id || idx),
          parentSha: c.parentSha || c.parentCommitSha || undefined,
        }));
        const ordered = [...normalized].reverse();
        setCommits(ordered);
        setFilesBySha({});
        if (ordered.length > 0) {
          setSelectedSha(ordered[ordered.length - 1].sha);
          // Pre-fetch updated files for up to the latest 12 commits for the Flow Blueprint nodes
          const recent = ordered.slice(-12);
          Promise.all(
            recent.map((c) =>
              api
                .get(`/repos/${encodeURIComponent(selectedRepoName)}/commits/${encodeURIComponent(c.sha)}/diff`)
                .then((res) => ({
                  sha: c.sha,
                  files: (res.data?.files || []).map((f: any) => ({
                    filename: f.filename || f.path || "file",
                    status: f.status || "modified",
                    additions: f.additions ?? 0,
                    deletions: f.deletions ?? 0,
                  })) as CommitNodeFile[],
                }))
                .catch(() => ({ sha: c.sha, files: [] as CommitNodeFile[] }))
            )
          ).then((results) => {
            if (!active) return;
            const nextMap: Record<string, CommitNodeFile[]> = {};
            results.forEach((r) => {
              nextMap[r.sha] = r.files;
            });
            setFilesBySha(nextMap);
          });
        }
        const branchList = Array.isArray(branchesRes.data)
          ? branchesRes.data.map((b: any) => (typeof b === "string" ? b : b.name)).filter(Boolean)
          : ["main"];
        setBranches(branchList.length > 0 ? branchList : ["main"]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedRepoName]);

  useEffect(() => {
    if (!showDiff || !selectedSha || !selectedRepoName) return;
    let active = true;
    setLoadingDiff(true);
    api
      .get(`/repos/${encodeURIComponent(selectedRepoName)}/commits/${encodeURIComponent(selectedSha)}/diff`)
      .then((res) => {
        if (!active) return;
        const raw = res.data?.files || [];
        setDiffFiles(
          raw.map((f: any) => ({
            filename: f.filename || f.path || "file",
            status: f.status || "modified",
            additions: f.additions ?? 0,
            deletions: f.deletions ?? 0,
            hunks: Array.isArray(f.hunks) ? f.hunks : [],
          }))
        );
      })
      .catch(() => {
        if (active) setDiffFiles([]);
      })
      .finally(() => {
        if (active) setLoadingDiff(false);
      });
    return () => {
      active = false;
    };
  }, [showDiff, selectedSha, selectedRepoName]);

  const laneList = useMemo(() => {
    const set = new Set<string>(["main", ...branches]);
    commits.forEach((c) => {
      if (c.branch) set.add(c.branch);
    });
    return Array.from(set);
  }, [branches, commits]);

  // Draw 3D plane + commit nodes + parent arcs
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    if (canvas.width !== Math.floor(width * dpr) || canvas.height !== Math.floor(height * dpr)) {
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
    }

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, width, height);

    const cx = width / 2;
    const cy = height / 2 + 10;
    const isDark = document.documentElement.classList.contains("dark");

    // 3D grid plane
    const gridHalfW = Math.max(260, commits.length * 46);
    const gridHalfD = Math.max(140, laneList.length * 55);
    ctx.strokeStyle = isDark ? "rgba(255,255,255,0.06)" : "rgba(15,23,42,0.08)";
    ctx.lineWidth = 1;

    for (let gx = -gridHalfW; gx <= gridHalfW; gx += 70) {
      const p1 = project3D(gx, 32, -gridHalfD, yaw, pitch, zoom, cx, cy);
      const p2 = project3D(gx, 32, gridHalfD, yaw, pitch, zoom, cx, cy);
      ctx.beginPath();
      ctx.moveTo(p1.sx, p1.sy);
      ctx.lineTo(p2.sx, p2.sy);
      ctx.stroke();
    }
    for (let gz = -gridHalfD; gz <= gridHalfD; gz += 70) {
      const p1 = project3D(-gridHalfW, 32, gz, yaw, pitch, zoom, cx, cy);
      const p2 = project3D(gridHalfW, 32, gz, yaw, pitch, zoom, cx, cy);
      ctx.beginPath();
      ctx.moveTo(p1.sx, p1.sy);
      ctx.lineTo(p2.sx, p2.sy);
      ctx.stroke();
    }

    // Branch lane rails
    const laneSpacing = 85;
    const laneOffset = ((laneList.length - 1) * laneSpacing) / 2;
    laneList.forEach((lane, idx) => {
      const wz = idx * laneSpacing - laneOffset;
      const color = LANE_COLORS[idx % LANE_COLORS.length];
      const start = project3D(-gridHalfW + 20, 0, wz, yaw, pitch, zoom, cx, cy);
      const end = project3D(gridHalfW - 20, 0, wz, yaw, pitch, zoom, cx, cy);
      ctx.strokeStyle = color + "44";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(start.sx, start.sy);
      ctx.lineTo(end.sx, end.sy);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = color;
      ctx.font = "600 11px ui-monospace, SFMono-Regular, monospace";
      ctx.fillText(lane, start.sx + 4, start.sy - 8);
    });

    // Build world & projected coordinates for commits
    const stepX = commits.length > 1 ? Math.min(95, (gridHalfW * 1.65) / (commits.length - 1)) : 0;
    const startX = -((commits.length - 1) * stepX) / 2;
    const nodes: ProjectedNode[] = commits.map((c, idx) => {
      const lane = c.branch || "main";
      const laneIdx = Math.max(0, laneList.indexOf(lane));
      const wx = startX + idx * stepX;
      const wz = laneIdx * laneSpacing - laneOffset;
      const isHead = idx === commits.length - 1;
      const wy = isHead ? -16 : idx % 2 === 0 ? -4 : -10;
      const p = project3D(wx, wy, wz, yaw, pitch, zoom, cx, cy);
      return {
        commit: c,
        lane,
        laneColor: LANE_COLORS[laneIdx % LANE_COLORS.length],
        wx,
        wy,
        wz,
        sx: p.sx,
        sy: p.sy,
        depth: p.depth,
        radius: Math.max(5, Math.min(13, 8 * p.scale)),
      };
    });

    projectedRef.current = nodes;

    // Draw parent -> child 3D edges
    const bySha = new Map(nodes.map((n) => [n.commit.sha, n]));
    nodes.forEach((node, idx) => {
      const parent = node.commit.parentSha ? bySha.get(node.commit.parentSha) : idx > 0 ? nodes[idx - 1] : undefined;
      if (!parent) return;

      const midX = (parent.wx + node.wx) / 2;
      const midY = Math.min(parent.wy, node.wy) - 24;
      const midZ = (parent.wz + node.wz) / 2;
      const ctrl = project3D(midX, midY, midZ, yaw, pitch, zoom, cx, cy);

      const grad = ctx.createLinearGradient(parent.sx, parent.sy, node.sx, node.sy);
      grad.addColorStop(0, parent.laneColor + "bb");
      grad.addColorStop(1, node.laneColor);
      ctx.strokeStyle = grad;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(parent.sx, parent.sy);
      ctx.quadraticCurveTo(ctrl.sx, ctrl.sy, node.sx, node.sy);
      ctx.stroke();
    });

    // Painter's algorithm sort (far -> near)
    const sorted = [...nodes].sort((a, b) => b.depth - a.depth);
    sorted.forEach((node) => {
      const isSelected = node.commit.sha === selectedSha;
      const isHovered = node.commit.sha === hoveredSha;

      // Drop shadow onto the 3D plane
      const floor = project3D(node.wx, 32, node.wz, yaw, pitch, zoom, cx, cy);
      ctx.strokeStyle = node.laneColor + "33";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(node.sx, node.sy);
      ctx.lineTo(floor.sx, floor.sy);
      ctx.stroke();

      if (isSelected || isHovered) {
        ctx.beginPath();
        ctx.arc(node.sx, node.sy, node.radius + 7, 0, Math.PI * 2);
        ctx.fillStyle = node.laneColor + "35";
        ctx.fill();
      }

      ctx.beginPath();
      ctx.arc(node.sx, node.sy, node.radius, 0, Math.PI * 2);
      ctx.fillStyle = node.laneColor;
      ctx.fill();
      ctx.lineWidth = isSelected ? 2.5 : 1.5;
      ctx.strokeStyle = isSelected ? "#ffffff" : isDark ? "#0a0a0a" : "#ffffff";
      ctx.stroke();

      if (isSelected || isHovered || commits.length <= 10) {
        ctx.fillStyle = isDark ? "#e5e5e5" : "#171717";
        ctx.font = "500 10.5px ui-monospace, SFMono-Regular, monospace";
        const label = node.commit.sha.slice(0, 7);
        ctx.fillText(label, node.sx - 20, node.sy - node.radius - 7);
      }
    });

    ctx.restore();
  }, [commits, laneList, yaw, pitch, zoom, selectedSha, hoveredSha]);

  const findHitNode = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    let best: ProjectedNode | null = null;
    let bestDist = Infinity;
    for (const node of projectedRef.current) {
      const d = Math.hypot(node.sx - x, node.sy - y);
      if (d <= node.radius + 10 && d < bestDist) {
        best = node;
        bestDist = d;
      }
    }
    return best;
  };

  const selectedCommit = commits.find((c) => c.sha === selectedSha) || null;
  const selectedRepoObj = repos.find((r) => r.name === selectedRepoName) || null;

  const flowGraph: WorkflowGraph = useMemo(() => {
    const laneIndexMap = new Map(laneList.map((lane, i) => [lane, i]));
    const nodes = commits.map((c, idx) => {
      const lane = c.branch || "main";
      const laneIdx = laneIndexMap.get(lane) ?? 0;
      const isRoot = idx === 0;
      const isHead = idx === commits.length - 1;
      const kind = isHead ? "delivery" : isRoot ? "trigger" : c.parentSha && idx > 1 ? "review" : "agent";
      return {
        id: c.sha,
        type: "blueprint" as const,
        position: { x: 24 + idx * 280, y: 40 + (laneIdx % 3) * 185 + (idx % 2 === 1 && laneIdx === 0 ? 70 : 0) },
        data: {
          label: c.message || c.sha.slice(0, 7),
          detail: `${c.sha.slice(0, 7)} · @${c.authorUsername || c.author || "dev"}`,
          kind,
          tool: lane,
          files: filesBySha[c.sha] || [],
        },
      };
    });

    const shaSet = new Set(commits.map((c) => c.sha));
    const edges = commits
      .map((c, idx) => {
        const source = c.parentSha && shaSet.has(c.parentSha) ? c.parentSha : idx > 0 ? commits[idx - 1].sha : null;
        if (!source) return null;
        return {
          id: `${source}->${c.sha}`,
          source,
          target: c.sha,
          type: "blueprint",
        };
      })
      .filter(Boolean) as WorkflowGraph["edges"];

    return { nodes, edges };
  }, [commits, laneList, filesBySha]);

  return (
    <div className="space-y-5 w-full max-w-none">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/50 pb-5">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Box className="size-5 text-accent-pro" />
            <span>3D Commit Timeline</span>
          </h1>
          <p className="text-xs text-foreground/50 font-mono mt-1">
            Interactive 3D branch plane &amp; commit graph — drag to orbit, scroll to zoom, click any node to inspect
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="inline-flex items-center rounded-md border border-border/60 bg-background p-0.5 text-xs font-mono">
            <button
              type="button"
              onClick={() => setViewMode("flow")}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded transition-colors ${
                viewMode === "flow" ? "bg-foreground/15 text-foreground font-medium" : "text-foreground/60 hover:text-foreground"
              }`}
            >
              <Workflow className="size-3.5" />
              <span>Flow Blueprint</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("3d")}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded transition-colors ${
                viewMode === "3d" ? "bg-foreground/15 text-foreground font-medium" : "text-foreground/60 hover:text-foreground"
              }`}
            >
              <Box className="size-3.5" />
              <span>3D Plane</span>
            </button>
          </div>
          <FolderGit2 className="size-4 text-foreground/50" />
          <select
            value={selectedRepoName}
            onChange={(e) => setSelectedRepoName(e.target.value)}
            aria-label="Select repository"
            className="px-3 py-1.5 rounded-md border border-border/60 bg-background text-xs font-mono text-foreground outline-none"
          >
            {repos.length === 0 ? (
              <option value="">No repositories</option>
            ) : (
              repos.map((r) => (
                <option key={r.id || r.name} value={r.name}>
                  {r.name}
                </option>
              ))
            )}
          </select>
          {selectedRepoObj && (
            <button
              type="button"
              onClick={() => onOpenRepo(selectedRepoObj)}
              className="px-3 py-1.5 rounded-md bg-accent-pro text-white text-xs font-medium hover:opacity-90"
            >
              Open Repo
            </button>
          )}
        </div>
      </div>

      {repos.length === 0 ? (
        <div className="p-10 rounded-xl border border-border/50 bg-foreground/5 text-center space-y-2">
          <p className="text-sm font-medium text-foreground">No repositories available</p>
          <p className="text-xs text-foreground/50 font-mono">
            Create or import a repository first to explore its 3D commit timeline.
          </p>
        </div>
      ) : loading ? (
        <div className="h-[420px] rounded-xl border border-border/50 bg-foreground/5 flex items-center justify-center gap-2 text-xs font-mono text-foreground/60">
          <BarsSpinner size={18} />
          <span>Projecting {selectedRepoName} commits into 3D plane...</span>
        </div>
      ) : commits.length === 0 ? (
        <div className="p-10 rounded-xl border border-border/50 bg-foreground/5 text-center space-y-2">
          <p className="text-sm font-medium text-foreground">No commits yet in {selectedRepoName}</p>
          <p className="text-xs text-foreground/50 font-mono">
            Push or create a file commit in this repository to render its 3D timeline.
          </p>
        </div>
      ) : (
        <>
          {viewMode === "flow" ? (
            <WorkflowBlueprint
              key={selectedRepoName}
              title={`${selectedRepoName} — Commit Flow`}
              subtitle="Brutal minimalist commit graph with updated files"
              initialGraph={flowGraph}
              onSelectNode={(sha) => {
                setSelectedSha(sha);
                setShowDiff(true);
              }}
            />
          ) : (
          <div className="relative rounded-xl border border-border/60 bg-gradient-to-b from-foreground/[0.03] to-background overflow-hidden">
            <div className="absolute top-3 left-3 z-10 flex items-center gap-2 text-[11px] font-mono text-foreground/60 bg-background/80 backdrop-blur px-2.5 py-1 rounded-md border border-border/40">
              <span>{commits.length} commits</span>
              <span>·</span>
              <span>{laneList.length} branch lane(s)</span>
            </div>

            <div className="absolute top-3 right-3 z-10 flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(2.2, z + 0.2))}
                title="Zoom in"
                className="p-1.5 rounded-md border border-border/50 bg-background/80 hover:bg-foreground/10 text-foreground/75"
              >
                <ZoomIn className="size-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.5, z - 0.2))}
                title="Zoom out"
                className="p-1.5 rounded-md border border-border/50 bg-background/80 hover:bg-foreground/10 text-foreground/75"
              >
                <ZoomOut className="size-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setYaw(0);
                  setPitch(1.35);
                  setZoom(1);
                }}
                className="px-2 py-1 rounded-md border border-border/50 bg-background/80 hover:bg-foreground/10 text-[11px] font-mono text-foreground/75"
              >
                Top-Down
              </button>
              <button
                type="button"
                onClick={() => {
                  setYaw(-0.42);
                  setPitch(0.52);
                  setZoom(1);
                }}
                title="Reset 3D camera"
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-border/50 bg-background/80 hover:bg-foreground/10 text-[11px] font-mono text-foreground/75"
              >
                <RotateCcw className="size-3" />
                Reset
              </button>
            </div>

            <canvas
              ref={canvasRef}
              onPointerDown={(e) => {
                dragRef.current = { active: true, lastX: e.clientX, lastY: e.clientY, moved: false };
              }}
              onPointerMove={(e) => {
                if (dragRef.current.active) {
                  const dx = e.clientX - dragRef.current.lastX;
                  const dy = e.clientY - dragRef.current.lastY;
                  if (Math.abs(dx) > 2 || Math.abs(dy) > 2) dragRef.current.moved = true;
                  dragRef.current.lastX = e.clientX;
                  dragRef.current.lastY = e.clientY;
                  setYaw((y) => y + dx * 0.008);
                  setPitch((p) => Math.max(0.1, Math.min(1.45, p + dy * 0.008)));
                } else {
                  const hit = findHitNode(e.clientX, e.clientY);
                  setHoveredSha(hit?.commit.sha || null);
                }
              }}
              onPointerUp={(e) => {
                if (!dragRef.current.moved) {
                  const hit = findHitNode(e.clientX, e.clientY);
                  if (hit) {
                    setSelectedSha(hit.commit.sha);
                    setShowDiff(false);
                  }
                }
                dragRef.current.active = false;
              }}
              onPointerLeave={() => {
                dragRef.current.active = false;
                setHoveredSha(null);
              }}
              onWheel={(e) => {
                e.preventDefault();
                setZoom((z) => Math.max(0.5, Math.min(2.2, z - e.deltaY * 0.001)));
              }}
              className="w-full h-[56vh] min-h-[380px] cursor-grab active:cursor-grabbing block"
            />
          </div>
          )}

          {selectedCommit && (
            <div className="p-5 rounded-xl border border-border/50 bg-foreground/5 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <GitCommit className="size-4 text-emerald-400 shrink-0" />
                  <span className="font-mono text-xs px-2 py-0.5 rounded bg-foreground/10 text-foreground">
                    {(selectedCommit.sha || "").slice(0, 10)}
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono text-xs px-2 py-0.5 rounded border border-border/50 text-foreground/70">
                    <GitBranch className="size-3" />
                    {selectedCommit.branch || "main"}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowDiff((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-border/60 bg-background hover:bg-foreground/10 text-xs font-medium text-foreground shrink-0"
                >
                  <Eye className="size-3.5" />
                  <span>{showDiff ? "Hide Diff" : "Inspect Diff"}</span>
                </button>
              </div>
              <p className="text-sm font-semibold text-foreground">{selectedCommit.message}</p>
              <p className="text-xs font-mono text-foreground/50">
                Author: @{selectedCommit.authorUsername || selectedCommit.author || "developer"}
                {selectedCommit.parentSha ? ` · Parent: ${selectedCommit.parentSha.slice(0, 7)}` : ""}
              </p>

              {showDiff && (
                <div className="pt-3 border-t border-border/40">
                  {loadingDiff ? (
                    <div className="flex items-center gap-2 py-3 text-xs font-mono text-foreground/60">
                      <BarsSpinner size={14} />
                      <span>Loading commit diff...</span>
                    </div>
                  ) : diffFiles.length > 0 ? (
                    <DiffViewer files={diffFiles} />
                  ) : (
                    <p className="text-xs font-mono text-foreground/50">No file diff available for this commit.</p>
                  )}
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
