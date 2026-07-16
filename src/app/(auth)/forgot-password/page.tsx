import { redirect } from "next/navigation";

import { ForgotPasswordCard } from "@/features/auth/components/forgot-password-card";

import { auth } from "@/auth";

const ForgotPasswordPage = async () => {
  const session = await auth();

  if (session) {
    redirect("/");
  }

  return <ForgotPasswordCard />;
};

export default ForgotPasswordPage;
