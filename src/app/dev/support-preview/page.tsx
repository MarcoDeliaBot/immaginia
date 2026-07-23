"use client";

import { notFound } from "next/navigation";
import { Suspense } from "react";

import { Navbar } from "@/app/(dashboard)/navbar";
import { Sidebar } from "@/app/(dashboard)/sidebar";
import { SupportClient } from "@/app/(dashboard)/support/support-client";

export default function SupportPreview() {
  if (
    process.env.NODE_ENV !== "development" &&
    process.env.NEXT_PUBLIC_E2E !== "true"
  ) {
    notFound();
  }

  return (
    <div className="min-h-[100dvh] overflow-x-clip bg-muted">
      <Sidebar />
      <div className="flex min-h-[100dvh] min-w-0 flex-col lg:pl-[76px]">
        <Navbar />
        <main className="min-w-0 flex-1 overflow-x-clip bg-white px-3 pb-[calc(88px+env(safe-area-inset-bottom))] pt-4 sm:px-5 sm:pt-5 lg:rounded-tl-2xl lg:p-8">
          <Suspense fallback={null}>
            <SupportClient />
          </Suspense>
        </main>
      </div>
    </div>
  );
}
