import "server-only";
import { createSign } from "node:crypto";

/*
 * Walmart Affiliate API (walmart.io). Requests are signed with your RSA
 * private key; it must never reach the browser, so this file is server only.
 *
 * Note: the Affiliate API reports online availability, not stock at a
 * specific store. Walmart still swaps or flags items at pickup.
 */

const BASE = "https://developer.api.walmart.com/api-proxy/service/affil/product/v2";

export interface WalmartItem {
  itemId: string;
  name: string;
  salePrice: number | null;
  size: string | null;
  image: string | null;
  productUrl: string;
  inStock: boolean | null;
}

export function walmartConfigured(): boolean {
  return Boolean(process.env.WALMART_CONSUMER_ID && process.env.WALMART_PRIVATE_KEY);
}

function headers(): Record<string, string> {
  const consumerId = process.env.WALMART_CONSUMER_ID!;
  const keyVersion = process.env.WALMART_KEY_VERSION || "1";
  const privateKey = process.env.WALMART_PRIVATE_KEY!.replace(/\\n/g, "\n");
  const timestamp = Date.now().toString();

  // Walmart signs the header values in header-name order, each followed by a newline.
  const signer = createSign("RSA-SHA256");
  signer.update(`${consumerId}\n${timestamp}\n${keyVersion}\n`);
  const signature = signer.sign(privateKey, "base64");

  return {
    "WM_CONSUMER.ID": consumerId,
    "WM_CONSUMER.INTIMESTAMP": timestamp,
    "WM_SEC.KEY_VERSION": keyVersion,
    "WM_SEC.AUTH_SIGNATURE": signature,
    Accept: "application/json",
  };
}

async function get(path: string, params: Record<string, string>): Promise<unknown> {
  const url = new URL(BASE + path);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  if (process.env.WALMART_PUBLISHER_ID) url.searchParams.set("publisherId", process.env.WALMART_PUBLISHER_ID);
  const res = await fetch(url, { headers: headers(), cache: "no-store" });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Walmart API ${res.status}: ${body.slice(0, 200)}`);
  }
  return res.json();
}

type RawItem = {
  itemId: number | string;
  name?: string;
  salePrice?: number;
  size?: string;
  mediumImage?: string;
  thumbnailImage?: string;
  productUrl?: string;
  stock?: string;
  availableOnline?: boolean;
};

function normalize(raw: RawItem): WalmartItem {
  const stock = raw.stock?.toLowerCase();
  return {
    itemId: String(raw.itemId),
    name: raw.name ?? "Walmart item",
    salePrice: typeof raw.salePrice === "number" ? raw.salePrice : null,
    size: raw.size ?? null,
    image: raw.mediumImage ?? raw.thumbnailImage ?? null,
    productUrl: `https://www.walmart.com/ip/${raw.itemId}`,
    inStock: stock ? stock !== "not available" : raw.availableOnline ?? null,
  };
}

export async function searchProducts(query: string, limit = 10): Promise<WalmartItem[]> {
  const data = (await get("/search", { query, numItems: String(limit) })) as { items?: RawItem[] };
  return (data.items ?? []).map(normalize);
}

/** Current price and availability for up to 20 items per request. */
export async function lookupItems(itemIds: string[]): Promise<WalmartItem[]> {
  const out: WalmartItem[] = [];
  for (let i = 0; i < itemIds.length; i += 20) {
    const batch = itemIds.slice(i, i + 20);
    const data = (await get("/items", { ids: batch.join(",") })) as { items?: RawItem[] };
    out.push(...(data.items ?? []).map(normalize));
  }
  return out;
}
