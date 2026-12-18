import { lookupItems, walmartConfigured } from "@/lib/walmart/affiliate";
import { userFromRequest } from "@/lib/supabase/server";

/** Current price and availability for the given item IDs. */
export async function POST(req: Request) {
  if (!(await userFromRequest(req))) return Response.json({ error: "Sign in first." }, { status: 401 });
  if (!walmartConfigured()) return Response.json({ error: "Walmart lookups aren’t set up yet." }, { status: 503 });
  const body = (await req.json().catch(() => ({}))) as { ids?: unknown };
  const ids = Array.isArray(body.ids) ? body.ids.filter((x): x is string => typeof x === "string" && /^\d{5,12}$/.test(x)) : [];
  if (ids.length === 0) return Response.json({ items: [] });
  try {
    return Response.json({ items: await lookupItems(ids.slice(0, 200)) });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Lookup failed." }, { status: 502 });
  }
}
