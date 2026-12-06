import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { createClient } from "@/lib/supabase/server";
import { safeNextPath } from "@/schemas/profile";
import { signInWithGoogle } from "./actions";
import { LoginForm } from "./login-form";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const { next, error } = await searchParams;
  const db = await createClient();
  const {
    data: { user },
  } = await db.auth.getUser();
  if (user) redirect(safeNextPath(next));

  const t = await getTranslations("login");
  const googleEnabled = process.env.NEXT_PUBLIC_AUTH_GOOGLE === "true";
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-4 py-12">
      <Card>
        <CardHeader>
          <CardTitle className="text-xl">{t("title")}</CardTitle>
          <p className="text-sm text-muted-foreground">{t("subtitle")}</p>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {error ? (
            <p role="alert" className="text-sm text-destructive">
              {t("callbackError")}
            </p>
          ) : null}
          <LoginForm next={next} />
          {googleEnabled ? (
            <form action={signInWithGoogle}>
              <input type="hidden" name="next" value={next ?? ""} />
              <Button type="submit" variant="outline" className="w-full">
                {t("google")}
              </Button>
            </form>
          ) : null}
        </CardContent>
      </Card>
    </main>
  );
}
