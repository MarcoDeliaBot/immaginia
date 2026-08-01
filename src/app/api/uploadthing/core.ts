import { createUploadthing, type FileRouter } from "uploadthing/next";
import { UploadThingError } from "uploadthing/server";

import { auth } from "@/auth";
import { MAX_UPLOAD_MB } from "@/lib/upload-limits";
 
const f = createUploadthing();

// Il limite vive in `lib/upload-limits.ts`: lo legge anche il browser.
 
export const ourFileRouter = {
  // ── I TIPI SI ELENCANO, NON SI PRENDE LA CATEGORIA (31/7) ──
  // `image` comprende anche `image/svg+xml`, e un SVG non e' un'immagine come
  // le altre: e' un documento XML che puo' contenere `<script>`. E' la stessa
  // famiglia di problema che il 29/7 ha portato «pagine ingannevoli» in Search
  // Console — li' sul nostro dominio, qui su quello di UploadThing, ma il tipo
  // non ha ragione di essere accettato in nessuno dei due.
  //
  // L'elenco e' lo stesso di `/api/upload`: due porte che accettano cose
  // diverse sono due porte di cui una prima o poi si dimentica.
  imageUploader: f({
    "image/jpeg": { maxFileSize: `${MAX_UPLOAD_MB}MB` },
    "image/png": { maxFileSize: `${MAX_UPLOAD_MB}MB` },
    "image/webp": { maxFileSize: `${MAX_UPLOAD_MB}MB` },
    "image/gif": { maxFileSize: `${MAX_UPLOAD_MB}MB` },
  })
    .middleware(async ({ req }) => {
      const session = await auth();
 
      if (!session) throw new UploadThingError("Unauthorized");
 
      return { userId: session.user?.id };
    })
    .onUploadComplete(async ({ metadata, file }) => {
      // `ufsUrl` e' l'indirizzo della v7; `url` e' deprecato e sparira'.
      return { url: file.ufsUrl ?? file.url };
    }),
} satisfies FileRouter;
 
export type OurFileRouter = typeof ourFileRouter;
