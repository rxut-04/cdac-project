import { useEffect, useState } from "react";
import { authApi, meetingApi, type MeetingRoomItem } from "@/lib/api";
import { MeetingRoom } from "@/components/ui/meeting-room";
import { BarsSpinner } from "@/components/bars-spinner";

export function SharedMeetingView({
  roomCode,
  onBackHome,
}: {
  roomCode: string;
  onBackHome: () => void;
}) {
  const [room, setRoom] = useState<MeetingRoomItem | null>(null);
  const [error, setError] = useState<string | null>(null);
  const storedUser = authApi.getStoredUser();
  const [guestName, setGuestName] = useState(storedUser?.username || "");
  const [readyName, setReadyName] = useState(Boolean(storedUser?.username));

  useEffect(() => {
    setRoom(null);
    setError(null);
    meetingApi
      .getByCode(roomCode)
      .then((r) => {
        if (r.status === "ENDED") setError("This meeting has ended.");
        else setRoom(r);
      })
      .catch(() => setError("Meeting room not found."));
  }, [roomCode]);

  return (
    <div className="min-h-screen bg-[#070709] text-zinc-100 p-4 sm:p-8">
      <div className="max-w-6xl mx-auto space-y-4">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={onBackHome}
            className="text-xs font-mono text-zinc-400 hover:text-white"
          >
            ← mygit Home
          </button>
          <span className="text-xs font-mono text-zinc-500">Meeting · {roomCode}</span>
        </div>

        {error ? (
          <div className="rounded-xl border border-red-900/50 bg-red-950/20 p-8 text-center text-sm text-red-300">
            {error}
          </div>
        ) : !room ? (
          <div className="flex flex-col items-center justify-center py-24 gap-3">
            <BarsSpinner size={24} />
            <span className="text-xs font-mono text-zinc-500">Connecting to meeting room...</span>
          </div>
        ) : !readyName ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (guestName.trim()) setReadyName(true);
            }}
            className="mx-auto max-w-md rounded-2xl border border-zinc-800 bg-zinc-950 p-6 space-y-4"
          >
            <h2 className="text-base font-semibold">Join "{room.title}"</h2>
            <input
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
              placeholder="Enter your display name..."
              className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-zinc-100"
            />
            <button
              type="submit"
              className="w-full rounded-lg bg-emerald-600 py-2 text-sm font-medium text-white hover:bg-emerald-500"
            >
              Join Meeting
            </button>
          </form>
        ) : (
          <MeetingRoom
            room={room}
            currentUsername={guestName.trim() || "Guest"}
            onLeave={onBackHome}
            onRoomUpdated={setRoom}
          />
        )}
      </div>
    </div>
  );
}
