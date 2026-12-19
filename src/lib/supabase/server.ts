import "server-only";
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "./client";
import { createClient } from "@supabase/supabase-js";

/** Returns the signed-in user for a request carrying `Authorization: Bearer <access token>`, or null. */
export async function userFromRequest(req: Request) {
  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return null;
  const client = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false },
  });
  const { data, error } = await client.auth.getUser(token);
  return error ? null : data.user;
}
