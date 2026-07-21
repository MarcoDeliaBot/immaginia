import { Suspense } from "react";

import { ReviewClient } from "./review-client";

export default function ReviewPage() {
  return (
    <Suspense fallback={<main className="grid min-h-screen place-items-center bg-slate-100">…</main>}>
      <ReviewClient />
    </Suspense>
  );
}
