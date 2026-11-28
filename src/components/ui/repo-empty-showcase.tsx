"use client";

import { useMemo, useRef, useState } from "react";
import { ExternalLink, GitBranch, Rocket, Send, Sparkles } from "lucide-react";
import { ShowcasePointer, type CursorConfig } from "@/components/showcase-pointer";

const visitedShowcaseKeys = new Set<string>();

/**
 * First visit in a session plays 2 cycles, then hides.
 * Returning to the tab/panel later plays 1 cycle, then hides.
 */
function useVisitBoundedShowcase(visitKey: string) {
  const maxCycles = useMemo(() => {
    if (visitedShowcaseKeys.has(visitKey)) return 1;
    visitedShowcaseKeys.add(visitKey);
    return 2;
  }, [visitKey]);

  const [visible, setVisible] = useState(true);
  const completedCycles = useRef(0);

  const handleCycle = (resetPreview?: () => void) => {
    completedCycles.current += 1;
    resetPreview?.();
    if (completedCycles.current >= maxCycles) {
      setVisible(false);
    }
  };

  return { visible, handleCycle };
}

export function DeploymentsEmptyShowcase({ hasDeployments }: { hasDeployments: boolean }) {
  const { visible, handleCycle } = useVisitBoundedShowcase("repo-deployments-empty");
  const [branchPicked, setBranchPicked] = useState(false);
  const [deployed, setDeployed] = useState(false);

  const cursors: CursorConfig[] = useMemo(
    () => [
      {
        id: "branch-picker",
        name: "Dev",
        color: "#0d99ff",
        script: [
          { action: "hover", target: "#demo-deploy-branch" },
          { action: "click", target: "#demo-deploy-branch" },
          { action: "wait", duration: 2200 },
        ],
      },
      {
        id: "deploy-runner",
        name: "Ship",
        color: "#10b981",
        script: [
          { action: "wait", duration: 750 },
          { action: "hover", target: "#demo-deploy-btn" },
          { action: "click", target: "#demo-deploy-btn" },
          { action: "say", text: "Live!", duration: 1500 },
          { action: "wait", duration: 900 },
        ],
      },
    ],
    []
  );

  if (!visible) {
    return (
      <>
        <p className="text-xs text-neutral-400">No deployment logs yet</p>
        <p className="text-[11px] max-w-sm">
          Click <span className="text-neutral-200">{hasDeployments ? "Re-deploy" : "Deploy"}</span> above to run a production deploy and stream logs.
        </p>
      </>
    );
  }

  return (
    <div className="w-full max-w-md mx-auto">
      <ShowcasePointer
        height={190}
        loop={true}
        loopDelay={650}
        cursors={cursors}
        onCursorPress={({ target }) => {
          if (target.closest("#demo-deploy-branch")) setBranchPicked(true);
          if (target.closest("#demo-deploy-btn")) setDeployed(true);
        }}
        onCycle={() =>
          handleCycle(() => {
            setBranchPicked(false);
            setDeployed(false);
          })
        }
        className="rounded-xl border border-neutral-800 bg-neutral-900/70 p-4 text-left"
      >
        <div className="space-y-3">
          <div className="flex items-center justify-between text-[11px] font-mono text-neutral-400">
            <span>mygit Pages Preview</span>
            {deployed && (
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-[10px]">
                <span className="size-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Live Site
                <ExternalLink className="size-2.5" />
              </span>
            )}
          </div>

          <div className="flex items-center justify-between gap-2 pt-2">
            <div
              id="demo-deploy-branch"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border text-[11px] font-mono transition-colors ${
                branchPicked
                  ? "border-sky-500/50 bg-sky-500/15 text-sky-300"
                  : "border-neutral-700 bg-neutral-950 text-neutral-300"
              }`}
            >
              <GitBranch className="size-3" />
              <span>{branchPicked ? "main · dist/" : "Select branch"}</span>
            </div>

            <div
              id="demo-deploy-btn"
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-[11px] font-mono font-medium transition-colors ${
                deployed
                  ? "bg-emerald-600 text-white"
                  : "bg-neutral-800 text-neutral-200 border border-neutral-700"
              }`}
            >
              <Rocket className="size-3" />
              <span>{deployed ? "Deployed" : "Deploy"}</span>
            </div>
          </div>

          <p className="text-[11px] text-neutral-500 pt-1">
            Click <span className="text-neutral-300">{hasDeployments ? "Re-deploy" : "Deploy"}</span> above to run a production deploy and stream logs.
          </p>
        </div>
      </ShowcasePointer>
    </div>
  );
}

