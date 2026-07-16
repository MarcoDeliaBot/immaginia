"use client";

import Link from "next/link";
import { useState } from "react";
import { Loader2, MailCheck, TriangleAlert } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardTitle,
  CardHeader,
  CardContent,
  CardDescription,
} from "@/components/ui/card";

type State = "idle" | "loading" | "sent" | "not-configured" | "error";

export const ForgotPasswordCard = () => {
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
    <Card className="w-full h-full p-8">
      <CardHeader className="px-0 pt-0">
        <CardTitle>Password dimenticata?</CardTitle>
        <CardDescription>
          Succede a tutti. Scrivi la tua email: ti mandiamo un link sicuro per
          sceglierne una nuova.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5 px-0 pb-0">
        {state === "sent" && (
          <div className="bg-emerald-500/10 p-3 rounded-md flex items-start gap-x-2 text-sm text-emerald-700">
            <MailCheck className="size-4 mt-0.5 shrink-0" />
            <p>
              Se l&apos;email è registrata, il link di reset è in viaggio.
              Controlla la posta (anche lo spam): vale <b>30 minuti</b>.
            </p>
          </div>
        )}
        {state === "not-configured" && (
          <div className="bg-amber-500/10 p-3 rounded-md flex items-start gap-x-2 text-sm text-amber-700">
            <TriangleAlert className="size-4 mt-0.5 shrink-0" />
            <p>
              L&apos;invio email sarà attivo a brevissimo. Nel frattempo
              scrivici a <b>info@immaginia.com</b> e ti aiutiamo noi.
            </p>
          </div>
        )}
        {state === "error" && (
          <div className="bg-destructive/15 p-3 rounded-md flex items-center gap-x-2 text-sm text-destructive">
            <TriangleAlert className="size-4" />
            <p>Qualcosa è andato storto, riprova tra poco.</p>
          </div>
        )}

        {state !== "sent" && (
          <form onSubmit={onSubmit} className="space-y-2.5">
            <Input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="La tua email"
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
                "Inviami il link di reset"
              )}
            </Button>
          </form>
        )}

        <p className="text-xs text-muted-foreground">
          Te la ricordi di nuovo?{" "}
          <Link href="/sign-in">
            <span className="text-primary hover:underline">Torna all&apos;accesso</span>
          </Link>
        </p>
      </CardContent>
    </Card>
  );
};
