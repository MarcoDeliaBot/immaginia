import { protectServer } from "@/features/auth/utils";

import { CollaborationClient } from "./collaboration-client";

export default async function CollaborationPage() {
  await protectServer();
  return <CollaborationClient />;
}
