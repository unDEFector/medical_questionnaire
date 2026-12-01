import { describe, expect, it } from "vitest";
import { cn, formatDate } from "./utils";

describe("cn", () => {
  it("combines classes and removes empty values", () => {
    expect(cn("card", false, undefined, "active")).toBe("card active");
  });
});

describe("formatDate", () => {
  it("formats an API date", () => {
    expect(formatDate("2026-03-15T10:00:00Z")).toContain("2026");
  });

  it("handles a missing date", () => {
    expect(formatDate(null)).toBe("—");
  });
});
