import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const css = readFileSync(resolve("public", "cta-luxe.css"), "utf8");

describe("closing CTA panel", () => {
  it("loads the panel stylesheet on the served home page", async () => {
    const { renderSitePage } = await import("./render.server");
    const res = await renderSitePage(new Request("http://x/index.html"), "index");
    expect(await res.text()).toContain('<link rel="stylesheet" href="/cta-luxe.css" />');
  });

  it("frames the closing block as a gold-bordered box that clips its own light", () => {
    const panel = css.match(/\.page-index \.x-cta \.x-cta__stage\s*\{[^}]*\}/);
    expect(panel, "the panel rule is missing").toBeTruthy();
    expect(panel![0]).toContain("overflow: hidden !important");
    expect(panel![0]).toContain("border: 1px solid rgba(184, 149, 94, 0.42) !important");
  });

  it("hides the box until it scrolls into view, then curtains it in", () => {
    expect(css).toMatch(/html\.js \.page-index \.x-cta:not\(\.cx-in\) \.x-cta__stage\s*\{[^}]*opacity: 0/);
    expect(css).toContain("clip-path: inset(0 0 100% 0 round 4px)");
  });

  it("stops every panel loop for visitors who ask for less motion", () => {
    const calm = css.match(/@media \(prefers-reduced-motion: reduce\) \{[\s\S]*?\n\}/);
    expect(calm, "the reduced-motion block is missing").toBeTruthy();
    expect(calm![0]).toContain("animation: none !important");
  });
});
