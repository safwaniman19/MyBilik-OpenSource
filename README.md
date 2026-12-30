# MyBilik

Aplikasi web percuma untuk **tempahan bilik khas sekolah** (Bilik RBT, Makmal Sains, Pusat Sumber dan lain-lain). Dibina oleh seorang guru untuk guru.

- Tempah bilik mengikut tarikh dan masa, dengan semakan tempahan bertindih
- Slip tempahan boleh disimpan sebagai gambar
- Log semua tempahan dan laporan penggunaan bulanan (PDF) bagi setiap bilik
- Tutup tempahan bilik sementara (mod penyelenggaraan bilik)
- Notifikasi Telegram (pilihan) setiap tempahan baharu
- Dilindungi **Kod Akses** sekolah; padam tempahan perlu **Kod Admin**

> Setiap sekolah memasang salinan sendiri. Data sekolah anda disimpan dalam pangkalan data anda sendiri, bukan pada pembangun.

## Apa yang diperlukan

1. Akaun [GitHub](https://github.com) (percuma)
2. Akaun [Neon](https://neon.tech) untuk pangkalan data PostgreSQL (pelan percuma mencukupi)
3. Akaun [Netlify](https://netlify.com) (pelan percuma mencukupi)

## Langkah pemasangan

### 1. Salin repo ini
Tekan **Fork** (atau **Use this template**) di GitHub untuk mendapatkan salinan dalam akaun anda.

### 2. Sesuaikan untuk sekolah anda
- `src/rooms.ts`: senarai bilik khas
- `src/constants.ts`: senarai kelas dan subjek

### 3. Sediakan Neon
1. Cipta projek baru di Neon.
2. Buka **SQL Editor**, tampal isi fail [`db/schema.sql`](db/schema.sql), dan tekan **Run**.
3. Pastikan senarai dalam jadual `rooms` sama dengan `src/rooms.ts`.
4. Masukkan nama guru dalam jadual `teachers`.
5. Salin **Connection string** (bermula dengan `postgresql://`).

### 4. Sediakan Netlify
1. **Add new site > Import an existing project**, pilih repo anda. Tetapan build sudah ada dalam `netlify.toml`.
2. Di **Site configuration > Environment variables**, tambah:

| Nama | Keterangan | Wajib |
|---|---|---|
| `DATABASE_URL` | Connection string Neon | Ya |
| `ACCESS_CODE` | Kod untuk guru masuk ke aplikasi | Ya |
| `ADMIN_CODE` | Kod untuk pentadbir padam tempahan | Ya |
| `VITE_SCHOOL_NAME` | Nama sekolah untuk paparan | Ya |
| `TELEGRAM_BOT_TOKEN` | Token bot Telegram | Tidak |
| `TELEGRAM_CHAT_ID` | ID kumpulan Telegram | Tidak |
| `TELEGRAM_THREAD_ID` | ID topik dalam kumpulan (jika ada) | Tidak |

3. Tekan **Deploy**, kemudian kongsi alamat laman dan `ACCESS_CODE` dengan guru sekolah anda.

## Keselamatan dan privasi

- `DATABASE_URL`, `ACCESS_CODE`, `ADMIN_CODE` dan token Telegram hanya disimpan di Netlify dan tidak dihantar ke browser.
- Pilih kod yang sukar diteka. Tukar `ACCESS_CODE` di Netlify (dan deploy semula) jika kod tersebar di luar sekolah.
- Aplikasi ini tidak meminta nombor kad pengenalan atau data murid.
- Notis privasi ringkas (PDPA) ada di `public/privasi.html`. Sesuaikan teksnya mengikut sekolah anda.

## Ujian di komputer sendiri

```bash
npm install
cp .env.example .env   # isi nilai anda
npx netlify dev
```

## Lesen

[MIT](LICENSE). Bebas digunakan, diubah dan dikongsi. Tiada sebarang jaminan.

Beberapa fail kerangka asal dijana oleh Google AI Studio dan membawa notis lesen Apache-2.0 di bahagian atas fail.

## Maklum balas

Jumpa masalah atau ada cadangan? Buka **Issue** di repo ini.
