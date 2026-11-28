# Yayın (Windows Server + IIS + pm2)

Canlı yapı: **IIS (ARR + URL Rewrite, HTTPS)** → `127.0.0.1:3002` → **pm2 `qrz-web`** (`node server.js`, Next standalone).
`app.qrzaman.com.tr` ayrı bir IIS sitesidir. Bu adımlar ona dokunmaz.

## 1. Ortam değişkenleri

`NEXT_PUBLIC_*` değerleri **build sırasında** koda gömülür. Build'i aldığınız makinedeki `.env` (veya `.env.production.local`) şunu içermeli:

```env
NEXT_PUBLIC_SITE_URL=https://qrzaman.com.tr
NEXT_PUBLIC_SITE_ENV=
NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION=   # Search Console HTML etiketi kullanılıyorsa
```

> ⚠️ `NEXT_PUBLIC_SITE_URL=http://localhost:3002` ile alınan build, canonical, hreflang, sitemap, robots ve OG adreslerinin
> hepsini localhost yapar ve Google siteyi indeksleyemez. `next.config.ts` artık böyle bir production build'ini
> **hata vererek durdurur**. Yerelde deneme build'i için `NEXT_PUBLIC_SITE_ENV=staging` verin.

`SMTP_*` (hesap silme formu), `CRM_API_URL` ve `CRM_API_KEY` (demo / iletişim / bayilik formları → qrz-admin CRM; anahtar admin'deki `GLOBAL_API_KEY` ile aynı) sunucu tarafında **çalışma zamanında** okunur. `.next/standalone/.env` dosyasında
ya da pm2 `env` bloğunda bulunmalıdır.

## 2. Build ve kopyalama

```powershell
npm ci
npm run build
# standalone çıktısına statik dosyaları ekle
robocopy .next\static .next\standalone\.next\static /MIR
robocopy public .next\standalone\public /MIR
copy ecosystem.config.cjs .next\standalone\
```

> `server.js` Next'in build'de ürettiği dosyadır, elle yazılmaz. `next({ ... })` ile kurulan özel sunucu
> `output: "standalone"` ile uyumsuzdur (log'da `"next start" does not work with "output: standalone"` uyarısı).

Ardından `.next\standalone` içeriğini yayın klasörüne kopyalayın (ör. `C:\sites\qrz-web`) ve:

```powershell
cd C:\sites\qrz-web
pm2 startOrReload ecosystem.config.cjs   # ilk kurulumda: pm2 start ecosystem.config.cjs
pm2 save
```

Sunucu yeniden başladığında pm2'nin açılması için `pm2-installer` veya `pm2-windows-startup` kullanılır.
3002 portu Windows Güvenlik Duvarı'nda dışarıya **kapalı** olmalıdır (yalnızca IIS erişir).

## 3. IIS

1. **ARR 3** ve **URL Rewrite 2.1** kurulu olmalı. Sunucu düğümü → *Application Request Routing Cache* →
   *Server Proxy Settings*: **Enable proxy** açık, **Reverse rewrite host in response headers** kapalı.
2. *URL Rewrite → View Server Variables*: `HTTP_X_FORWARDED_PROTO` ve `HTTP_X_FORWARDED_HOST` eklenir.
3. `qrzaman.com.tr` sitesi: bağlamalar `http` ve `https` için `qrzaman.com.tr` + `www.qrzaman.com.tr`. Sertifika iki adı da
   kapsamalıdır (win-acme ile Let's Encrypt, otomatik yenileme).
4. `deploy/iis/web.config` sitenin kök klasörüne kopyalanır. Bu yapılandırma:
   - `http://` ve `www.` isteklerini tek adımda `https://qrzaman.com.tr/...` adresine **301** ile yönlendirir,
   - kalan her isteği Next'e iletir,
   - `X-Powered-By` ve `Server` başlıklarını gizler, HSTS ekler.
5. **Form gönderimi (Server Action):** Next, isteğin `Origin`'ini `X-Forwarded-Host` / `Host` ile karşılaştırır.
   Proxy host'u `127.0.0.1:3002` olarak iletirse formlar `Invalid Server Actions request` ile 500 verir.
   Bu yüzden `next.config.ts` → `experimental.serverActions.allowedOrigins` içinde `qrzaman.com.tr` ve
   `www.qrzaman.com.tr` açıkça izinlidir. Alan adı değişirse bu liste de güncellenir.

### Sıkıştırma ve önbellek

| İçerik | Kim sunuyor | Önbellek |
|---|---|---|
| `/_next/static/*`, `next/image` çıktıları | Next | `public, max-age=31536000, immutable` (dosya adı hash'li) |
| `/logos`, `/badges`, `/referances`, `/screenshots`, `/blog/*.jpg` | Next (`public/`) | 7 gün + `stale-while-revalidate` (`next.config.ts → headers`) |
| HTML sayfaları | Next (SSG) | Next'in varsayılanı (`s-maxage`, CDN yok) |

Sıkıştırmayı Next gzip ile yapar (`compress` varsayılan açık); IIS'te sıkıştırma kapalı tutulur.
**Brotli** istenirse IIS'e `iisbrotli` kurulur, `web.config` içinde `doDynamicCompression="true"` yapılır ve
`next.config.ts`'e `compress: false` eklenir. Bu sayede sıkıştırma tek yerde yapılır.

## 4. Yayın sonrası kontrol

```bash
curl -sI http://qrzaman.com.tr/          # 301 → https://qrzaman.com.tr/
curl -sI https://www.qrzaman.com.tr/x    # 301 → https://qrzaman.com.tr/x
curl -s  https://qrzaman.com.tr/robots.txt   # Sitemap: https://qrzaman.com.tr/sitemap.xml (localhost OLMAMALI)
curl -s  https://qrzaman.com.tr/ | grep canonical
curl -sI https://qrzaman.com.tr/wp-login.php # 404 (500 değil)
```

## 5. Google Search Console

1. **Alan mülkü** (`qrzaman.com.tr`) ekleyin, DNS TXT kaydıyla doğrulayın. Bu yol http/https/www sürümlerinin hepsini kapsar.
   DNS'e erişim yoksa URL ön eki mülkü + `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` (HTML etiketi) kullanın, sonra yeniden build alın.
2. *Site haritaları* → `https://qrzaman.com.tr/sitemap.xml` gönderin.
3. Eski WordPress adresleri için *Sayfalar* raporunu dışa aktarın; `config/legacy-redirects.ts` bu listeden doldurulur.
4. İlk haftalarda *Sayfalar* raporunda "Yönlendirmeli sayfa" ve "Bulunamadı (404)" kayıtlarını takip edin.
