"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { KeyRound, Loader2, TriangleAlert } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardTitle,
  CardHeader,
  CardContent,
  CardDescription,
} from "@/components/ui/card";

export const ResetPasswordCard = () => {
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
      setError("Le due password non coincidono.");
      return;
    }
    if (password.length < 3) {
      setError("La password è troppo corta (minimo 3 caratteri).");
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
        setError(
          "Link non valido o scaduto. Richiedi un nuovo link di reset.",
        );
      }
    } catch {
      setError("Qualcosa è andato storto, riprova tra poco.");
    }
    setLoading(false);
  };

  if (!token) {
    return (
      <Card className="w-full h-full p-8">
        <CardHeader className="px-0 pt-0">
          <CardTitle>Link non valido</CardTitle>
          <CardDescription>
            Questo link di reset è incompleto o scaduto.
          </CardDescription>
        </CardHeader>
        <CardContent className="px-0 pb-0">
          <Link href="/forgot-password">
            <Button className="w-full" size="lg">
              Richiedi un nuovo link
            </Button>
          </Link>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full h-full p-8">
      <CardHeader className="px-0 pt-0">
        <CardTitle>Scegli la nuova password</CardTitle>
        <CardDescription>
          Un attimo e sei di nuovo dentro.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5 px-0 pb-0">
        {done && (
          <div className="bg-emerald-500/10 p-3 rounded-md flex items-center gap-x-2 text-sm text-emerald-700">
            <KeyRound className="size-4" />
            <p>Password aggiornata! Ti porto all&apos;accesso…</p>
          </div>
        )}
        {!!error && (
          <div className="bg-destructive/15 p-3 rounded-md flex items-center gap-x-2 text-sm text-destructive">
            <TriangleAlert className="size-4" />
            <p>{error}</p>
          </div>
        )}

        {!done && (
          <form onSubmit={onSubmit} className="space-y-2.5">
            <Input
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Nuova password"
              type="password"
              disabled={loading}
              required
            />
            <Input
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder="Ripeti la nuova password"
              type="password"
              disabled={loading}
              required
            />
            <Button className="w-full" type="submit" size="lg" disabled={loading}>
              {loading ? (
                <Loader2 className="mr-2 size-5 animate-spin" />
              ) : (
                "Salva la nuova password"
              )}
            </Button>
          </form>
        )}
      </CardContent>
    </Card>
  );
};
