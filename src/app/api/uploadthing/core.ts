import { createUploadthing, type FileRouter } from "uploadthing/next";
import { UploadThingError } from "uploadthing/server";

import { auth } from "@/auth";
import { MAX_UPLOAD_MB } from "@/lib/upload-limits";
 
const f = createUploadthing();

// Il limite vive in `lib/upload-limits.ts`: lo legge anche il browser.
 
export const ourFileRouter = {
  imageUploader: f({ image: { maxFileSize: `${MAX_UPLOAD_MB}MB` } })
    .middleware(async ({ req }) => {
      const session = await auth();
 
      if (!session) throw new UploadThingError("Unauthorized");
 
      return { userId: session.user?.id };
    })
    .onUploadComplete(async ({ metadata, file }) => {
      return { url: file.url };
    }),
} satisfies FileRouter;
 
export type OurFileRouter = typeof ourFileRouter;
