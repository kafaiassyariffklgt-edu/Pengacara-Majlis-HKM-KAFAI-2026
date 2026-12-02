# Skrip Pengacara Majlis — HKM KAFAI 26

Sistem kecil (vanilla HTML/CSS/JS) untuk membaca, menyunting dan mencetak **skrip penuh pengacara** Majlis Anugerah Kecemerlangan & Graduasi Tahun 2026, KAFA Integrasi As-Syariff.

- Tiada pakej, tiada rangka kerja, tiada pelayan diperlukan.
- Semua masa dipaparkan dalam format **12 jam (AM/PM)**.
- Skrip sahaja — 19 segmen (Pra-majlis + Item 1–18), tanpa dokumen lain.

## Buka

- **Double-click `index.html`**, atau
- Double-click **`start.bat`** (jana semula data + buka pelayar).

## Struktur fail

```
index.html            Paparan utama
css/skrip.css         Gaya + gaya cetak
js/skrip.js           Enjin paparan (tidak perlu diubah)
js/edit.js            Mod suntingan + simpan/eksport (GitHub Pages)
js/terbit.js          Terbit terus ke GitHub melalui API
data/skrip.json       SUMBER TEKS - edit fail ini
data/skrip.js         Dijana automatik daripada skrip.json
scripts/bina-data.mjs Penjana json -> js
aset/                 Logo + favicon
push.js / push.bat    Sistem push ke GitHub
.env.example          Templat token GitHub
```

## Cara mengedit teks

1. Buka `data/skrip.json` dengan Notepad / VS Code.
2. Cari segmen yang hendak diubah, contoh `"id": "item-7"`.
3. Edit `paras` (ucapan), `text` (arahan) atau `items` (senarai).
4. Simpan, kemudian jalankan **`start.bat`** (atau `node scripts/bina-data.mjs`).
5. Muat semula halaman.

Jenis blok yang digunakan:

| `t` | Maksud |
|-----|--------|
| `speech` | Ucapan MC — guna `paras: ["...", "..."]` |
| `stage` | Arahan pentas |
| `slide` | Cue slaid |
| `cue` | Cue AV / pergerakan |
| `p` | Nota kecil / placeholder |
| `h4` | Subtajuk (contoh `16.1 ...`) |
| `list` | Senarai nama — `items: []`, `ordered: true/false` |
| `table` | Jadual — `header: []`, `rows: [[]]` |
| `note`, `handoff`, `handoffnote`, `quote`, `label`, `end` | Kotak nota / peralihan |

Contoh satu blok ucapan:

```json
{
  "t": "speech",
  "mc": "MC1",
  "paras": [
    "Hadirin yang dihormati sekalian,",
    "Majlis akan bermula sebentar lagi."
  ]
}
```

Pantun dimasukkan sebagai objek khas dalam `paras`, supaya dipaparkan sebagai satu rangkap empat baris:

```json
{
  "t": "speech",
  "mc": "MC1",
  "paras": [
    "Hadirin yang dihormati sekalian,",
    { "pantun": [
        "Terbang tinggi burung helang,",
        "Hinggap di dahan pohon jati;",
        "Ucapan aluan kini menjelang,",
        "Menjadi panduan dan penyeri hati."
    ] },
    "Majlis diteruskan dengan ucapan aluan."
  ]
}
```

Pantun disediakan untuk Item 2, 3, 8, 9, 10, 11 dan 12, diambil daripada `Teks Ucapan HKM.docx`.

## Item 16 — Anugerah Khas Tokoh

Teks ucapan MC bagi Item 16 telah dikemas kini menggunakan naratif yang diberikan:

- 16.2 **Tokoh Akademik & Tokoh Kokurikulum** — Muhammad Thaqif Soleh bin Muhammad Hafizi (6 Imtiyaz)
- 16.3 **Tokoh Kepimpinan** — Ariqa Fatina binti Muhd Sabri (6 Imtiyaz)
- 16.4 **Tokoh Sahsiah** — Muhammad Adam Hakimie bin Muhd Saifulnazri (6 Imtiyaz)

Susunan kategori mengekalkan urutan cue slaid sedia ada (Muka PDF 34–38). Jika mahu susunan berbeza, ubah blok dalam `data/skrip.json` — tiada pembinaan semula diperlukan selain `start.bat`.

