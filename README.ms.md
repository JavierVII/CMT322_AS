<p align="center">
  <img src="docs/assets/readme-banner.svg" alt="MutiaLine Hub — menghubungkan komuniti" width="100%" />
</p>

<h1 align="center">MutiaLine Hub</h1>
<p align="center"><strong>Maklumat setempat, perjalanan lebih mudah, suara komuniti didengari.</strong></p>
<p align="center">
  <a href="https://mutialine-hub.hanbowen9698397.chatgpt.site/?source=demo"><strong>Terokai laman web</strong></a> &nbsp; · &nbsp;
  <a href="https://mutialine-hub.hanbowen9698397.chatgpt.site/map?source=demo&amp;view=streets">Buka peta</a> &nbsp; · &nbsp;
  <a href="DEVELOPMENT.md">Panduan pembangunan</a> &nbsp; · &nbsp; <a href="docs/MutiaLine-QA-v57.md">Keputusan ujian v57 (中文)</a>
</p>

<p align="center"><code>JavaScript</code> &nbsp; <code>Supabase Auth</code> &nbsp; <code>Cloudflare D1</code> &nbsp; <code>MapLibre</code></p>

<p align="center"><a href="README.md">English</a> · <a href="README.zh-CN.md">简体中文</a> · <strong>Bahasa Melayu</strong></p>

---

Platform maklumat dan maklum balas komuniti untuk Laluan Mutiara di Pulau Pinang. Penduduk, pengguna harian, pelawat dan peniaga setempat boleh menyemak notis pembinaan, meneroka laluan akses dan mengikuti tindakan terhadap maklum balas mereka.

## Lihat antara muka sebenar

<a href="https://mutialine-hub.hanbowen9698397.chatgpt.site/?source=demo"><img src="docs/assets/home-preview.jpg" alt="Halaman utama awam MutiaLine Hub dalam bahasa Inggeris" width="100%" /></a>

<sub>Halaman utama awam yang dirakam daripada laman web yang telah diterbitkan. Buka laman web untuk meneroka peta dan perkhidmatan yang berkaitan.</sub>

## Perkhidmatan untuk perjalanan harian

Lima perkhidmatan awam yang saling berhubung, disokong oleh ruang kerja pentadbir.

<table>
<tr>
<td width="50%" valign="top"><h3>Notis komuniti</h3><p>Semak jadual pembinaan, tapis notis mengikut kategori atau stesen dan buka kawasan berkaitan pada peta.</p></td>
<td width="50%" valign="top"><h3>Peta kesan pembinaan</h3><p>Tukar antara rajah laluan dan peta jalan sebenar. Lihat penghadang, lencongan kenderaan dan laluan pejalan kaki bagi lima senario.</p></td>
</tr>
<tr>
<td width="50%" valign="top"><h3>Perniagaan sepanjang laluan</h3><p>Cari waktu operasi dan maklumat akses. Pratonton ringkasan perniagaan pada peta sebelum membuka butirannya.</p></td>
<td width="50%" valign="top"><h3>Hantar maklum balas</h3><p>Hantar secara tanpa nama atau selepas log masuk. Pautkan maklum balas terdahulu kepada akaun menggunakan ID dan kunci pertanyaan peribadi.</p></td>
</tr>
<tr>
<td width="50%" valign="top"><h3>Jejaki tindakan</h3><p>Semak kemajuan menggunakan ID dan kunci pertanyaan peribadi, atau lihat maklum balas sendiri dalam akaun.</p></td>
<td width="50%" valign="top"><h3>Ruang kerja pentadbir</h3><p>Proses maklum balas, urus notis dan perniagaan serta kemas kini jadual pembinaan dan penerangan kesannya.</p></td>
</tr>
</table>

## Daripada aduan kepada tindakan

Setiap maklum balas baharu bermula dengan status **Dihantar (Submitted)**. Status hanya berubah selepas tindakan pentadbir; log masuk atau masa yang berlalu tidak mengubah kemajuan secara automatik.

```mermaid
flowchart LR
  A["Dihantar Submitted"] --> B["Dalam Semakan In Review"]
  B --> C["Dalam Tindakan In Progress"]
  C --> D["Selesai Resolved"]
```

Pertanyaan yang telah disemak dan tidak memerlukan kerja di lokasi boleh diselesaikan terus tanpa mereka-reka peringkat Dalam Tindakan. Catatan dalaman diasingkan daripada jawapan awam.

## Dibangunkan bersama

