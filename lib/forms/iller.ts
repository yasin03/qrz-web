// Formlardaki il listesi. Değer CRM'in il kodudur ("034"); CRM'e olduğu gibi yazılır.
// Kaynak config/provinces: CRM'deki dbo.Il kodları (IDUlke 38) plaka kodunun 3 haneli
// halidir, o yüzden admin'den çekilmez. Ad config'ten gelir (DB'deki adlar büyük harf ve
// Türkçe karaktersiz: AGRI).

import { getProvinceByCode, PROVINCES } from "@/config/provinces";

export type IlSecenegi = { value: string; label: string };

/** Plaka kodu → CRM il kodu ("34" → "034"). */
export const ilKoduFromPlaka = (code: number) => String(code).padStart(3, "0");

/** CRM il kodu → Türkçe il adı (aktivite açıklaması için). */
export function ilAdi(ilKodu: string): string | undefined {
  return getProvinceByCode(Number(ilKodu))?.name;
}

/** Formlar için il seçenekleri (value = CRM il kodu, label = Türkçe ad), alfabetik. */
export const IL_SECENEKLERI: IlSecenegi[] = PROVINCES.map((p) => ({
  value: ilKoduFromPlaka(p.code),
  label: p.name,
})).sort((a, b) => a.label.localeCompare(b.label, "tr"));
