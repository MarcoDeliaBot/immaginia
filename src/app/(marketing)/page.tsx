import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { resolveLandingLocale } from "@/lib/landing-locales";

export default async function RootPage() {
  const session = await auth();
  if (session?.user) redirect("/dashboard");

  const [cookieStore, headerStore] = await Promise.all([cookies(), headers()]);
  const locale = resolveLandingLocale({
    preference: cookieStore.get("immaginia.lang")?.value,
    acceptLanguage: headerStore.get("accept-language"),
  });
  redirect(`/${locale}`);
}