**Sistem ini direka bentuk dan dibangunkan bersama oleh Cao Chengwei, Han Bowen dan Rongyi. Ketiga-tiga ahli memberikan sumbangan yang sama.**

| Nama ahli | Nombor pelajar | Peranan pasukan | Sumbangan |
| :--- | :--- | :--- | :--- |
| **Cao Chengwei** | USM202308634 | Ketua kumpulan | Sama rata |
| **Han Bowen** | USM202308717 | Ahli kumpulan | Sama rata |
| **Rongyi** | USM202308900 | Ahli kumpulan | Sama rata |

<sub>Peranan ketua kumpulan menunjukkan tanggungjawab penyelarasan; ketiga-tiga ahli menerima pengiktirafan sumbangan yang sama.</sub>

## Jalankan secara setempat

<details>
<summary><strong>Pratonton antara muka</strong></summary>

```bash
git clone https://github.com/JavierVII/CMT322_AS.git
cd CMT322_AS/cmt322ass1/website
node server.mjs
```

Buka **http://localhost:3220/**. Kaedah ini memaparkan antara muka; pengesahan sebenar dan aliran maklum balas berasaskan pangkalan data memerlukan konfigurasi pelayan lengkap.

</details>

<details>
<summary><strong>Aplikasi lengkap</strong></summary>

```bash
cd CMT322_AS/cmt322ass1/hosting
npm run install:ci
node scripts/sync-portal.mjs
npm run dev -- --port 3221 --hostname 127.0.0.1
```

Buka **http://127.0.0.1:3221/**. Konfigurasikan Supabase, migrasi D1 setempat dan pemboleh ubah persekitaran sebelum menguji log masuk atau penyimpanan data. Contoh konfigurasi tersedia dalam `cmt322ass1/hosting/.dev.vars.example`.

Selepas mengubah `website/`, jalankan arahan penyegerakan dalam `hosting/`, kemudian `npm run build`. Arahan konfigurasi, migrasi dan ujian lengkap terdapat dalam [panduan pembangunan](DEVELOPMENT.md).

</details>

## Teknologi dan pelaksanaan

<details>
<summary><strong>Seni bina, keselamatan dan struktur repositori</strong></summary>

| Lapisan | Pelaksanaan |
| :--- | :--- |
| Antara muka | HTML, CSS dan JavaScript asli |
| Pelayan | Laluan Vinext dalam Cloudflare Worker |
| Identiti | Supabase Auth · e-mel/kata laluan, kod pengesahan dan Google OAuth |
| Penyimpanan | D1 · profil, maklum balas, kandungan, peristiwa audit dan sesi aplikasi |
| Peta | MapLibre · geometri rangkaian jalan OpenStreetMap yang diarkibkan |

Pelayan menyemak kebenaran user/admin bagi setiap permintaan terlindung. Pengesahan input, pertanyaan berparameter, pengekodan output dan semakan asal yang sama melindungi aliran data. Sesi biasa menggunakan kuki HttpOnly yang selamat, had tidak aktif 30 minit dan had mutlak tujuh hari.

`website/` mengandungi halaman, modul perniagaan dan ujian yang boleh disunting. `hosting/` mengandungi projek binaan lengkap, skema dan migrasi. GitHub menyimpan kod sumber; aplikasi awam dihoskan melalui Sites. Push ke GitHub tidak menerbitkan laman web secara automatik.

</details>

## Dokumentasi dan bahasa

README ini tersedia dalam **Bahasa Melayu, English dan Bahasa Cina Ringkas**. Antara muka aplikasi menyokong **bahasa Inggeris, bahasa Melayu, bahasa Cina Ringkas dan bahasa Cina Tradisional**.

[Spesifikasi keperluan](cmt322ass1/PRD-MutiaLine-Hub-V1.10.md) &nbsp; · &nbsp; [Rekod pengesahan](cmt322ass1/website/docs/partb-security-2026-12-05/EVIDENCE-INDEX.md) &nbsp; · &nbsp; [Sumber imej dan data](cmt322ass1/website/assets/images/SOURCES.md)

<details>
<summary>Tentang maklumat ini</summary>

Projek komuniti bebas yang mengandungi senario pembinaan dan maklumat perniagaan ilustratif. Had ketepatan sumber geografi didokumenkan; peta ini bukan perkhidmatan navigasi atau saluran trafik kerajaan masa nyata.

</details>

---

<p align="center"><sub>Dibangunkan bersama untuk komuniti Pulau Pinang yang lebih terhubung.</sub></p>
