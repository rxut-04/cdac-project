import { useEffect, useState } from "react";
import { PenTool, Plus, ExternalLink } from "lucide-react";
import { whiteboardApi, type WhiteboardItem } from "@/lib/api";
import { WhiteboardCanvas } from "@/components/ui/whiteboard-canvas";
import { DitherButton } from "@/components/dithercn/dither-button";

interface PrWhiteboardPanelProps {
  repositoryId?: number | null;
  pullRequestId: number;
  prNumber: number;
  currentUsername?: string;
  canEdit?: boolean;
}

export function PrWhiteboardPanel({
  repositoryId,
  pullRequestId,
  prNumber,
  currentUsername,
  canEdit = true,
}: PrWhiteboardPanelProps) {
  const [boards, setBoards] = useState<WhiteboardItem[]>([]);
  const [activeBoard, setActiveBoard] = useState<WhiteboardItem | null>(null);
  const [creating, setCreating] = useState(false);

  const load = async () => {
    try {
      const list = await whiteboardApi.listForPr(pullRequestId);
      setBoards(list);
    } catch {
      setBoards([]);
    }
  };

  useEffect(() => {
    setActiveBoard(null);
    load();
  }, [pullRequestId]);

  const handleCreate = async () => {
    if (creating) return;
    setCreating(true);
    try {
      const created = await whiteboardApi.create({
        title: `PR #${prNumber} Architecture`,
        ...(repositoryId ? { repositoryId } : {}),
        pullRequestId,
      });
      setBoards((prev) => [created, ...prev]);
      setActiveBoard(created);
    } finally {
      setCreating(false);
    }
  };

  const handleOpen = async (id: number) => {
    const full = await whiteboardApi.getById(id);
    setActiveBoard(full);
  };

  return (
    <div className="rounded-xl border border-border/50 bg-foreground/5 p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-semibold text-foreground font-mono">
          <PenTool className="size-4 text-emerald-400" />
          <span>PR Whiteboards ({boards.length})</span>
        </div>
        {canEdit && (
          <DitherButton size="sm" color="green" onClick={handleCreate} loading={creating}>
            <Plus className="w-3.5 h-3.5 mr-1" /> Attach Whiteboard
          </DitherButton>
        )}
      </div>

      {activeBoard ? (
        <WhiteboardCanvas
          whiteboard={activeBoard}
          currentUsername={currentUsername}
          readOnly={!canEdit}
          onUpdated={(updated) => {
            setActiveBoard(updated);
            setBoards((prev) => prev.map((b) => (b.id === updated.id ? updated : b)));
          }}
          onClose={() => {
            setActiveBoard(null);
            load();
          }}
        />
      ) : boards.length === 0 ? (
        <p className="text-xs text-foreground/50 font-mono">
          No whiteboards attached to PR #{prNumber}. Attach one to sketch architecture or review flows.
        </p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {boards.map((b) => (
            <button
              key={b.id}
              type="button"
              onClick={() => handleOpen(b.id)}
              className="flex items-center justify-between rounded-lg border border-border/50 bg-background/60 px-3.5 py-2.5 text-left hover:border-emerald-500/50 transition-colors"
            >
              <div>
                <div className="text-xs font-semibold text-foreground">{b.title}</div>
                <div className="text-[11px] text-foreground/45 font-mono">
                  Updated {new Date(b.updatedAt).toLocaleDateString()}
                </div>
              </div>
              <ExternalLink className="w-3.5 h-3.5 text-foreground/50" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
