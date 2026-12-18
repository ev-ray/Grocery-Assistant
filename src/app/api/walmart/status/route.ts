import { walmartConfigured } from "@/lib/walmart/affiliate";

export async function GET() {
  return Response.json({ configured: walmartConfigured() });
}
