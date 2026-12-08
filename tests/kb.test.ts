import { describe, expect, it } from "vitest";
import { getNextKbCode } from "@/modules/kb/kb-store";
import { KB_AUDIENCE_META, MOCK_KB_ARTICLES } from "@/modules/kb/mock-kb";

describe("Knowledge Base module", () => {
  it("provides public portal articles and internal IT SOPs", () => {
    const portalArticles = MOCK_KB_ARTICLES.filter(
      (a) => a.audience === "public_portal" && a.isPublished,
    );
    const internalArticles = MOCK_KB_ARTICLES.filter(
      (a) => a.audience === "internal_it",
    );

    expect(portalArticles.length).toBeGreaterThanOrEqual(3);
    expect(internalArticles.length).toBeGreaterThanOrEqual(1);
    expect(KB_AUDIENCE_META.public_portal.label).toBe("Portal & Staff");
  });

  it("generates sequential KB article codes", () => {
    const nextCode = getNextKbCode(MOCK_KB_ARTICLES);
    expect(nextCode).toBe(`KB-IT-${String(MOCK_KB_ARTICLES.length + 1).padStart(3, "0")}`);
  });
});
