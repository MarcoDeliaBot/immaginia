import { redirect } from "next/navigation";

import { auth } from "@/auth";

export const protectServer = async () => {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/api/auth/signin");
  }

  return {
    ...session,
    user: {
      ...session.user,
      id: session.user.id,
    },
  };
};
