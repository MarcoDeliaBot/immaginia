"use client";

import { notFound } from "next/navigation";

import { Navbar } from "@/app/(dashboard)/navbar";
import { Sidebar } from "@/app/(dashboard)/sidebar";
import { BoardClient } from "@/app/(dashboard)/board/board-client";

// Anteprima isolata della bacheca: /board richiede la sessione, qui no.
// In produzione questa rotta non esiste (notFound).
export default function BoardPreview() {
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
          <BoardClient />
        </main>
      </div>
    </div>
  );
}
