"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { MailCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { sendMagicLink, type LoginState } from "./actions";

export function LoginForm({ next }: { next?: string }) {
  const t = useTranslations("login");
  const [state, action, pending] = useActionState<LoginState, FormData>(sendMagicLink, { status: "idle" });

  if (state.status === "sent") {
    return (
      <div role="status" className="flex flex-col items-center gap-2 rounded-xl border p-6 text-center">
        <MailCheck className="size-8 text-primary" aria-hidden />
        <p className="font-medium">{t("sentTitle")}</p>
        <p className="text-sm text-muted-foreground">{t("sentBody")}</p>
      </div>
    );
  }

  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="next" value={next ?? ""} />
      <Label htmlFor="email">{t("email")}</Label>
      <Input id="email" name="email" type="email" autoComplete="email" required placeholder="you@example.com" />
      {state.status === "error" ? (
        <p role="alert" className="text-sm text-destructive">
          {t(state.message === "invalid_email" ? "invalidEmail" : "sendFailed")}
        </p>
      ) : null}
      <Button type="submit" disabled={pending}>
        {pending ? t("sending") : t("sendLink")}
      </Button>
    </form>
  );
}
