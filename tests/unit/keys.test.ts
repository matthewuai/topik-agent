import * as webpush from "web-push";
import { describe, expect, it } from "vitest";
import { generateSecret, generateVapidKeys } from "@/lib/keys";

describe("key generation", () => {
  it("produces VAPID keys web-push accepts", async () => {
    const k = await generateVapidKeys();
    expect(() => webpush.setVapidDetails("mailto:test@example.com", k.publicKey, k.privateKey)).not.toThrow();
    const headers = webpush.getVapidHeaders("https://fcm.googleapis.com", "mailto:test@example.com", k.publicKey, k.privateKey, "aes128gcm");
    expect(headers.Authorization).toMatch(/^vapid t=/);
  });
  it("produces a 64-char hex CRON_SECRET", () => {
    expect(generateSecret()).toMatch(/^[0-9a-f]{64}$/);
    expect(generateSecret()).not.toBe(generateSecret());
  });
});