## Paparan

- **− 100% +** — zoom teks dari **20% hingga 800%** (langkah 10%). Tekan dan tahan butang `−` / `+` untuk melompat dengan pantas. Klik nilai peratus untuk set semula ke 100%. Tetapan disimpan dalam pelayar.
- **Ikon bingkai** — mod **paparan bersih**: sembunyikan senarai sisi dan kaki, lebarkan ruang bacaan. Tekan `Esc` untuk keluar.
- **Ikon pencetak** atau `Ctrl/Cmd + P` — cetak keseluruhan skrip; navigasi dan alat suntingan tidak dicetak.
- `←` / `→` — item sebelum / selepas.
- Kotak carian — tapis item mengikut tajuk atau nama; `Enter` melompat ke padanan pertama.
- Pautan mendalam: `index.html#item-16`.

## Sunting teks terus dalam pelayar

Klik **ikon pensel** untuk masuk mod suntingan. Semua teks skrip (tajuk item, masa, slaid, ucapan, arahan pentas, senarai dan jadual) boleh diklik dan diubah terus.

- **Simpan** (atau `Ctrl/Cmd + S`) - simpan suntingan dalam `localStorage` pelayar. Suntingan kekal selepas muat semula pada peranti/pelayar yang sama.
- **Terbit ke GitHub** - hantar terus suntingan ke `data/skrip.json` dan `data/skrip.js` melalui API GitHub. Laman GitHub Pages dikemas kini dalam ~1 minit. Perlu token dengan kebenaran **Contents: Read and write**; token disimpan dalam pelayar sahaja jika kotak "Ingat token" ditanda. Cara ini tidak memerlukan Git atau `push.bat`.
- **Muat turun JSON** - muat turun `skrip.json` yang telah dikemas kini. Ganti `data/skrip.json` dengan fail ini, kemudian jalankan `push.bat` untuk menerbitkan perubahan kepada semua pelawat GitHub Pages.
- **Set semula** - buang semua suntingan tempatan dan kembali kepada teks asal.
- **Selesai** - simpan dan keluar daripada mod suntingan.

> **Penting:** butang **Simpan** menyimpan pada pelayar anda sahaja. Untuk menjadikan suntingan kekal kepada semua orang, gunakan **Terbit ke GitHub** (paling mudah) atau **Muat turun JSON** dan push semula ke repo.

Selepas berjaya menerbitkan, tunggu ~1 minit, kemudian muat semula laman. Anda boleh klik **Set semula** untuk membersihkan suntingan tempatan; teks yang telah diterbitkan kekal kerana ia sudah tersimpan dalam `data/skrip.json`.

Teks yang disunting disimpan sebagai HTML ringkas (tebal, condong, kod, garis baru) dan ditukar kembali kepada format `data/skrip.json` semasa eksport. Tampal (paste) sentiasa dimasukkan sebagai teks biasa.

## Push ke GitHub

1. Cipta token GitHub (Settings → Developer settings → Personal access tokens) dengan skop **repo** / **Contents: Read and write**.
2. Salin `.env.example` kepada `.env` dan isi `GITHUB_TOKEN`, `GITHUB_USER`, `GITHUB_REPO`, `GIT_NAME`, `GIT_EMAIL`.
3. Double-click **`push.bat`** atau jalankan `push.bat "mesej commit"`.

`push.bat` akan menjana semula `data/skrip.js` dahulu, kemudian commit dan push. Fail `.env` dilindungi oleh `.gitignore` dan tidak akan di-push.

Untuk GitHub Pages: buka Settings → Pages → Deploy from branch → `main` / `/ (root)`.

## Nota

- Masa dan durasi dalam skrip ialah **cadangan kerja**, bukan masa rasmi yang telah disahkan.
- Placeholder seperti `[PENYAMPAI: SAHKAN]` ditandakan kuning — jangan dibaca secara literal di podium.
- Kod versi: `1.2.0` (2 Disember 2026) — tambah pantun pembuka bagi Item 2, 3, 8, 9, 10, 11 dan 12, serta pengumuman ketibaan bergaya pada Item 1.
