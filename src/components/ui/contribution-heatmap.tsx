import React, { useEffect, useMemo, useState } from "react";
import { DitherButton } from "@/components/dithercn/dither-button";
import { api } from "@/lib/api";
import ContributionSkyline from "@/components/ui/contribution-skyline";

interface ContributionData {
  username: string;
  totalCommits: number;
  currentStreak: number;
  longestStreak: number;
  daily: Record<string, number>;
}

interface ContributionHeatmapProps {
  username?: string;
  onCreateRepo?: () => void;
}

export const ContributionHeatmap: React.FC<ContributionHeatmapProps> = ({
  username,
  onCreateRepo,
}) => {
  const [data, setData] = useState<ContributionData | null>(null);

  useEffect(() => {
    let isMounted = true;
    const fetchContributions = () => {
      const hasToken = typeof window !== "undefined" && Boolean(localStorage.getItem("token"));
      const tz = typeof Intl !== "undefined" ? Intl.DateTimeFormat().resolvedOptions().timeZone : "UTC";
      const baseUrl = hasToken
        ? "/user/contributions"
        : username
          ? `/users/${encodeURIComponent(username)}/contributions`
          : "/user/contributions";
      const url = `${baseUrl}?tz=${encodeURIComponent(tz || "UTC")}`;

      api
        .get<ContributionData>(url)
        .then((res) => {
          if (isMounted && res.data) {
            setData(res.data);
          }
        })
        .catch((err) => {
          console.debug("Contribution fetch error:", err);
        });
    };

    fetchContributions();
    const onFocus = () => fetchContributions();
    const onContribUpdated = () => fetchContributions();
    window.addEventListener("focus", onFocus);
    window.addEventListener("mygit:contributions-updated", onContribUpdated);

    return () => {
      isMounted = false;
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("mygit:contributions-updated", onContribUpdated);
    };
  }, [username]);

  // Convert daily map into 371-day chronological array (oldest -> today)
  const dailySeries = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const totalDays = 53 * 7;
    const out: number[] = [];
    for (let i = totalDays - 1; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, "0");
      const day = String(d.getDate()).padStart(2, "0");
      out.push(data?.daily?.[`${y}-${m}-${day}`] || 0);
    }
    return out;
  }, [data]);

  return (
    <ContributionSkyline
      title="Continuous Contribution Ledger"
      data={dailySeries}
      noun={["commit", "commits"]}
      sound={true}
      headerAction={
        onCreateRepo ? (
          <DitherButton type="button" size="sm" color="blue" bloom="low" onClick={onCreateRepo}>
            + New Repository
          </DitherButton>
        ) : undefined
      }
    />
  );
};
