"use client";

import { useEffect, useState } from "react";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import {
  AlertCircle,
  Compass,
  FolderGit2,
  GitPullRequest,
  Key,
  LayoutDashboard,
  Settings,
  Terminal,
  User,
} from "lucide-react";

export interface DashboardCommandPaletteProps {
  repos: Array<{ id: string; name: string; isPrivate?: boolean; description?: string }>;
  pullRequests: Array<{ id: string; prNumber?: number; title: string; repo: string; status: string }>;
  issues: Array<{ id: string; issueNumber?: number; title: string; repo: string; status: string }>;
  onSelectRepo: (repo: any) => void;
  onNavigateTab: (tab: string) => void;
}

export function DashboardCommandPalette({
  repos,
  pullRequests,
  issues,
  onSelectRepo,
  onNavigateTab,
}: DashboardCommandPaletteProps) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const goTab = (tab: string) => {
    onNavigateTab(tab);
    setOpen(false);
  };

  return (
    <CommandDialog open={open} onOpenChange={setOpen}>
      <CommandInput placeholder="Search repositories, PRs, issues, or jump to a view (Cmd+K)..." />
      <CommandList>
        <CommandEmpty>No matching repositories, PRs, issues, or views.</CommandEmpty>

        {repos.length > 0 && (
          <CommandGroup heading="Repositories">
            {repos.slice(0, 12).map((repo) => (
              <CommandItem
                key={repo.id || repo.name}
                value={`repo ${repo.name} ${repo.description || ""}`}
                onSelect={() => {
                  onSelectRepo(repo);
                  setOpen(false);
                }}
              >
                <FolderGit2 className="mr-2 size-4 text-emerald-400" />
                <span className="font-mono">{repo.name}</span>
                {repo.description && (
                  <span className="ml-2 truncate text-xs text-foreground/45">{repo.description}</span>
                )}
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {pullRequests.length > 0 && (
          <>
            <CommandSeparator />
            <CommandGroup heading="Pull Requests">
              {pullRequests.slice(0, 10).map((pr) => (
                <CommandItem
                  key={pr.id}
                  value={`pr ${pr.prNumber || ""} ${pr.title} ${pr.repo}`}
                  onSelect={() => goTab("/reviews")}
                >
                  <GitPullRequest className="mr-2 size-4 text-purple-400" />
                  <span className="truncate">
                    #{pr.prNumber || pr.id} {pr.title}
                  </span>
                  <span className="ml-auto text-[11px] font-mono text-foreground/45">{pr.repo}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          </>
        )}

        {issues.length > 0 && (
          <>
            <CommandSeparator />
            <CommandGroup heading="Issues">
              {issues.slice(0, 10).map((issue) => (
                <CommandItem
                  key={issue.id}
                  value={`issue ${issue.issueNumber || ""} ${issue.title} ${issue.repo}`}
                  onSelect={() => goTab("/issues")}
                >
                  <AlertCircle className="mr-2 size-4 text-amber-400" />
                  <span className="truncate">
                    #{issue.issueNumber || issue.id} {issue.title}
                  </span>
                  <span className="ml-auto text-[11px] font-mono text-foreground/45">{issue.repo}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          </>
        )}

        <CommandSeparator />
        <CommandGroup heading="Navigation">
          <CommandItem onSelect={() => goTab("/dashboard")}>
            <LayoutDashboard className="mr-2 size-4" />
            <span>Dashboard Overview</span>
          </CommandItem>
          <CommandItem onSelect={() => goTab("/timeline")}>
            <FolderGit2 className="mr-2 size-4 text-accent-pro" />
            <span>3D Commit Timeline</span>
          </CommandItem>
          <CommandItem onSelect={() => goTab("/explore")}>
            <Compass className="mr-2 size-4" />
            <span>Explore Public Repositories</span>
          </CommandItem>
          <CommandItem onSelect={() => goTab("/quickstart")}>
            <Terminal className="mr-2 size-4" />
            <span>Quick Start</span>
          </CommandItem>
          <CommandItem onSelect={() => goTab("/profile")}>
            <User className="mr-2 size-4" />
            <span>Profile & Pinned Repos</span>
          </CommandItem>
          <CommandItem onSelect={() => goTab("/tokens")}>
            <Key className="mr-2 size-4" />
            <span>Access Tokens</span>
          </CommandItem>
          <CommandItem onSelect={() => goTab("/settings")}>
            <Settings className="mr-2 size-4" />
            <span>Settings & Active Sessions</span>
          </CommandItem>
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}
