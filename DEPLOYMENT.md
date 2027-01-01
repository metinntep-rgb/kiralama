# Öztürk Rent A Car — Kurulum ve Vercel Yayın Rehberi

## 1. Yerel Çalıştırma (Bilgisayarınızda)
Proje yerel geliştirme ortamında harici veritabanı gerektirmeden `data/runtime-store.json` ve `public/uploads/` kullanarak doğrudan çalışır.

```powershell
npm install
npm run dev
```
- Ana Site: `http://localhost:3000`
- Yönetici Paneli: `http://localhost:3000/panel`
- Varsayılan Panel Girişi (`.env.local` içinde özelleştirilebilir):
  - Kullanıcı adı: `admin`
  - Şifre: `ozturk2727`

## 2. Vercel'e Yayınlama (Production)
Vercel serverless ortamında verilerin kalıcı olması için:
1. Projeyi GitHub'a yükleyip Vercel'e bağlayın.
2. Vercel Marketplace / Storage üzerinden **Neon** veya **Supabase** PostgreSQL veritabanı bağlayın (`DATABASE_URL` ortam değişkeni otomatik eklenir). İlk istekte tablolar ve başlangıç verileri otomatik oluşturulur; ayrıca panelden yüklediğiniz fotoğraflar da otomatik olarak veritabanında (`/api/media/...`) kalıcı olarak saklanır.
3. (Opsiyonel) Fotoğrafları harici CDN'de tutmak isterseniz **Vercel Blob** (`BLOB_READ_WRITE_TOKEN`) ekleyebilirsiniz; eklemeseniz bile `DATABASE_URL` bağlıyken fotoğraf yükleme kalıcı olarak çalışır.
4. Vercel Environment Variables bölümünde şu değerleri mutlaka güncelleyin:
   - `NEXT_PUBLIC_SITE_URL=https://www.ozturkrentacar.com`
   - `ADMIN_USERNAME=admin`
   - `ADMIN_PASSWORD=guclu-bir-sifre`
   - `SESSION_SECRET=en-az-32-karakterlik-rastgele-gizli-anahtar`

## 3. Google Maps Yorumları & Gemini AI Asistanı
- **Google Maps Yorumları:** Google Cloud Console'dan *Places API (New)* etkinleştirip API Key + Place ID bilgilerinizi `/panel` -> *Site & API Ayarları* sekmesine girin. `vercel.json` içindeki cron her gün 06:00'da yorumları otomatik günceller; dilediğiniz zaman panelden *Google Maps'ten Çek* butonuna da basabilirsiniz. API anahtarı girmeseniz bile panelden gerçek müşteri yorumlarını manuel ekleyip sabitleyebilirsiniz.
- **Gemini AI Asistan:** Google AI Studio (`aistudio.google.com`) üzerinden Gemini API anahtarı oluşturup `/panel` -> *Site & API Ayarları* alanına girmeniz yeterlidir. Panel üst çubuğundaki *Gemini AI Asistan* butonuyla SEO uyumlu blog yazıları, araç açıklamaları ve duyurular üretebilirsiniz.

## 4. SEO Otopilot & Otomatik Cron (Vercel)
- `vercel.json` içinde tanımlı `/api/cron/seo-autopilot` görevi her gün **07:00 UTC (10:00 TSİ)** saatinde çalışır.
- Üretim ortamında cron'un otomatik çalışması için Vercel -> *Settings -> Environment Variables* bölümüne **`CRON_SECRET`** (uzun rastgele bir anahtar) eklenmesi zorunludur. Vercel bu anahtarı her cron çağrısında otomatik olarak `Authorization: Bearer <CRON_SECRET>` başlığında gönderir.
- İsteğe bağlı olarak **`INDEXNOW_KEY`**, **`TELEGRAM_BOT_TOKEN`** ve **`SEO_WEBHOOK_SECRET`** değerleri de Vercel'den veya `/panel` içinden yönetilebilir.
