import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { textKey } from "./keys";

const PAGES = ["index", "about", "service", "appoinment", "contact"];

describe("footer admin button", () => {
  it("every page footer links to the admin panel", () => {
    for (const page of PAGES) {
      const html = readFileSync(resolve("src/site", `${page}.html`), "utf8");
      const footer = html.slice(html.lastIndexOf('<footer class="lm-footer">'));
      const button = footer.match(/<a class="lm-footer__admin"[^>]*>/);
      expect(button, `${page}.html has no admin button in its footer`).not.toBeNull();
      expect(button![0]).toContain('href="/admin"');
      // The editor must leave it clickable instead of turning it into a text box.
      expect(button![0]).toContain("data-no-edit");
    }
  });

  it("the Arabic snapshot translates the button", () => {
    const snapshot = JSON.parse(
      readFileSync(resolve("src/lib/site-content/fallback.generated.json"), "utf8"),
    );
    expect(snapshot.langs.ar[textKey("Admin")]).toBe("الإدارة");
    expect(snapshot.langs.ar[textKey("Admin panel")]).toBe("لوحة الإدارة");
  });
});
