import { useEffect, useState } from "react";
import { ExternalLink, Plus, Trash2, Users, Video } from "lucide-react";
import { meetingApi, type MeetingRoomItem } from "@/lib/api";
import { MeetingRoom } from "@/components/ui/meeting-room";
import { DitherButton } from "@/components/dithercn/dither-button";

interface RepoMeetingsPanelProps {
  ownerUsername: string;
  repoName: string;
  currentUsername: string;
  canStart?: boolean;
}

export function RepoMeetingsPanel({
  ownerUsername,
  repoName,
  currentUsername,
  canStart = true,
}: RepoMeetingsPanelProps) {
  const [meetings, setMeetings] = useState<MeetingRoomItem[]>([]);
  const [activeRoom, setActiveRoom] = useState<MeetingRoomItem | null>(null);
  const [creating, setCreating] = useState(false);

  const load = async () => {
    try {
      const list = await meetingApi.listForRepo(ownerUsername, repoName);
      setMeetings(list);
    } catch {
      setMeetings([]);
    }
  };

  useEffect(() => {
    setActiveRoom(null);
    load();
  }, [ownerUsername, repoName]);

  const handleStart = async () => {
    if (creating) return;
    setCreating(true);
    try {
      const created = await meetingApi.create({
        title: `${repoName} Sync`,
        repositoryName: `${ownerUsername}/${repoName}`,
        waitingRoomEnabled: true,
      });
      setMeetings((prev) => [created, ...prev]);
      setActiveRoom(created);
    } finally {
      setCreating(false);
    }
  };

  if (activeRoom) {
    return (
      <MeetingRoom
        room={activeRoom}
        currentUsername={currentUsername}
        onRoomUpdated={(updated) => {
          setActiveRoom(updated);
          setMeetings((prev) => prev.map((m) => (m.roomCode === updated.roomCode ? updated : m)));
        }}
        onLeave={() => {
          setActiveRoom(null);
          load();
        }}
      />
    );
  }

  return (
    <div className="rounded-xl border border-border/50 bg-foreground/5 p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Video className="size-4 text-emerald-400" />
          <h3 className="text-sm font-semibold text-foreground font-mono">
            Repository Video Meetings
          </h3>
        </div>
        {canStart && (
          <DitherButton size="sm" color="green" onClick={handleStart} loading={creating}>
            <Plus className="w-3.5 h-3.5 mr-1" /> Start Repo Call
          </DitherButton>
        )}
      </div>

      {meetings.length === 0 ? (
        <p className="text-xs text-foreground/50 font-mono">
          No meetings recorded for {ownerUsername}/{repoName} yet. Start a repo call to collaborate live.
        </p>
      ) : (
        <div className="space-y-2.5">
          {meetings.map((m) => (
            <div
              key={m.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border/50 bg-background/60 px-4 py-3"
            >
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-foreground">{m.title}</span>
                  <span className="text-[11px] font-mono text-foreground/60">{m.roomCode}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-mono ${
                      m.status === "ACTIVE"
                        ? "bg-emerald-500/20 text-emerald-300"
                        : "bg-zinc-800 text-zinc-400"
                    }`}
                  >
                    {m.status}
                  </span>
                </div>
                <div className="flex items-center gap-3 text-[11px] text-foreground/50 font-mono">
                  <span>{new Date(m.startedAt).toLocaleString()}</span>
                  <span className="inline-flex items-center gap-1">
                    <Users className="w-3 h-3" /> {m.participants.join(", ")}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {m.status === "ACTIVE" && (
                  <DitherButton size="sm" color="green" onClick={() => setActiveRoom(m)}>
                    <ExternalLink className="w-3.5 h-3.5 mr-1" /> Join
                  </DitherButton>
                )}
                <button
                  type="button"
                  title="Delete meeting"
                  onClick={async () => {
                    if (!window.confirm(`Delete meeting "${m.title}"?`)) return;
                    try {
                      await meetingApi.remove(m.roomCode);
                      setMeetings((prev) => prev.filter((x) => x.roomCode !== m.roomCode));
                    } catch {
                      window.alert("Only the host can delete this meeting.");
                    }
                  }}
                  className="inline-flex items-center gap-1 rounded-md border border-red-900/50 bg-red-950/30 px-2.5 py-1.5 text-xs text-red-300 hover:bg-red-900/50"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
