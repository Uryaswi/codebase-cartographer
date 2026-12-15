import { describe, expect, it } from "vitest";

import {
  DEFAULT_SIGNED_IN_PATH,
  isProtectedPath,
  safeCallbackUrl,
  signInRedirectPath,
} from "@/lib/auth/routes";

describe("isProtectedPath", () => {
  it.each(["/w", "/w/", "/w/acme", "/w/acme/projects/api", "/w/acme?tab=coupling"])(
    "protects workspace route %s",
    (path) => {
      expect(isProtectedPath(path)).toBe(true);
    },
  );

  it.each(["/", "/signin", "/api/auth/callback/github", "/workshop", "/wx", "/about/w", ""])(
    "leaves %s public",
    (path) => {
      expect(isProtectedPath(path)).toBe(false);
    },
  );
});

describe("safeCallbackUrl", () => {
  it.each(["/w", "/w/acme/projects/api?tab=coupling", "/"])("keeps same-origin path %s", (p) => {
    expect(safeCallbackUrl(p)).toBe(p);
  });

  it.each([
    ["missing", undefined],
    ["null", null],
    ["empty", ""],
    ["absolute URL", "https://evil.example/w"],
    ["protocol-relative URL", "//evil.example/w"],
    ["backslash trick", "/\\evil.example"],
    ["javascript: URL", "javascript:alert(1)"],
    ["relative path without slash", "w/acme"],
  ])("falls back to the default for a %s callback", (_label, raw) => {
    expect(safeCallbackUrl(raw)).toBe(DEFAULT_SIGNED_IN_PATH);
  });
});

describe("signInRedirectPath", () => {
  it("sends the user to /signin with the original path as callbackUrl", () => {
    expect(signInRedirectPath("/w/acme")).toBe("/signin?callbackUrl=%2Fw%2Facme");
  });

  it("keeps the query string inside the encoded callbackUrl", () => {
    expect(signInRedirectPath("/w/acme?tab=coupling")).toBe(
      "/signin?callbackUrl=%2Fw%2Facme%3Ftab%3Dcoupling",
    );
  });
});
