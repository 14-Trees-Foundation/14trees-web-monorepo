"use client";

import { useEffect, useState } from "react";
import { apiClient } from "~/api/apiClient";
import type { PublicGiftingPage } from "~/api/giftingTypes";

// Matches the backend's 60 s cache: asking more often returns the same numbers.
const REFRESH_MS = 60 * 1000;

// Live totals for a gifting page. Each figure is shown only when the page's admin turned it on.
export default function GiftingTracker({
  page,
  refreshKey,
}: {
  page: PublicGiftingPage;
  // Changing it fetches again at once (e.g. right after this guest paid).
  refreshKey: string;
}) {
  const [latest, setLatest] = useState(page);

  useEffect(() => {
    let cancelled = false;
    const refresh = async () => {
      if (document.visibilityState === "hidden") return;
      try {
        const next = await apiClient.getGiftingPage(page.slug);
        if (!cancelled) setLatest(next);
      } catch {
        // Keep the last numbers; the next tick tries again.
      }
    };
    // At once: the server-rendered page can be older than the totals.
    void refresh();
    const timer = setInterval(refresh, REFRESH_MS);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      cancelled = true;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [page.slug, refreshKey]);

  const figures: { key: string; value: number; label: string }[] = [];
  if (latest.sections?.includes("trees_tracker")) {
    const trees = latest.trees_so_far;
    figures.push({
      key: "trees",
      value: trees,
      label: trees === 1 ? "tree planted" : "trees planted",
    });
  }
  if (
    latest.sections?.includes("contributors_tracker") &&
    typeof latest.contributors_count === "number"
  ) {
    const people = latest.contributors_count;
    figures.push({
      key: "contributors",
      value: people,
      label: people === 1 ? "contributor" : "contributors",
    });
  }
  if (figures.length === 0) return null;

  return (
    <dl
      aria-live="polite"
      className="flex divide-x divide-gray-100 rounded-3xl bg-white py-5 shadow-xl shadow-green-900/10 ring-1 ring-black/5"
    >
      {figures.map((figure) => (
        <div
          key={figure.key}
          className="flex flex-1 flex-col-reverse items-center px-3 text-center"
        >
          <dt className="mt-1 text-sm text-gray-600">{figure.label}</dt>
          <dd className="text-3xl font-extrabold tabular-nums text-green-800 sm:text-4xl">
            {figure.value.toLocaleString("en-IN")}
          </dd>
        </div>
      ))}
    </dl>
  );
}
