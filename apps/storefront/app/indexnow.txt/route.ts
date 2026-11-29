import { env } from "@/env";

// Read on each request, so Hostinger's runtime env sets the key without a rebuild.
export const dynamic = "force-dynamic";

/**
 * /indexnow.txt: the IndexNow key (indexnow.org). Search engines fetch it to check that pings
 * from the admin (apps/admin/lib/indexnow.ts) come from the site's owner. No key: 404.
 */
export function GET() {
  if (!env.INDEXNOW_KEY) return new Response("Not found", { status: 404 });
  return new Response(env.INDEXNOW_KEY, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
