// ================================================================
//  KELAB KEBAJIKAN — Google Apps Script
//  Fungsi: API endpoint, rekod bayaran, generate PDF resit, hantar Gmail
// ================================================================

// ---- KONFIGURASI (ISI MENGIKUT SPREADSHEET ANDA) ----
const SPREADSHEET_ID = 'MASUKKAN_SPREADSHEET_ID_ANDA_DI_SINI';
const SHEET_STAF     = 'Staf';
const SHEET_BAYARAN  = 'Bayaran';
const NAMA_KELAB     = 'Kelab Kebajikan';
const TAHUN_SEMASA   = new Date().getFullYear();

// ================================================================
//  ENTRY POINT — HTTP GET / POST
// ================================================================
function doGet(e) {
  return handleRequest(e);
}

function doPost(e) {
  return handleRequest(e);
}

function handleRequest(e) {
  const params = e.parameter || {};
  const body   = e.postData ? JSON.parse(e.postData.contents || '{}') : {};
  const action = params.action || body.action;

  let result;
  try {
    switch (action) {
      case 'getStaf':     result = getSenaraiStaf();              break;
      case 'getBayaran':  result = getSenaraiByaranTahun();       break;
      case 'rekodBayar':  result = rekodBayaran(body);            break;
      case 'getSummary':  result = getSummary();                   break;
      default:            result = { status:'error', msg:'Tindakan tidak dikenali' };
    }
  } catch (err) {
    result = { status:'error', msg: err.toString() };
  }

  return ContentService
    .createTextOutput(JSON.stringify(result))
    .setMimeType(ContentService.MimeType.JSON);
}

// ================================================================
//  BACA DATA STAF
// ================================================================
function getSenaraiStaf() {
  const ss    = SpreadsheetApp.openById(SPREADSHEET_ID);
  const sheet = ss.getSheetByName(SHEET_STAF);
  const data  = sheet.getDataRange().getValues();
  const rows  = [];

  for (let i = 1; i < data.length; i++) {
    const r = data[i];
    if (!r[0]) continue;
    rows.push({
      id:         r[0],
      nama:       r[1],
      unit:       r[2],
      emel:       r[3],
      baru:       r[4] === 'Ya',
      tahunDaftar:r[5]
    });
  }
  return { status:'ok', data: rows };
}

// ================================================================
//  BACA REKOD BAYARAN TAHUN SEMASA
// ================================================================
function getSenaraiByaranTahun() {
  const ss    = SpreadsheetApp.openById(SPREADSHEET_ID);
  const sheet = ss.getSheetByName(SHEET_BAYARAN);
  const data  = sheet.getDataRange().getValues();
  const rows  = [];

  for (let i = 1; i < data.length; i++) {
    const r = data[i];
    if (!r[0]) continue;
    if (String(r[8]) !== String(TAHUN_SEMASA)) continue;
    rows.push({
      idBayaran:   r[0],
      idStaf:      r[1],
      nama:        r[2],
      unit:        r[3],
      tarikhBayar: r[4],
      yuranTahunan:r[5],
      yuranDaftar: r[6],
      jumlah:      r[7],
      tahun:       r[8],
      statusResit: r[9]
    });
  }
  return { status:'ok', data: rows };
}

