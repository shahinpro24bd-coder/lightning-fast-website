import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const home = readFileSync(resolve("src/site/index.html"), "utf8");
const renderer = readFileSync(resolve("src/lib/site-content/render.server.ts"), "utf8");
const aboutCss = readFileSync(resolve("public/about-luxe.css"), "utf8");

const sectionStart = home.indexOf('<section class="x-sec x-about ab2"');
const sectionEnd = home.indexOf('<section class="x-sec x-treat"', sectionStart);
const about = home.slice(sectionStart, sectionEnd);

describe("home About section keeps its original design", () => {
  it("renders the ab2 section between the hero and the treatments", () => {
    expect(sectionStart).toBeGreaterThan(-1);
    expect(sectionEnd).toBeGreaterThan(sectionStart);
    expect(about).toContain('class="ab2__media" data-ab2-media');
    expect(about).toContain('class="ab2__photo"');
    expect(about).not.toContain('ab2__seal');
    expect(about).toContain('class="ab2__inset"');
    expect(about).toContain('class="ab2__vertical"');
  });

  it("keeps the four treatment links and the counted years", () => {
    const links = about.match(/<li><a href="service\.html">[\s\S]*?<\/a><\/li>/g) ?? [];
    expect(links).toHaveLength(4);
    for (const name of ["Porcelain Veneers", "Hollywood Smile", "Digital Smile Design", "Teeth Whitening"]) {
      expect(about).toContain(name);
    }
    expect(about).toContain('<b><span data-count="10">10</span>+</b>');
  });

  it("loads no replacement About markup, script or stylesheet rules", () => {
    expect(home).not.toContain("abx");
    expect(renderer).not.toContain("about-x.js");
    expect(aboutCss).toContain(".ab2");
    expect(aboutCss).not.toContain("abx");
  });
});
