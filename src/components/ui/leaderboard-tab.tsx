"use client";

import { useEffect, useMemo, useState } from "react";
import { ChevronDown, ChevronUp, Trophy } from "lucide-react";
import { dashboardApi } from "@/lib/api";
import { BarsSpinner } from "@/components/bars-spinner";
import MarketWatchlist, { type WatchlistAsset } from "@/components/ui/market-watchlist";

interface LeaderboardEntry {
  rank: number;
  username: string;
  fullName: string;
  reposCount: number;
  publicReposCount: number;
  commitsCount: number;
  starsCount: number;
  score: number;
  trend: number;
  points: number[];
}

const HAIRLINE = "color-mix(in srgb, var(--foreground) 6%, transparent)";
const ACCENT_BG = "rgba(72, 159, 250, 0.055)";

export function LeaderboardTab({ currentUsername }: { currentUsername: string }) {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [sortBy, setSortBy] = useState<"score" | "commitsCount" | "reposCount" | "starsCount">("score");
  const [descending, setDescending] = useState(true);
  const [selectedUser, setSelectedUser] = useState<string>(currentUsername);

  useEffect(() => {
    let active = true;
    setLoading(true);
    dashboardApi
      .getLeaderboard()
      .then((data) => {
        if (!active || !Array.isArray(data)) return;
        setEntries(data);
        if (data.length > 0 && !data.some((d) => d.username === currentUsername)) {
          setSelectedUser(data[0].username);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [currentUsername]);

  const sortedRows = useMemo(() => {
    return [...entries].sort((a, b) => {
      const diff = a[sortBy] - b[sortBy];
      return descending ? -diff : diff;
    });
  }, [entries, sortBy, descending]);

  const toggleSort = (field: typeof sortBy) => {
    if (sortBy === field) setDescending((v) => !v);
    else {
      setSortBy(field);
      setDescending(true);
    }
  };

  const watchlistItems: WatchlistAsset[] = useMemo(() => {
    return entries.slice(0, 8).map((u) => ({
      symbol: `@${u.username}`,
      name: `${u.commitsCount} commits · ${u.reposCount} repos`,
      price: u.score,
      change: u.trend,
      points: u.points?.length >= 2 ? u.points : [0, 0, 0, 0, 0, 0, 0, 0],
    }));
  }, [entries]);

  return (
    <div className="space-y-6 w-full max-w-none">
      <div className="border-b border-border/50 pb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Trophy className="size-5 text-foreground/80" />
            <span>Developer Leaderboard</span>
          </h1>
          <p className="text-xs text-foreground/50 font-mono mt-1">
            All registered mygit builders ranked by commits, stars, and repositories
          </p>
        </div>
        <span className="text-[11px] font-mono text-foreground/50">
          Score = commits × 10 + stars × 5 + repos × 3
        </span>
      </div>

      {loading ? (
        <div className="p-12 rounded-lg border flex items-center justify-center gap-2 text-xs font-mono text-foreground/60" style={{ borderColor: HAIRLINE }}>
          <BarsSpinner size={16} />
          <span>Loading developer rankings...</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_380px] gap-6 items-start">
          {/* Left Side: Minimalist Registered Users Ranking Table */}
          <div
            className="w-full overflow-hidden rounded-lg border bg-[var(--card)]"
            style={{ borderColor: HAIRLINE }}
          >
            <div className="flex items-center justify-between border-b px-5 py-3.5" style={{ borderColor: HAIRLINE }}>
              <h3 className="text-[13px] font-semibold text-foreground">Registered Users Ranking</h3>
              <span className="text-[10px] font-mono text-muted-foreground">{entries.length} developers</span>
            </div>

            <div
              className="grid grid-cols-[52px_minmax(0,1.4fr)_72px_78px_68px_82px] items-center border-b px-5 py-2 text-[10px] tracking-[0.07em] text-muted-foreground font-mono"
              style={{ borderColor: HAIRLINE }}
            >
              <span>Rank</span>
              <span>Developer</span>
              <button type="button" onClick={() => toggleSort("reposCount")} className="flex items-center justify-end gap-1">
                Repos
                {sortBy === "reposCount" && (descending ? <ChevronDown size={10} /> : <ChevronUp size={10} />)}
              </button>
              <button type="button" onClick={() => toggleSort("commitsCount")} className="flex items-center justify-end gap-1">
                Commits
                {sortBy === "commitsCount" && (descending ? <ChevronDown size={10} /> : <ChevronUp size={10} />)}
              </button>
              <button type="button" onClick={() => toggleSort("starsCount")} className="flex items-center justify-end gap-1">
                Stars
                {sortBy === "starsCount" && (descending ? <ChevronDown size={10} /> : <ChevronUp size={10} />)}
              </button>
              <button type="button" onClick={() => toggleSort("score")} className="flex items-center justify-end gap-1">
                Score
                {sortBy === "score" && (descending ? <ChevronDown size={10} /> : <ChevronUp size={10} />)}
              </button>
            </div>

            {sortedRows.length === 0 ? (
              <div className="px-5 py-8 text-center text-xs font-mono text-muted-foreground">
                No registered users found.
              </div>
            ) : (
              sortedRows.map((user) => {
                const isSelected = selectedUser === user.username;
                const isSelf = currentUsername === user.username;
                return (
                  <button
                    key={user.username}
                    type="button"
                    onClick={() => setSelectedUser(user.username)}
                    className="grid w-full grid-cols-[52px_minmax(0,1.4fr)_72px_78px_68px_82px] items-center border-b px-5 py-3 text-left transition-colors last:border-b-0 hover:bg-foreground/[0.025]"
                    style={{
                      borderColor: HAIRLINE,
                      background: isSelected ? ACCENT_BG : undefined,
                    }}
                  >
                    <span className="text-[12px] font-mono font-semibold tabular-nums text-foreground/80">
                      #{user.rank}
                    </span>
                    <span className="flex min-w-0 items-center gap-2.5 pr-2">
                      <span
                        className="h-4 w-[2px] shrink-0 rounded-full"
                        style={{
                          background: isSelected
                            ? "var(--chart-1, #489ffa)"
                            : "color-mix(in srgb, var(--foreground) 12%, transparent)",
                        }}
                      />
                      <span className="min-w-0">
                        <span className="flex items-center gap-1.5 text-[12px] font-semibold text-foreground truncate">
                          @{user.username}
                          {isSelf && (
                            <span className="text-[9px] font-mono px-1.5 py-0.5 rounded border border-border/60 text-muted-foreground">
                              you
                            </span>
                          )}
                        </span>
                        <span className="block truncate text-[10px] text-muted-foreground">{user.fullName}</span>
                      </span>
                    </span>
                    <span className="text-right text-[12px] font-mono tabular-nums text-foreground/80">
                      {user.reposCount}
                    </span>
                    <span className="text-right text-[12px] font-mono tabular-nums text-foreground/80">
                      {user.commitsCount}
                    </span>
                    <span className="text-right text-[12px] font-mono tabular-nums text-foreground/80">
                      {user.starsCount}
                    </span>
                    <span className="text-right text-[12px] font-mono font-semibold tabular-nums text-foreground">
                      {user.score}
                    </span>
                  </button>
                );
              })
            )}
          </div>

          {/* Right Side: MarketWatchlist component wired to developer velocity */}
          <MarketWatchlist
            items={watchlistItems}
            title="Developer watchlist"
            countLabel={`${watchlistItems.length} ranked`}
            assetLabel="Builder"
            valuePrefix=""
            selectedSymbol={`@${selectedUser}`}
            onSelectSymbol={(sym) => setSelectedUser(sym.replace(/^@/, ""))}
          />
        </div>
      )}
    </div>
  );
}