// ================================================================
//  REKOD BAYARAN BARU + JANA RESIT + HANTAR EMEL
// ================================================================
function rekodBayaran(body) {
  const { idStaf, nama, unit, emel, baru } = body;
  if (!idStaf || !nama || !unit || !emel) {
    return { status:'error', msg:'Data tidak lengkap' };
  }

  // Semak jika sudah bayar tahun ini
  const semak = getSenaraiByaranTahun();
  const sudahBayar = semak.data.find(r => r.idStaf === idStaf);
  if (sudahBayar) {
    return { status:'error', msg:'Staf ini sudah membuat bayaran untuk tahun ' + TAHUN_SEMASA };
  }

  const ss         = SpreadsheetApp.openById(SPREADSHEET_ID);
  const sheetBayar = ss.getSheetByName(SHEET_BAYARAN);

  // Jana ID Bayaran
  const lastRow  = sheetBayar.getLastRow();
  const idBayaran = 'PAY-' + TAHUN_SEMASA + '-' + String(lastRow).padStart(3,'0');

  // Kira yuran
  const yuranTahunan = 50;
  const yuranDaftar  = baru ? 10 : 0;
  const jumlah       = yuranTahunan + yuranDaftar;

  // Format tarikh
  const tarikh = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'dd/MM/yyyy');

  // Simpan ke Sheet Bayaran
  sheetBayar.appendRow([
    idBayaran, idStaf, nama, unit, tarikh,
    yuranTahunan, yuranDaftar, jumlah, TAHUN_SEMASA, 'Pending'
  ]);

  // Jana PDF Resit
  const pdfBlob = janaResitPDF({
    idBayaran, nama, unit, tarikh, yuranTahunan, yuranDaftar, jumlah
  });

  // Hantar emel dengan resit
  hantarEmelResit({ emel, nama, idBayaran, tarikh, jumlah, pdfBlob });

  // Kemaskini status resit → Sent
  const newRow = sheetBayar.getLastRow();
  sheetBayar.getRange(newRow, 10).setValue('Sent');

  return {
    status:    'ok',
    msg:       'Bayaran berjaya direkodkan dan resit telah dihantar ke ' + emel,
    idBayaran: idBayaran,
    jumlah:    jumlah
  };
}

// ================================================================
//  JANA RESIT PDF (menggunakan Google Docs template inline)
// ================================================================
function janaResitPDF(data) {
  const { idBayaran, nama, unit, tarikh, yuranTahunan, yuranDaftar, jumlah } = data;

  const html = `
  <html><body style="font-family:Arial,sans-serif;margin:40px;color:#222;">
    <div style="border:2px solid #1a3c5e;padding:30px;max-width:480px;margin:auto;">
      <div style="text-align:center;margin-bottom:20px;">
        <h2 style="color:#1a3c5e;margin:0;">${NAMA_KELAB}</h2>
        <h3 style="color:#c47f00;margin:4px 0;">RESIT BAYARAN YURAN</h3>
        <p style="margin:0;font-size:12px;color:#666;">Tahun ${TAHUN_SEMASA}</p>
      </div>
      <hr style="border-color:#1a3c5e;"/>
      <table style="width:100%;font-size:13px;margin:16px 0;">
        <tr><td style="color:#666;width:140px;">No. Resit</td><td><strong>${idBayaran}</strong></td></tr>
        <tr><td style="color:#666;">Tarikh</td><td>${tarikh}</td></tr>
        <tr><td style="color:#666;">Nama</td><td>${nama}</td></tr>
        <tr><td style="color:#666;">Unit</td><td>${unit}</td></tr>
      </table>
      <hr style="border-color:#ddd;"/>
      <table style="width:100%;font-size:13px;margin:16px 0;">
        <tr>
          <td>Yuran Tahunan</td>
          <td style="text-align:right;">RM ${yuranTahunan.toFixed(2)}</td>
        </tr>
        ${yuranDaftar > 0 ? `<tr>
          <td>Yuran Pendaftaran</td>
          <td style="text-align:right;">RM ${yuranDaftar.toFixed(2)}</td>
        </tr>` : ''}
        <tr style="font-weight:bold;font-size:14px;border-top:2px solid #1a3c5e;">
          <td style="padding-top:8px;">JUMLAH DIBAYAR</td>
          <td style="text-align:right;padding-top:8px;color:#1a3c5e;">RM ${jumlah.toFixed(2)}</td>
        </tr>
      </table>
      <hr style="border-color:#ddd;"/>
      <p style="font-size:11px;color:#888;text-align:center;margin-top:16px;">
        Terima kasih atas pembayaran anda.<br/>
        Resit ini dijana secara automatik — ${NAMA_KELAB}
      </p>
    </div>
  </body></html>`;

  const blob = Utilities.newBlob(html, 'text/html', 'resit.html');
  return blob.getAs('application/pdf').setName(`Resit_${idBayaran}.pdf`);
}

