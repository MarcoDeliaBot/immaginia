"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { KeyRound, Loader2, Lock, TriangleAlert } from "lucide-react";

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

export const ResetPasswordCard = () => {
  const { t } = useI18n();
  const router = useRouter();
  const params = useSearchParams();
  const token = params.get("token") ?? "";

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");

    if (password !== confirm) {
      setError(t("auth.reset.mismatch"));
      return;
    }
    if (password.length < 8) {
      setError(t("auth.reset.tooShort"));
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/users/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      if (res.ok) {
        setDone(true);
        setTimeout(() => router.push("/sign-in"), 2200);
      } else {
        setError(t("auth.reset.invalidLink"));
      }
    } catch {
      setError(t("auth.error.generic"));
    }
    setLoading(false);
  };

  if (!token) {
    return (
      <Card className={`w-full h-full p-8 ${CLASSI_CARD_ACCESSO}`}>
        <CardHeader className="px-0 pt-0">
          <CardTitle className={CLASSI_TITOLO_SFUMATO}>{t("auth.reset.invalidTitle")}</CardTitle>
          <CardDescription>{t("auth.reset.invalidDesc")}</CardDescription>
        </CardHeader>
        <CardContent className="px-0 pb-0">
          <Link href="/forgot-password">
            <Button className="w-full" size="lg">
              {t("auth.reset.requestNew")}
            </Button>
          </Link>

          <PiedeLegale className="mt-5" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={`w-full h-full p-8 ${CLASSI_CARD_ACCESSO}`}>
      <CardHeader className="px-0 pt-0">
        <CardTitle className={CLASSI_TITOLO_SFUMATO}>{t("auth.reset.title")}</CardTitle>
        <CardDescription>{t("auth.reset.desc")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5 px-0 pb-0">
        {done && (
          <div className="bg-emerald-500/10 p-3 rounded-md flex items-center gap-x-2 text-sm text-emerald-700">
            <KeyRound className="size-4" />
            <p>{t("auth.reset.done")}</p>
          </div>
        )}
        {!!error && (
          <AuthError>{error}</AuthError>
        )}

        {!done && (
          <form onSubmit={onSubmit} className="space-y-2.5">
            <Campo
              etichetta={t("auth.reset.newPassword")}
              icona={<Lock />}
              conOcchio
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={loading}
              required
              minLength={8}
              maxLength={72}
            />
            <Campo
              etichetta={t("auth.reset.confirmPassword")}
              icona={<Lock />}
              conOcchio
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              disabled={loading}
              required
              minLength={8}
              maxLength={72}
            />
            <Button className="w-full" type="submit" size="lg" disabled={loading}>
              {loading ? (
                <Loader2 className="mr-2 size-5 animate-spin" />
              ) : (
                t("auth.reset.submit")
              )}
            </Button>
          </form>
        )}

        <PiedeLegale />
      </CardContent>
    </Card>
  );
};
