import { useEffect, useState } from "react";
import { whiteboardApi, type WhiteboardItem } from "@/lib/api";
import { WhiteboardCanvas } from "@/components/ui/whiteboard-canvas";
import { BarsSpinner } from "@/components/bars-spinner";

export function SharedWhiteboardView({
  shareToken,
  onBackHome,
}: {
  shareToken: string;
  onBackHome: () => void;
}) {
  const [board, setBoard] = useState<WhiteboardItem | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setBoard(null);
    setError(null);
    whiteboardApi
      .getByShareToken(shareToken)
      .then(setBoard)
      .catch(() => setError("This whiteboard link is invalid or sharing has been disabled."));
  }, [shareToken]);

  return (
    <div className="min-h-screen bg-[#070709] text-zinc-100 p-4 sm:p-8">
      <div className="max-w-7xl mx-auto space-y-4">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={onBackHome}
            className="text-xs font-mono text-zinc-400 hover:text-white"
          >
            ← mygit Home
          </button>
          <span className="text-xs font-mono text-zinc-500">Shared Whiteboard</span>
        </div>

        {error ? (
          <div className="rounded-xl border border-red-900/50 bg-red-950/20 p-8 text-center text-sm text-red-300">
            {error}
          </div>
        ) : !board ? (
          <div className="flex flex-col items-center justify-center py-24 gap-3">
            <BarsSpinner size={24} />
            <span className="text-xs font-mono text-zinc-500">Loading shared whiteboard...</span>
          </div>
        ) : (
          <WhiteboardCanvas
            whiteboard={board}
            shareToken={shareToken}
            readOnly={board.sharePermission !== "EDIT"}
            onUpdated={setBoard}
          />
        )}
      </div>
    </div>
  );
}
