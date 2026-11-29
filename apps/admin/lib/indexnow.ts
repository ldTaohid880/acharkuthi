import "server-only";

import { after } from "next/server";
import { env } from "@/env";

/**
 * IndexNow (indexnow.org, owner request 2026-11-29): tells Bing, Yandex and the other IndexNow
 * engines right away when a shop page changes, so they recrawl it instead of waiting for the
 * sitemap. ChatGPT search leans on Bing's index, so this is mostly for AI assistants. Google does
 * not use IndexNow.
 *
 * The key is public by design: the storefront serves it at KEY_PATH so the engines can check the
 * ping came from the site's owner. Unset INDEXNOW_KEY, or a storefront that isn't a public https
 * address (local development), turns pinging off.
 */
export const INDEXNOW_ENDPOINT = "https://api.indexnow.org/indexnow";
/** Must match the storefront route app/indexnow.txt. */
export const KEY_PATH = "/indexnow.txt";

/** Each storefront path in both languages: Bangla unprefixed, English under /en. */
export function bothLanguages(paths: readonly string[]): string[] {
  return [...new Set(paths.flatMap((p) => [p, p === "/" ? "/en" : `/en${p}`]))];
}

/** Request body for the IndexNow API, or null when pinging is off for this storefront. */
export function indexNowBody(
  storefrontUrl: string,
  key: string | undefined,
  paths: readonly string[],
): { host: string; key: string; keyLocation: string; urlList: string[] } | null {
  if (!key || paths.length === 0) return null;
  const origin = new URL(storefrontUrl);
  if (
    origin.protocol !== "https:" ||
    /^(localhost|127\.|\[::1\])|\.(localhost|test)$/.test(origin.hostname)
  )
    return null;
  const url = (p: string) => new URL(p, origin).toString().replace(/\/$/, "");
  return {
    host: origin.hostname,
    key,
    keyLocation: url(KEY_PATH),
    urlList: bothLanguages(paths).map((p) => (p === "/" ? origin.origin : url(p))),
  };
}

/**
 * Pings IndexNow about these storefront paths (Bangla form, e.g. "/pickles/aam-borfi") after the
 * response is sent, so a slow or failing engine never delays or breaks a save.
 */
export function pingIndexNow(paths: readonly string[]): void {
  const body = indexNowBody(env.STOREFRONT_URL, env.INDEXNOW_KEY, paths);
  if (!body) return;
  after(async () => {
    try {
      const res = await fetch(INDEXNOW_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json; charset=utf-8" },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(10_000),
      });
      // 200 and 202 both mean accepted; anything else is only logged.
      if (!res.ok) console.error(`IndexNow ping failed: ${res.status} ${await res.text()}`);
    } catch (e) {
      console.error("IndexNow ping failed", e);
    }
  });
}
