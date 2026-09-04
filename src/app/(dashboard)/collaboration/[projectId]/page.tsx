import { protectServer } from "@/features/auth/utils";

import { CollaborationClient } from "./collaboration-client";


import type { Metadata } from "next";

export const metadata: Metadata = { title: "Collaborazione · Immaginia" };


export default async function CollaborationPage() {
  await protectServer();
  return <CollaborationClient />;
}
