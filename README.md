# Content Studio

Static dashboard untuk membuat dan merevisi social media content brand dari artikel article source.

## Fitur

- Ambil isi artikel dari link article source
- Generate content untuk X, Instagram, Facebook, atau LinkedIn
- Single post, thread maksimal 5 post, caption pendek, atau insightful
- Revisi hasil dengan instruksi natural language
- Copy hasil
- Save draft di browser
- Brand rules brand sudah disiapkan dan bisa diedit
- Tidak membutuhkan domain atau server sendiri

## Cara deploy ke GitHub Pages

1. Buat repository baru di GitHub, misalnya `content-studio-dashboard`.
2. Upload `index.html`, `styles.css`, dan `app.js` ke root repository.
3. Buka **Settings → Pages**.
4. Pada **Build and deployment**, pilih **Deploy from a branch**.
5. Pilih branch `main` dan folder `/root`.
6. Klik **Save**.
7. GitHub akan memberi URL seperti:
   `https://USERNAME.github.io/content-studio-dashboard/`

## Cara memakai

1. Buka dashboard.
2. Klik **Settings**.
3. Masukkan OpenAI API key milik sendiri.
4. Jangan pernah menaruh API key langsung di source code atau commit GitHub.
5. Tempel link article source lalu klik **Ambil Artikel**.
6. Pilih platform dan format.
7. Klik **Generate Content**.
8. Revisi dengan kolom revisi bila diperlukan.

## Catatan keamanan

Aplikasi ini adalah static site. API key disimpan di `localStorage` browser, bukan di repository. Namun key tetap digunakan dari browser, sehingga:

- Gunakan API key khusus dengan spending limit rendah.
- Jangan gunakan dashboard di komputer publik.
- Hapus site data browser bila perangkat berpindah tangan.
- Solusi produksi yang benar memerlukan backend/serverless agar API key benar-benar tersembunyi. Karena proyek ini dibatasi hanya GitHub Pages, mode BYOK adalah kompromi teknisnya.

## Catatan pengambilan artikel

Dashboard menggunakan layanan reader publik `r.jina.ai` untuk membaca halaman artikel. Bila layanan tersebut gagal atau halaman menolak akses, paste isi artikel secara manual.

## Struktur

- `index.html` — tampilan dashboard
- `styles.css` — styling
- `app.js` — article fetch, OpenAI generation, revision, local drafts
