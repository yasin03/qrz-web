/**
 * Eski WordPress sitesinin adresleri → yeni karşılıkları (prompt.md 6.1, Faz 9/4).
 * next.config.ts → redirects() içinde kalıcı (308) yönlendirme olarak yayınlanır; Google 308'i 301 gibi işler.
 *
 * Kurallar:
 * - `source` eski yoldur (sonda / olmadan; Next sondaki /'ı zaten kaldırır). Türkçe karakter içeren
 *   eski adresler yüzde kodlu (encodeURI) yazılır.
 * - `destination` yeni sitenin kanonik yoludur (TR öneksiz, EN /en/... çevrilmiş slug).
 * - Birebir karşılığı olmayan sayfa en yakın üst sayfaya gönderilir (ör. eski bir ürün yazısı → /urunler).
 *
 * TODO: Eski WordPress URL listesi (Search Console → Sayfalar dışa aktarımı veya WP yedeğinden) gelince doldurulacak.
 */
export const LEGACY_REDIRECTS: { source: string; destination: string }[] = [
  // WordPress RSS adresleri
  { source: "/feed", destination: "/blog/rss.xml" },
  { source: "/comments/feed", destination: "/blog/rss.xml" },
  { source: "/blog/feed", destination: "/blog/rss.xml" },
];
