import { describe, expect, it } from "vitest";
import { IL_SECENEKLERI, ilAdi } from "./iller";

// CRM dbo.Il (IDUlke 38): IlKodu "001".."081", plaka koduyla aynı sıra.
describe("il listesi (CRM IlKodu ile uyumlu)", () => {
  it("81 il, kodlar 001-081 eksiksiz ve tekil", () => {
    const kodlar = IL_SECENEKLERI.map((i) => i.value).sort();
    const beklenen = Array.from({ length: 81 }, (_, i) => String(i + 1).padStart(3, "0"));
    expect(kodlar).toEqual(beklenen);
  });

  it.each([
    ["001", "Adana"],
    ["033", "Mersin"],
    ["034", "İstanbul"],
    ["046", "Kahramanmaraş"],
    ["063", "Şanlıurfa"],
    ["081", "Düzce"],
  ])("%s → %s", (kod, ad) => {
    expect(ilAdi(kod)).toBe(ad);
  });
});
