import React, { useEffect, useState } from "react";
import { Check, ExternalLink, FolderGit2, Globe, Lock, LogOut, Mail, Users, X } from "lucide-react";
import {
  collaborateApi,
  type CollaborateOverview,
  type CollaboratorItem,
} from "@/lib/api";
import { RepoCollaboratorsPanel } from "@/components/ui/repo-collaborators-panel";
import { DitherButton } from "@/components/dithercn/dither-button";

interface DashboardCollaborateTabProps {
  currentUsername: string;
  ownedRepos: Array<{ id?: number; name: string; ownerUsername?: string }>;
  onOpenSharedRepo: (repo: {
    id: number;
    name: string;
    ownerUsername: string;
    isPrivate: boolean;
    description?: string;
  }) => void;
}

export function DashboardCollaborateTab({
  currentUsername,
  ownedRepos,
  onOpenSharedRepo,
}: DashboardCollaborateTabProps) {
  const [overview, setOverview] = useState<CollaborateOverview>({
    sharedRepos: [],
    incomingInvites: [],
    outgoingCollaborators: [],
  });
  const [loading, setLoading] = useState(true);
  const [selectedRepoName, setSelectedRepoName] = useState<string>(
    ownedRepos[0]?.name || "",
  );

  const loadOverview = async () => {
    setLoading(true);
    try {
      const data = await collaborateApi.getOverview();
      setOverview(data);
    } catch {
      // keep existing state on transient error
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOverview();
  }, []);

  useEffect(() => {
    if (!selectedRepoName && ownedRepos.length > 0) {
      setSelectedRepoName(ownedRepos[0].name);
    }
  }, [ownedRepos, selectedRepoName]);

  const handleRespond = async (inviteId: number, action: "ACCEPT" | "DECLINE") => {
    await collaborateApi.respondToInvite(inviteId, action);
    await loadOverview();
  };

  const handleLeaveRepo = async (item: CollaboratorItem) => {
    if (!window.confirm(`Leave ${item.ownerUsername}/${item.repoName}?`)) return;
    await collaborateApi.remove(item.ownerUsername, item.repoName, item.id);
    await loadOverview();
  };

  return (
    <div className="space-y-8">
      <div className="border-b border-border/40 pb-5">
        <h2 className="text-xl font-semibold tracking-tight text-foreground">
          Collaborate
        </h2>
        <p className="text-xs text-foreground/55 font-mono mt-1">
          Invite teammates to your repositories, manage READ / WRITE / ADMIN permissions, and access repositories shared with you.
        </p>
      </div>

      {/* 1. Incoming Invitations */}
      {overview.incomingInvites.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-amber-400 font-mono flex items-center gap-2">
            <Mail className="w-3.5 h-3.5" />
            Pending Invitations ({overview.incomingInvites.length})
          </h3>
          <div className="space-y-2.5">
            {overview.incomingInvites.map((inv) => (
              <div
                key={inv.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/5 p-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-foreground">
                      {inv.ownerUsername}/{inv.repoName}
                    </span>
                    <span className="rounded bg-amber-500/20 px-2 py-0.5 text-[11px] font-mono text-amber-300">
                      {inv.role} access
                    </span>
                  </div>
                  <p className="text-xs text-foreground/55 font-mono">
                    Invited by @{inv.invitedByUsername} · {new Date(inv.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <DitherButton
                    size="sm"
                    color="green"
                    onClick={() => handleRespond(inv.id, "ACCEPT")}
                  >
                    <Check className="w-3.5 h-3.5 mr-1" /> Accept
                  </DitherButton>
                  <button
                    type="button"
                    onClick={() => handleRespond(inv.id, "DECLINE")}
                    className="inline-flex items-center gap-1 rounded-md border border-border/60 px-3 py-1.5 text-xs text-foreground/75 hover:bg-foreground/10"
                  >
                    <X className="w-3.5 h-3.5" /> Decline
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 2. Shared With Me */}
      <div className="space-y-3">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-foreground/60 font-mono flex items-center gap-2">
          <FolderGit2 className="w-3.5 h-3.5 text-emerald-400" />
          Shared Repositories ({overview.sharedRepos.length})
        </h3>

        {loading ? (
          <div className="p-8 text-center text-xs text-foreground/50 font-mono">
            Loading shared repositories...
          </div>
        ) : overview.sharedRepos.length === 0 ? (
          <div className="rounded-xl border border-border/50 bg-foreground/5 p-8 text-center space-y-1.5">
            <Users className="size-7 text-foreground/30 mx-auto" />
            <p className="text-xs font-semibold text-foreground">No shared repositories yet</p>
            <p className="text-xs text-foreground/45 font-mono">
              When teammates invite you to a repository and you accept, it appears here with full Git &amp; PR access.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {overview.sharedRepos.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-border/50 bg-foreground/5 p-4 flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        onOpenSharedRepo({
                          id: item.repositoryId,
                          name: item.repoName,
                          ownerUsername: item.ownerUsername,
                          isPrivate: item.isPrivate,
                          description: item.description || undefined,
                        })
                      }
                      className="text-left font-semibold text-sm text-foreground hover:text-emerald-400 transition-colors flex items-center gap-1.5"
                    >
                      {item.isPrivate ? (
                        <Lock className="w-3.5 h-3.5 text-amber-400" />
                      ) : (
                        <Globe className="w-3.5 h-3.5 text-emerald-400" />
                      )}
                      <span>
                        {item.ownerUsername}/{item.repoName}
                      </span>
                    </button>
                    <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-[10px] font-mono text-emerald-300">
                      {item.role}
                    </span>
                  </div>
                  {item.description && (
                    <p className="text-xs text-foreground/55 line-clamp-2">{item.description}</p>
                  )}
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-border/30">
                  <DitherButton
                    size="sm"
                    color="green"
                    onClick={() =>
                      onOpenSharedRepo({
                        id: item.repositoryId,
                        name: item.repoName,
                        ownerUsername: item.ownerUsername,
                        isPrivate: item.isPrivate,
                        description: item.description || undefined,
                      })
                    }
                  >
                    <ExternalLink className="w-3.5 h-3.5 mr-1" /> Open Repo
                  </DitherButton>
                  <button
                    type="button"
                    onClick={() => handleLeaveRepo(item)}
                    className="inline-flex items-center gap-1 rounded-md border border-border/50 px-2.5 py-1 text-xs text-foreground/65 hover:text-red-300 hover:border-red-900/50"
                  >
                    <LogOut className="w-3 h-3" /> Leave
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 3. Manage Team Members on My Repositories */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-foreground/60 font-mono">
            Manage Repository Team
          </h3>
          {ownedRepos.length > 0 && (
            <select
              value={selectedRepoName}
              onChange={(e) => setSelectedRepoName(e.target.value)}
              className="rounded-lg border border-border/60 bg-background px-3 py-1.5 text-xs font-mono text-foreground"
            >
              {ownedRepos.map((r) => (
                <option key={r.name} value={r.name}>
                  {r.ownerUsername || currentUsername}/{r.name}
                </option>
              ))}
            </select>
          )}
        </div>

        {ownedRepos.length === 0 ? (
          <div className="rounded-xl border border-border/50 bg-foreground/5 p-6 text-xs text-foreground/50 font-mono">
            Create a repository first to invite team members.
          </div>
        ) : (
          selectedRepoName && (
            <RepoCollaboratorsPanel
              ownerUsername={
                ownedRepos.find((r) => r.name === selectedRepoName)?.ownerUsername || currentUsername
              }
              repoName={selectedRepoName}
              onChanged={loadOverview}
            />
          )
        )}
      </div>
    </div>
  );
}
