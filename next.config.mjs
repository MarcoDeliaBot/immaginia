import webpack from "next/dist/compiled/webpack/webpack-lib.js";

/** @type {import('next').NextConfig} */
const nextConfig = {
  webpack: (config, { isServer }) => {
    if (!isServer) {
      // pptxgenjs (export PowerPoint) importa "node:fs"/"node:https" con
      // guardie runtime per Node: nel browser non servono. Togliamo lo
      // schema "node:" e diciamo a webpack di non risolvere quei moduli.
      config.plugins.push(
        new webpack.NormalModuleReplacementPlugin(/^node:/, (resource) => {
          resource.request = resource.request.replace(/^node:/, "");
        }),
      );
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        https: false,
        http: false,
        image_size: false,
      };
    }
    return config;
  },
  // Slug della galleria pubblica: /gallery (neutro/inglese, prodotto mondiale —
  // Marco 20/7). Reindirizzo il vecchio /esplora così i link già condivisi
  // continuano a funzionare.
  async redirects() {
    return [
      { source: "/esplora", destination: "/gallery", permanent: true },
    ];
  },
  images: {
    // Next 14 non riceve più patch per l'Image Optimizer. In beta serviamo le
    // immagini remote direttamente: evitiamo cache disco senza limiti e la
    // superficie SSRF dell'endpoint /_next/image finché passeremo a Next 15+.
    unoptimized: true,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "picsum.photos",
      },
      {
        protocol: "https",
        hostname: "utfs.io",
      },
      {
        protocol: "https",
        hostname: "replicate.delivery",
      },
      {
        protocol: "https",
        hostname: "canva-clone-ali.vercel.app",
      },
    ],
  },
};

export default nextConfig;
