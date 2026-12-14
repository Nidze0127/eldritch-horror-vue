import { statSync } from "node:fs";
import { describe, expect, it } from "vitest";
import * as catalog from "../src/index.js";

const publicRoot = new URL("../../../apps/web/public/", import.meta.url);

function collectResources(value: unknown, urls: Set<string>): void {
  if (typeof value === "string" && /^\/(?:cards|map|tokens|ancient-ones|monsters)\/[^?#]+\.(?:webp|png|jpe?g|svg)$/i.test(value)) {
    urls.add(value);
  } else if (value && typeof value === "object") {
    for (const child of Object.values(value)) collectResources(child, urls);
  }
}

describe("public catalog artwork", () => {
  it("resolves every generated catalog URL to a nonempty public file", () => {
    const urls = new Set<string>();
    collectResources(catalog, urls);
    expect(urls.size).toBeGreaterThan(300);
    const unavailable = [...urls].sort().filter(url => {
      const file = statSync(new URL(url.slice(1), publicRoot), { throwIfNoEntry: false });
      return !file?.isFile() || file.size === 0;
    });
    expect(unavailable).toEqual([]);
  });
});
