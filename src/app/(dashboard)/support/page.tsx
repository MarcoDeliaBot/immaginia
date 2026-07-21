import { Suspense } from "react";

import { protectServer } from "@/features/auth/utils";

import { SupportClient } from "./support-client";

export default async function SupportPage() {
  await protectServer();
  return (
    <Suspense fallback={<div className="mx-auto max-w-6xl animate-pulse rounded-2xl bg-slate-100 h-96" />}>
      <SupportClient />
    </Suspense>
  );
}
