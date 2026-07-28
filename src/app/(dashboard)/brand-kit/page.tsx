import { protectServer } from "@/features/auth/utils";

import { BrandKitClient } from "./brand-kit-client";

// Il Brand Kit è di chi lo scrive: `protectServer()` prima di qualunque cosa,
// e l'API non accetta mai un `userId` come parametro — viene dalla sessione.
export default async function BrandKitPage() {
  await protectServer();
  return <BrandKitClient />;
}
