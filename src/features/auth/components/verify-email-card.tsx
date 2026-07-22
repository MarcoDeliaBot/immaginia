"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { BadgeCheck, Loader2, TriangleAlert } from "lucide-react";

import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardTitle,
  CardHeader,
  CardContent,
  CardDescription,
} from "@/components/ui/card";

// Verifica email ([A14]): la pagina aperta dal link conferma da sola il token
// (POST /api/users/verify-email) e mostra esito. Funziona loggati o meno.
export const VerifyEmailCard = () => {
  const { t } = useI18n();
  const params = useSearchParams();
  const token = params.get("token") ?? "";
  const [state, setState] = useState<"loading" | "ok" | "error">("loading");
  const ran = useRef(false);

  useEffect(() => {
    if (ran.current) return;
    ran.current = true;
    if (!token) {
      setState("error");
      return;
    }
    (async () => {
      try {
        const res = await fetch("/api/users/verify-email", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token }),
        });
        setState(res.ok ? "ok" : "error");
      } catch {
        setState("error");
      }
    })();
  }, [token]);

  return (
    <Card className="w-full h-full p-8">
      <CardHeader className="px-0 pt-0">
        <CardTitle>{t("auth.verify.title")}</CardTitle>
        <CardDescription>
          {state === "loading"
            ? t("auth.verify.checking")
            : state === "ok"
              ? t("auth.verify.okDesc")
              : t("auth.verify.errDesc")}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5 px-0 pb-0">
        {state === "loading" && (
          <div className="flex items-center gap-x-2 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" />
            <p>{t("auth.verify.checking")}</p>
          </div>
        )}
        {state === "ok" && (
          <div
            data-testid="verify-ok"
            className="bg-emerald-500/10 p-3 rounded-md flex items-center gap-x-2 text-sm text-emerald-700"
          >
            <BadgeCheck className="size-4" />
            <p>{t("auth.verify.okMsg")}</p>
          </div>
        )}
        {state === "error" && (
          <div
            data-testid="verify-error"
            className="bg-destructive/15 p-3 rounded-md flex items-center gap-x-2 text-sm text-destructive"
          >
            <TriangleAlert className="size-4" />
            <p>{t("auth.verify.errMsg")}</p>
          </div>
        )}
        {state !== "loading" && (
          <Link href={state === "ok" ? "/dashboard" : "/account"}>
            <Button className="w-full" size="lg">
              {state === "ok" ? t("auth.verify.goDashboard") : t("auth.verify.goAccount")}
            </Button>
          </Link>
        )}
      </CardContent>
    </Card>
  );
};
