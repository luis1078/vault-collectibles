import type { NextConfig } from "next";

// Next mete scripts en línea para hidratar la página, por eso script-src lleva 'unsafe-inline'.
// Los dominios de Culqi son para su Checkout (modo prueba), que solo se carga en la página de pago.
const culqi = "https://checkout.culqi.com https://js.culqi.com";
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' ${culqi}`,
  `style-src 'self' 'unsafe-inline' ${culqi}`,
  "img-src 'self' data: blob: https://*.culqi.com",
  "connect-src 'self' https://*.culqi.com",
  `frame-src ${culqi}`,
  "font-src 'self' https://*.culqi.com",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

const config: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  experimental: {
    // las fotos del admin se suben con una server action (máx. 5 MB por archivo)
    serverActions: { bodySizeLimit: "6mb" },
  },
  async headers() {
    return [
      {
        source: "/:ruta*",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
        ],
      },
    ];
  },
};

export default config;
