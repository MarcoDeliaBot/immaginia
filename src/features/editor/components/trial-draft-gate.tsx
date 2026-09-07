"use client";
import { useEffect, useState } from "react";
import dynamic from "next/dynamic";

const Banner = dynamic(() => import("./trial-draft-banner").then((m) => m.TrialDraftBanner), { ssr: false });

/** Load the recovery interface only for browsers that actually have a draft. */
export function TrialDraftGate() {
  const [pending, setPending] = useState(false);
  useEffect(() => {
    let live = true;
    void import("../utils/trial-draft").then((m) => m.readTrialDrafts())
      .then((drafts) => { if (live) setPending(drafts.length > 0); }).catch(() => {});
    return () => { live = false; };
  }, []);
  return pending ? <Banner /> : null;
}
