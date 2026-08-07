"use client";

import Link from "next/link";
import { useState } from "react";
import { signIn } from "next-auth/react";
import { FaGithub } from "react-icons/fa";
import { FcGoogle } from "react-icons/fc";
import { Loader2, TriangleAlert } from "lucide-react";

import { useSignUp } from "@/features/auth/hooks/use-sign-up";

import { useI18n } from "@/lib/i18n";

import { AuthError } from "./auth-error";
import { useOAuthProviders } from "@/features/auth/hooks/use-oauth-providers";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Card, CardHeader, CardContent, CardDescription } from "@/components/ui/card";
import { enAuth } from "@/lib/i18n/en-auth";
import { registraDizionarioExtra } from "@/lib/i18n/extra";

// Le stringhe di questa superficie vivono fuori dal pacchetto iniziale
// (voce 32): chi le mostra le registra all'import. Sincrono di proposito —
// un caricamento pigro farebbe comparire le chiavi grezze per un istante.
registraDizionarioExtra(enAuth);

export const SignUpCard = () => {
  const { t } = useI18n();
  const oauth = useOAuthProviders();
  const [loading, setLoading] = useState(false);
  const [loadingGithub, setLoadingGithub] = useState(false);
  const [loadingGoogle, setLoadingGoogle] = useState(false);

  const mutation = useSignUp();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const onProviderSignUp = (provider: "github" | "google") => {
    setLoading(true);
    setLoadingGithub(provider === "github");
    setLoadingGoogle(provider === "google");

    signIn(provider, { callbackUrl: "/dashboard" });
  };

  const onCredentialSignUp = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);

    mutation.mutate(
      {
        name,
        email,
        password,
      },
      {
        onSuccess: () => {
          signIn("credentials", {
            email,
            password,
            callbackUrl: "/dashboard",
          });
        },
      }
    );
  };

  return (
    <Card className="h-full w-full p-5 sm:p-8">
      <CardHeader className="px-0 pt-0">
        {/* Il titolo della pagina di registrazione deve essere l'H1: senza,
            la pagina non dichiara il proprio argomento — né a Google né a chi
            naviga per intestazioni con uno screen reader. `CardTitle` rende un
            h3, quindi qui usiamo un h1 con le stesse classi (audit SEO 25/7). */}
        <h1 className="text-2xl font-semibold leading-none tracking-tight">
          {t("auth.signup.title")}
        </h1>
        <CardDescription>{t("auth.signup.desc")}</CardDescription>
      </CardHeader>
      {!!mutation.error && (
        <AuthError className="mb-6">{t("auth.error.generic")}</AuthError>
      )}
      <CardContent className="space-y-5 px-0 pb-0">
        <form onSubmit={onCredentialSignUp} className="space-y-2.5">
          <Input
            disabled={mutation.isPending || loading}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t("auth.name")}
            type="text"
            required
          />
          <Input
            disabled={mutation.isPending || loading}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={t("auth.email")}
            type="email"
            required
          />
          <Input
            disabled={mutation.isPending || loading}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={t("auth.password")}
            type="password"
            required
            minLength={8}
            maxLength={72}
          />
          <Button
            className="w-full"
            type="submit"
            size="lg"
            disabled={loading || mutation.isPending}
          >
            {mutation.isPending ? (
              <Loader2 className="mr-2 size-5 top-2.5 left-2.5 animate-spin" />
            ) : (
              t("auth.signup")
            )}
          </Button>
        </form>
        {/* WCAG (24/7): dentro un paragrafo il colore da solo non basta a
            distinguere un link — chi non percepisce quel contrasto cromatico
            non vede che sono cliccabili. Sottolineati sempre, non solo al
            passaggio del mouse. Testo portato a 13px: era 11px, sotto la
            soglia di leggibilità che il progetto si è dato. */}
        <p className="text-[13px] leading-relaxed text-muted-foreground">
          {t("auth.consent")}{" "}
          <Link
            href="/termini"
            className="text-primary underline underline-offset-2"
          >
            {t("footer.terms")}
          </Link>
          {" · "}
          <Link
            href="/privacy"
            className="text-primary underline underline-offset-2"
          >
            {t("footer.privacy")}
          </Link>
        </p>
        {/* Bottoni social solo se il provider è davvero configurato (#52) */}
        {oauth.any && (
          <>
            <Separator />
            <div className="flex flex-col gap-y-2.5">
              {oauth.google && (
                <Button
                  disabled={mutation.isPending || loading}
                  onClick={() => onProviderSignUp("google")}
                  variant="outline"
                  size="lg"
                  className="w-full relative"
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
                  disabled={mutation.isPending || loading}
                  onClick={() => onProviderSignUp("github")}
                  variant="outline"
                  size="lg"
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
        <p className="text-xs text-muted-foreground">
          {t("auth.haveAccount")}{" "}
          <Link href="/sign-in" onClick={() => setLoading(true)}>
            <span className="text-primary hover:underline">{t("auth.signin")}</span>
          </Link>
        </p>
      </CardContent>
    </Card>
  );
};
