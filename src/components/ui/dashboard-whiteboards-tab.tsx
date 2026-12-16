import React, { useEffect, useState } from "react";
import { Copy, ExternalLink, PenTool, Plus, Star, Trash2 } from "lucide-react";
import { whiteboardApi, type WhiteboardItem } from "@/lib/api";
import { WhiteboardCanvas } from "@/components/ui/whiteboard-canvas";
import { DitherButton } from "@/components/dithercn/dither-button";

interface DashboardWhiteboardsTabProps {
  currentUsername: string;
}

export function DashboardWhiteboardsTab({ currentUsername }: DashboardWhiteboardsTabProps) {
  const [items, setItems] = useState<WhiteboardItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<WhiteboardItem | null>(null);
  const [newTitle, setNewTitle] = useState("");
  const [creating, setCreating] = useState(false);

  const loadList = async () => {
    setLoading(true);
    try {
      const list = await whiteboardApi.list();
      setItems(list);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadList();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (creating) return;
    setCreating(true);
    try {
      const created = await whiteboardApi.create({
        title: newTitle.trim() || "Untitled Whiteboard",
      });
      setNewTitle("");
      setItems((prev) => [created, ...prev]);
      setSelected(created);
    } finally {
      setCreating(false);
    }
  };

  const handleOpen = async (id: number) => {
    const full = await whiteboardApi.getById(id);
    setSelected(full);
  };

  const handleDuplicate = async (id: number) => {
    const copy = await whiteboardApi.duplicate(id);
    setItems((prev) => [copy, ...prev]);
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm("Delete this whiteboard?")) return;
    await whiteboardApi.remove(id);
    setItems((prev) => prev.filter((w) => w.id !== id));
    if (selected?.id === id) setSelected(null);
  };

  const handleToggleFavorite = async (w: WhiteboardItem) => {
    const updated = await whiteboardApi.update(w.id, { favorite: !w.favorite });
    setItems((prev) => prev.map((x) => (x.id === w.id ? updated : x)));
  };

  if (selected) {
    return (
      <div className="space-y-4">
        <WhiteboardCanvas
          whiteboard={selected}
          currentUsername={currentUsername}
          onUpdated={(updated) => {
            setSelected(updated);
            setItems((prev) => prev.map((x) => (x.id === updated.id ? updated : x)));
          }}
          onClose={() => {
            setSelected(null);
            loadList();
          }}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/40 pb-5">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-foreground">
            Whiteboards
          </h2>
          <p className="text-xs text-foreground/55 font-mono mt-1">
            Excalidraw-style collaborative canvases with live cursors, version history, and PNG/SVG/JSON export.
          </p>
        </div>

        <form onSubmit={handleCreate} className="flex items-center gap-2">
          <input
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="New whiteboard title..."
            className="rounded-lg border border-border/60 bg-background px-3 py-1.5 text-xs text-foreground placeholder:text-foreground/40 focus:outline-none focus:ring-1 focus:ring-emerald-500"
          />
          <DitherButton type="submit" color="green" size="sm" loading={creating}>
            <Plus className="w-3.5 h-3.5 mr-1" /> New Board
          </DitherButton>
        </form>
      </div>

      {loading ? (
        <div className="p-12 text-center text-xs text-foreground/50 font-mono">
          Loading whiteboards...
        </div>
      ) : items.length === 0 ? (
        <div className="p-12 text-center rounded-xl border border-border/50 bg-foreground/5 space-y-2">
          <PenTool className="size-8 text-foreground/30 mx-auto" />
          <h3 className="text-sm font-semibold text-foreground">No whiteboards yet</h3>
          <p className="text-xs text-foreground/45 font-mono">
            Create your first whiteboard to sketch architecture, diagrams, or PR flows.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((w) => (
            <div
              key={w.id}
              className="rounded-xl border border-border/50 bg-foreground/5 p-4 flex flex-col justify-between gap-4 hover:border-border transition-colors"
            >
              <div className="space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => handleOpen(w.id)}
                    className="text-left font-semibold text-sm text-foreground hover:text-emerald-400 transition-colors"
                  >
                    {w.title}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleFavorite(w)}
                    className="text-foreground/40 hover:text-amber-400"
                    title="Favorite"
                  >
                    <Star className={`w-4 h-4 ${w.favorite ? "fill-amber-400 text-amber-400" : ""}`} />
                  </button>
                </div>
                {w.repositoryName && (
                  <div className="text-[11px] text-emerald-400/80 font-mono">
                    Repo: {w.repositoryName}
                    {w.pullRequestId ? ` · PR #${w.pullRequestId}` : ""}
                  </div>
                )}
                <div className="text-[11px] text-foreground/45 font-mono">
                  Updated {new Date(w.updatedAt).toLocaleDateString()}
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-border/30">
                <button
                  type="button"
                  onClick={() => handleOpen(w.id)}
                  className="inline-flex items-center gap-1 rounded-md border border-border/50 bg-foreground/5 px-2.5 py-1 text-xs text-foreground hover:bg-foreground/10"
                >
                  <ExternalLink className="w-3 h-3" /> Open
                </button>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleDuplicate(w.id)}
                    title="Duplicate"
                    className="rounded-md border border-border/40 p-1.5 text-foreground/60 hover:text-foreground hover:bg-foreground/10"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(w.id)}
                    title="Delete"
                    className="rounded-md border border-red-900/40 p-1.5 text-red-400/80 hover:text-red-300 hover:bg-red-950/40"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
