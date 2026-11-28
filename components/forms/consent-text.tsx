"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

type YasalSayfa = "/yasal/kvkk" | "/yasal/gizlilik-politikasi";

const linkClass =
  "font-semibold text-primary underline-offset-2 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none dark:text-accent";

/**
 * "KVKK Aydınlatma Metni'ni okudum…" metni, aydınlatma ve gizlilik sayfalarına linkli.
 * Linkler yeni sekmede açılır: aynı sekmede açılınca geri dönüldüğünde form sıfırlanıyor,
 * kullanıcı bilgileri yeniden girmek zorunda kalıyordu.
 */
export function ConsentText() {
  const t = useTranslations("forms");
  const yeniSekme = (href: YasalSayfa) => {
    function YeniSekmeLink(chunks: ReactNode) {
      return (
        <Link href={href} target="_blank" rel="noopener" className={linkClass}>
          {chunks}
          <span className="sr-only"> {t("opensInNewTab")}</span>
        </Link>
      );
    }
    return YeniSekmeLink;
  };
  return t.rich("consent", {
    kvkk: yeniSekme("/yasal/kvkk"),
    privacy: yeniSekme("/yasal/gizlilik-politikasi"),
  });
}
