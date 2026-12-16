"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  Bot,
  Check,
  CheckCircle2,
  Cpu,
  History,
  Loader2,
  MessageSquare,
  ShieldAlert,
  Sparkles,
  Wand2,
  XCircle,
} from "lucide-react";
import { DitherButton } from "@/components/dithercn/dither-button";
import { aiReviewApi, type AiRepoSettingsItem, type AiReviewItem } from "@/lib/api";

interface AiReviewPanelProps {
  ownerUsername: string;
  repoName: string;
  prNumber: number;
  canEdit: boolean;
  onSuggestionApplied?: () => void;
}

const SEVERITY_STYLES: Record<string, string> = {
  critical: "bg-red-500/15 text-red-400 border-red-500/35",
  warning: "bg-amber-500/15 text-amber-400 border-amber-500/35",
  suggestion: "bg-sky-500/15 text-sky-400 border-sky-500/35",
};

export function AiReviewPanel({
  ownerUsername,
  repoName,
  prNumber,
  canEdit,
  onSuggestionApplied,
}: AiReviewPanelProps) {
  const [reviews, setReviews] = useState<AiReviewItem[]>([]);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [applyingId, setApplyingId] = useState<number | null>(null);
  const [replyOpenId, setReplyOpenId] = useState<number | null>(null);
  const [replyText, setReplyText] = useState("");

  const fetchReviews = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await aiReviewApi.listPrReviews(ownerUsername, repoName, prNumber);
      setReviews(Array.isArray(list) ? list : []);
      setSelectedIdx(0);
    } catch {
      setReviews([]);
    } finally {
      setLoading(false);
    }
  }, [ownerUsername, repoName, prNumber]);

  useEffect(() => {
    fetchReviews();
  }, [fetchReviews]);

  const handleRunReview = async () => {
    setRunning(true);
    setError(null);
    try {
      const created = await aiReviewApi.triggerReview(ownerUsername, repoName, prNumber);
      setReviews((prev) => [created, ...prev]);
      setSelectedIdx(0);
    } catch (err: any) {
      setError(err?.response?.data?.error || "Failed to run AI Code Review.");
    } finally {
      setRunning(false);
    }
  };

  const handleCommentStatus = async (commentId: number, status: string, reply?: string) => {
    try {
      const updated = await aiReviewApi.updateCommentStatus(commentId, {
        status,
        ...(reply !== undefined ? { replyText: reply } : {}),
      });
      setReviews((prev) =>
        prev.map((rev) => ({
          ...rev,
          comments: rev.comments.map((c) => (c.id === commentId ? updated : c)),
        }))
      );
      if (reply !== undefined) {
        setReplyOpenId(null);
        setReplyText("");
      }
    } catch (err: any) {
      setError(err?.response?.data?.error || "Failed to update comment.");
    }
  };

  const handleApplySuggestion = async (commentId: number) => {
    setApplyingId(commentId);
    setError(null);
    try {
      await aiReviewApi.applySuggestion(commentId);
      setReviews((prev) =>
        prev.map((rev) => ({
          ...rev,
          comments: rev.comments.map((c) => (c.id === commentId ? { ...c, status: "APPLIED" } : c)),
        }))
      );
      onSuggestionApplied?.();
    } catch (err: any) {
      setError(err?.response?.data?.error || "Failed to apply suggestion.");
    } finally {
      setApplyingId(null);
    }
  };

  const activeReview = reviews[selectedIdx] || null;
  const scoreColor =
    !activeReview
      ? "text-foreground/60"
      : activeReview.qualityScore >= 85
      ? "text-emerald-400"
      : activeReview.qualityScore >= 65
      ? "text-amber-400"
      : "text-red-400";

  return (
    <div className="rounded-xl border border-purple-500/30 bg-purple-500/[0.04] p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="size-8 rounded-lg bg-purple-500/15 border border-purple-500/30 flex items-center justify-center text-purple-400">
            <Bot className="size-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h4 className="text-sm font-semibold text-foreground">AI Code Reviewer</h4>
              <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold bg-purple-500/20 text-purple-300 border border-purple-500/30">
                AI
              </span>
            </div>
            <p className="text-[11px] text-foreground/55 font-mono">
              Detects bugs, security issues, performance, tests &amp; style (.env excluded)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {reviews.length > 1 && (
            <div className="flex items-center gap-1.5 text-xs font-mono">
              <History className="size-3.5 text-foreground/50" />
              <select
                value={selectedIdx}
                onChange={(e) => setSelectedIdx(Number(e.target.value))}
                className="px-2 py-1 rounded-md border border-border/50 bg-background text-xs"
              >
                {reviews.map((rev, idx) => (
                  <option key={rev.id} value={idx}>
                    Run #{reviews.length - idx} ({rev.triggeredBy}) · {rev.qualityScore}/100
                  </option>
                ))}
              </select>
            </div>
          )}

          <DitherButton
            type="button"
            size="sm"
            color="purple"
            bloom="low"
            loading={running}
            onClick={handleRunReview}
            className="text-xs font-mono"
          >
            <Sparkles className="size-3.5" />
            <span>{running ? "Reviewing..." : "Review with AI"}</span>
          </DitherButton>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-lg border border-red-500/30 bg-red-500/10 text-xs text-red-400 font-mono">
          {error}
        </div>
      )}

      {loading ? (
        <div className="py-6 flex items-center justify-center gap-2 text-xs font-mono text-foreground/55">
          <Loader2 className="size-4 animate-spin" />
          <span>Loading AI reviews...</span>
        </div>
      ) : !activeReview ? (
        <div className="rounded-lg border border-border/40 bg-background/50 p-4 text-xs text-foreground/60 font-mono text-center">
          No AI review run yet. Click <strong>Review with AI</strong> to analyze this PR diff.
        </div>
      ) : (
        <div className="space-y-4">
          {/* Summary + Score */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div className="rounded-xl border border-border/40 bg-background/60 p-4 flex flex-col justify-center items-center text-center">
              <span className="text-[10px] font-mono uppercase tracking-wider text-foreground/50">
                Quality Score
              </span>
              <span className={`text-3xl font-bold font-mono mt-1 ${scoreColor}`}>
                {activeReview.qualityScore}
                <span className="text-xs text-foreground/40">/100</span>
              </span>
              <span className="mt-1.5 inline-flex items-center gap-1 text-[10px] font-mono text-foreground/50">
                <Cpu className="size-3" />
                {activeReview.tokensUsed} tokens
              </span>
            </div>

            <div className="md:col-span-3 rounded-xl border border-border/40 bg-background/60 p-4 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-foreground/50">
                <span>Model: {activeReview.modelUsed}</span>
                <span>Strictness: {activeReview.strictness}</span>
              </div>
              <p className="text-xs text-foreground/85 leading-relaxed">{activeReview.summary}</p>
              <div className="flex items-start gap-2 pt-1 text-xs text-amber-400/90">
                <AlertTriangle className="size-3.5 shrink-0 mt-0.5" />
                <span>{activeReview.risks}</span>
              </div>
            </div>
          </div>

          {/* Inline Comments */}
          <div className="space-y-2.5">
            {activeReview.comments.length === 0 ? (
              <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-400 font-mono flex items-center gap-2">
                <CheckCircle2 className="size-4" />
                <span>Clean diff — no issues flagged by AI.</span>
              </div>
            ) : (
              activeReview.comments.map((c) => {
                const sevStyle = SEVERITY_STYLES[c.severity] || SEVERITY_STYLES.suggestion;
                const isDone = c.status === "RESOLVED" || c.status === "DISMISSED" || c.status === "APPLIED";
                return (
                  <div
                    key={c.id}
                    className={`rounded-xl border border-border/50 bg-background/70 p-4 space-y-2.5 ${
                      isDone ? "opacity-65" : ""
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold bg-purple-500/20 text-purple-300 border border-purple-500/30">
                          AI
                        </span>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono uppercase border ${sevStyle}`}>
                          {c.severity}
                        </span>
                        <span className="text-[11px] font-mono text-foreground/55">{c.category}</span>
                        <code className="text-[11px] font-mono text-sky-400 bg-sky-500/10 px-1.5 py-0.5 rounded">
                          {c.filePath}:{c.lineNumber}
                        </code>
                      </div>
                      <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-foreground/10 text-foreground/70">
                        {c.status}
                      </span>
                    </div>

                    <div className="text-xs font-semibold text-foreground">{c.title}</div>
                    <p className="text-xs text-foreground/75 leading-relaxed">{c.body}</p>

                    {c.suggestedCode && (
                      <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-2.5 font-mono text-[11px] space-y-1 overflow-x-auto">
                        {c.originalSnippet && (
                          <div className="text-rose-400 line-through opacity-80">- {c.originalSnippet}</div>
                        )}
                        <div className="text-emerald-400">+ {c.suggestedCode}</div>
                      </div>
                    )}

                    {c.replyText && (
                      <div className="rounded-md bg-foreground/5 border border-border/30 px-3 py-2 text-xs text-foreground/75">
                        <span className="font-mono text-[10px] text-foreground/50 mr-2">Reply:</span>
                        {c.replyText}
                      </div>
                    )}

                    {canEdit && (
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        {c.suggestedCode && c.status === "OPEN" && (
                          <button
                            type="button"
                            disabled={applyingId === c.id}
                            onClick={() => handleApplySuggestion(c.id)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-medium transition-colors disabled:opacity-50"
                          >
                            {applyingId === c.id ? (
                              <Loader2 className="size-3 animate-spin" />
                            ) : (
                              <Wand2 className="size-3" />
                            )}
                            <span>Apply suggestion</span>
                          </button>
                        )}
                        {c.status !== "RESOLVED" && (
                          <button
                            type="button"
                            onClick={() => handleCommentStatus(c.id, "RESOLVED")}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-border/50 hover:bg-foreground/10 text-[11px] text-foreground/80"
                          >
                            <Check className="size-3 text-emerald-400" />
                            <span>Resolve</span>
                          </button>
                        )}
                        {c.status !== "DISMISSED" && (
                          <button
                            type="button"
                            onClick={() => handleCommentStatus(c.id, "DISMISSED")}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-border/50 hover:bg-foreground/10 text-[11px] text-foreground/70"
                          >
                            <XCircle className="size-3" />
                            <span>Dismiss</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setReplyOpenId(replyOpenId === c.id ? null : c.id);
                            setReplyText(c.replyText || "");
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-border/50 hover:bg-foreground/10 text-[11px] text-foreground/70"
                        >
                          <MessageSquare className="size-3" />
                          <span>Reply</span>
                        </button>
                      </div>
                    )}

                    {replyOpenId === c.id && (
                      <div className="flex items-center gap-2 pt-1">
                        <input
                          type="text"
                          value={replyText}
                          onChange={(e) => setReplyText(e.target.value)}
                          placeholder="Reply to AI comment..."
                          className="flex-1 px-2.5 py-1 rounded-md border border-border/50 bg-background text-xs focus:outline-none focus:ring-1 focus:ring-purple-500"
                        />
                        <button
                          type="button"
                          onClick={() => handleCommentStatus(c.id, c.status, replyText)}
                          className="px-3 py-1 rounded-md bg-purple-600 hover:bg-purple-500 text-white text-xs font-medium"
                        >
                          Send
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export function AiRepoSettingsCard({
  ownerUsername,
  repoName,
}: {
  ownerUsername: string;
  repoName: string;
}) {
  const [settings, setSettings] = useState<AiRepoSettingsItem | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  useEffect(() => {
    aiReviewApi
      .getSettings(ownerUsername, repoName)
      .then(setSettings)
      .catch(() => {});
  }, [ownerUsername, repoName]);

  if (!settings) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg(null);
    try {
      const updated = await aiReviewApi.updateSettings(ownerUsername, repoName, settings);
      setSettings(updated);
      setSavedMsg("AI Reviewer settings saved.");
      setTimeout(() => setSavedMsg(null), 2500);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSave}
      className="rounded-xl border border-border/50 bg-foreground/5 p-5 space-y-4"
    >
      <div className="flex items-center justify-between gap-2 border-b border-border/30 pb-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
          <ShieldAlert className="size-4 text-purple-400" />
          <span>AI Code Reviewer Settings</span>
        </div>
        {savedMsg && <span className="text-xs font-mono text-emerald-400">{savedMsg}</span>}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
        <label className="flex items-center gap-2.5 cursor-pointer">
          <input
            type="checkbox"
            checked={settings.enabled}
            onChange={(e) => setSettings({ ...settings, enabled: e.target.checked })}
            className="rounded border-border"
          />
          <span>Enable AI Code Reviewer for this repository</span>
        </label>

        <label className="flex items-center gap-2.5 cursor-pointer">
          <input
            type="checkbox"
            checked={settings.autoReviewOnPr}
            onChange={(e) => setSettings({ ...settings, autoReviewOnPr: e.target.checked })}
            className="rounded border-border"
          />
          <span>Auto-review when a Pull Request is opened</span>
        </label>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-foreground/75 block">Strictness Level</label>
          <select
            value={settings.strictness}
            onChange={(e) => setSettings({ ...settings, strictness: e.target.value })}
            className="w-full px-3 py-1.5 rounded-lg border border-border/50 bg-background text-xs font-mono"
          >
            <option value="relaxed">Relaxed (critical &amp; security only)</option>
            <option value="balanced">Balanced (recommended)</option>
            <option value="strict">Strict (bugs, security, style &amp; tests)</option>
          </select>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium text-foreground/75 block">
            Ignored Files &amp; Paths (comma-separated)
          </label>
          <input
            type="text"
            value={settings.ignoredPaths}
            onChange={(e) => setSettings({ ...settings, ignoredPaths: e.target.value })}
            placeholder="dist/,build/,node_modules/,*.lock"
            className="w-full px-3 py-1.5 rounded-lg border border-border/50 bg-background text-xs font-mono"
          />
        </div>
      </div>

      <div className="flex justify-end">
        <DitherButton type="submit" size="sm" color="purple" loading={saving}>
          <span>{saving ? "Saving..." : "Save AI Settings"}</span>
        </DitherButton>
      </div>
    </form>
  );
}
