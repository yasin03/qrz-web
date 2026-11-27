// Form şemaları: istemci (react-hook-form) ve sunucu (Server Action) aynı şemayı kullanır.
// Hata mesajları çeviri anahtarıdır (messages → forms.errors.<kod>).

import { z } from "zod";

export const FORM_KINDS = ["demo", "contact", "partner", "deleteAccount"] as const;
export type FormKind = (typeof FORM_KINDS)[number];

/** CRM'e Kontak olarak düşen formlar; hesap silme (KVKK) e-postayla gider. */
export const CRM_FORM_KINDS = ["demo", "contact", "partner"] as const;
export type CrmFormKind = (typeof CRM_FORM_KINDS)[number];
export const isCrmFormKind = (kind: FormKind): kind is CrmFormKind =>
  (CRM_FORM_KINDS as readonly string[]).includes(kind);

export const EMPLOYEE_RANGES = ["1-10", "11-50", "51-200", "201-500", "500+"] as const;
export const DEMO_MODULES = ["pdks", "hr", "payroll", "crm"] as const;
export const CONTACT_SUBJECTS = ["sales", "support", "partnership", "other"] as const;

export type FormErrorCode =
  "required" | "email" | "phone" | "consent" | "tooLong" | "tooShort" | "invalid";

const text = (max = 120) => z.string().trim().min(1, "required").max(max, "tooLong");

const optionalText = (max = 2000) =>
  z.string().trim().max(max, "tooLong").optional().default("");

const email = z
  .string()
  .trim()
  .min(1, "required")
  .max(160, "tooLong")
  .pipe(z.email("email"));

/**
 * Türkiye telefonu. Standart (qrz-admin ile aynı): ekranda "555 444 33 22",
 * kayıtta ve CRM'e giden değerde boşluksuz 10 hane "5554443322".
 * Girişteki 0 / +90 öneki, boşluk, parantez ve tire atılır.
 */
export function phoneDigits(value: string): string {
  let digits = value.replace(/\D/g, "");
  if (digits.startsWith("90")) digits = digits.slice(2);
  if (digits.startsWith("0")) digits = digits.slice(1);
  return digits.slice(0, 10);
}

/** Yazarken gösterim: "555 444 33 22" (3-3-2-2). */
export function formatPhone(value: string): string {
  const d = phoneDigits(value);
  return [d.slice(0, 3), d.slice(3, 6), d.slice(6, 8), d.slice(8, 10)].filter(Boolean).join(" ");
}

/** 10 hane, alan / operatör kodu 2-5 ile başlar. */
export const PHONE_PATTERN = /^[2-5]\d{9}$/;

const phone = z
  .string()
  .trim()
  .min(1, "required")
  .transform(phoneDigits)
  .refine((v) => PHONE_PATTERN.test(v), "phone");

const optionalPhone = z
  .string()
  .trim()
  .optional()
  .default("")
  .transform(phoneDigits)
  .refine((v) => v === "" || PHONE_PATTERN.test(v), "phone");

/** Checkbox: işaretliyse "on" gelir (form POST) ya da true (RHF). */
const consent = z.preprocess(
  (v) => v === true || v === "on" || v === "true",
  z.boolean().refine((v) => v, "consent"),
);

/**
 * Ticari elektronik ileti izni (isteğe bağlı). KVKK onayından ayrıdır: işaretlenirse
 * CRM'de kişinin e-posta / SMS / arama / WhatsApp izinleri açılır.
 */
const marketing = z.preprocess((v) => v === true || v === "on" || v === "true", z.boolean());

/** İl: CRM il kodu ("034", lib/forms/iller.ts); CRM'e olduğu gibi yazılır. */
const IL_KODU = /^\d{3}$/;
const province = text(3).refine((v) => IL_KODU.test(v), "invalid");
const optionalProvince = optionalText(3).refine((v) => v === "" || IL_KODU.test(v), "invalid");

export const demoSchema = z.object({
  name: text(),
  company: text(),
  email,
  phone,
  employees: z.enum(EMPLOYEE_RANGES, "required"),
  // Hiçbiri seçilmezse RHF false, form POST'u hiç alan göndermez
  modules: z.preprocess(
    (v) => (Array.isArray(v) ? v : typeof v === "string" ? [v] : []),
    z.array(z.enum(DEMO_MODULES, "invalid")),
  ),
  province,
  message: optionalText(),
  consent,
  marketing,
});

export const contactSchema = z.object({
  name: text(),
  email,
  phone: optionalPhone,
  company: optionalText(120),
  province: optionalProvince,
  subject: z.enum(CONTACT_SUBJECTS, "required"),
  message: z.string().trim().min(10, "tooShort").max(2000, "tooLong"),
  consent,
  marketing,
});

export const partnerSchema = z.object({
  name: text(),
  company: text(),
  email,
  phone,
  province,
  business: optionalText(200),
  message: optionalText(),
  consent,
  marketing,
});

export const deleteAccountSchema = z.object({
  name: z.string().trim().min(3, "tooShort").max(120, "tooLong"),
  username: text(),
  company: text(),
  email,
  phone: optionalPhone,
  message: optionalText(1000),
  consent,
});

export const FORM_SCHEMAS = {
  demo: demoSchema,
  contact: contactSchema,
  partner: partnerSchema,
  deleteAccount: deleteAccountSchema,
} as const satisfies Record<FormKind, z.ZodType>;

export type FormValues<K extends FormKind> = z.output<(typeof FORM_SCHEMAS)[K]>;

/**
 * Honeypot alanının adı: gerçek kullanıcı görmez, botlar doldurur.
 * "website", "url", "company" gibi anlamlı adlar KULLANILMAZ: tarayıcının otomatik
 * doldurması gizli alanı doldurup gerçek gönderimi bot sanmamıza yol açıyordu.
 */
export const HONEYPOT_FIELD = "hp_x7";

/** Formla birlikte gizli alan olarak gönderilen bilgiler */
export const FORM_META_FIELDS = { kind: "_form", locale: "_locale" } as const;

export type FormState = {
  status: "idle" | "success" | "invalid" | "error";
  /** alan → hata kodu */
  errors?: Record<string, FormErrorCode>;
  /** JS kapalıyken hata sonrası alanlar yeniden doldurulsun diye gönderilen değerler */
  values?: Record<string, string | string[]>;
  /** status "error" iken: rateLimited | server */
  code?: "rateLimited" | "server";
  /** Her yanıtta değişir; aynı sonuçta bile bildirim yeniden gösterilir */
  at?: number;
};

export const INITIAL_FORM_STATE: FormState = { status: "idle" };
