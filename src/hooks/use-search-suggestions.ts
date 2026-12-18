"use client";

import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";

export interface SearchSuggestionData {
  products: Array<{
    id: number;
    name: string;
    slug: string;
    formattedPrice: string;
    image: { src: string; alt: string } | null;
    brands: Array<{ id: number; name: string; slug: string }>;
  }>;
  categories: Array<{ id: number; name: string; slug: string }>;
}

export function useSearchSuggestions(value: string, enabled = true) {
  const [query, setQuery] = useState("");

  useEffect(() => {
    const trimmed = value.trim();
    const timer = window.setTimeout(() => setQuery(trimmed), 120);
    return () => window.clearTimeout(timer);
  }, [value]);

  return {
    query,
    ...useQuery<SearchSuggestionData>({
      queryKey: ["search-suggest", query],
      enabled: enabled && query.length >= 2,
      staleTime: 5 * 60_000,
      gcTime: 15 * 60_000,
      placeholderData: (previous) => previous,
      retry: 1,
      queryFn: async ({ signal }) => {
        const response = await fetch(`/api/search?q=${encodeURIComponent(query)}`, {
          signal,
        });
        if (!response.ok) throw new Error("Search request failed");
        return (await response.json()) as SearchSuggestionData;
      },
    }),
  };
}
