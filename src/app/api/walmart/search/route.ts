import { searchProducts, walmartConfigured } from "@/lib/walmart/affiliate";
import { userFromRequest } from "@/lib/supabase/server";

export async function GET(req: Request) {
  if (!(await userFromRequest(req))) return Response.json({ error: "Sign in first." }, { status: 401 });
  if (!walmartConfigured()) return Response.json({ error: "Walmart search isn’t set up yet." }, { status: 503 });
  const q = new URL(req.url).searchParams.get("q")?.trim();
  if (!q) return Response.json({ items: [] });
  try {
    return Response.json({ items: await searchProducts(q, 12) });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Search failed." }, { status: 502 });
  }
}
