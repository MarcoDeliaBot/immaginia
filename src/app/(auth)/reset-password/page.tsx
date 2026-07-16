import { Suspense } from "react";
import { redirect } from "next/navigation";

import { ResetPasswordCard } from "@/features/auth/components/reset-password-card";

import { auth } from "@/auth";

const ResetPasswordPage = async () => {
  const session = await auth();

  if (session) {
    redirect("/");
  }

  return (
    <Suspense>
      <ResetPasswordCard />
    </Suspense>
  );
};

export default ResetPasswordPage;