// ================================================================
//  HANTAR EMEL RESIT
// ================================================================
function hantarEmelResit({ emel, nama, idBayaran, tarikh, jumlah, pdfBlob }) {
  const subjek = `[${NAMA_KELAB}] Resit Bayaran Yuran ${TAHUN_SEMASA} — ${idBayaran}`;

  const badan = `
Assalamualaikum / Salam Sejahtera ${nama},

Bayaran yuran anda untuk tahun ${TAHUN_SEMASA} telah berjaya direkodkan.

━━━━━━━━━━━━━━━━━━━━━━━━━━━
  No. Resit  : ${idBayaran}
  Tarikh     : ${tarikh}
  Jumlah     : RM ${jumlah.toFixed(2)}
━━━━━━━━━━━━━━━━━━━━━━━━━━━

Sila rujuk lampiran PDF untuk resit rasmi.

Terima kasih atas sokongan anda kepada ${NAMA_KELAB}.

Salam,
Bendahari ${NAMA_KELAB}
  `;

  GmailApp.sendEmail(emel, subjek, badan, {
    attachments: [pdfBlob],
    name: NAMA_KELAB
  });
}

// ================================================================
//  RINGKASAN STATISTIK
// ================================================================
function getSummary() {
  const stafResult   = getSenaraiStaf();
  const bayarResult  = getSenaraiByaranTahun();

  const senaraiStaf  = stafResult.data;
  const senaraiByar  = bayarResult.data;

  const idSudahBayar = senaraiByar.map(b => b.idStaf);
  const sudahBayar   = senaraiStaf.filter(s => idSudahBayar.includes(s.id));
  const belumBayar   = senaraiStaf.filter(s => !idSudahBayar.includes(s.id));
  const kutipan      = senaraiByar.reduce((acc, b) => acc + Number(b.jumlah), 0);

  return {
    status: 'ok',
    data: {
      jumlahStaf:  senaraiStaf.length,
      sudahBayar:  sudahBayar.length,
      belumBayar:  belumBayar.length,
      kutipan:     kutipan,
      tahun:       TAHUN_SEMASA
    }
  };
}