export function AiChatEmptyShowcase({
  ownerUsername,
  repoName,
  selectedFilePath,
  onSelectPrompt,
}: {
  ownerUsername: string;
  repoName: string;
  selectedFilePath?: string;
  onSelectPrompt: (prompt: string) => void;
}) {
  const { visible, handleCycle } = useVisitBoundedShowcase("repo-ai-chat-empty");
  const [chipSelected, setChipSelected] = useState(false);
  const [sendingPreview, setSendingPreview] = useState(false);

  const prompts = useMemo(
    () => [
      selectedFilePath ? `Explain ${selectedFilePath}` : "Summarize this repository",
      "Find potential bugs",
      "How do I run this project?",
    ],
    [selectedFilePath]
  );

  const cursors: CursorConfig[] = useMemo(
    () => [
      {
        id: "ai-helper",
        name: "You",
        color: "#b126ff",
        script: [
          { action: "hover", target: "#demo-ai-chip-0" },
          { action: "click", target: "#demo-ai-chip-0" },
          { action: "wait", duration: 400 },
          { action: "hover", target: "#demo-ai-send" },
          { action: "click", target: "#demo-ai-send" },
          { action: "say", text: "Inspecting codebase...", duration: 1500 },
          { action: "wait", duration: 700 },
        ],
      },
    ],
    []
  );

  const staticContent = (
    <div className="space-y-3 py-2">
      <p className="text-xs text-foreground/60 leading-relaxed">
        Ask anything about <span className="font-mono text-foreground">{ownerUsername}/{repoName}</span>
        {selectedFilePath ? (
          <>
            {" "}
            or <span className="font-mono text-foreground">{selectedFilePath}</span>
          </>
        ) : null}
        .
      </p>
      <div className="flex flex-wrap gap-1.5">
        {prompts.map((prompt, idx) => (
          <button
            key={prompt}
            id={idx === 0 ? "demo-ai-chip-0" : undefined}
            type="button"
            onClick={() => onSelectPrompt(prompt)}
            className={`text-[11px] font-mono px-2.5 py-1 rounded-md border text-left transition-colors ${
              idx === 0 && chipSelected && visible
                ? "border-purple-500/60 bg-purple-500/15 text-foreground"
                : "border-border/50 bg-background/60 hover:bg-foreground/10 text-foreground/75"
            }`}
          >
            {prompt}
          </button>
        ))}
      </div>
    </div>
  );

  if (!visible) return staticContent;

  return (
    <ShowcasePointer
      height={210}
      loop={true}
      loopDelay={650}
      cursors={cursors}
      onCursorPress={({ target }) => {
        if (target.closest("#demo-ai-chip-0")) setChipSelected(true);
        if (target.closest("#demo-ai-send")) setSendingPreview(true);
      }}
      onCycle={() =>
        handleCycle(() => {
          setChipSelected(false);
          setSendingPreview(false);
        })
      }
    >
      <div className="space-y-3">
        {staticContent}
        <div className="flex items-center gap-2 rounded-lg border border-border/50 bg-background/50 px-2.5 py-1.5">
          <Sparkles className="size-3 text-purple-400 shrink-0" />
          <span className="flex-1 truncate text-[11px] font-mono text-foreground/60">
            {chipSelected ? prompts[0] : "Pick a prompt or ask below..."}
          </span>
          <span
            id="demo-ai-send"
            className={`inline-flex items-center justify-center size-6 rounded-full transition-colors ${
              sendingPreview
                ? "bg-purple-600 text-white shadow-sm shadow-purple-500/40"
                : "bg-purple-500/20 text-purple-300"
            }`}
          >
            <Send className="size-3" />
          </span>
        </div>
      </div>
    </ShowcasePointer>
  );
}
