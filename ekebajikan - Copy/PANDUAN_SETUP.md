# 📋 Panduan Setup — Sistem Bayaran Kelab Kebajikan

## Fail dalam Projek Ini

| Fail | Fungsi |
|---|---|
| `index.html` | Dashboard utama (buka di browser) |
| `Code.gs` | Kod Google Apps Script (copy-paste ke Google) |
| `PANDUAN_SETUP.md` | Panduan ini |

---

## 🗂️ LANGKAH 1 — Cipta Google Sheets

1. Buka [Google Sheets](https://sheets.google.com) → klik **+ New**
2. Namakan spreadsheet: `Kelab Kebajikan - Bayaran Yuran`
3. Salin **ID spreadsheet** dari URL:
   ```
   https://docs.google.com/spreadsheets/d/SALIN_ID_INI/edit
   ```

---

## ⚙️ LANGKAH 2 — Setup Google Apps Script

1. Dalam Google Sheets, klik menu **Extensions → Apps Script**
2. Padam semua kod sedia ada dalam `Code.gs`
3. **Copy-paste** semua kandungan fail `Code.gs` dari projek ini
4. Cari baris ini dan **gantikan ID**:
   ```javascript
   const SPREADSHEET_ID = 'MASUKKAN_SPREADSHEET_ID_ANDA_DI_SINI';
   ```
   Contoh:
   ```javascript
   const SPREADSHEET_ID = '1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgVE2upms';
   ```
5. Klik **💾 Save** (Ctrl+S)

---

## 🚀 LANGKAH 3 — Jalankan Setup Awal (Sekali Sahaja)

1. Dalam Apps Script, pilih fungsi `setupSpreadshet` dari dropdown atas
2. Klik butang **▶ Run**
3. Authorize bila diminta (klik **Review permissions → Allow**)
4. Semak Google Sheets anda — dua tab baru akan muncul:
   - `Staf` — senarai 40 staf data dummy
   - `Bayaran` — kosong, sedia untuk rekod

---

## 🌐 LANGKAH 4 — Deploy sebagai Web App

1. Dalam Apps Script, klik **Deploy → New deployment**
2. Klik ikon gear ⚙️ → pilih **Web app**
3. Isi tetapan:
   - **Description**: `Kelab Kebajikan API v1`
   - **Execute as**: `Me`
   - **Who has access**: `Anyone` *(untuk bendahari akses dari mana-mana)*
4. Klik **Deploy**
5. **Salin URL** yang dipaparkan:
   ```
   https://script.google.com/macros/s/XXXXXXXXXX/exec
   ```

---

## 💻 LANGKAH 5 — Sambung Dashboard ke Apps Script

1. Buka fail `index.html` dalam browser
2. Di bahagian atas (bar kuning), tampal URL tadi ke dalam kotak input
3. Dashboard akan automatik muat data dari Google Sheets

---

## 💳 LANGKAH 6 — Cara Rekod Bayaran

1. Bendahari buka `index.html` dalam browser
2. Cari nama staf yang ingin direkod (guna carian atau tapis unit)
3. Klik butang **💳 Rekod** di sebelah nama staf
4. Semak/masukkan emel staf
5. Klik **✅ Sahkan & Hantar Resit**
6. Sistem akan:
   - ✅ Simpan rekod ke Google Sheets
   - ✅ Jana PDF resit automatik
   - ✅ Hantar resit ke emel staf via Gmail

---

## 📧 Contoh Emel Resit yang Dihantar

```
Subject: [Kelab Kebajikan] Resit Bayaran Yuran 2024 — PAY-2024-001

Assalamualaikum Ahmad Farid,

Bayaran yuran anda untuk tahun 2024 telah berjaya direkodkan.

━━━━━━━━━━━━━━━━━━━━━━━━━━━
  No. Resit  : PAY-2024-001
  Tarikh     : 02/12/2024
  Jumlah     : RM 50.00
━━━━━━━━━━━━━━━━━━━━━━━━━━━

Sila rujuk lampiran PDF untuk resit rasmi.

Salam,
Bendahari Kelab Kebajikan
```

---

## ⚠️ Mod Demo (Tanpa Internet)

Jika URL Apps Script **belum diisi**, dashboard akan berjalan dalam **Mod Demo**:
- Data dummy digunakan (40 staf)
- Butang **💳 Rekod** tetap berfungsi (simulasi sahaja)
- Tiada data disimpan ke Google Sheets
- Tiada emel dihantar

---

## 🔧 Kemaskini Data Staf

Untuk tambah/kemaskini senarai staf:
1. Buka Google Sheets → tab `Staf`
2. Edit terus dalam spreadsheet
3. Dashboard akan papar data terkini bila di-refresh

**Format lajur:**
| A: ID | B: Nama | C: Unit | D: Emel | E: Staf Baru (Ya/Tidak) | F: Tahun Daftar |
|---|---|---|---|---|---|

---

## 📊 Struktur Google Sheets

### Tab `Staf`
```
ID | Nama | Unit | Emel | Staf Baru | Tahun Daftar
```

### Tab `Bayaran`
```
ID Bayaran | ID Staf | Nama | Unit | Tarikh Bayar | Yuran Tahunan | Yuran Daftar | Jumlah | Tahun | Status Resit
```

---

## ❓ Masalah Lazim

| Masalah | Penyelesaian |
|---|---|
| "Gagal sambung API" | Semak URL Apps Script betul dan deployment aktif |
| Emel tidak terima resit | Semak folder Spam / pastikan emel betul |
| Data tidak dikemaskini | Klik butang 🔄 Refresh dalam dashboard |
| Authorize gagal | Pastikan akaun Google sama antara Sheets dan Apps Script |

---

*Sistem ini dibina menggunakan Google Sheets + Google Apps Script + HTML/Bootstrap*  
*Dijana dengan IBM Bob*
