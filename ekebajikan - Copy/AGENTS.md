# AGENTS.md — Projek Ekebajikan

Fail ini mendokumentasikan standard, konvensyen, dan arsitektur projek ini
supaya Bob mengikutinya secara automatik dalam setiap sesi.

---

## 📁 Struktur Projek

```
ekebajikan/
├── index.html          # Dashboard utama (UI bendahari)
├── Code.gs             # Google Apps Script (backend API + resit + Gmail)
├── PANDUAN_SETUP.md    # Panduan setup untuk pengguna
└── AGENTS.md           # Fail ini
```

---

## 🎯 Tujuan Projek

Sistem pengurusan bayaran yuran tahunan **Kelab Kebajikan** untuk staf:
- Yuran tahunan: **RM50**
- Yuran pendaftaran staf baru: **RM10** (tambahan)
- Rekod bayaran oleh bendahari
- Jana resit PDF secara automatik
- Hantar resit ke emel staf via Gmail

---

## 🛠️ Stack Teknologi

| Lapisan | Teknologi |
|---|---|
| Frontend | HTML5, Bootstrap 5.3, Chart.js 4.4 |
| Backend | Google Apps Script (Web App deployment) |
| Database | Google Sheets (2 tab: `Staf` dan `Bayaran`) |
| Emel | Gmail via GmailApp (Apps Script) |
| PDF | HTML-to-PDF via Apps Script `Utilities.newBlob` |

---

## 🏗️ Seni Bina (Architecture)

```
index.html  ←→  Google Apps Script Web App  ←→  Google Sheets
                        ↓
                    Gmail (resit PDF)
```

- Dashboard `index.html` memanggil Apps Script via `fetch()` (GET/POST)
- Apps Script bertindak sebagai REST API (`doGet` / `doPost`)
- Data staf dan bayaran disimpan dalam Google Sheets
- Tiada server sendiri diperlukan — 100% Google infrastruktur

---

## 📐 Konvensyen Kod

### HTML / JavaScript (`index.html`)
- Bahasa UI: **Bahasa Melayu**
- Semua nama pemboleh ubah: **camelCase Melayu** (`senaraiStaf`, `senaraiBayar`, `muatData`)
- Fungsi rendering bermula dengan `render` → `renderJadual()`, `renderChart()`
- Fungsi API bermula dengan `muat` → `muatData()`
- Warna tema utama: `#1a3c5e` (navy), `#f0a500` (gold), Bootstrap standard untuk green/red
- Saiz font jadual: `0.72–0.82rem` (compact)
- Bootstrap breakpoint: `col-12 col-lg-5` / `col-12 col-lg-7` untuk layout 2 kolum

### Google Apps Script (`Code.gs`)
- Bahasa komen: **Bahasa Melayu**
- Semua action API dalam satu `switch` di `handleRequest()`
- Nama action: camelCase → `getStaf`, `getBayaran`, `rekodBayar`, `getSummary`
- Respon JSON sentiasa ada `status: 'ok'` atau `status: 'error'`
- Resit dijana sebagai HTML → convert ke PDF via `getAs('application/pdf')`

---

## 🗃️ Skema Data

### Google Sheets — Tab `Staf`
| Lajur | A | B | C | D | E | F |
|---|---|---|---|---|---|---|
| Field | ID | Nama | Unit | Emel | Staf Baru (Ya/Tidak) | Tahun Daftar |
| Contoh | STF001 | Ahmad Farid | STM | ahmad@email.com | Tidak | 2023 |

### Google Sheets — Tab `Bayaran`
| Lajur | A | B | C | D | E | F | G | H | I | J |
|---|---|---|---|---|---|---|---|---|---|---|
| Field | ID Bayaran | ID Staf | Nama | Unit | Tarikh Bayar | Yuran Tahunan | Yuran Daftar | Jumlah | Tahun | Status Resit |
| Contoh | PAY-2024-001 | STF001 | Ahmad Farid | STM | 02/12/2024 | 50 | 0 | 50 | 2024 | Sent |

---

## 🏢 Unit Staf

8 unit: `STM`, `SAU`, `DCV`, `UPA`, `SKE`, `STS`, `Admin`, `PSH`

---

## 🔑 Konfigurasi Penting

- `SPREADSHEET_ID` dalam `Code.gs` **mesti diisi** sebelum Apps Script berfungsi
- URL deployment Apps Script dimasukkan oleh bendahari dalam bar konfigurasi dashboard
- URL disimpan dalam `localStorage` dengan kunci `kk_api_url`
- Dashboard berfungsi dalam **Mod Demo** jika URL tidak diisi

---

## ✅ Peraturan Semasa Buat Perubahan

1. Jangan ubah struktur lajur Google Sheets tanpa kemaskini `Code.gs` sekali gus
2. Setiap tambahan API action mesti ada kes dalam `switch` di `handleRequest()`
3. Setiap respon API mesti ada `{ status: 'ok'|'error', ... }`
4. Mod Demo dalam `index.html` mesti sentiasa berfungsi (tanpa URL Apps Script)
5. Kekalkan sokongan dwibahasa UI (Bahasa Melayu)