// ================================================================
//  SETUP AWAL — Jana Sheet & Data Dummy (jalankan sekali sahaja)
// ================================================================
function setupSpreadshet() {
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);

  // --- Sheet Staf ---
  let sheetStaf = ss.getSheetByName(SHEET_STAF);
  if (!sheetStaf) sheetStaf = ss.insertSheet(SHEET_STAF);
  sheetStaf.clearContents();

  sheetStaf.getRange(1,1,1,6).setValues([['ID','Nama','Unit','Emel','Staf Baru','Tahun Daftar']]);
  sheetStaf.getRange(1,1,1,6).setBackground('#1a3c5e').setFontColor('#ffffff').setFontWeight('bold');

  const dataDummy = [
    ['STF001','Ahmad Farid','STM','ahmad.farid@email.com','Tidak',2023],
    ['STF002','Nurul Ain','STM','nurul.ain@email.com','Tidak',2022],
    ['STF003','Hazwan Azizi','STM','hazwan.azizi@email.com','Ya',2024],
    ['STF004','Siti Rahmah','STM','siti.rahmah@email.com','Tidak',2021],
    ['STF005','Mohd Zulkifli','STM','mohd.zulkifli@email.com','Tidak',2020],
    ['STF006','Farhana Yusof','SAU','farhana.yusof@email.com','Tidak',2022],
    ['STF007','Azrul Hisham','SAU','azrul.hisham@email.com','Ya',2024],
    ['STF008','Nabilah Idris','SAU','nabilah.idris@email.com','Tidak',2023],
    ['STF009','Khairul Anwar','SAU','khairul.anwar@email.com','Tidak',2021],
    ['STF010','Zuraidah Md','SAU','zuraidah.md@email.com','Tidak',2020],
    ['STF011','Hafizuddin Ali','DCV','hafizuddin.ali@email.com','Tidak',2022],
    ['STF012','Wan Noraini','DCV','wan.noraini@email.com','Ya',2024],
    ['STF013','Roslan Ibrahim','DCV','roslan.ibrahim@email.com','Tidak',2021],
    ['STF014','Maziah Sulong','DCV','maziah.sulong@email.com','Tidak',2023],
    ['STF015','Syafiq Redzuan','DCV','syafiq.redzuan@email.com','Tidak',2020],
    ['STF016','Norzaidi Hamid','UPA','norzaidi.hamid@email.com','Tidak',2022],
    ['STF017','Haslinda Osman','UPA','haslinda.osman@email.com','Tidak',2021],
    ['STF018','Izzat Farhan','UPA','izzat.farhan@email.com','Ya',2024],
    ['STF019','Rohani Zainal','UPA','rohani.zainal@email.com','Tidak',2023],
    ['STF020','Termizi Yusoff','UPA','termizi.yusoff@email.com','Tidak',2020],
    ['STF021','Salleh Bakar','SKE','salleh.bakar@email.com','Tidak',2021],
    ['STF022','Norashikin Md','SKE','norashikin.md@email.com','Tidak',2022],
    ['STF023','Fauziah Ghani','SKE','fauziah.ghani@email.com','Ya',2024],
    ['STF024','Zainudin Lajis','SKE','zainudin.lajis@email.com','Tidak',2020],
    ['STF025','Rashidah Kassim','SKE','rashidah.kassim@email.com','Tidak',2023],
    ['STF026','Hamdan Shukor','STS','hamdan.shukor@email.com','Tidak',2022],
    ['STF027','Ramlah Daud','STS','ramlah.daud@email.com','Tidak',2021],
    ['STF028','Suhaimi Noor','STS','suhaimi.noor@email.com','Ya',2024],
    ['STF029','Azizah Tahir','STS','azizah.tahir@email.com','Tidak',2020],
    ['STF030','Ridwan Musa','STS','ridwan.musa@email.com','Tidak',2023],
    ['STF031','Noraini Hassan','Admin','noraini.hassan@email.com','Tidak',2021],
    ['STF032','Jeffri Ramli','Admin','jeffri.ramli@email.com','Tidak',2022],
    ['STF033','Suraya Mohd','Admin','suraya.mohd@email.com','Ya',2024],
    ['STF034','Badrul Hisham','Admin','badrul.hisham@email.com','Tidak',2020],
    ['STF035','Fatimah Zuhri','Admin','fatimah.zuhri@email.com','Tidak',2023],
    ['STF036','Zulkarnain Abd','PSH','zulkarnain.abd@email.com','Tidak',2022],
    ['STF037','Sarina Marzuki','PSH','sarina.marzuki@email.com','Tidak',2021],
    ['STF038','Muzaffar Shah','PSH','muzaffar.shah@email.com','Ya',2024],
    ['STF039','Nor Hafiza','PSH','nor.hafiza@email.com','Tidak',2020],
    ['STF040','Zaharuddin Rus','PSH','zaharuddin.rus@email.com','Tidak',2023],
  ];
  sheetStaf.getRange(2, 1, dataDummy.length, 6).setValues(dataDummy);
  sheetStaf.autoResizeColumns(1, 6);

  // --- Sheet Bayaran ---
  let sheetBayar = ss.getSheetByName(SHEET_BAYARAN);
  if (!sheetBayar) sheetBayar = ss.insertSheet(SHEET_BAYARAN);
  sheetBayar.clearContents();

  sheetBayar.getRange(1,1,1,10).setValues([[
    'ID Bayaran','ID Staf','Nama','Unit','Tarikh Bayar',
    'Yuran Tahunan','Yuran Daftar','Jumlah','Tahun','Status Resit'
  ]]);
  sheetBayar.getRange(1,1,1,10).setBackground('#1a3c5e').setFontColor('#ffffff').setFontWeight('bold');
  sheetBayar.autoResizeColumns(1, 10);

  SpreadsheetApp.flush();
  Logger.log('✅ Setup berjaya! Sheet Staf dan Bayaran telah disiapkan.');
}
