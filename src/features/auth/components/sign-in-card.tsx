"use client";

import Link from "next/link";
import { useState } from "react";
import { signIn } from "next-auth/react";
import { FaGithub } from "react-icons/fa";
import { FcGoogle } from "react-icons/fc";
import { Loader2, Lock, Mail, TriangleAlert } from "lucide-react";
import { useSearchParams } from "next/navigation";

import { useI18n } from "@/lib/i18n";

import { AuthError } from "./auth-error";
import { chiaveErroreAuth } from "@/features/auth/error-key";
import { useOAuthProviders } from "@/features/auth/hooks/use-oauth-providers";

import { Button } from "@/components/ui/button";
import { Card, CardTitle, CardHeader, CardContent, CardDescription } from "@/components/ui/card";
import { Campo } from "@/components/ui/campo";
import {
  CLASSI_CARD_ACCESSO,
  CLASSI_TITOLO_SFUMATO,
  DivisoreAccesso,
} from "./stile-accesso";
import { enAuth } from "@/lib/i18n/en-auth";
import { registraDizionarioExtra } from "@/lib/i18n/extra";

// Le stringhe di questa superficie vivono fuori dal pacchetto iniziale
// (voce 32): chi le mostra le registra all'import. Sincrono di proposito —
// un caricamento pigro farebbe comparire le chiavi grezze per un istante.
registraDizionarioExtra(enAuth);

export const SignInCard = () => {
  const { t } = useI18n();
  const oauth = useOAuthProviders();
  const [loading, setLoading] = useState(false);
  const [loadingGithub, setLoadingGithub] = useState(false);
  const [loadingGoogle, setLoadingGoogle] = useState(false);
  const [loadingLogin, setLoadingLogin] = useState(false);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const params = useSearchParams();
  const error = params.get("error");

  const onCredentialSignIn = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setLoadingLogin(true);

    signIn("credentials", {
      email: email,
      password: password,
      callbackUrl: "/dashboard",
    });
  };

  const onProviderSignIn = (provider: "github" | "google") => {
    setLoading(true);
    setLoadingGithub(provider === "github");
    setLoadingGoogle(provider === "google");

    signIn(provider, { callbackUrl: "/dashboard" });
  };

  return (
    <Card className={`h-full w-full p-5 sm:p-8 ${CLASSI_CARD_ACCESSO}`}>
      <CardHeader className="px-0 pt-0">
        <CardTitle className={CLASSI_TITOLO_SFUMATO}>{t("auth.signin.title")}</CardTitle>
        <CardDescription>{t("auth.signin.desc")}</CardDescription>
      </CardHeader>
      {/* ⚠️ NON PIÙ UN MESSAGGIO SOLO PER TUTTI GLI ERRORI (5/8, Marco).
          Qui c'era `t("auth.error.invalid")` fisso: chi tornava da Google con
          `OAuthAccountNotLinked` leggeva «Email o password non validi» e
          riprovava la password — che era giusta. La mappa sta in
          `features/auth/error-key.ts`, col perché di ogni caso. */}
      {!!error && (
        <AuthError className="mb-6">{t(chiaveErroreAuth(error))}</AuthError>
      )}
      <CardContent className="space-y-5 px-0 pb-0">
        <form onSubmit={onCredentialSignIn} className="space-y-2.5">
          <Campo
            etichetta={t("auth.email")}
            icona={<Mail />}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            type="email"
            disabled={loading || loadingLogin}
            required
          />
          <Campo
            etichetta={t("auth.password")}
            icona={<Lock />}
            conOcchio
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={loading || loadingLogin}
            required
          />
          <div className="flex justify-end -mt-0.5">
            <Link href="/forgot-password">
              <span className="text-min text-primary hover:underline">
                {t("auth.forgot")}
              </span>
            </Link>
          </div>
          <Button className="w-full" type="submit" size="lg" disabled={loading}>
            {loadingLogin ? (
              <Loader2 className="mr-2 size-5 top-2.5 left-2.5 animate-spin" />
            ) : (
              t("auth.signin")
            )}
          </Button>
        </form>
        {/* Bottoni social solo se il provider è davvero configurato (#52):
            niente pulsante morto che manderebbe in errore. */}
        {oauth.any && (
          <>
            <DivisoreAccesso />
            <div className="flex flex-col gap-y-2.5">
              {oauth.google && (
                <Button
                  onClick={() => onProviderSignIn("google")}
                  size="lg"
                  variant="outline"
                  className="w-full relative"
                  disabled={loading}
                >
                  {loadingGoogle ? (
                    <Loader2 className="mr-2 size-5 top-2.5 left-2.5 absolute animate-spin" />
                  ) : (
                    <FcGoogle className="mr-2 size-5 top-2.5 left-2.5 absolute" />
                  )}
                  {t("auth.continueWith", { provider: "Google" })}
                </Button>
              )}
              {oauth.github && (
                <Button
                  onClick={() => onProviderSignIn("github")}
                  size="lg"
                  variant="outline"
                  disabled={loading}
                  className="w-full relative"
                >
                  {loadingGithub ? (
                    <Loader2 className="mr-2 size-5 top-2.5 left-2.5 absolute animate-spin" />
                  ) : (
                    <FaGithub className="mr-2 size-5 top-2.5 left-2.5 absolute" />
                  )}
                  {t("auth.continueWith", { provider: "GitHub" })}
                </Button>
              )}
            </div>
          </>
        )}
        <p className="text-min text-muted-foreground">
          {t("auth.noAccount")}{" "}
          <Link href="/sign-up" onClick={() => setLoading(true)}>
            <span className="text-primary hover:underline">{t("auth.signup")}</span>
          </Link>
        </p>
        {/* Trasparenza anche sulla pagina di ACCESSO (non solo registrazione):
            link a privacy e termini — segnali di legittimità del sito. */}
        <p className="text-min text-muted-foreground">
          <Link href="/privacy" className="text-primary hover:underline">
            {t("footer.privacy")}
          </Link>
          {" · "}
          <Link href="/termini" className="text-primary hover:underline">
            {t("footer.terms")}
          </Link>
        </p>
      </CardContent>
    </Card>
  );
};
