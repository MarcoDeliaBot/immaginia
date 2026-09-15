// ──────────────────────────────────────────────────────────────────────────────
// LO STUDIO VIDEO E LE SUE STRINGHE DI ACCESSIBILITÀ (12/9, voce 32).
// La registra `app/video/page.tsx`.
export const enStudio = {
  "video.subsAutoPrivacy": "The audio goes to our own server, is transcribed there, and is not stored: no copy is kept anywhere.",
  "video.subsAutoCrediti": "Transcription uses AI credits and takes a few minutes on long timelines (estimate: {minuti} min).",
  "video.subsAutoAssente": "The transcription service is not reachable right now: no credits were used. Try again shortly.",
  "video.subsAutoQuota": "AI credits for this month are used up: the transcription did not start.",
  "video.subsReviewTitolo": "Review the detected subtitles",
  "video.subsReviewHint": "The service found {n} segments. Fix the text where needed, then apply.",
  "video.subsReviewConferma": "Apply to subtitles",
  "video.subsReviewAnnulla": "Discard",
  "a11y.video.pause": "Pause",
  "a11y.video.play": "Play",
} as const;

export type enStudio = typeof enStudio;

