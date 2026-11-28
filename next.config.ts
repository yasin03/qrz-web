import type { NextConfig } from "next";
import { PHASE_PRODUCTION_BUILD } from "next/constants";
import createMDX from "@next/mdx";
import createNextIntlPlugin from "next-intl/plugin";
import { LEGACY_REDIRECTS } from "./config/legacy-redirects";
import { localeRedirects, localeRewrites } from "./i18n/url-rules";

const withNextIntl = createNextIntlPlugin("./i18n/request.ts");

// MDX: yasal metinler (content/{locale}/legal/*.mdx), Faz 8'de blog.
// Turbopack için eklentiler string olarak verilir.
const withMDX = createMDX({
  options: {
    remarkPlugins: ["remark-gfm"],
    rehypePlugins: ["rehype-slug"],
  },
});

/** Tüm yanıtlara eklenen güvenlik başlıkları. HSTS, HTTPS'i sonlandıran IIS'te verilir (deploy/iis/web.config). */
const SECURITY_HEADERS = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

/**
 * public/ altındaki dosyaların adında hash yok; Next bunları max-age=0 ile sunar. Logolar, rozetler ve blog
 * görselleri nadiren değişir: 7 gün önbellek + arka planda yenileme. (/_next/static ve next/image
 * çıktıları zaten hash'li ve "immutable"dır, onlara dokunulmaz.)
 */
const PUBLIC_ASSET_CACHE = "public, max-age=604800, stale-while-revalidate=86400";
const PUBLIC_ASSET_SOURCES = [
  "/logos/:path*",
  "/badges/:path*",
  "/referances/:path*",
  "/screenshots/:path*",
  "/blog/:file([^/]+\\.(?:jpg|jpeg|png|webp|avif))",
];

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  experimental: {
    serverActions: {
      // Form gönderimi (Server Action) CSRF koruması Origin'i Host / X-Forwarded-Host ile
      // karşılaştırır. IIS ARR proxy'si Host'u 127.0.0.1:3002 olarak iletirse eşleşmez ve
      // "Invalid Server Actions request" ile 500 döner; kendi alan adımız açıkça izinli.
      allowedOrigins: ["qrzaman.com.tr", "www.qrzaman.com.tr"],
    },
  },
  images: {
    formats: ["image/avif", "image/webp"],
  },
  // Dil yönlendirmesi (TR öneksiz, EN /en + çevrilmiş slug): i18n/url-rules.ts
  rewrites: async () => localeRewrites(),
  redirects: async () => [
    // Eski WordPress adresleri önce: dil kuralları bunları /tr/... sanıp 404'e düşürmesin
    ...LEGACY_REDIRECTS.map((r) => ({ ...r, permanent: true })),
    ...localeRedirects(),
  ],
  headers: async () => [
    { source: "/:path*", headers: SECURITY_HEADERS },
    ...PUBLIC_ASSET_SOURCES.map((source) => ({
      source,
      headers: [{ key: "Cache-Control", value: PUBLIC_ASSET_CACHE }],
    })),
  ],
};

/**
 * Production build'inde site adresi denetimi. NEXT_PUBLIC_SITE_URL build sırasında koda gömülür; canonical,
 * hreflang, sitemap, robots ve OG adresleri buradan üretilir. Yanlış değerle (ör. http://localhost:3002)
 * alınan build, Google'a tüm siteyi localhost'a kanonikleştirmesini söyler. Staging build'i bu denetimden muaftır.
 */
function assertProductionSiteUrl() {
  if (process.env.NEXT_PUBLIC_SITE_ENV === "staging") return;
  const url = process.env.NEXT_PUBLIC_SITE_URL ?? "https://qrzaman.com.tr";
  if (!/^https:\/\//.test(url) || /localhost|127\.0\.0\.1|0\.0\.0\.0/.test(url)) {
    throw new Error(
      `NEXT_PUBLIC_SITE_URL production build için geçersiz: "${url}". ` +
        `Canlı build'de https://qrzaman.com.tr olmalı (sunucudaki .env / .env.production.local). ` +
        `Yerel deneme build'i için NEXT_PUBLIC_SITE_ENV=staging verin.`,
    );
  }
}

export default function config(phase: string) {
  if (phase === PHASE_PRODUCTION_BUILD) assertProductionSiteUrl();
  return withNextIntl(withMDX(nextConfig));
}
