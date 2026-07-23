"use client";

import Link from "next/link";
import { useState } from "react";
import { signIn } from "next-auth/react";
import { FaGithub } from "react-icons/fa";
import { FcGoogle } from "react-icons/fc";
import { Loader2, TriangleAlert } from "lucide-react";
import { useSearchParams } from "next/navigation";

import { useI18n } from "@/lib/i18n";
import { useOAuthProviders } from "@/features/auth/hooks/use-oauth-providers";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Card, CardTitle, CardHeader, CardContent, CardDescription } from "@/components/ui/card";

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
    <Card className="h-full w-full p-5 sm:p-8">
      <CardHeader className="px-0 pt-0">
        <CardTitle>{t("auth.signin.title")}</CardTitle>
        <CardDescription>{t("auth.signin.desc")}</CardDescription>
      </CardHeader>
      {!!error && (
        <div className="bg-destructive/15 p-3 rounded-md flex items-center gap-x-2 text-sm text-destructive mb-6">
          <TriangleAlert className="size-4" />
          <p>{t("auth.error.invalid")}</p>
        </div>
      )}
      <CardContent className="space-y-5 px-0 pb-0">
        <form onSubmit={onCredentialSignIn} className="space-y-2.5">
          <Input
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={t("auth.email")}
            type="email"
            disabled={loading || loadingLogin}
            required
          />
          <Input
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={t("auth.password")}
            type="password"
            disabled={loading || loadingLogin}
            required
          />
          <div className="flex justify-end -mt-0.5">
            <Link href="/forgot-password">
              <span className="text-xs text-primary hover:underline">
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
            <Separator />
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
        <p className="text-xs text-muted-foreground">
          {t("auth.noAccount")}{" "}
          <Link href="/sign-up" onClick={() => setLoading(true)}>
            <span className="text-primary hover:underline">{t("auth.signup")}</span>
          </Link>
        </p>
        {/* Trasparenza anche sulla pagina di ACCESSO (non solo registrazione):
            link a privacy e termini — segnali di legittimità del sito. */}
        <p className="text-xs text-muted-foreground">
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
