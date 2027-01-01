import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    unoptimized: false,
    formats: ["image/avif", "image/webp"],
    dangerouslyAllowSVG: true,
    contentDispositionType: "attachment",
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**.public.blob.vercel-storage.com",
      },
      {
        protocol: "https",
        hostname: "lh3.googleusercontent.com",
      },
      {
        protocol: "https",
        hostname: "**.supabase.co",
      },
    ],
  },
  async redirects() {
    return [
      { source: "/index.html", destination: "/", permanent: true },
      { source: "/arac-listesi.html", destination: "/arac-filosu", permanent: true },
      { source: "/iletisim.html", destination: "/iletisim", permanent: true },
      {
        source: "/sayfa/sikca-sorulan-sorular.html",
        destination: "/#sss",
        permanent: true,
      },
      {
        source: "/arac/fiat-egea.html",
        destination: "/arac/fiat-egea-sedan-manuel",
        permanent: true,
      },
      {
        source: "/arac/fiat-fiorino.html",
        destination: "/arac/fiat-fiorino-manuel",
        permanent: true,
      },
      {
        source: "/arac/volkswagen-caddy.html",
        destination: "/arac/fiat-fiorino-manuel",
        permanent: true,
      },
      {
        source: "/arac/renault-megane-4.html",
        destination: "/arac/renault-megane-sedan-otomatik",
        permanent: true,
      },
      {
        source: "/arac/renault-megane-sedan",
        destination: "/arac/renault-megane-sedan-otomatik",
        permanent: true,
      },
      { source: "/arac/hyundai-i20.html", destination: "/arac-filosu", permanent: true },
      { source: "/arac/citroen-c4x.html", destination: "/arac-filosu", permanent: true },
      { source: "/haber/:slug.html", destination: "/blog", permanent: true },
      { source: "/arac/:slug.html", destination: "/arac-filosu", permanent: true },
    ];
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
};

export default nextConfig;
