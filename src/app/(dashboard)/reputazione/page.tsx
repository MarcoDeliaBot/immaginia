import { protectServer } from "@/features/auth/utils";

import { ReputazioneClient } from "./reputazione-client";


import type { Metadata } from "next";

export const metadata: Metadata = { title: "Reputazione · Immaginia" };


export default async function ReputazionePage() {
  await protectServer();

  return (
    <div className="mx-auto flex max-w-screen-xl flex-col pb-10">
      <ReputazioneClient />
    </div>
  );
}
