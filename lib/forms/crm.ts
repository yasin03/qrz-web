// Demo / iletişim / bayilik formlarını CRM'e (qrz-admin POST /api/web-form) gönderir.
// Yalnızca sunucuda (Server Action) çağrılır: API anahtarı tarayıcıya hiç gitmez.
// Kayıtların düştüğü şirket ve kullanıcı admin tarafında belirlenir, burada gönderilmez.

import type { CrmFormKind } from "./schemas";

export type CrmLead = {
  kind: CrmFormKind;
  name: string;
  email: string;
  company?: string;
  phone?: string;
  /** CRM il kodu ("034") */
  ilKodu?: string;
  /** Ticari ileti izni (isteğe bağlı kutu) */
  iletisimIzni: boolean;
  /** CRM aktivite başlığı */
  konu: string;
  /** CRM aktivite açıklaması: formun okunur özeti */
  aciklama: string;
};

export type CrmResult = "sent" | "logged" | "failed";

// Kısa tutulursa CRM kaydı oluştuğu halde kullanıcıya hata gösterilir (ve tekrar
// gönderince ikinci aktivite açılır); bu yüzden cömert.
const TIMEOUT_MS = 15000;

/**
 * CRM_API_URL / CRM_API_KEY yoksa: geliştirmede kayıt konsola yazılır ("logged"),
 * production'da gönderim başarısız sayılır ("failed").
 */
export async function sendToCrm(lead: CrmLead): Promise<CrmResult> {
  const baseUrl = process.env.CRM_API_URL?.replace(/\/+$/, "");
  const apiKey = process.env.CRM_API_KEY;

  if (!baseUrl || !apiKey) {
    if (process.env.NODE_ENV !== "production") {
      console.info("[form] CRM_API_URL/CRM_API_KEY tanımlı değil, CRM'e gönderilmedi.", lead);
      return "logged";
    }
    console.error("[form] CRM_API_URL veya CRM_API_KEY tanımlı değil.");
    return "failed";
  }

  try {
    const response = await fetch(`${baseUrl}/api/web-form`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-api-key": apiKey },
      body: JSON.stringify({ type: "INSERT_WEB_FORM", params: lead }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: "no-store",
    });
    if (!response.ok) {
      const body = await response.text().catch(() => "");
      console.error(`[form] ${lead.kind}: CRM kaydı başarısız (${response.status}):`, body);
      return "failed";
    }
    console.info(`[form] ${lead.kind}: CRM'e kaydedildi.`, await response.json().catch(() => null));
    return "sent";
  } catch (error) {
    console.error(`[form] ${lead.kind}: CRM'e bağlanılamadı:`, error);
    return "failed";
  }
}
