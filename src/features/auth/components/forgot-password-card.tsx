"use client";

import Link from "next/link";
import { useState } from "react";
import { Loader2, Mail, MailCheck, TriangleAlert } from "lucide-react";

import { useI18n } from "@/lib/i18n";

import { AuthError } from "./auth-error";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardTitle,
  CardHeader,
  CardContent,
  CardDescription,
} from "@/components/ui/card";
import { Campo } from "@/components/ui/campo";
import {
  CLASSI_CARD_ACCESSO,
  CLASSI_TITOLO_SFUMATO,
  PiedeLegale,
} from "./stile-accesso";
import { enAuth } from "@/lib/i18n/en-auth";
import { registraDizionarioExtra } from "@/lib/i18n/extra";

// Le stringhe di questa superficie vivono fuori dal pacchetto iniziale
// (voce 32): chi le mostra le registra all'import. Sincrono di proposito —
// un caricamento pigro farebbe comparire le chiavi grezze per un istante.
registraDizionarioExtra(enAuth);

type State = "idle" | "loading" | "sent" | "not-configured" | "error";

export const ForgotPasswordCard = () => {
  const { t } = useI18n();
  const [email, setEmail] = useState("");
  const [state, setState] = useState<State>("idle");

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setState("loading");
    try {
      const res = await fetch("/api/users/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const json = await res.json();
      if (json?.data?.sent) setState("sent");
      else if (json?.data?.reason === "not-configured") setState("not-configured");
      else setState("error");
    } catch {
      setState("error");
    }
  };

  return (
    <Card className={`w-full h-full p-8 ${CLASSI_CARD_ACCESSO}`}>
      <CardHeader className="px-0 pt-0">
        <CardTitle className={CLASSI_TITOLO_SFUMATO}>{t("auth.forgot")}</CardTitle>
        <CardDescription>{t("auth.forgot.desc")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5 px-0 pb-0">
        {state === "sent" && (
          <div className="bg-emerald-500/10 p-3 rounded-md flex items-start gap-x-2 text-sm text-emerald-700">
            <MailCheck className="size-4 mt-0.5 shrink-0" />
            <p>{t("auth.forgot.sent")}</p>
          </div>
        )}
        {state === "not-configured" && (
          <div className="bg-amber-500/10 p-3 rounded-md flex items-start gap-x-2 text-sm text-amber-700">
            <TriangleAlert className="size-4 mt-0.5 shrink-0" />
            <p>{t("auth.forgot.notConfigured")}</p>
          </div>
        )}
        {state === "error" && (
          <AuthError>{t("auth.error.generic")}</AuthError>
        )}

        {state !== "sent" && (
          <form onSubmit={onSubmit} className="space-y-2.5">
            <Campo
              etichetta={t("auth.email")}
              icona={<Mail />}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              type="email"
              disabled={state === "loading"}
              required
            />
            <Button
              className="w-full"
              type="submit"
              size="lg"
              disabled={state === "loading"}
            >
              {state === "loading" ? (
                <Loader2 className="mr-2 size-5 animate-spin" />
              ) : (
                t("auth.forgot.submit")
              )}
            </Button>
          </form>
        )}

        <p className="text-min text-muted-foreground">
          {t("auth.forgot.remembered")}{" "}
          <Link href="/sign-in">
            <span className="text-marchio-testo hover:underline">{t("auth.backToSignin")}</span>
          </Link>
        </p>

        <PiedeLegale />
      </CardContent>
    </Card>
  );
};
