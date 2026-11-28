"use client";

import { useState } from "react";
import { CheckCircle2, Eye, GitMerge, MessageSquare, XCircle } from "lucide-react";
import { repoApi } from "@/lib/api";
import { DiffViewer, type FileDiff } from "@/components/ui/diff-viewer";
import { BarsSpinner } from "@/components/bars-spinner";

export interface ReviewPullRequestItem {
  id: string;
  prNumber?: number;
  title: string;
  repo: string;
  author: string;
  sourceBranch: string;
  targetBranch: string;
  status: string;
  time: string;
}

export function DashboardReviewsTab({
  pullRequests,
  ownerUsername,
  onOpenRepo,
  onRefresh,
  onToast,
}: {
  pullRequests: ReviewPullRequestItem[];
  ownerUsername: string;
  onOpenRepo: (repoName: string) => void;
  onRefresh: () => void;
  onToast: (msg: string) => void;
}) {
  const [expandedPrId, setExpandedPrId] = useState<string | null>(null);
  const [loadingDiffId, setLoadingDiffId] = useState<string | null>(null);
  const [prDetailsById, setPrDetailsById] = useState<
    Record<string, { files: FileDiff[]; comments: any[]; totalAdditions: number; totalDeletions: number }>
  >({});
  const [reviewComment, setReviewComment] = useState<Record<string, string>>({});
  const [busyPrId, setBusyPrId] = useState<string | null>(null);

  const openReviewPrs = pullRequests.filter((pr) => pr.status === "Open");
  const completedPrs = pullRequests.filter((pr) => pr.status !== "Open");

  const toggleDiff = async (pr: ReviewPullRequestItem) => {
    if (expandedPrId === pr.id) {
      setExpandedPrId(null);
      return;
    }
    setExpandedPrId(pr.id);
    if (prDetailsById[pr.id] || !pr.prNumber) return;

    setLoadingDiffId(pr.id);
    try {
      const detail = await repoApi.getPullRequest(ownerUsername, pr.repo, pr.prNumber);
      const mappedFiles: FileDiff[] = (detail.files || []).map((f: any) => ({
        filename: f.filename || f.path || "file",
        status: f.status || "modified",
        additions: f.additions ?? 0,
        deletions: f.deletions ?? 0,
        hunks: Array.isArray(f.hunks) ? f.hunks : [],
      }));
      setPrDetailsById((prev) => ({
        ...prev,
        [pr.id]: {
          files: mappedFiles,
          comments: detail.comments || [],
          totalAdditions: detail.totalAdditions ?? 0,
          totalDeletions: detail.totalDeletions ?? 0,
        },
      }));
    } catch {
      onToast("Failed to load pull request diff.");
    } finally {
      setLoadingDiffId(null);
    }
  };

  const handleReviewAction = async (pr: ReviewPullRequestItem, kind: "approve" | "changes") => {
    if (!pr.prNumber) return;
    const custom = (reviewComment[pr.id] || "").trim();
    const prefix = kind === "approve" ? "[APPROVED] " : "[CHANGES REQUESTED] ";
    const body = prefix + (custom || (kind === "approve" ? "Looks good to merge." : "Please address review feedback."));
    setBusyPrId(pr.id);
    try {
      const saved = await repoApi.commentPullRequest(ownerUsername, pr.repo, pr.prNumber, body);
      setReviewComment((prev) => ({ ...prev, [pr.id]: "" }));
      setPrDetailsById((prev) => {
        const cur = prev[pr.id];
        if (!cur) return prev;
        return { ...prev, [pr.id]: { ...cur, comments: [...cur.comments, saved] } };
      });
      onToast(kind === "approve" ? "Approval review posted." : "Change request posted.");
    } catch {
      onToast("Failed to submit review comment.");
    } finally {
      setBusyPrId(null);
    }
  };

  const handleMerge = async (pr: ReviewPullRequestItem) => {
    if (!pr.prNumber) return;
    setBusyPrId(pr.id);
    try {
      await repoApi.mergePullRequest(ownerUsername, pr.repo, pr.prNumber);
      onToast(`Merged #${pr.prNumber} into ${pr.targetBranch}!`);
      onRefresh();
    } catch (err: any) {
      onToast(err?.response?.data?.error || "Merge failed (check for conflicts).");
    } finally {
      setBusyPrId(null);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="border-b border-border/50 pb-5">
        <h1 className="text-2xl font-bold text-foreground">Code Reviews</h1>
        <p className="text-xs text-foreground/50 font-mono mt-1">
          Inspect inline diffs, post approval/change reviews, and merge pull requests across your repositories
        </p>
      </div>

      {pullRequests.length === 0 ? (
        <div className="p-10 rounded-xl border border-border/50 bg-foreground/5 text-center space-y-2">
          <p className="text-sm font-medium text-foreground">No pull requests to review</p>
          <p className="text-xs text-foreground/50 font-mono">
            When pull requests are opened on your repositories, they will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {openReviewPrs.map((pr) => {
            const isExpanded = expandedPrId === pr.id;
            const detail = prDetailsById[pr.id];
            const isBusy = busyPrId === pr.id;
            return (
              <div key={pr.id} className="p-5 rounded-xl border border-accent-pro/30 bg-accent-pro/5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono text-accent-pro font-medium">AWAITING REVIEW</span>
                  <span className="text-xs font-mono text-foreground/40">{pr.repo}</span>
                </div>
                <h3 className="text-sm font-semibold text-foreground">
                  #{pr.prNumber || pr.id} {pr.title}
                </h3>
                <p className="text-xs text-foreground/60">
                  Opened by @{pr.author} · {pr.sourceBranch} → {pr.targetBranch} · {pr.time}
                </p>

                <div className="pt-1 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleDiff(pr)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-border/60 bg-background hover:bg-foreground/10 text-xs font-medium text-foreground"
                  >
                    <Eye className="size-3.5" />
                    <span>{isExpanded ? "Hide Diff" : "Inspect Diff"}</span>
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleReviewAction(pr, "approve")}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-emerald-600/20 border border-emerald-500/40 text-emerald-300 hover:bg-emerald-600/30 text-xs font-medium disabled:opacity-50"
                  >
                    <CheckCircle2 className="size-3.5" />
                    <span>Approve</span>
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleReviewAction(pr, "changes")}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-amber-500/15 border border-amber-500/40 text-amber-300 hover:bg-amber-500/25 text-xs font-medium disabled:opacity-50"
                  >
                    <XCircle className="size-3.5" />
                    <span>Request Changes</span>
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleMerge(pr)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-purple-600 hover:bg-purple-500 text-white text-xs font-medium disabled:opacity-50"
                  >
                    <GitMerge className="size-3.5" />
                    <span>Merge PR</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenRepo(pr.repo)}
                    className="ml-auto px-3 py-1.5 rounded-md bg-accent-pro text-white text-xs font-medium"
                  >
                    Open Repository
                  </button>
                </div>

                {isExpanded && (
                  <div className="pt-3 border-t border-border/40 space-y-3">
                    {loadingDiffId === pr.id ? (
                      <div className="flex items-center gap-2 py-4 text-xs text-foreground/60 font-mono">
                        <BarsSpinner size={14} />
                        <span>Loading diff...</span>
                      </div>
                    ) : detail ? (
                      <>
                        <div className="flex items-center gap-3 text-xs font-mono text-foreground/60">
                          <span>{detail.files.length} files changed</span>
                          <span className="text-emerald-400">+{detail.totalAdditions}</span>
                          <span className="text-red-400">-{detail.totalDeletions}</span>
                        </div>
                        {detail.files.length > 0 ? (
                          <DiffViewer files={detail.files} />
                        ) : (
                          <p className="text-xs font-mono text-foreground/50">No file diff between branches.</p>
                        )}
                        {detail.comments.length > 0 && (
                          <div className="space-y-1.5 pt-2">
                            <p className="text-[11px] font-mono text-foreground/50 flex items-center gap-1">
                              <MessageSquare className="size-3" /> Review Comments ({detail.comments.length})
                            </p>
                            {detail.comments.map((c: any) => (
                              <div key={c.id} className="p-2.5 rounded-md border border-border/40 bg-background/50 text-xs">
                                <span className="font-mono font-semibold text-foreground">@{c.authorUsername}</span>{" "}
                                <span className="text-foreground/75">{c.commentText}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </>
                    ) : null}

                    <input
                      type="text"
                      value={reviewComment[pr.id] || ""}
                      onChange={(e) => setReviewComment((prev) => ({ ...prev, [pr.id]: e.target.value }))}
                      placeholder="Optional review note before Approve / Request Changes..."
                      className="w-full px-3 py-1.5 rounded-md border border-border/50 bg-background/60 text-xs font-mono text-foreground outline-none"
                    />
                  </div>
                )}
              </div>
            );
          })}

          {completedPrs.map((pr) => (
            <div key={pr.id} className="p-5 rounded-xl border border-border/50 bg-foreground/5 space-y-2 opacity-85">
              <div className="flex items-center justify-between text-xs font-mono text-emerald-400">
                <span>{pr.status.toUpperCase()}</span>
                <span className="text-foreground/40">{pr.repo}</span>
              </div>
              <h3 className="text-sm font-semibold text-foreground">
                #{pr.prNumber || pr.id} {pr.title}
              </h3>
              <p className="text-xs text-foreground/50">
                By @{pr.author} · {pr.time}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
