"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase/client";

export interface WalmartItem {
  itemId: string;
  name: string;
  salePrice: number | null;
  size: string | null;
  image: string | null;
  productUrl: string;
  inStock: boolean | null;
}

let statusPromise: Promise<boolean> | null = null;

/** Whether the server has Walmart API keys. Fetched once per page load. */
export function useWalmartConfigured(): boolean | null {
  const [configured, setConfigured] = useState<boolean | null>(null);
  useEffect(() => {
    statusPromise ??= fetch("/api/walmart/status")
      .then((r) => r.json())
      .then((d: { configured?: boolean }) => !!d.configured)
      .catch(() => false);
    statusPromise.then(setConfigured);
  }, []);
  return configured;
}

async function authHeaders(): Promise<Record<string, string>> {
  const { data } = await supabase().auth.getSession();
  return data.session ? { Authorization: `Bearer ${data.session.access_token}` } : {};
}

export async function searchWalmart(q: string): Promise<WalmartItem[]> {
  const res = await fetch(`/api/walmart/search?q=${encodeURIComponent(q)}`, { headers: await authHeaders() });
  const data = (await res.json()) as { items?: WalmartItem[]; error?: string };
  if (!res.ok) throw new Error(data.error ?? "Search failed.");
  return data.items ?? [];
}

export async function lookupWalmart(ids: string[]): Promise<WalmartItem[]> {
  const res = await fetch("/api/walmart/items", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(await authHeaders()) },
    body: JSON.stringify({ ids }),
  });
  const data = (await res.json()) as { items?: WalmartItem[]; error?: string };
  if (!res.ok) throw new Error(data.error ?? "Lookup failed.");
  return data.items ?? [];
}
