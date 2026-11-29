"use client";

import { useCallback, useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
import {
  ReactFlow,
  Handle,
  Position,
  getBezierPath,
  useNodesState,
  useEdgesState,
  useNodesInitialized,
  useReactFlow,
  type Node,
  type Edge,
  type NodeProps,
  type EdgeProps,
  type Connection,
  type ReactFlowInstance,
  type NodeChange,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";

export type WorkflowKind = "trigger" | "agent" | "integration" | "review" | "delivery";

export interface CommitNodeFile {
  filename: string;
  status?: string;
  additions?: number;
  deletions?: number;
}

export interface WorkflowAction extends Record<string, unknown> {
  label: string;
  detail: string;
  kind: WorkflowKind;
  tool?: string;
  logo?: string;
  files?: CommitNodeFile[];
}

export interface WorkflowApp {
  id: string;
  name: string;
  logo?: string;
  actions: WorkflowAction[];
}

export type WorkflowNode = Node<WorkflowAction, "blueprint">;
export interface WorkflowGraph {
  nodes: WorkflowNode[];
  edges: Edge[];
}

export interface WorkflowBlueprintProps {
  initialGraph: WorkflowGraph;
  apps?: WorkflowApp[];
  title?: string;
  subtitle?: string;
  className?: string;
  style?: CSSProperties;
  animated?: boolean;
  readOnly?: boolean;
  onSelectNode?: (nodeId: string) => void;
  onChange?: (graph: WorkflowGraph) => void;
}

const labels: Record<WorkflowKind, string> = {
  trigger: "Root",
  agent: "Commit",
  integration: "Branch",
  review: "Merge",
  delivery: "HEAD",
};

const glyphs: Record<WorkflowKind, string> = {
  trigger: "M13 3 5 13h5l-1 8 9-12h-5z",
  agent: "M12 3v18M6 9l6-6 6 6",
  integration: "M6 3v12M18 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM18 9a9 9 0 0 1-9 9",
  review: "M12 3 4 7v5c0 5 3.4 8.2 8 9 4.6-.8 8-4 8-9V7z M9 12l2 2 4-5",
  delivery: "M5 12h12M13 6l6 6-6 6",
};

function BrandMark({ src, fallback }: { src?: string; fallback: ReactNode }) {
  const [failed, setFailed] = useState(false);
  return src && !failed ? <img src={src} alt="" onError={() => setFailed(true)} /> : fallback;
}

function BlueprintNode({ data, selected }: NodeProps<WorkflowNode>) {
  const files = Array.isArray(data.files) ? data.files : [];
  return (
    <div className="wb-node" data-kind={data.kind} data-selected={selected}>
      <Handle type="target" position={Position.Left} aria-label={`Input for ${data.label}`} />
      <div className="wb-node-head">
        <span className="wb-glyph">
          <BrandMark
            key={data.logo}
            src={data.logo}
            fallback={
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d={glyphs[data.kind]} />
              </svg>
            }
          />
        </span>
        <div>
          <strong>{data.label}</strong>
          <small>{labels[data.kind]}</small>
        </div>
      </div>
      <div className="wb-node-body">
        <p>{data.detail}</p>
        {files.length > 0 && (
          <div className="wb-files">
            {files.slice(0, 3).map((f) => (
              <div key={f.filename} className="wb-file-row">
                <span className="wb-file-name">{f.filename}</span>
                <span className="wb-file-stat">
                  +{f.additions ?? 0}/-{f.deletions ?? 0}
                </span>
              </div>
            ))}
            {files.length > 3 && <div className="wb-file-more">+{files.length - 3} more file(s)</div>}
          </div>
        )}
        {data.tool && <span>{data.tool}</span>}
      </div>
      <Handle type="source" position={Position.Right} aria-label={`Output for ${data.label}`} />
    </div>
  );
}

function BlueprintEdge(props: EdgeProps) {
  const [path] = getBezierPath(props);
  return (
    <>
      <path d={path} className="wb-edge" />
      <path d={path} className="wb-edge-pulse" />
      <circle cx={props.sourceX} cy={props.sourceY} r="3.5" className="wb-port" />
      <circle cx={props.targetX} cy={props.targetY} r="3.5" className="wb-port" />
    </>
  );
}

const nodeTypes = { blueprint: BlueprintNode };
const edgeTypes = { blueprint: BlueprintEdge };

function InitialViewport({ width }: { width: number }) {
  const ready = useNodesInitialized();
  const flow = useReactFlow();
  const previousWidth = useRef(0);
  useEffect(() => {
    if (!ready || !width || previousWidth.current === width) return;
    let nextFrame = 0;
    const frame = requestAnimationFrame(() => {
      nextFrame = requestAnimationFrame(() => {
        previousWidth.current = width;
        if (width < 600) void flow.setViewport({ x: 24, y: 20, zoom: 0.85 });
        else void flow.fitView({ padding: 0.14, maxZoom: 1 });
      });
    });
    return () => {
      cancelAnimationFrame(frame);
      cancelAnimationFrame(nextFrame);
    };
  }, [ready, width, flow]);
  return null;
}

function normalizeGraph(graph: WorkflowGraph): WorkflowGraph {
  const ids = new Set(graph.nodes.map((n) => n.id));
  return {
    nodes: graph.nodes.map((n) => ({
      ...n,
      type: "blueprint",
      ariaLabel: `${n.data.label}. ${labels[n.data.kind]}. ${n.data.detail}`,
      data: { ...n.data },
    })),
    edges: graph.edges
      .filter((e) => ids.has(e.source) && ids.has(e.target))
      .map((e) => ({
        ...e,
        type: "blueprint",
      })),
  };
}

export default function WorkflowBlueprint({
  initialGraph,
  title = "Commit Flow Blueprint",
  subtitle = "Brutal minimalist commit graph",
  className = "",
  style,
  animated = true,
  onSelectNode,
  onChange,
}: WorkflowBlueprintProps) {
  const normalized = normalizeGraph(initialGraph);
  const [nodes, setNodes, handleNodesChange] = useNodesState<WorkflowNode>(normalized.nodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(normalized.edges);
  const [flow, setFlow] = useState<ReactFlowInstance<WorkflowNode> | null>(null);
  const [width, setWidth] = useState(0);
  const [motionPaused, setMotionPaused] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const canvasRef = useRef<HTMLDivElement>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    if (!isFullscreen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsFullscreen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isFullscreen]);

  useEffect(() => {
    const next = normalizeGraph(initialGraph);
    setNodes((prev) => {
      const prevPos = new Map(prev.map((n) => [n.id, n.position]));
      return next.nodes.map((n) => ({
        ...n,
        position: prevPos.get(n.id) ?? n.position,
      }));
    });
    setEdges(next.edges);
  }, [initialGraph, setNodes, setEdges]);

  useEffect(() => {
    const element = canvasRef.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const onNodesChange = useCallback(
    (changes: NodeChange<WorkflowNode>[]) => {
      handleNodesChange(changes);
      const selection = changes.find((c) => c.type === "select" && c.selected);
      if (selection && "id" in selection) {
        onSelectNode?.(selection.id);
      }
    },
    [handleNodesChange, onSelectNode]
  );

  const onConnect = useCallback((_connection: Connection) => {
    // Commit graph is read-only from git history; drag nodes to inspect freely.
  }, []);

  const exportJson = () => {
    const clean = {
      nodes: nodes.map(({ id, position, data }) => ({ id, type: "blueprint", position, data })),
      edges: edges.map(({ id, source, target }) => ({ id, source, target, type: "blueprint" })),
    };
    const url = URL.createObjectURL(new Blob([JSON.stringify(clean, null, 2)], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "commit-flow.json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <section
      className={`wb-root ${isFullscreen ? "wb-fullscreen" : ""} ${className}`}
      style={style}
      aria-label={title}
      data-animated={animated && !motionPaused}
    >
      <style>{styles}</style>
      <header className="wb-header">
        <span className="wb-mark" aria-hidden="true">
          #
        </span>
        <div className="wb-heading">
          <h2>{title}</h2>
          <span>{subtitle}</span>
        </div>
        <div className="wb-header-actions">
          <button type="button" onClick={() => setIsFullscreen((v) => !v)}>
            {isFullscreen ? "Exit Full Screen (Esc)" : "Full Screen"}
          </button>
          <button type="button" onClick={() => void flow?.fitView({ padding: 0.12, maxZoom: 1 })}>
            Fit graph
          </button>
          <button type="button" className="wb-primary" onClick={exportJson}>
            Export JSON <span aria-hidden="true">↗</span>
          </button>
        </div>
      </header>

      <div className="wb-canvas" ref={canvasRef}>
        <ReactFlow<WorkflowNode>
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          onInit={setFlow}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          onNodeClick={(_, node) => onSelectNode?.(node.id)}
          nodesFocusable
          edgesFocusable
          minZoom={0.25}
          maxZoom={1.6}
          zoomOnScroll={false}
          zoomOnDoubleClick={false}
          deleteKeyCode={null}
          snapToGrid
          snapGrid={[12, 12]}
          aria-label={`${title} diagram`}
        >
          <InitialViewport width={width} />
        </ReactFlow>
        {!nodes.length && <p className="wb-empty">No commits available for this repository.</p>}
        <div className="wb-tools" role="group" aria-label="Canvas controls">
          <button type="button" aria-label="Zoom out" onClick={() => void flow?.zoomOut()}>
            −
          </button>
          <button type="button" onClick={() => void flow?.fitView({ padding: 0.14, maxZoom: 1 })}>
            Fit all
          </button>
          <button type="button" aria-label="Zoom in" onClick={() => void flow?.zoomIn()}>
            +
          </button>
          {animated && (
            <button type="button" onClick={() => setMotionPaused((p) => !p)} aria-pressed={motionPaused}>
              {motionPaused ? "Pause off" : "Pause pulse"}
            </button>
          )}
        </div>
      </div>

      <div className="wb-status">
        <span>
          <i aria-hidden="true" /> {nodes.length} commits · {edges.length} parent links
        </span>
        <span>Drag nodes to arrange · Click any commit node to inspect full diff</span>
      </div>
    </section>
  );
}

const styles = String.raw`
.wb-root{--wb-bg:var(--background,#ffffff);--wb-fg:var(--foreground,#09090b);--wb-card:var(--background,#ffffff);--wb-muted:var(--muted-foreground,#71717a);--wb-border:var(--border,#e4e4e7);--wb-primary:var(--foreground,#09090b);--wb-on-primary:var(--background,#ffffff);width:100%;min-width:0;border:1px solid var(--wb-border);border-radius:6px;overflow:hidden;background:var(--wb-bg);color:var(--wb-fg);font-size:13px;line-height:1.45;font-family:inherit;container-type:inline-size;box-sizing:border-box;text-align:left;isolation:isolate}
.dark .wb-root{--wb-bg:#09090b;--wb-fg:#fafafa;--wb-card:#09090b;--wb-muted:#a1a1aa;--wb-border:#27272a;--wb-primary:#fafafa;--wb-on-primary:#09090b}
.wb-root.wb-fullscreen{position:fixed;inset:0;z-index:60;border-radius:0;border:0;display:flex;flex-direction:column}
.wb-root *{box-sizing:border-box}
.wb-root button{font:inherit;color:inherit;cursor:pointer;border:1px solid var(--wb-border);border-radius:4px;background:var(--wb-card);min-height:32px;padding:5px 10px;font-size:12px;font-family:ui-monospace,SFMono-Regular,monospace}
.wb-root button:hover:enabled{background:color-mix(in srgb,var(--wb-fg) 8%,var(--wb-card))}
.wb-root .wb-primary{background:var(--wb-primary);color:var(--wb-on-primary);border-color:var(--wb-primary);font-weight:600}
.wb-root .wb-primary:hover:enabled{opacity:.88;background:var(--wb-primary)}
.wb-header{display:flex;align-items:center;gap:12px;padding:12px 16px;border-bottom:1px solid var(--wb-border);background:var(--wb-card)}
.wb-mark{display:grid;place-items:center;width:28px;height:28px;border-radius:4px;border:1px solid var(--wb-border);background:transparent;color:var(--wb-fg);font:700 14px/1 ui-monospace,monospace}
.wb-heading{flex:1;min-width:0}
.wb-heading h2{font-size:14px;line-height:1.25;font-weight:700;margin:0;letter-spacing:-.01em}
.wb-heading>span{font:10px/1.6 ui-monospace,monospace;letter-spacing:.12em;text-transform:uppercase;color:var(--wb-muted)}
.wb-header-actions{display:flex;gap:8px;flex-wrap:wrap}
.wb-canvas{position:relative;height:56vh;min-height:380px;background-image:radial-gradient(color-mix(in srgb,var(--wb-muted) 28%,transparent) 1px,transparent 1px);background-size:20px 20px}
.wb-root.wb-fullscreen .wb-canvas{flex:1;height:auto;min-height:0}
.wb-root .react-flow{background:transparent;--xy-attribution-background-color:var(--wb-card);--xy-edge-stroke:var(--wb-fg);--xy-connectionline-stroke:var(--wb-fg)}
.wb-root .react-flow__attribution a{color:var(--wb-muted);background:var(--wb-card)}
.wb-root .react-flow__node{background:none;border:none;padding:0}
.wb-node{width:244px;min-height:142px;border:1px solid var(--wb-border);border-radius:4px;background:var(--wb-card);box-shadow:none;color:var(--wb-fg);position:relative;transition:border-color 120ms ease}
.wb-node:hover{border-color:color-mix(in srgb,var(--wb-fg) 45%,var(--wb-border))}
.wb-node[data-selected=true]{border-color:var(--wb-fg);outline:1.5px solid var(--wb-fg);outline-offset:2px}
.wb-node-head{padding:11px 12px 9px;display:flex;gap:9px;align-items:center}
.wb-node-head strong{font-size:12.5px;line-height:1.25;display:block;font-weight:650;overflow-wrap:anywhere}
.wb-node-head small{font:9px/1.5 ui-monospace,monospace;letter-spacing:.12em;text-transform:uppercase;color:var(--wb-muted);display:block;margin-top:2px}
.wb-glyph{display:grid;place-items:center;flex:0 0 28px;height:28px;border:1px solid var(--wb-border);border-radius:4px;background:transparent;color:var(--wb-fg)}
.wb-glyph svg{width:15px;height:15px}
.wb-node-body{padding:9px 12px 11px;border-top:1px solid var(--wb-border)}
.wb-node-body p{font-size:11px;line-height:1.45;color:var(--wb-muted);margin:0 0 8px;overflow-wrap:anywhere;font-family:ui-monospace,SFMono-Regular,monospace}
.wb-files{display:grid;gap:4px;margin-bottom:8px;padding:6px 8px;border-radius:3px;border:1px solid var(--wb-border);background:color-mix(in srgb,var(--wb-fg) 3%,transparent)}
.wb-file-row{display:flex;align-items:center;justify-content:space-between;gap:8px;font:10px/1.4 ui-monospace,monospace}
.wb-file-name{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--wb-fg)}
.wb-file-stat{flex-shrink:0;color:var(--wb-muted)}
.wb-file-more{font:9.5px/1.3 ui-monospace,monospace;color:var(--wb-muted)}
.wb-node-body>span{display:inline-block;border:1px solid var(--wb-border);border-radius:3px;padding:1px 6px;color:var(--wb-fg);font:9.5px/1.4 ui-monospace,monospace;text-transform:uppercase}
.wb-root .react-flow__handle{width:8px;height:8px;min-width:8px;min-height:8px;border:1.5px solid var(--wb-card);background:var(--wb-fg)}
.wb-edge{fill:none;stroke:color-mix(in srgb,var(--wb-fg) 55%,transparent);stroke-width:1.5}
.wb-edge-pulse{fill:none;stroke:var(--wb-fg);stroke-opacity:.5;stroke-width:1.5;stroke-dasharray:3 42;animation:wb-travel 6s linear infinite}
.wb-port{fill:var(--wb-fg)}
@keyframes wb-travel{to{stroke-dashoffset:-192}}
.wb-root[data-animated=false] .wb-edge-pulse{animation:none}
.wb-empty{position:absolute;inset:42% 20px auto;text-align:center;color:var(--wb-muted);pointer-events:none}
.wb-tools{position:absolute;left:14px;bottom:14px;display:flex;gap:4px;padding:4px;border:1px solid var(--wb-border);border-radius:4px;background:var(--wb-card)}
.wb-tools button{border:0;min-width:30px;padding:4px 8px;font-size:11px}
.wb-status{display:flex;justify-content:space-between;gap:12px;border-top:1px solid var(--wb-border);padding:9px 16px;color:var(--wb-muted);font:10px/1.5 ui-monospace,monospace;background:var(--wb-card)}
.wb-status i{display:inline-block;width:6px;height:6px;border-radius:50%;background:var(--wb-fg);margin-right:5px}
@media(prefers-reduced-motion:reduce){.wb-root .wb-edge-pulse{animation:none}}
`;
