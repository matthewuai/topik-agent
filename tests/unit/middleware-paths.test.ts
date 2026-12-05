import { describe, expect, it } from "vitest";
import { isPublicPath } from "@/lib/supabase/middleware";

describe("isPublicPath", () => {
  it.each(["/", "/login", "/auth/callback", "/api/health", "/api/cron/dispatch", "/manifest.webmanifest"])(
    "%s is public",
    (p) => expect(isPublicPath(p)).toBe(true),
  );
  it.each(["/today", "/settings", "/onboarding", "/api/reviews", "/admin", "/loginx"])("%s is protected", (p) =>
    expect(isPublicPath(p)).toBe(false),
  );
});
