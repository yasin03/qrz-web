// Formlardaki il listesi. Değer CRM'in il kodudur ("034"); CRM'e olduğu gibi yazılır.
// Liste qrz-admin'den (POST /api/web-form SELECT_IL_LIST) alınır; ulaşılamazsa
// config/provinces'taki 81 il kullanılır (DB'deki kodlar plaka kodunun 3 haneli halidir).
// Ad her zaman config'ten gelir: DB'deki adlar büyük harf ve Türkçe karaktersiz (AGRI).
// Yalnızca sunucuda çağrılır: API anahtarı tarayıcıya gitmez.

import { getProvinceByCode, PROVINCES } from "@/config/provinces";

export type IlSecenegi = { value: string; label: string };

const TIMEOUT_MS = 3000;
const ONBELLEK_MS = 24 * 60 * 60 * 1000; // il listesi pratikte değişmez

let onbellek: { at: number; liste: IlSecenegi[] } | null = null;

/** Plaka kodu → CRM il kodu ("34" → "034"). */
export const ilKoduFromPlaka = (code: number) => String(code).padStart(3, "0");

/** CRM il kodu → Türkçe il adı (açıklama ve e-posta için). */
export function ilAdi(ilKodu: string): string | undefined {
  return getProvinceByCode(Number(ilKodu))?.name;
}

/** DB'deki büyük harfli adı okunur hale getirir (config'te olmayan bir kod gelirse). */
const baslikYap = (ad: string) =>
  ad
    .toLocaleLowerCase("tr")
    .replace(/(^|[\s-])(\p{L})/gu, (_, ayrac: string, harf: string) => ayrac + harf.toLocaleUpperCase("tr"));

const sirali = (liste: IlSecenegi[]) =>
  [...liste].sort((a, b) => a.label.localeCompare(b.label, "tr"));

const SABIT_LISTE: IlSecenegi[] = sirali(
  PROVINCES.map((p) => ({ value: ilKoduFromPlaka(p.code), label: p.name })),
);

async function apiden(): Promise<IlSecenegi[] | null> {
  const baseUrl = process.env.CRM_API_URL?.replace(/\/+$/, "");
  const apiKey = process.env.CRM_API_KEY;
  if (!baseUrl || !apiKey) return null;

  try {
    const response = await fetch(`${baseUrl}/api/web-form`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-api-key": apiKey },
      body: JSON.stringify({ type: "SELECT_IL_LIST" }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: "no-store",
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    const rows = (await response.json()) as { IlKodu: string; IlAdi: string }[];
    if (!Array.isArray(rows) || rows.length === 0) return null;

    return sirali(
      rows.map((r) => ({
        value: r.IlKodu,
        label: ilAdi(r.IlKodu) ?? baslikYap(r.IlAdi),
      })),
    );
  } catch (error) {
    console.warn("[form] İl listesi CRM'den alınamadı, sabit liste kullanılıyor:", error);
    return null;
  }
}

/** Formlar için il seçenekleri (value = CRM il kodu, label = Türkçe ad). */
export async function getIlSecenekleri(): Promise<IlSecenegi[]> {
  if (onbellek && Date.now() - onbellek.at < ONBELLEK_MS) return onbellek.liste;

  const liste = await apiden();
  if (!liste) return SABIT_LISTE; // önbelleğe alınmaz: API dönünce tekrar denensin
  onbellek = { at: Date.now(), liste };
  return liste;
}
