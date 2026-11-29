import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/server", () => ({ after: vi.fn() }));
vi.mock("@/env", () => ({ env: { STOREFRONT_URL: "https://shop.test" } }));

const { bothLanguages, indexNowBody } = await import("./indexnow");

describe("bothLanguages", () => {
  it("adds the English address of each path, home as /en", () => {
    expect(bothLanguages(["/", "/pickles/aam-borfi"])).toEqual([
      "/",
      "/en",
      "/pickles/aam-borfi",
      "/en/pickles/aam-borfi",
    ]);
  });
  it("drops repeats", () => {
    expect(bothLanguages(["/shop", "/shop"])).toEqual(["/shop", "/en/shop"]);
  });
});

describe("indexNowBody", () => {
  const key = "a1b2c3d4e5f6";

  it("builds the IndexNow request for a public storefront", () => {
    expect(indexNowBody("https://acharkuthi.store", key, ["/", "/shop/mango"])).toEqual({
      host: "acharkuthi.store",
      key,
      keyLocation: "https://acharkuthi.store/indexnow.txt",
      urlList: [
        "https://acharkuthi.store",
        "https://acharkuthi.store/en",
        "https://acharkuthi.store/shop/mango",
        "https://acharkuthi.store/en/shop/mango",
      ],
    });
  });
  it("ignores a trailing slash on the storefront address", () => {
    expect(indexNowBody("https://acharkuthi.store/", key, ["/shop"])?.urlList).toEqual([
      "https://acharkuthi.store/shop",
      "https://acharkuthi.store/en/shop",
    ]);
  });
  it("is off without a key, paths, https or a public host", () => {
    expect(indexNowBody("https://acharkuthi.store", undefined, ["/shop"])).toBeNull();
    expect(indexNowBody("https://acharkuthi.store", key, [])).toBeNull();
    expect(indexNowBody("http://acharkuthi.store", key, ["/shop"])).toBeNull();
    expect(indexNowBody("https://localhost:3000", key, ["/shop"])).toBeNull();
    expect(indexNowBody("https://shop.test", key, ["/shop"])).toBeNull();
  });
});
