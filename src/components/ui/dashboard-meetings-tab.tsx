import React, { useEffect, useState } from "react";
import { Calendar, Check, Clock, Copy, ExternalLink, Plus, Trash2, Users, Video } from "lucide-react";
import { meetingApi, type MeetingRoomItem } from "@/lib/api";
import { MeetingRoom } from "@/components/ui/meeting-room";
import { DitherButton } from "@/components/dithercn/dither-button";

interface DashboardMeetingsTabProps {
  currentUsername: string;
  repos: Array<{ id?: number; name: string; ownerUsername?: string }>;
}

function formatDuration(seconds: number): string {
  if (!seconds || seconds <= 0) return "< 1m";
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return mins > 0 ? `${mins}m ${secs}s` : `${secs}s`;
}

export function DashboardMeetingsTab({ currentUsername, repos }: DashboardMeetingsTabProps) {
  const [meetings, setMeetings] = useState<MeetingRoomItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeRoom, setActiveRoom] = useState<MeetingRoomItem | null>(null);

  const [newTitle, setNewTitle] = useState("");
  const [selectedRepo, setSelectedRepo] = useState("");
  const [waitingRoomEnabled, setWaitingRoomEnabled] = useState(true);
  const [joinCode, setJoinCode] = useState("");
  const [creating, setCreating] = useState(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [joinError, setJoinError] = useState<string | null>(null);

  const loadMeetings = async () => {
    setLoading(true);
    try {
      const list = await meetingApi.list();
      setMeetings(list);
    } catch {
      setMeetings([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMeetings();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (creating) return;
    setCreating(true);
    try {
      const repoObj = repos.find((r) => `${r.ownerUsername || currentUsername}/${r.name}` === selectedRepo);
      const created = await meetingApi.create({
        title: newTitle.trim() || "Engineering Sync",
        repositoryId: repoObj?.id ?? null,
        repositoryName: selectedRepo || null,
        waitingRoomEnabled,
      });
      setNewTitle("");
      setMeetings((prev) => [created, ...prev]);
      setActiveRoom(created);
    } finally {
      setCreating(false);
    }
  };

  const handleJoinByCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setJoinError(null);
    const code = joinCode.trim().toLowerCase();
    if (!code) return;
    try {
      const room = await meetingApi.getByCode(code);
      if (room.status === "ENDED") {
        setJoinError("This meeting has already ended.");
        return;
      }
      setActiveRoom(room);
      setJoinCode("");
    } catch {
      setJoinError("Meeting room not found.");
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
          loadMeetings();
        }}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="border-b border-border/40 pb-5">
        <h2 className="text-xl font-semibold tracking-tight text-foreground">
          Video Meetings
        </h2>
        <p className="text-xs text-foreground/55 font-mono mt-1">
          WebRTC rooms with waiting room approval, screen sharing, in-call chat, host controls, and meeting history.
        </p>
      </div>

      {/* Start or Join Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <form
          onSubmit={handleCreate}
          className="rounded-xl border border-border/50 bg-foreground/5 p-5 space-y-3"
        >
          <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <Video className="w-4 h-4 text-emerald-400" />
            <span>Start New Meeting</span>
          </div>
          <input
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="Meeting title (e.g. Sprint Standup)"
            className="w-full rounded-lg border border-border/60 bg-background px-3 py-2 text-xs text-foreground"
          />
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={selectedRepo}
              onChange={(e) => setSelectedRepo(e.target.value)}
              className="flex-1 min-w-[180px] rounded-lg border border-border/60 bg-background px-3 py-2 text-xs text-foreground"
            >
              <option value="">No repository linked</option>
              {repos.map((r) => {
                const full = `${r.ownerUsername || currentUsername}/${r.name}`;
                return (
                  <option key={full} value={full}>
                    {full}
                  </option>
                );
              })}
            </select>
            <label className="inline-flex items-center gap-2 text-xs text-foreground/70 cursor-pointer">
              <input
                type="checkbox"
                checked={waitingRoomEnabled}
                onChange={(e) => setWaitingRoomEnabled(e.target.checked)}
                className="rounded border-border"
              />
              Waiting room
            </label>
          </div>
          <DitherButton type="submit" color="green" size="sm" loading={creating}>
            <Plus className="w-3.5 h-3.5 mr-1" /> Start Meeting
          </DitherButton>
        </form>

        <form
          onSubmit={handleJoinByCode}
          className="rounded-xl border border-border/50 bg-foreground/5 p-5 space-y-3 flex flex-col justify-between"
        >
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <Users className="w-4 h-4 text-sky-400" />
              <span>Join with Room Code</span>
            </div>
            <input
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value)}
              placeholder="Enter room code (e.g. mgt-a1b2c3)"
              className="w-full rounded-lg border border-border/60 bg-background px-3 py-2 text-xs font-mono text-foreground"
            />
            {joinError && <p className="text-xs text-red-400">{joinError}</p>}
          </div>
          <div>
            <button
              type="submit"
              className="rounded-lg border border-border/60 bg-foreground/10 px-4 py-2 text-xs font-medium text-foreground hover:bg-foreground/15"
            >
              Join Room
            </button>
          </div>
        </form>
      </div>

      {/* Meeting History */}
      <div className="space-y-3">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-foreground/60 font-mono">
          Active &amp; Past Meetings
        </h3>
        {loading ? (
          <div className="p-8 text-center text-xs text-foreground/50 font-mono">Loading meetings...</div>
        ) : meetings.length === 0 ? (
          <div className="rounded-xl border border-border/50 bg-foreground/5 p-8 text-center text-xs text-foreground/50 font-mono">
            No meetings yet. Start a meeting above to collaborate with your team.
          </div>
        ) : (
          <div className="space-y-2.5">
            {meetings.map((m) => (
              <div
                key={m.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-border/50 bg-foreground/5 p-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-sm text-foreground">{m.title}</span>
                    <span className="rounded bg-foreground/10 px-2 py-0.5 text-[11px] font-mono text-foreground/70">
                      {m.roomCode}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-mono ${
                        m.status === "ACTIVE"
                          ? "bg-emerald-500/20 text-emerald-300"
                          : "bg-zinc-800 text-zinc-400"
                      }`}
                    >
                      {m.status}
                    </span>
                    {m.repositoryName && (
                      <span className="text-[11px] font-mono text-emerald-400/80">
                        {m.repositoryName}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-foreground/50 font-mono">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      {new Date(m.startedAt).toLocaleString()}
                    </span>
                    {m.status === "ENDED" && (
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {formatDuration(m.durationSeconds)}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1">
                      <Users className="w-3 h-3" />
                      {m.participants.length} participant{m.participants.length === 1 ? "" : "s"} (
                      {m.participants.join(", ")})
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {m.status === "ACTIVE" && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(`${window.location.origin}/#meeting/${m.roomCode}`);
                          setCopiedCode(m.roomCode);
                          window.setTimeout(() => setCopiedCode(null), 1800);
                        }}
                        className="inline-flex items-center gap-1 rounded-md border border-border/50 px-2.5 py-1.5 text-xs text-foreground/75 hover:bg-foreground/10"
                      >
                        {copiedCode === m.roomCode ? (
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        Invite
                      </button>
                      <DitherButton size="sm" color="green" onClick={() => setActiveRoom(m)}>
                        <ExternalLink className="w-3.5 h-3.5 mr-1" /> Join
                      </DitherButton>
                    </>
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
    </div>
  );
}
