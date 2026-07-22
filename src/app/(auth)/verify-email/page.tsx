import { Suspense } from "react";

import { VerifyEmailCard } from "@/features/auth/components/verify-email-card";

// Verifica email ([A14]): aperta dal link nell'email. Niente redirect: la
// conferma vale sia da loggati sia da sloggati (il token basta a sé).
const VerifyEmailPage = () => (
  <Suspense>
    <VerifyEmailCard />
  </Suspense>
);

export default VerifyEmailPage;
