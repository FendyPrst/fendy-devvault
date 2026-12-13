# Social Media Preview Image (Open Graph + Twitter Card)

Panduan dan kod untuk memaparkan **gambar preview** apabila link website dihantar/dikongsi ke platform media sosial (WhatsApp, Facebook, Telegram, Twitter/X, LinkedIn, Discord, Slack, dll.).

Gambar diambil dari **local storage di root project** (contoh: `preview.jpg`).

---

## 1. Kod untuk bahagian `<head>`

Tampal blok ini di dalam tag `<head>` pada fail HTML utama (contoh `index.html`):

```html
<!-- ===== SOCIAL MEDIA PREVIEW (Open Graph + Twitter/X) ===== -->
<meta property="og:type"        content="website">
<meta property="og:site_name"   content="NAMA KEDAI ANDA">
<meta property="og:title"       content="NAMA KEDAI ANDA - Tagline Ringkas">
<meta property="og:description" content="Penerangan ringkas 1-2 ayat tentang kedai/website anda.">
<meta property="og:url"         content="https://domain-anda.com/">

<!-- Gambar preview dari root project: letak fail "preview.jpg" di root -->
<meta property="og:image"        content="https://domain-anda.com/preview.jpg">
<meta property="og:image:secure_url" content="https://domain-anda.com/preview.jpg">
<meta property="og:image:type"   content="image/jpeg">
<meta property="og:image:width"  content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt"    content="Preview NAMA KEDAI ANDA">

<!-- Twitter / X -->
<meta name="twitter:card"        content="summary_large_image">
<meta name="twitter:title"       content="NAMA KEDAI ANDA - Tagline Ringkas">
<meta name="twitter:description" content="Penerangan ringkas 1-2 ayat tentang kedai/website anda.">
<meta name="twitter:image"       content="https://domain-anda.com/preview.jpg">
<meta name="twitter:image:alt"   content="Preview NAMA KEDAI ANDA">
<!-- ======================================================== -->
```

---

## 2. Struktur fail

Letak gambar preview terus di **root project**, sebaris dengan `index.html`:

```
project/
├── index.html
├── preview.jpg     <-- gambar preview (1200 x 630 px)
└── ...
```

Jika gambar berada dalam subfolder:

```
project/
├── index.html
└── images/
    └── preview.jpg
```

Maka tukar URL kepada `https://domain-anda.com/images/preview.jpg`.

---

## 3. Cara guna (penting)

1. Simpan gambar di root project sebagai `preview.jpg`.
2. Jika guna PNG, tukar nama fail dan `og:image:type` kepada `image/png`.
3. Saiz gambar: **1200 × 630 px**, nisbah **1.91:1**, saiz bawah **300 KB** supaya laju dimuat.
4. **URL mesti penuh** (`https://domain-anda.com/preview.jpg`), bukan `preview.jpg` sahaja.
   Facebook, WhatsApp, Twitter, Telegram dan LinkedIn tidak membaca path relatif.
   Jika website di subfolder, contoh: `https://domain-anda.com/website/preview.jpg`.
5. Ganti `NAMA KEDAI ANDA`, `domain-anda.com` dan penerangan dengan maklumat sebenar.
6. Upload website + gambar, kemudian refresh cache preview (lihat bahagian 4).

---

## 4. Refresh cache preview

Selepas upload atau tukar gambar, platform mungkin masih simpan versi lama:

| Platform | Cara refresh |
|---|---|
| Facebook | [developers.facebook.com/tools/debug](https://developers.facebook.com/tools/debug) → **Scrape Again** |
| LinkedIn | [linkedin.com/post-inspector](https://www.linkedin.com/post-inspector/) |
| WhatsApp / Telegram | Mula chat baru (cache lama mungkin kekal 1–2 hari) |
| Twitter / X | Preview auto-refresh, kadangkala perlu tunggu |

---

## 5. Nota platform

- Tag ini digunakan untuk preview link di **WhatsApp, Telegram, Facebook (link share), Facebook Messenger, Twitter/X, LinkedIn, Discord, Slack** dan seumpamanya.
- **Instagram, TikTok dan post biasa Facebook** tidak memaparkan preview gambar untuk link dalam caption/status, tetapi tag ini tetap berguna apabila link dikongsi di tempat lain.
- `og:image` ialah tag utama. `twitter:image` diperlukan khusus untuk kad Twitter/X.
- `og:image:secure_url` memastikan gambar dimuat melalui HTTPS.

---

## 6. Checklist sebelum deploy

- [ ] Fail `preview.jpg` (1200 × 630 px, < 300 KB) ada di root project
- [ ] URL gambar dalam tag ialah URL penuh `https://...`
- [ ] `og:title`, `og:description`, `twitter:title`, `twitter:description` sudah diisi
- [ ] `og:url` sepadan dengan URL sebenar website
- [ ] Preview sudah diuji di Facebook Sharing Debugger
- [ ] Link diuji hantar di WhatsApp/Telegram (chat baru)
