import { describe, expect, it } from "vitest";
import { demoSchema, formatPhone, phoneDigits } from "./schemas";

describe("telefon standardı (qrz-admin ile aynı)", () => {
  it.each([
    ["5554443322", "5554443322"],
    ["0555 444 33 22", "5554443322"],
    ["+90 555 444 33 22", "5554443322"],
    ["905554443322", "5554443322"],
    ["(0555) 444-33-22", "5554443322"],
  ])("%s → %s", (girdi, beklenen) => {
    expect(phoneDigits(girdi)).toBe(beklenen);
  });

  it("yazarken 3-3-2-2 gruplar", () => {
    expect(formatPhone("05554443322")).toBe("555 444 33 22");
    expect(formatPhone("5554")).toBe("555 4");
  });

  it("şema sunucuya boşluksuz 10 hane verir", () => {
    const sonuc = demoSchema.safeParse({
      name: "Ad",
      company: "Şirket",
      email: "a@b.com",
      phone: "+90 555 444 33 22",
      employees: "1-10",
      province: "034",
      modules: [],
      consent: "on",
    });
    expect(sonuc.success && sonuc.data.phone).toBe("5554443322");
  });

  it("eksik numara geçersiz", () => {
    expect(
      demoSchema.safeParse({
        name: "Ad",
        company: "Şirket",
        email: "a@b.com",
        phone: "555 444",
        employees: "1-10",
        province: "034",
        consent: "on",
      }).success,
    ).toBe(false);
  });
});
