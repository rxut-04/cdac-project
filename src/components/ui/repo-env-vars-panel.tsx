"use client";

import { useEffect, useState } from "react";
import { Check, Copy, Eye, EyeOff, FileCode2, Lock, Plus, Trash2 } from "lucide-react";
import { repoApi } from "@/lib/api";
import { BarsSpinner } from "@/components/bars-spinner";

interface EnvVarItem {
  id: number;
  key: string;
  value: string;
  secret: boolean;
  updatedAt: string;
}

export function RepoEnvVarsPanel({
  ownerUsername,
  repoName,
}: {
  ownerUsername: string;
  repoName: string;
}) {
  const [vars, setVars] = useState<EnvVarItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [keyInput, setKeyInput] = useState("");
  const [valueInput, setValueInput] = useState("");
  const [isSecret, setIsSecret] = useState(true);

  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkText, setBulkText] = useState("");
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    repoApi
      .listEnvVars(ownerUsername, repoName)
      .then((list) => {
        if (active && Array.isArray(list)) setVars(list);
      })
      .catch(() => {
        if (active) setError("Could not load environment variables.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [ownerUsername, repoName]);

  const handleAddSingle = async (e: React.FormEvent) => {
    e.preventDefault();
    const k = keyInput.trim().toUpperCase();
    if (!k) return;
    setSaving(true);
    setError(null);
    try {
      const updated = await repoApi.upsertEnvVars(ownerUsername, repoName, {
        key: k,
        value: valueInput,
        secret: isSecret,
      });
      setVars(updated);
      setKeyInput("");
      setValueInput("");
    } catch (err: any) {
      setError(err?.response?.data?.error || "Failed to save variable.");
    } finally {
      setSaving(false);
    }
  };

  const handleBulkImport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bulkText.trim()) return;
    setSaving(true);
    setError(null);
    try {
      const updated = await repoApi.upsertEnvVars(ownerUsername, repoName, {
        envText: bulkText,
        secret: isSecret,
      });
      setVars(updated);
      setBulkText("");
      setBulkOpen(false);
    } catch (err: any) {
      setError(err?.response?.data?.error || "Failed to import .env variables.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (key: string) => {
    setError(null);
    try {
      await repoApi.deleteEnvVar(ownerUsername, repoName, key);
      setVars((prev) => prev.filter((v) => v.key !== key));
    } catch {
      setError(`Failed to delete ${key}.`);
    }
  };

  const copyValue = (key: string, val: string) => {
    navigator.clipboard.writeText(val);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1500);
  };

  return (
    <div className="rounded-lg border border-border/50 bg-background overflow-hidden">
      <div className="px-4 py-3 border-b border-border/50 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-xs font-mono font-semibold text-foreground uppercase tracking-wider flex items-center gap-2">
            <Lock className="size-3.5 text-foreground/60" />
            <span>Environment Variables</span>
            <span className="text-foreground/40 font-normal">({vars.length})</span>
          </h3>
          <p className="text-[11px] font-mono text-foreground/50 mt-0.5">
            Public vars inject into <code className="text-foreground/80">window.__MYGIT_ENV__</code> on mygit Pages · Secrets stay server-only
          </p>
        </div>
        <button
          type="button"
          onClick={() => setBulkOpen((v) => !v)}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-border/60 text-[11px] font-mono text-foreground/75 hover:bg-foreground/5"
        >
          <FileCode2 className="size-3" />
          <span>{bulkOpen ? "Single entry" : "Import .env"}</span>
        </button>
      </div>

      {error && (
        <div className="px-4 py-2 border-b border-red-500/30 bg-red-500/10 text-[11px] font-mono text-red-400">
          {error}
        </div>
      )}

      {bulkOpen ? (
        <form onSubmit={handleBulkImport} className="p-4 border-b border-border/50 space-y-3 bg-foreground/[0.02]">
          <textarea
            rows={4}
            value={bulkText}
            onChange={(e) => setBulkText(e.target.value)}
            placeholder={"VITE_API_URL=https://api.example.com\nPUBLIC_SITE_NAME=mygit-app\n# Comments and quotes are supported"}
            className="w-full px-3 py-2 rounded border border-border/60 bg-background text-xs font-mono text-foreground outline-none focus:border-foreground"
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="inline-flex items-center gap-2 text-[11px] font-mono text-foreground/70 cursor-pointer">
              <input
                type="checkbox"
                checked={isSecret}
                onChange={(e) => setIsSecret(e.target.checked)}
              />
              <span>Mark imported vars as Secret (hidden from client HTML)</span>
            </label>
            <button
              type="submit"
              disabled={saving || !bulkText.trim()}
              className="px-3 py-1.5 rounded bg-foreground text-background text-xs font-mono font-semibold disabled:opacity-40"
            >
              {saving ? "Importing..." : "Import .env"}
            </button>
          </div>
        </form>
      ) : (
        <form
          onSubmit={handleAddSingle}
          className="p-4 border-b border-border/50 grid grid-cols-1 sm:grid-cols-[1fr_1.4fr_auto_auto] gap-2 items-center bg-foreground/[0.02]"
        >
          <input
            type="text"
            value={keyInput}
            onChange={(e) => setKeyInput(e.target.value.toUpperCase())}
            placeholder="KEY_NAME"
            className="px-2.5 py-1.5 rounded border border-border/60 bg-background text-xs font-mono text-foreground outline-none focus:border-foreground"
          />
          <input
            type={isSecret ? "password" : "text"}
            value={valueInput}
            onChange={(e) => setValueInput(e.target.value)}
            placeholder="value"
            className="px-2.5 py-1.5 rounded border border-border/60 bg-background text-xs font-mono text-foreground outline-none focus:border-foreground"
          />
          <label className="inline-flex items-center gap-1.5 px-2 text-[11px] font-mono text-foreground/70 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={isSecret}
              onChange={(e) => setIsSecret(e.target.checked)}
            />
            <span>Secret</span>
          </label>
          <button
            type="submit"
            disabled={saving || !keyInput.trim()}
            className="inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded bg-foreground text-background text-xs font-mono font-semibold disabled:opacity-40"
          >
            <Plus className="size-3.5" />
            <span>{saving ? "Saving..." : "Add"}</span>
          </button>
        </form>
      )}

      {loading ? (
        <div className="p-6 flex items-center justify-center gap-2 text-xs font-mono text-foreground/50">
          <BarsSpinner size={14} />
          <span>Loading variables...</span>
        </div>
      ) : vars.length === 0 ? (
        <div className="px-4 py-6 text-center text-xs font-mono text-foreground/45">
          No environment variables configured for this repository.
        </div>
      ) : (
        <div className="divide-y divide-border/40">
          {vars.map((item) => {
            const isShown = !!revealed[item.key] || !item.secret;
            return (
              <div
                key={item.key}
                className="px-4 py-2.5 flex items-center justify-between gap-3 text-xs font-mono hover:bg-foreground/[0.02]"
              >
                <div className="min-w-0 flex items-center gap-2.5 flex-1">
                  <span className="font-semibold text-foreground truncate">{item.key}</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded border border-border/60 text-foreground/55 uppercase shrink-0">
                    {item.secret ? "Secret" : "Public"}
                  </span>
                </div>
                <div className="min-w-0 flex-1 text-right text-foreground/65 truncate">
                  {isShown ? item.value || <span className="opacity-40">(empty)</span> : "••••••••••••"}
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  {item.secret && (
                    <button
                      type="button"
                      onClick={() => setRevealed((p) => ({ ...p, [item.key]: !p[item.key] }))}
                      title={isShown ? "Hide value" : "Reveal value"}
                      className="p-1.5 rounded hover:bg-foreground/10 text-foreground/60 hover:text-foreground"
                    >
                      {isShown ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => copyValue(item.key, item.value)}
                    title="Copy value"
                    className="p-1.5 rounded hover:bg-foreground/10 text-foreground/60 hover:text-foreground"
                  >
                    {copiedKey === item.key ? <Check className="size-3.5 text-emerald-400" /> : <Copy className="size-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(item.key)}
                    title={`Delete ${item.key}`}
                    className="p-1.5 rounded hover:bg-red-500/10 text-foreground/50 hover:text-red-400"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
