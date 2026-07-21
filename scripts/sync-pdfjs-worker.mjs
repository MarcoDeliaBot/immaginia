import { copyFile, mkdir } from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const source = path.join(root, "node_modules", "pdfjs-dist");
const destination = path.join(root, "public", "pdfjs");

await mkdir(destination, { recursive: true });
await Promise.all([
  copyFile(
    path.join(source, "build", "pdf.min.mjs"),
    path.join(destination, "pdf.min.mjs"),
  ),
  copyFile(
    path.join(source, "build", "pdf.worker.min.mjs"),
    path.join(destination, "pdf.worker.min.mjs"),
  ),
  copyFile(path.join(source, "LICENSE"), path.join(destination, "LICENSE")),
]);

console.log("PDF.js libreria e worker sincronizzati in public/pdfjs");
