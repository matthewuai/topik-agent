"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";

// The push worker gets a scope with no pages under it, so it never controls (or interferes with)
// app navigations or server-action requests; it only receives push events.
const SW_SCOPE = "/push/";

type State = "loading" | "unsupported" | "unconfigured" | "denied" | "off" | "on" | "error";

function urlBase64ToUint8Array(base64: string): Uint8Array<ArrayBuffer> {
  const padded = (base64 + "=".repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(padded);
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

export function PushToggle({ publicKey }: { publicKey: string | null }) {
  const t = useTranslations("settings.push");
  const [state, setState] = useState<State>("loading");

  useEffect(() => {
    let cancelled = false;
    async function detect(): Promise<State> {
      if (!("serviceWorker" in navigator) || !("PushManager" in window)) return "unsupported";
      if (!publicKey) return "unconfigured";
      if (Notification.permission === "denied") return "denied";
      // Only look up an existing registration here; the worker is registered when the learner opts in.
      const reg = await navigator.serviceWorker.getRegistration(SW_SCOPE);
      return (await reg?.pushManager.getSubscription()) ? "on" : "off";
    }
    detect()
      .catch((): State => "error")
      .then((s) => {
        if (!cancelled) setState(s);
      });
    return () => {
      cancelled = true;
    };
  }, [publicKey]);

  async function enable() {
    if (!publicKey) return;
    setState("loading");
    try {
      const reg = await navigator.serviceWorker.register("/sw.js", { scope: SW_SCOPE });
      const perm = await Notification.requestPermission();
      if (perm !== "granted") return setState(perm === "denied" ? "denied" : "off");
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(publicKey) });
      const res = await fetch("/api/push/subscribe", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(sub.toJSON()) });
      setState(res.ok ? "on" : "error");
    } catch {
      setState("error");
    }
  }

  async function disable() {
    setState("loading");
    try {
      const reg = await navigator.serviceWorker.getRegistration(SW_SCOPE);
      const sub = await reg?.pushManager.getSubscription();
      if (sub) {
        await fetch("/api/push/subscribe", { method: "DELETE", headers: { "content-type": "application/json" }, body: JSON.stringify({ endpoint: sub.endpoint }) });
        await sub.unsubscribe();
      }
      setState("off");
    } catch {
      setState("error");
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <p className="text-sm text-muted-foreground" aria-live="polite">{t(`state.${state}`)}</p>
      {state === "off" ? <Button onClick={enable}>{t("enable")}</Button> : null}
      {state === "on" ? <Button variant="outline" onClick={disable}>{t("disable")}</Button> : null}
    </div>
  );
}
