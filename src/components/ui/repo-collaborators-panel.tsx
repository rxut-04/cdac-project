import React, { useEffect, useState } from "react";
import { Shield, Trash2, UserPlus, Users } from "lucide-react";
import {
  collaborateApi,
  type CollaboratorItem,
  type CollaboratorRole,
} from "@/lib/api";
import { DitherButton } from "@/components/dithercn/dither-button";

interface RepoCollaboratorsPanelProps {
  ownerUsername: string;
  repoName: string;
  onChanged?: () => void;
}

export function RepoCollaboratorsPanel({
  ownerUsername,
  repoName,
  onChanged,
}: RepoCollaboratorsPanelProps) {
  const [collaborators, setCollaborators] = useState<CollaboratorItem[]>([]);
  const [myRole, setMyRole] = useState<string>("NONE");
  const [loading, setLoading] = useState(true);
  const [identifier, setIdentifier] = useState("");
  const [role, setRole] = useState<CollaboratorRole>("WRITE");
  const [inviting, setInviting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = async () => {
    if (!ownerUsername || !repoName) return;
    setLoading(true);
    try {
      const res = await collaborateApi.listForRepo(ownerUsername, repoName);
      setCollaborators(res.collaborators || []);
      setMyRole(res.myRole || "NONE");
    } catch {
      setCollaborators([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [ownerUsername, repoName]);

  const canManage = myRole === "OWNER" || myRole === "ADMIN";

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier.trim() || inviting) return;
    setInviting(true);
    setError(null);
    setNotice(null);
    try {
      const created = await collaborateApi.invite(ownerUsername, repoName, identifier.trim(), role);
      setIdentifier("");
      setNotice(`Invitation sent to @${created.username} (${created.role})`);
      await load();
      onChanged?.();
    } catch (err: any) {
      setError(err?.response?.data?.error || "Failed to send invitation");
    } finally {
      setInviting(false);
    }
  };

  const handleRoleChange = async (collabId: number, nextRole: CollaboratorRole) => {
    setError(null);
    try {
      const updated = await collaborateApi.updateRole(ownerUsername, repoName, collabId, nextRole);
      setCollaborators((prev) => prev.map((c) => (c.id === collabId ? updated : c)));
      onChanged?.();
    } catch (err: any) {
      setError(err?.response?.data?.error || "Failed to update role");
    }
  };

  const handleRemove = async (c: CollaboratorItem) => {
    if (!window.confirm(`Remove @${c.username} from ${ownerUsername}/${repoName}?`)) return;
    setError(null);
    try {
      await collaborateApi.remove(ownerUsername, repoName, c.id);
      setCollaborators((prev) => prev.filter((x) => x.id !== c.id));
      onChanged?.();
    } catch (err: any) {
      setError(err?.response?.data?.error || "Failed to remove collaborator");
    }
  };

  return (
    <div className="rounded-xl border border-border/50 bg-foreground/5 p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Users className="size-4 text-emerald-400" />
          <h4 className="text-sm font-semibold text-foreground font-mono">
            Collaborators · {ownerUsername}/{repoName}
          </h4>
        </div>
        <span className="text-[11px] font-mono text-foreground/55">
          Your role: <strong className="text-emerald-400">{myRole}</strong>
        </span>
      </div>

      {canManage && (
        <form onSubmit={handleInvite} className="flex flex-wrap items-center gap-2">
          <input
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            placeholder="Invite by username or email..."
            className="flex-1 min-w-[200px] rounded-lg border border-border/60 bg-background px-3 py-2 text-xs text-foreground placeholder:text-foreground/40 focus:outline-none focus:ring-1 focus:ring-emerald-500"
          />
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as CollaboratorRole)}
            className="rounded-lg border border-border/60 bg-background px-2.5 py-2 text-xs font-mono text-foreground"
          >
            <option value="READ">READ (Clone &amp; PRs)</option>
            <option value="WRITE">WRITE (Push &amp; Merge)</option>
            <option value="ADMIN">ADMIN (Manage Team)</option>
          </select>
          <DitherButton type="submit" size="sm" color="green" loading={inviting}>
            <UserPlus className="w-3.5 h-3.5 mr-1" /> Invite
          </DitherButton>
        </form>
      )}

      {error && <p className="text-xs text-red-400 font-mono">{error}</p>}
      {notice && <p className="text-xs text-emerald-400 font-mono">{notice}</p>}

      {loading ? (
        <p className="text-xs text-foreground/50 font-mono">Loading collaborators...</p>
      ) : collaborators.length === 0 ? (
        <p className="text-xs text-foreground/50 font-mono">
          No collaborators added yet. Invite teammates above to share this repository.
        </p>
      ) : (
        <div className="space-y-2">
          {collaborators.map((c) => (
            <div
              key={c.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border/40 bg-background/60 px-3.5 py-2.5"
            >
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-foreground">@{c.username}</span>
                  <span className="text-[11px] text-foreground/45 font-mono">{c.email}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-mono ${
                      c.status === "ACCEPTED"
                        ? "bg-emerald-500/20 text-emerald-300"
                        : c.status === "PENDING"
                          ? "bg-amber-500/20 text-amber-300"
                          : "bg-zinc-800 text-zinc-400"
                    }`}
                  >
                    {c.status}
                  </span>
                </div>
                <div className="text-[11px] text-foreground/45 font-mono flex items-center gap-1">
                  <Shield className="w-3 h-3" /> Invited by @{c.invitedByUsername}
                </div>
              </div>

              <div className="flex items-center gap-2">
                {canManage ? (
                  <>
                    <select
                      value={c.role}
                      onChange={(e) => handleRoleChange(c.id, e.target.value as CollaboratorRole)}
                      className="rounded-md border border-border/60 bg-background px-2 py-1 text-[11px] font-mono text-foreground"
                    >
                      <option value="READ">READ</option>
                      <option value="WRITE">WRITE</option>
                      <option value="ADMIN">ADMIN</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => handleRemove(c)}
                      title="Remove collaborator"
                      className="rounded-md border border-red-900/40 p-1.5 text-red-400/80 hover:text-red-300 hover:bg-red-950/40"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </>
                ) : (
                  <span className="rounded bg-foreground/10 px-2 py-0.5 text-[11px] font-mono text-foreground/70">
                    {c.role}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
