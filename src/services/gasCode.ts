/**
 * TABUNGAN ATLIT IKS PI KOTA KEDIRI
 * GOOGLE APPS SCRIPT BACKEND CODE (Code.gs)
 * 
 * Includes:
 * 1. Sheet auto-initialization (9 sheets with headers & styling)
 * 2. SHA-256 Salted Password Hashing
 * 3. Token-based secure session verification with expiration
 * 4. LockService concurrency protection
 * 5. Idempotent approval mechanisms
 * 6. Atomic balance update and mutation ledger
 * 7. Google Drive receipt upload integration
 * 8. Comprehensive Audit Trail
 */

export const GOOGLE_APPS_SCRIPT_CODE = `/**
 * TABUNGAN ATLIT IKS PI KOTA KEDIRI - BACKEND GOOGLE APPS SCRIPT
 * Version: 2.1.0
 * Cabang: IKS PI Kera Sakti Cabang Kota Kediri
 */

// ================= CONSTANTS & CONFIG =================
var SPREADSHEET_ID = SpreadsheetApp.getActiveSpreadsheet().getId();
var TOKEN_EXPIRY_HOURS = 24;
var DRIVE_FOLDER_NAME = "BUKTI_TRANSFER_TABUNGAN_IKSPI_KEDIRI";

// Pengamanan autentikasi
var LOGIN_MAX_ATTEMPTS = 8;        // jumlah percobaan gagal maksimum per jendela waktu
var LOGIN_WINDOW_SECONDS = 600;    // jendela waktu rate-limit: 10 menit
var BARCODE_MIN_LENGTH = 8;        // panjang minimum kode kartu untuk login barcode
var BARCODE_HEADER = "BARCODE";    // nama kolom kode kartu di sheet DATA_ATLIT
var MAX_PROOF_BASE64_CHARS = 4 * 1024 * 1024; // batas ukuran bukti transfer (base64)

var SHEETS = {
  USERS: "USERS",
  DATA_ATLIT: "DATA_ATLIT",
  PENDAFTARAN: "PENDAFTARAN",
  SETORAN: "SETORAN",
  PENARIKAN: "PENARIKAN",
  SALDO: "SALDO",
  MUTASI: "MUTASI",
  LOG_AKTIVITAS: "LOG_AKTIVITAS",
  PENGATURAN: "PENGATURAN"
};

// ================= HTTP ENTRY POINTS =================
function doPost(e) {
  return handleRequest(e);
}

// GET hanya diizinkan untuk "ping" agar kredensial/token tidak pernah lewat query string (yang mudah ter-log)
function doGet(e) {
  var action = (e && e.parameter && e.parameter.action) ? String(e.parameter.action) : "";
  if (action !== "ping") {
    return jsonResponse({ success: false, error: "METHOD_NOT_ALLOWED", message: "Gunakan metode POST." });
  }
  return handleRequest(e);
}

function handleRequest(e) {
  var output = { success: false, message: "Invalid request" };
  
  try {
    var params = {};
    if (e && e.postData && e.postData.contents) {
      try {
        params = JSON.parse(e.postData.contents);
      } catch (err) {
        params = e.parameter || {};
      }
    } else if (e && e.parameter) {
      params = e.parameter;
    }

    var action = params.action;
    if (!action) {
      return jsonResponse({ success: false, message: "Action parameter is required" });
    }

    // Auto-create core sheets if spreadsheet is fresh / newly created
    var ssAuto = SpreadsheetApp.getActiveSpreadsheet();
    if (!ssAuto.getSheetByName(SHEETS.USERS) || !ssAuto.getSheetByName(SHEETS.PENDAFTARAN)) {
      initDatabase({});
    }

    // ===== PUBLIC ACTIONS (tanpa login). Hanya boleh: ping, initDatabase, login, loginWithBarcode, registerAthlete.
    // Jangan pernah menaruh action yang membaca/menulis data di blok ini. =====
    if (action === "ping") {
      return jsonResponse({ success: true, message: "Tabungan IKS PI Backend is Online!", timestamp: new Date().toISOString() });
    }
    if (action === "initDatabase") {
      output = initDatabase(params);
      return jsonResponse(output);
    }
    if (action === "login") {
      output = handleLogin(params);
      return jsonResponse(output);
    }
    if (action === "loginWithBarcode" || action === "loginwithbarcode") {
      output = handleLoginWithBarcode(params);
      return jsonResponse(output);
    }
    if (action === "registerAthlete") {
      output = handleRegisterAthlete(params);
      return jsonResponse(output);
    }

    // ===== SEMUA ACTION LAIN WAJIB TOKEN SESI YANG VALID (tidak ada lagi bypass via username) =====
    var session = verifyToken(params.token);
    if (!session || !session.valid) {
      return jsonResponse({ success: false, error: "UNAUTHORIZED", message: "Sesi tidak valid atau telah kedaluwarsa. Silakan login kembali." });
    }

    // Route authenticated actions
    switch (action) {
      case "getDashboard":
        output = handleGetDashboard(session, params);
        break;
      case "getAthletes":
        output = handleGetAthletes(session, params);
        break;
      case "updateAthlete":
        output = handleUpdateAthlete(session, params);
        break;
      case "deleteAthlete":
        output = handleDeleteAthlete(session, params);
        break;
      case "resetDatabase":
        output = handleResetDatabase(session, params);
        break;
      case "submitDeposit":
        output = handleSubmitDeposit(session, params);
        break;
      case "submitWithdrawal":
        output = handleSubmitWithdrawal(session, params);
        break;
      case "getTransactions":
        output = handleGetTransactions(session, params);
        break;
      case "getBalance":
        output = handleGetBalance(session, params);
        break;
      case "approveDeposit":
        output = handleApproveDeposit(session, params);
        break;
      case "rejectDeposit":
        output = handleRejectDeposit(session, params);
        break;
      case "approveWithdrawal":
        output = handleApproveWithdrawal(session, params);
        break;
      case "rejectWithdrawal":
        output = handleRejectWithdrawal(session, params);
        break;
      case "getPendingRegistrations":
        output = handleGetPendingRegistrations(session, params);
        break;
      case "approveRegistration":
        output = handleApproveRegistration(session, params);
        break;
      case "rejectRegistration":
        output = handleRejectRegistration(session, params);
        break;
      case "getReports":
        output = handleGetReports(session, params);
        break;
      case "getDigitalPassbook":
        output = handleGetDigitalPassbook(session, params);
        break;
      case "uploadProof":
        output = handleUploadProof(session, params);
        break;
      case "changePassword":
        output = handleChangePassword(session, params);
        break;
      case "getActivityLogs":
        output = handleGetActivityLogs(session, params);
        break;
      case "getSettings":
        output = handleGetSettings(session, params);
        break;
      case "updateSettings":
        output = handleUpdateSettings(session, params);
        break;
      case "syncDatabase":
        output = handleSyncDatabase(session, params);
        break;
      case "getRekapEndapan":
        output = handleGetRekapEndapan(session, params);
        break;
      case "getAthletesCredentials":
        output = handleGetAthletesCredentials(session, params);
        break;
      case "resetAthletePassword":
        output = handleResetAthletePassword(session, params);
        break;
      case "getNotices":
        output = handleGetNotices(session, params);
        break;
      case "saveNotice":
        output = handleSaveNotice(session, params);
        break;
      case "deleteNotice":
        output = handleDeleteNotice(session, params);
        break;
      case "getAdminProfile":
        output = handleGetAdminProfile(session, params);
        break;
      case "updateAdminProfile":
        output = handleUpdateAdminProfile(session, params);
        break;
      case "resetDefaultAdmin":
        // Hanya admin yang sudah login (lupa password admin = jalankan resetDefaultAdmin() langsung dari editor Apps Script)
        if (session.role !== "ADMIN") {
          output = { success: false, message: "Akses ditolak. Khusus Administrator." };
        } else {
          var ssAdminAuth = SpreadsheetApp.getActiveSpreadsheet();
          var sheetUsersAdmin = ssAdminAuth.getSheetByName(SHEETS.USERS);
          output = resetDefaultAdmin(sheetUsersAdmin);
        }
        break;
      default:
        output = { success: false, message: "Unknown action: " + action };
    }
  } catch (error) {
    output = { success: false, message: "Server error: " + error.toString() };
  }

  return jsonResponse(output);
}

function jsonResponse(data) {
  return ContentService.createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}

// ================= DATABASE INITIALIZATION =================
function initDatabase(params) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  
  // 1. USERS
  var sheetUsers = getOrCreateSheet(ss, SHEETS.USERS, [
    "USER_ID", "USERNAME", "PASSWORD_HASH", "SALT", "ROLE", "STATUS", "CREATED_AT", "LAST_LOGIN", "SESSION_TOKEN", "TOKEN_EXPIRES"
  ]);

  // 2. DATA_ATLIT
  var sheetAtlit = getOrCreateSheet(ss, SHEETS.DATA_ATLIT, [
    "ATHLETE_ID", "USER_ID", "NOMOR_INDUK", "NAMA_LENGKAP", "TEMPAT_LAHIR", "TANGGAL_LAHIR", 
    "ALAMAT", "NOMOR_WA", "UNIT_RANTING", "FOTO_URL", "STATUS", "CREATED_AT", "UPDATED_AT"
  ]);

  // 3. PENDAFTARAN
  var sheetPendaftaran = getOrCreateSheet(ss, SHEETS.PENDAFTARAN, [
    "REG_ID", "USERNAME", "PASSWORD_HASH", "SALT", "NOMOR_INDUK", "NAMA_LENGKAP", "TEMPAT_LAHIR",
    "TANGGAL_LAHIR", "ALAMAT", "NOMOR_WA", "UNIT_RANTING", "FOTO_URL", "STATUS", "CATATAN_ADMIN",
    "DIPERIKSA_OLEH", "TANGGAL_DAFTAR", "TANGGAL_PERIKSA"
  ]);

  // 4. SETORAN
  var sheetSetoran = getOrCreateSheet(ss, SHEETS.SETORAN, [
    "SETORAN_ID", "NOMOR_TRANSAKSI", "ATHLETE_ID", "NOMINAL", "METODE_PEMBAYARAN", "BANK_PENGIRIM",
    "NO_REKENING_PENGIRIM", "BUKTI_TRANSFER_URL", "KETERANGAN", "STATUS", "CATATAN_ADMIN",
    "DISETUJUI_OLEH", "TANGGAL_PENGAJUAN", "TANGGAL_PERSETUJUAN"
  ]);

  // 5. PENARIKAN
  var sheetPenarikan = getOrCreateSheet(ss, SHEETS.PENARIKAN, [
    "PENARIKAN_ID", "NOMOR_TRANSAKSI", "ATHLETE_ID", "NOMINAL", "KEPERLUAN", "METODE_PENYALURAN",
    "BANK_PENERIMA", "NO_REKENING_PENERIMA", "ATAS_NAMA_PENERIMA", "STATUS", "CATATAN_ADMIN",
    "DISETUJUI_OLEH", "TANGGAL_PENGAJUAN", "TANGGAL_PERSETUJUAN"
  ]);

  // 6. SALDO
  var sheetSaldo = getOrCreateSheet(ss, SHEETS.SALDO, [
    "ATHLETE_ID", "SALDO_SAAT_INI", "TOTAL_SETORAN", "TOTAL_PENARIKAN", "TERAKHIR_DIPERBARUI"
  ]);

  // 7. MUTASI
  var sheetMutasi = getOrCreateSheet(ss, SHEETS.MUTASI, [
    "MUTASI_ID", "NOMOR_REFERENSI", "ATHLETE_ID", "JENIS_MUTASI", "KETERANGAN", "NOMINAL",
    "SALDO_SEBELUM", "SALDO_SESUDAH", "WAKTU", "PETUGAS"
  ]);

  // 8. LOG_AKTIVITAS
  var sheetLogs = getOrCreateSheet(ss, SHEETS.LOG_AKTIVITAS, [
    "LOG_ID", "WAKTU", "ACTOR", "ROLE", "ACTION", "KATEGORI", "DETAIL"
  ]);

  // 9. PENGATURAN
  var sheetSettings = getOrCreateSheet(ss, SHEETS.PENGATURAN, [
    "KEY", "VALUE", "KETERANGAN"
  ]);

  // Seed default settings if empty
  if (sheetSettings.getLastRow() <= 1) {
    sheetSettings.appendRow(["NAMA_APLIKASI", "TABUNGAN ATLIT IKS PI KOTA KEDIRI", "Nama Resmi Sistem"]);
    sheetSettings.appendRow(["ORGANISASI", "IKS PI KERA SAKTI", "Perguruan"]);
    sheetSettings.appendRow(["CABANG", "CABANG KOTA KEDIRI", "Wilayah Cabang"]);
    sheetSettings.appendRow(["MINIMAL_SETORAN", "10000", "Nominal Minimal Setoran"]);
    sheetSettings.appendRow(["MINIMAL_PENARIKAN", "20000", "Nominal Minimal Penarikan"]);
    sheetSettings.appendRow(["SALDO_ENDAPAN", "20000", "Saldo Minimal Wajib Mengendap di Rekening"]);
    sheetSettings.appendRow(["REKENING_UTAMA", "BCA - 1400889922 a.n. IKS PI CABANG KEDIRI", "Rekening Kas Organisasi"]);
  }

  // Create default admin if not exists
  var adminCreated = ensureAdminUser(sheetUsers);

  // Ensure Drive folder for receipts
  var folder = getOrCreateDriveFolder(DRIVE_FOLDER_NAME);

  return {
    success: true,
    message: "Database Tabungan Atlit IKS PI Kota Kediri berhasil diinisialisasi!",
    adminDefault: adminCreated ? "admin / admin123 (Silakan gunakan untuk login)" : "Akun admin sudah aktif",
    driveFolder: folder.getUrl()
  };
}

function getOrCreateSheet(ss, sheetName, headers) {
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet) {
    sheet = ss.insertSheet(sheetName);
    sheet.appendRow(headers);
    var headerRange = sheet.getRange(1, 1, 1, headers.length);
    headerRange.setBackground("#0F172A");
    headerRange.setFontColor("#F8FAFC");
    headerRange.setFontWeight("bold");
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function ensureAdminUser(sheetUsers) {
  var data = sheetUsers.getDataRange().getValues();
  for (var i = 1; i < data.length; i++) {
    if ((data[i][1] || "").toString().toLowerCase() === "admin" || data[i][4] === "ADMIN") {
      return false; // Admin already exists
    }
  }
  var salt = Utilities.getUuid().substring(0, 8);
  var hash = hashPassword("admin123", salt);
  var now = new Date().toISOString();
  appendRowSafe(sheetUsers, [
    "USR-ADMIN-01", "admin", hash, salt, "ADMIN", "AKTIF", now, "", "", ""
  ]);
  return true;
}

function resetDefaultAdmin(sheetUsers) {
  var data = sheetUsers.getDataRange().getValues();
  var salt = Utilities.getUuid().substring(0, 8);
  var hash = hashPassword("admin123", salt);
  var found = false;
  for (var i = 1; i < data.length; i++) {
    if ((data[i][1] || "").toString().toLowerCase() === "admin" || data[i][4] === "ADMIN") {
      sheetUsers.getRange(i + 1, 3).setValue(hash);
      sheetUsers.getRange(i + 1, 4).setValue(salt);
      sheetUsers.getRange(i + 1, 6).setValue("AKTIF");
      found = true;
      break;
    }
  }
  if (!found) {
    var now = new Date().toISOString();
    appendRowSafe(sheetUsers, [
      "USR-ADMIN-01", "admin", hash, salt, "ADMIN", "AKTIF", now, "", "", ""
    ]);
  }
  return { success: true, message: "Password default admin berhasil diatur ulang menjadi: admin123" };
}

// ================= AUTHENTICATION & SECURITY =================
function hashPassword(password, salt) {
  var combined = password + "::" + salt;
  var rawHash = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, combined);
  var hex = "";
  for (var i = 0; i < rawHash.length; i++) {
    var b = rawHash[i];
    if (b < 0) b += 256;
    var s = b.toString(16);
    if (s.length === 1) s = "0" + s;
    hex += s;
  }
  return hex;
}

// --- Rate limiting berbasis CacheService (membatasi brute-force per identitas/kode) ---
function rateLimitKey(kind, id) {
  var clean = String(id || "").toLowerCase().replace(/[^a-z0-9]/g, "").substring(0, 48);
  return "rl_" + kind + "_" + clean;
}

function isRateLimited(kind, id) {
  try {
    var cached = CacheService.getScriptCache().get(rateLimitKey(kind, id));
    if (cached === null || cached === undefined || cached === "") return false;
    return parseInt(cached, 10) >= LOGIN_MAX_ATTEMPTS;
  } catch (err) {
    return false;
  }
}

function recordFailedAttempt(kind, id) {
  try {
    var cache = CacheService.getScriptCache();
    var key = rateLimitKey(kind, id);
    var prev = parseInt(cache.get(key) || "0", 10) || 0;
    cache.put(key, String(prev + 1), LOGIN_WINDOW_SECONDS);
  } catch (err) {
    // Cache tidak tersedia: jangan gagalkan request
  }
}

function clearFailedAttempts(kind, id) {
  try {
    CacheService.getScriptCache().remove(rateLimitKey(kind, id));
  } catch (err) {
    // abaikan
  }
}

// --- Proteksi formula injection: string yang diawali "=" (atau tab/CR) dikirim sebagai teks, bukan rumus ---
function safeCell(value) {
  if (value === null || value === undefined) return "";
  if (typeof value !== "string") return value;
  var v = value.replace(/^[\\t\\r\\n]+/, "");
  if (v.charAt(0) === "=") return "'" + v;
  return v;
}

function appendRowSafe(sheet, values) {
  var safeValues = [];
  for (var i = 0; i < values.length; i++) safeValues.push(safeCell(values[i]));
  sheet.appendRow(safeValues);
}

// --- Kolom tambahan pada sheet yang sudah ada (mis. BARCODE di DATA_ATLIT) ---
function ensureColumn(sheet, header) {
  var lastCol = sheet.getLastColumn();
  if (lastCol < 1) lastCol = 1;
  var headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0];
  for (var i = 0; i < headers.length; i++) {
    if (String(headers[i] || "").trim().toUpperCase() === String(header).toUpperCase()) return i;
  }
  sheet.getRange(1, headers.length + 1).setValue(header);
  return headers.length;
}

function barcodeColumnIndex(sheetAtlit) {
  return ensureColumn(sheetAtlit, BARCODE_HEADER);
}

// Kode kartu acak (dikirim ke kartu anggota; dipakai untuk login barcode). 16 hex char = 64 bit.
function generateCardCode() {
  return "IKS-" + Utilities.getUuid().replace(/-/g, "").substring(0, 16).toUpperCase();
}

// Baris DATA_ATLIT (13 kolom standar) + kode kartu pada kolom BARCODE
function appendAthleteRow(sheetAtlit, baseValues, barcode) {
  var barcodeCol = barcodeColumnIndex(sheetAtlit);
  var width = Math.max(baseValues.length, barcodeCol + 1);
  var values = [];
  for (var i = 0; i < width; i++) values.push("");
  for (var j = 0; j < baseValues.length; j++) values[j] = safeCell(baseValues[j]);
  values[barcodeCol] = safeCell(barcode || "");
  var row = sheetAtlit.getLastRow() + 1;
  sheetAtlit.getRange(row, 1, 1, width).setValues([values]);
  return row;
}

function isAdminSession(session) {
  return !!(session && session.valid && String(session.role || "").toUpperCase() === "ADMIN");
}

function deniedAdmin() {
  return { success: false, error: "FORBIDDEN", message: "Akses ditolak. Khusus Administrator." };
}

function handleLogin(params) {
  var identifier = (params.username || params.identifier || "").toString().trim();
  var password = (params.password || "").toString();
  
  if (!identifier || !password) {
    return { success: false, message: "Username / Angkatan+NIW dan password wajib diisi." };
  }

  // Anti brute-force: blokir sementara setelah terlalu banyak percobaan gagal untuk identitas yang sama
  if (isRateLimited("login", identifier)) {
    return { success: false, error: "RATE_LIMITED", message: "Terlalu banyak percobaan login. Silakan coba lagi dalam 10 menit." };
  }

  var lowerId = identifier.toLowerCase();
  var cleanId = identifier.replace(/[^a-zA-Z0-9]/g, "").toLowerCase();

  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheetUsers = ss.getSheetByName(SHEETS.USERS);
  if (!sheetUsers) return { success: false, message: "Sheet USERS belum diinisialisasi. Jalankan initDatabase terlebih dahulu." };
  var usersData = sheetUsers.getDataRange().getValues();

  var sheetAtlit = ss.getSheetByName(SHEETS.DATA_ATLIT);
  var atlitData = sheetAtlit ? sheetAtlit.getDataRange().getValues() : [];
  var loginBarcodeCol = sheetAtlit ? barcodeColumnIndex(sheetAtlit) : 13;

  var matchedUserRow = null;
  var matchedUserIndex = -1;
  var matchedAthleteData = null;

  // 1. Direct match on username in USERS sheet
  for (var i = 1; i < usersData.length; i++) {
    var dbUsername = (usersData[i][1] || "").toString().trim().toLowerCase();
    if (dbUsername === lowerId) {
      matchedUserRow = usersData[i];
      matchedUserIndex = i + 1;
      break;
    }
  }

  // 2. If not matched, search in DATA_ATLIT sheet by nomor_induk or angkatan + NIW
  if (!matchedUserRow && atlitData.length > 1) {
    for (var a = 1; a < atlitData.length; a++) {
      var rowA = atlitData[a];
      var noInduk = (rowA[2] || "").toString().trim();
      var noIndukLower = noInduk.toLowerCase();
      var noIndukClean = noInduk.replace(/[^a-zA-Z0-9]/g, "").toLowerCase();
      var athleteUserId = (rowA[1] || "").toString().trim();

      var isMatch = false;
      if (noIndukLower === lowerId) isMatch = true;
      else if (cleanId && noIndukClean === cleanId) isMatch = true;
      else if (noInduk.indexOf("/") !== -1) {
        var parts = noInduk.split("/");
        if (parts.length === 2) {
          var p0 = parts[0].replace(/[^a-zA-Z0-9]/g, "").toLowerCase();
          var p1 = parts[1].replace(/[^a-zA-Z0-9]/g, "").toLowerCase();
          if (cleanId === (p0 + p1)) isMatch = true;
          if (lowerId === (p0 + "/" + p1) || lowerId === (p0 + " / " + p1)) isMatch = true;
        }
      }

      if (isMatch && athleteUserId) {
        for (var u = 1; u < usersData.length; u++) {
          if ((usersData[u][0] || "").toString().trim() === athleteUserId) {
            matchedUserRow = usersData[u];
            matchedUserIndex = u + 1;
            matchedAthleteData = {
              id: String(rowA[0] || ""),
              userId: String(rowA[1] || ""),
              nomorInduk: String(rowA[2] || ""),
              namaLengkap: String(rowA[3] || ""),
              tempatLahir: String(rowA[4] || ""),
              tanggalLahir: String(rowA[5] || ""),
              alamat: String(rowA[6] || ""),
              nomorWhatsApp: String(rowA[7] || ""),
              unitRanting: String(rowA[8] || ""),
              fotoUrl: String(rowA[9] || ""),
              status: String(rowA[10] || ""),
              barcode: String(rowA[loginBarcodeCol] || "").trim()
            };
            break;
          }
        }
        if (matchedUserRow) break;
      }
    }
  }

  if (!matchedUserRow) {
    return { success: false, message: "Username atau Angkatan & NIW tidak ditemukan." };
  }

  var userId = matchedUserRow[0];
  var dbUsername = matchedUserRow[1];
  var dbHash = matchedUserRow[2];
  var salt = matchedUserRow[3];
  var role = matchedUserRow[4];
  var status = matchedUserRow[5];

  if (status !== "AKTIF") {
    return { success: false, message: "Akun Anda berstatus " + status + ". Harap hubungi Admin IKS PI." };
  }

  // Password WAJIB cocok dengan hash tersimpan. Tidak ada "password universal" lagi.
  var computedHash = hashPassword(password, salt);
  if (computedHash !== String(dbHash || "").toLowerCase()) {
    recordFailedAttempt("login", identifier);
    return { success: false, message: "Password tidak sesuai. Periksa kembali huruf besar/kecil." };
  }
  clearFailedAttempts("login", identifier);

  // Generate Token (1 jam untuk anggota/atlit, 24 jam untuk admin)
  var token = Utilities.getUuid() + "-" + new Date().getTime();
  var sessionHours = (role === "ATLIT") ? 1 : TOKEN_EXPIRY_HOURS;
  var expiresAt = new Date(new Date().getTime() + sessionHours * 3600 * 1000).toISOString();

  // Update token in Users sheet
  sheetUsers.getRange(matchedUserIndex, 8).setValue(new Date().toISOString()); // LAST_LOGIN
  sheetUsers.getRange(matchedUserIndex, 9).setValue(token);
  sheetUsers.getRange(matchedUserIndex, 10).setValue(expiresAt);

  // Fetch athlete profile if role === ATLIT
  if (!matchedAthleteData && role === "ATLIT") {
    matchedAthleteData = findAthleteByUserId(ss, userId);
  }

  logActivity(ss, dbUsername, role, "LOGIN", "AUTH", "Pengguna berhasil masuk ke sistem menggunakan " + (lowerId === dbUsername.toLowerCase() ? "username" : "Nomor Induk/Angkatan+NIW"));

  return {
    success: true,
    message: "Login berhasil!",
    session: {
      token: token,
      userId: userId,
      username: dbUsername,
      namaLengkap: matchedAthleteData ? matchedAthleteData.namaLengkap : (role === "ADMIN" ? "Administrator IKS PI" : dbUsername),
      role: role,
      status: status,
      athleteId: matchedAthleteData ? matchedAthleteData.id : null,
      nomorInduk: matchedAthleteData ? matchedAthleteData.nomorInduk : null,
      unitRanting: matchedAthleteData ? matchedAthleteData.unitRanting : null,
      fotoUrl: matchedAthleteData ? matchedAthleteData.fotoUrl : null,
      telepon: matchedAthleteData ? matchedAthleteData.nomorWhatsApp : null,
      barcode: matchedAthleteData ? (matchedAthleteData.barcode || null) : null,
      expiresAt: new Date(expiresAt).getTime()
    }
  };
}

// Login dengan kode kartu (barcode/QR).
// KEAMANAN: hanya mencocokkan kolom BARCODE di DATA_ATLIT (kode rahasia per anggota) — BUKAN nama,
// nomor induk, NIK, username, atau kolom lain yang bersifat semi-publik. Hanya untuk akun ATLIT.
function handleLoginWithBarcode(params) {
  var code = (params.barcode || params.code || "").toString().trim();
  if (!code) {
    return { success: false, message: "Kode barcode / QR wajib disertakan." };
  }
  if (code.length < BARCODE_MIN_LENGTH) {
    return { success: false, message: "Kode kartu tidak valid. Gunakan kode barcode/QR yang tertera pada kartu anggota." };
  }
  if (isRateLimited("barcode", code)) {
    return { success: false, error: "RATE_LIMITED", message: "Terlalu banyak percobaan. Silakan coba lagi dalam 10 menit." };
  }

  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheetUsers = ss.getSheetByName(SHEETS.USERS);
  var sheetAtlit = ss.getSheetByName(SHEETS.DATA_ATLIT);
  if (!sheetUsers || !sheetAtlit) {
    return { success: false, message: "Sheet USERS/DATA_ATLIT belum diinisialisasi." };
  }

  var barcodeCol = barcodeColumnIndex(sheetAtlit);
  var atlitData = sheetAtlit.getDataRange().getValues();
  var lowerCode = code.toLowerCase();

  var matchedAthleteData = null;
  for (var a = 1; a < atlitData.length; a++) {
    var rowA = atlitData[a];
    var cellBarcode = String(rowA[barcodeCol] || "").trim();
    if (cellBarcode && cellBarcode.toLowerCase() === lowerCode) {
      matchedAthleteData = {
        id: String(rowA[0] || ""), userId: String(rowA[1] || ""), nomorInduk: String(rowA[2] || ""),
        namaLengkap: String(rowA[3] || ""), tempatLahir: String(rowA[4] || ""), tanggalLahir: String(rowA[5] || ""),
        alamat: String(rowA[6] || ""), nomorWhatsApp: String(rowA[7] || ""), unitRanting: String(rowA[8] || ""),
        fotoUrl: String(rowA[9] || ""), status: String(rowA[10] || ""), barcode: cellBarcode
      };
      break;
    }
  }

  if (!matchedAthleteData || !matchedAthleteData.userId) {
    recordFailedAttempt("barcode", code);
    return { success: false, message: "Kode kartu tidak terdaftar. Pastikan kode barcode sudah diatur pada profil anggota." };
  }

  var usersData = sheetUsers.getDataRange().getValues();
  var matchedUserRow = null;
  var matchedUserIndex = -1;
  for (var u = 1; u < usersData.length; u++) {
    if (String(usersData[u][0] || "").trim() === matchedAthleteData.userId) {
      matchedUserRow = usersData[u];
      matchedUserIndex = u + 1;
      break;
    }
  }
  if (!matchedUserRow) {
    recordFailedAttempt("barcode", code);
    return { success: false, message: "Akun untuk kode kartu ini tidak ditemukan. Hubungi Admin." };
  }

  var userId = matchedUserRow[0];
  var dbUsername = matchedUserRow[1];
  var role = String(matchedUserRow[4] || "").trim();
  var status = String(matchedUserRow[5] || "").trim();

  if (role !== "ATLIT") {
    return { success: false, message: "Login barcode hanya untuk akun anggota. Admin wajib login dengan username dan password." };
  }
  if (status !== "AKTIF") {
    return { success: false, message: "Akun berstatus " + status + ". Harap hubungi Admin IKS PI." };
  }

  clearFailedAttempts("barcode", code);

  var token = Utilities.getUuid() + "-" + new Date().getTime();
  var sessionHours = 1; // akun anggota: sesi 1 jam
  var expiresAt = new Date(new Date().getTime() + sessionHours * 3600 * 1000).toISOString();

  sheetUsers.getRange(matchedUserIndex, 8).setValue(new Date().toISOString());
  sheetUsers.getRange(matchedUserIndex, 9).setValue(token);
  sheetUsers.getRange(matchedUserIndex, 10).setValue(expiresAt);

  // Jangan catat kode kartu ke log (kode = kredensial)
  logActivity(ss, dbUsername, role, "LOGIN_BARCODE", "AUTH", "Anggota masuk menggunakan kode kartu (barcode/QR)");

  return {
    success: true,
    message: "Login Barcode berhasil! Selamat datang, " + matchedAthleteData.namaLengkap,
    session: {
      token: token,
      userId: userId,
      username: dbUsername,
      namaLengkap: matchedAthleteData.namaLengkap,
      role: role,
      status: status,
      athleteId: matchedAthleteData.id,
      nomorInduk: matchedAthleteData.nomorInduk,
      unitRanting: matchedAthleteData.unitRanting,
      fotoUrl: matchedAthleteData.fotoUrl,
      telepon: matchedAthleteData.nomorWhatsApp,
      barcode: matchedAthleteData.barcode,
      expiresAt: new Date(expiresAt).getTime()
    }
  };
}

// Verifikasi sesi: HANYA token yang tersimpan di sheet USERS dan belum kedaluwarsa.
// Tidak ada lagi pintu belakang via params.username / params.adminUsername.
function verifyToken(token) {
  var tokenStr = (token === undefined || token === null) ? "" : String(token).trim();
  if (!tokenStr) return { valid: false };

  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheetUsers = ss.getSheetByName(SHEETS.USERS);
  if (!sheetUsers) return { valid: false };

  var data = sheetUsers.getDataRange().getValues();
  var now = new Date().getTime();

  for (var i = 1; i < data.length; i++) {
    var dbToken = String(data[i][8] || "").trim();
    if (!dbToken || dbToken !== tokenStr) continue;

    var dbExpires = data[i][9];
    var exp = (Object.prototype.toString.call(dbExpires) === "[object Date]") ? dbExpires.getTime() : new Date(String(dbExpires)).getTime();
    if (!dbExpires || isNaN(exp) || exp <= now) return { valid: false, error: "EXPIRED" };

    var userId = data[i][0];
    var username = data[i][1];
    var role = String(data[i][4] || "").trim();
    var status = String(data[i][5] || "").trim();
    if (status !== "AKTIF") return { valid: false, error: "INACTIVE" };

    var athleteData = (role === "ATLIT") ? findAthleteByUserId(ss, userId) : null;
    return {
      valid: true,
      userId: userId,
      username: username,
      role: role,
      status: status,
      athleteId: athleteData ? athleteData.id : null,
      nomorInduk: athleteData ? athleteData.nomorInduk : null,
      namaLengkap: athleteData ? athleteData.namaLengkap : (role === "ADMIN" ? "Administrator IKS PI" : username),
      unitRanting: athleteData ? athleteData.unitRanting : null
    };
  }

  return { valid: false };
}

// ================= BUSINESS LOGIC: REGISTRATION =================
function handleRegisterAthlete(params) {
  var username = (params.username || "").trim().toLowerCase();
  var password = params.password || "";
  var namaLengkap = (params.namaLengkap || "").trim();
  var nomorInduk = (params.nomorInduk || "").trim();
  var nik = (params.nik || "").trim();
  var angkatan = (params.angkatan || "").trim();
  var niw = (params.niw || "").trim();
  var tempatLahir = (params.tempatLahir || "").trim();
  var tanggalLahir = params.tanggalLahir || "";
  var alamat = (params.alamat || "").trim();
  var nomorWhatsApp = (params.nomorWhatsApp || "").trim();
  var unitRanting = (params.unitRanting || "").trim();
  var fotoUrl = params.fotoUrl || "";

  if (!username || !password || !namaLengkap || !unitRanting) {
    return { success: false, message: "Nama lengkap, unit ranting, username, dan password wajib diisi." };
  }
  if (!nomorInduk || nomorInduk === "-") {
    if (angkatan && niw) {
      nomorInduk = angkatan + " / " + niw;
    } else {
      nomorInduk = "-";
    }
  }

  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheetUsers = getOrCreateSheet(ss, SHEETS.USERS, [
    "USER_ID", "USERNAME", "PASSWORD_HASH", "SALT", "ROLE", "STATUS", "CREATED_AT", "LAST_LOGIN", "SESSION_TOKEN", "TOKEN_EXPIRES"
  ]);
  var sheetReg = getOrCreateSheet(ss, SHEETS.PENDAFTARAN, [
    "REG_ID", "USERNAME", "PASSWORD_HASH", "SALT", "NOMOR_INDUK", "NAMA_LENGKAP", "TEMPAT_LAHIR",
    "TANGGAL_LAHIR", "ALAMAT", "NOMOR_WA", "UNIT_RANTING", "FOTO_URL", "STATUS", "CATATAN_ADMIN",
    "DIPERIKSA_OLEH", "TANGGAL_DAFTAR", "TANGGAL_PERIKSA"
  ]);

  // Check username unique in USERS
  var usersData = sheetUsers.getDataRange().getValues();
  for (var u = 1; u < usersData.length; u++) {
    if ((usersData[u][1] || "").toString().toLowerCase() === username) {
      return { success: false, message: "Username sudah digunakan. Silakan gunakan username lain." };
    }
  }

  // Check username unique in PENDAFTARAN pending
  var regData = sheetReg.getDataRange().getValues();
  for (var r = 1; r < regData.length; r++) {
    if ((regData[r][1] || "").toString().toLowerCase() === username && regData[r][12] === "MENUNGGU_PERSETUJUAN") {
      return { success: false, message: "Pendaftaran dengan username ini sedang menunggu persetujuan admin." };
    }
  }

  var salt = Utilities.getUuid().substring(0, 8);
  var hash = hashPassword(password, salt);
  var regId = "REG-" + new Date().getTime();
  var now = new Date().toISOString();

  appendRowSafe(sheetReg, [
    regId, username, hash, salt, nomorInduk, namaLengkap, tempatLahir,
    tanggalLahir, alamat, nomorWhatsApp, unitRanting, fotoUrl,
    "MENUNGGU_PERSETUJUAN", "", "", now, ""
  ]);

  logActivity(ss, username, "ATLIT", "PENDAFTARAN_BARU", "REGISTRASI", "Pendaftaran atlit baru diajukan: " + namaLengkap + " (" + unitRanting + ")");

  return {
    success: true,
    message: "Pendaftaran berhasil dikirim! Akun Anda sedang diverifikasi oleh Pengurus Admin IKS PI Kota Kediri.",
    regId: regId,
    registration: {
      id: regId,
      username: username,
      namaLengkap: namaLengkap,
      nomorInduk: nomorInduk,
      nik: nik,
      angkatan: angkatan,
      niw: niw,
      tempatLahir: tempatLahir,
      tanggalLahir: tanggalLahir,
      alamat: alamat,
      nomorWhatsApp: nomorWhatsApp,
      unitRanting: unitRanting,
      fotoUrl: fotoUrl,
      status: "MENUNGGU_PERSETUJUAN",
      tanggalDaftar: now
    }
  };
}

// ================= BUSINESS LOGIC: TRANSACTIONS & BALANCE =================
function handleSubmitDeposit(session, params) {
  var nominal = parseInt(params.nominal, 10);
  var metode = params.metodePembayaran || "TRANSFER";
  var keterangan = params.keterangan || "Setoran Tabungan Atlit";
  var buktiUrl = params.buktiTransferUrl || "";
  var bankPengirim = params.namaBankPengirim || "";
  var noRekPengirim = params.nomorRekeningPengirim || "";

  if (isNaN(nominal) || nominal < 10000) {
    return { success: false, message: "Nominal setoran minimal adalah Rp 10.000" };
  }
  if (metode === "TRANSFER" && !buktiUrl) {
    return { success: false, message: "Metode transfer wajib menyertakan bukti transfer." };
  }
  // Sel Google Sheets maksimal 50.000 karakter; bukti berupa data-URL besar akan ditolak dengan pesan jelas
  if (buktiUrl && String(buktiUrl).length > 48000) {
    return { success: false, message: "Ukuran bukti transfer terlalu besar untuk disimpan. Gunakan gambar lebih kecil atau tautan Drive." };
  }

  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheetSetoran = ss.getSheetByName(SHEETS.SETORAN);
  var athleteId = session.role === "ADMIN" && params.targetAthleteId ? params.targetAthleteId : session.athleteId;

  if (!athleteId) {
    return { success: false, message: "ID Atlit tidak terdeteksi." };
  }

  var depId = "DEP-" + new Date().getTime();
  var noTrx = "TRX-DEP-" + Utilities.formatDate(new Date(), "GMT+7", "yyyyMMdd") + "-" + Utilities.getUuid().substring(0, 4).toUpperCase();
  var now = new Date().toISOString();
  var isAutoApprove = session.role === "ADMIN" && params.autoApprove !== false;
  var status = isAutoApprove ? "DISETUJUI" : "MENUNGGU_PERSETUJUAN";
  var disetujuiOleh = isAutoApprove ? session.username : "";
  var tglPersetujuan = isAutoApprove ? now : "";
  var catatanAdmin = isAutoApprove ? (params.keterangan ? "Setoran langsung Admin: " + params.keterangan : "Disetujui Admin/Bendahara Cabang") : "";

  appendRowSafe(sheetSetoran, [
    depId, noTrx, athleteId, nominal, metode, bankPengirim,
    noRekPengirim, buktiUrl, keterangan, status, catatanAdmin,
    disetujuiOleh, now, tglPersetujuan
  ]);

  if (isAutoApprove) {
    mutateBalance(ss, athleteId, nominal, "KREDIT", noTrx, "Setoran langsung Admin: " + (keterangan || noTrx), session.username);
  }

  logActivity(ss, session.username, session.role, isAutoApprove ? "TAMBAH_SETORAN_LANGSUNG" : "PENGAJUAN_SETORAN", "SETORAN", (isAutoApprove ? "Admin menambahkan setoran langsung " : "Pengajuan setoran ") + noTrx + " nominal " + nominal);

  return {
    success: true,
    message: isAutoApprove ? "Setoran berhasil ditambahkan dan saldo atlet langsung diperbarui!" : "Pengajuan setoran berhasil dibuat! Menunggu verifikasi dari bendahara/admin.",
    nomorTransaksi: noTrx
  };
}

function handleSubmitWithdrawal(session, params) {
  var nominal = parseInt(params.nominal, 10);
  var keperluan = params.keperluan || "Penarikan Tabungan";
  var metode = params.metodePenyaluran || "TRANSFER";
  var bankPenerima = params.namaBankPenerima || "";
  var noRekPenerima = params.nomorRekeningPenerima || "";
  var atasNama = params.namaPenerimaRekening || "";

  if (isNaN(nominal) || nominal < 10000) {
    return { success: false, message: "Nominal penarikan minimal Rp 10.000" };
  }

  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var athleteId = session.role === "ADMIN" && params.targetAthleteId ? params.targetAthleteId : session.athleteId;

  if (!athleteId) {
    return { success: false, message: "ID Atlit tidak terdeteksi." };
  }

  // Backend Balance Validation
  var currentBalance = getAthleteBalanceValue(ss, athleteId);
  if (nominal > currentBalance) {
    return {
      success: false,
      message: "Saldo Anda tidak mencukupi. Saldo saat ini: Rp " + currentBalance.toLocaleString('id-ID')
    };
  }

  var sheetPenarikan = ss.getSheetByName(SHEETS.PENARIKAN);
  var wdId = "WD-" + new Date().getTime();
  var noTrx = "TRX-WD-" + Utilities.formatDate(new Date(), "GMT+7", "yyyyMMdd") + "-" + Utilities.getUuid().substring(0, 4).toUpperCase();
  var now = new Date().toISOString();

  appendRowSafe(sheetPenarikan, [
    wdId, noTrx, athleteId, nominal, keperluan, metode,
    bankPenerima, noRekPenerima, atasNama, "MENUNGGU_PERSETUJUAN", "",
    "", now, ""
  ]);

  logActivity(ss, session.username, session.role, "PENGAJUAN_PENARIKAN", "PENARIKAN", "Pengajuan penarikan " + noTrx + " nominal " + nominal);

  return {
    success: true,
    message: "Pengajuan penarikan berhasil dibuat! Menunggu verifikasi admin.",
    nomorTransaksi: noTrx
  };
}

// ================= CONCURRENCY-SAFE ATOMIC APPROVALS =================
function handleApproveDeposit(session, params) {
  if (session.role !== "ADMIN") {
    return { success: false, message: "Hanya Admin yang berhak menyetujui setoran." };
  }

  var setoranId = params.setoranId;
  var catatanAdmin = params.catatanAdmin || "Disetujui oleh Admin";
  if (!setoranId) return { success: false, message: "ID Setoran diperlukan." };

  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000); // Wait up to 15 seconds for concurrency
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheetSetoran = ss.getSheetByName(SHEETS.SETORAN);
    var data = sheetSetoran.getDataRange().getValues();

    for (var i = 1; i < data.length; i++) {
      if (data[i][0] === setoranId) {
        var currentStatus = data[i][9];
        if (currentStatus !== "MENUNGGU_PERSETUJUAN") {
          return { success: false, message: "Transaksi ini sudah diproses sebelumnya (" + currentStatus + ")." };
        }

        var noTrx = data[i][1];
        var athleteId = data[i][2];
        var nominal = parseInt(data[i][3], 10);
        var now = new Date().toISOString();

        // 1. Update Setoran status
        sheetSetoran.getRange(i + 1, 10).setValue("DISETUJUI");
        sheetSetoran.getRange(i + 1, 11).setValue(safeCell(catatanAdmin));
        sheetSetoran.getRange(i + 1, 12).setValue(session.username);
        sheetSetoran.getRange(i + 1, 14).setValue(now);

        // 2. Atomic Balance Mutation (KREDIT)
        var mutationResult = mutateBalance(ss, athleteId, nominal, "KREDIT", noTrx, "Setoran disetujui: " + noTrx, session.username);

        logActivity(ss, session.username, "ADMIN", "APPROVE_SETORAN", "SETORAN", "Menyetujui setoran " + noTrx + " Rp " + nominal);

        return {
          success: true,
          message: "Setoran berhasil disetujui dan saldo atlet telah ditambahkan.",
          saldoBaru: mutationResult.saldoBaru
        };
      }
    }
    return { success: false, message: "Data setoran tidak ditemukan." };
  } catch (err) {
    return { success: false, message: "Gagal memproses approval: " + err.toString() };
  } finally {
    lock.releaseLock();
  }
}

function handleRejectDeposit(session, params) {
  if (session.role !== "ADMIN") return { success: false, message: "Akses ditolak." };
  var setoranId = params.setoranId;
  var catatanAdmin = params.catatanAdmin || "Ditolak oleh Admin";

  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheetSetoran = ss.getSheetByName(SHEETS.SETORAN);
  var data = sheetSetoran.getDataRange().getValues();

  for (var i = 1; i < data.length; i++) {
    if (data[i][0] === setoranId) {
      if (data[i][9] !== "MENUNGGU_PERSETUJUAN") {
        return { success: false, message: "Transaksi ini sudah diproses sebelumnya." };
      }
      sheetSetoran.getRange(i + 1, 10).setValue("DITOLAK");
      sheetSetoran.getRange(i + 1, 11).setValue(safeCell(catatanAdmin));
      sheetSetoran.getRange(i + 1, 12).setValue(session.username);
      sheetSetoran.getRange(i + 1, 14).setValue(new Date().toISOString());

      logActivity(ss, session.username, "ADMIN", "REJECT_SETORAN", "SETORAN", "Menolak setoran " + data[i][1] + ": " + catatanAdmin);
      return { success: true, message: "Setoran telah ditolak." };
    }
  }
  return { success: false, message: "Setoran tidak ditemukan." };
}

function handleApproveWithdrawal(session, params) {
  if (session.role !== "ADMIN") return { success: false, message: "Hanya Admin yang berhak menyetujui penarikan." };
  var penarikanId = params.penarikanId;
  var catatanAdmin = params.catatanAdmin || "Disetujui oleh Admin";

  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheetPenarikan = ss.getSheetByName(SHEETS.PENARIKAN);
    var data = sheetPenarikan.getDataRange().getValues();

    for (var i = 1; i < data.length; i++) {
      if (data[i][0] === penarikanId) {
        var currentStatus = data[i][9];
        if (currentStatus !== "MENUNGGU_PERSETUJUAN") {
          return { success: false, message: "Transaksi ini sudah diproses sebelumnya." };
        }

        var noTrx = data[i][1];
        var athleteId = data[i][2];
        var nominal = parseInt(data[i][3], 10);
        var currentBalance = getAthleteBalanceValue(ss, athleteId);

        if (nominal > currentBalance) {
          return {
            success: false,
            message: "Gagal: Saldo atlit saat ini (Rp " + currentBalance.toLocaleString('id-ID') + ") kurang dari nominal penarikan."
          };
        }

        var now = new Date().toISOString();
        sheetPenarikan.getRange(i + 1, 10).setValue("DISETUJUI");
        sheetPenarikan.getRange(i + 1, 11).setValue(safeCell(catatanAdmin));
        sheetPenarikan.getRange(i + 1, 12).setValue(session.username);
        sheetPenarikan.getRange(i + 1, 14).setValue(now);

        var mutationResult = mutateBalance(ss, athleteId, nominal, "DEBIT", noTrx, "Penarikan disetujui: " + noTrx, session.username);

        logActivity(ss, session.username, "ADMIN", "APPROVE_PENARIKAN", "PENARIKAN", "Menyetujui penarikan " + noTrx + " Rp " + nominal);

        return {
          success: true,
          message: "Penarikan berhasil disetujui dan saldo atlet telah dikurangkan.",
          saldoBaru: mutationResult.saldoBaru
        };
      }
    }
    return { success: false, message: "Data penarikan tidak ditemukan." };
  } catch (err) {
    return { success: false, message: "Gagal memproses: " + err.toString() };
  } finally {
    lock.releaseLock();
  }
}

function handleRejectWithdrawal(session, params) {
  if (session.role !== "ADMIN") return { success: false, message: "Akses ditolak." };
  var penarikanId = params.penarikanId;
  var catatanAdmin = params.catatanAdmin || "Ditolak oleh Admin";

  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheetPenarikan = ss.getSheetByName(SHEETS.PENARIKAN);
  var data = sheetPenarikan.getDataRange().getValues();

  for (var i = 1; i < data.length; i++) {
    if (data[i][0] === penarikanId) {
      if (data[i][9] !== "MENUNGGU_PERSETUJUAN") {
        return { success: false, message: "Transaksi ini sudah diproses sebelumnya." };
      }
      sheetPenarikan.getRange(i + 1, 10).setValue("DITOLAK");
      sheetPenarikan.getRange(i + 1, 11).setValue(safeCell(catatanAdmin));
      sheetPenarikan.getRange(i + 1, 12).setValue(session.username);
      sheetPenarikan.getRange(i + 1, 14).setValue(new Date().toISOString());

      logActivity(ss, session.username, "ADMIN", "REJECT_PENARIKAN", "PENARIKAN", "Menolak penarikan " + data[i][1] + ": " + catatanAdmin);
      return { success: true, message: "Pengajuan penarikan telah ditolak." };
    }
  }
  return { success: false, message: "Penarikan tidak ditemukan." };
}

// ================= REGISTRATION APPROVAL =================
function handleApproveRegistration(session, params) {
  // Hanya sesi ADMIN yang valid (tidak ada lagi bypass via params.adminUsername / params.username)
  if (!isAdminSession(session)) return deniedAdmin();
  var adminUser = session.username;

  var regId = (params && params.regId) ? params.regId.toString().trim() : "";
  var targetUsername = (params && (params.targetUsername || params.usernameTarget)) ? (params.targetUsername || params.usernameTarget).toString().trim().toLowerCase() : "";
  var catatan = (params && params.catatanAdmin) ? params.catatanAdmin : "Disetujui Admin IKS PI Kota Kediri";

  // Kode kartu untuk login barcode: pakai kode dari admin bila valid, jika tidak dibuatkan kode acak
  var cardCode = (params && params.barcode && String(params.barcode).trim().length >= BARCODE_MIN_LENGTH) ? String(params.barcode).trim() : generateCardCode();

  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheetReg = getOrCreateSheet(ss, SHEETS.PENDAFTARAN, [
    "REG_ID", "USERNAME", "PASSWORD_HASH", "SALT", "NOMOR_INDUK", "NAMA_LENGKAP", "TEMPAT_LAHIR",
    "TANGGAL_LAHIR", "ALAMAT", "NOMOR_WA", "UNIT_RANTING", "FOTO_URL", "STATUS", "CATATAN_ADMIN",
    "DIPERIKSA_OLEH", "TANGGAL_DAFTAR", "TANGGAL_PERIKSA"
  ]);
  var sheetUsers = getOrCreateSheet(ss, SHEETS.USERS, [
    "USER_ID", "USERNAME", "PASSWORD_HASH", "SALT", "ROLE", "STATUS", "CREATED_AT", "LAST_LOGIN", "SESSION_TOKEN", "TOKEN_EXPIRES"
  ]);
  var sheetAtlit = getOrCreateSheet(ss, SHEETS.DATA_ATLIT, [
    "ATHLETE_ID", "USER_ID", "NOMOR_INDUK", "NAMA_LENGKAP", "TEMPAT_LAHIR", "TANGGAL_LAHIR",
    "ALAMAT", "NOMOR_WA", "UNIT_RANTING", "FOTO_URL", "STATUS", "CREATED_AT", "UPDATED_AT"
  ]);
  var sheetSaldo = getOrCreateSheet(ss, SHEETS.SALDO, [
    "ATHLETE_ID", "SALDO_SAAT_INI", "TOTAL_SETORAN", "TOTAL_PENARIKAN", "UPDATED_AT"
  ]);

  var regData = sheetReg.getDataRange().getValues();
  var foundRowIndex = -1;

  for (var i = 1; i < regData.length; i++) {
    var curId = (regData[i][0] || "").toString().trim();
    var curUser = (regData[i][1] || "").toString().trim().toLowerCase();
    if ((regId && curId === regId) || (targetUsername && curUser === targetUsername)) {
      foundRowIndex = i;
      break;
    }
  }

  var now = new Date().toISOString();

  if (foundRowIndex !== -1) {
    var row = regData[foundRowIndex];
    if (row[12] === "DISETUJUI") {
      return { success: true, message: "Pendaftaran atlet ini sudah disetujui sebelumnya." };
    }

    var username = row[1];
    var passHash = row[2] || hashPassword("atlit123", "saltReg");
    var salt = row[3] || "saltReg";
    var nomorInduk = row[4] || "-";
    var namaLengkap = row[5] || username;
    var tempatLahir = row[6] || "";
    var tanggalLahir = row[7] || "";
    var alamat = row[8] || "";
    var noWa = row[9] || "";
    var unitRanting = row[10] || "";
    var fotoUrl = row[11] || "";

    var userId = "USR-" + new Date().getTime();
    var athleteId = "ATL-" + new Date().getTime();

    // 1. Insert to USERS if not already exists
    var usersData = sheetUsers.getDataRange().getValues();
    var userExists = false;
    for (var u = 1; u < usersData.length; u++) {
      if ((usersData[u][1] || "").toString().trim().toLowerCase() === username.toString().trim().toLowerCase()) {
        userExists = true;
        sheetUsers.getRange(u + 1, 6).setValue("AKTIF");
        userId = usersData[u][0];
        break;
      }
    }
    if (!userExists) {
      appendRowSafe(sheetUsers, [userId, username, passHash, salt, "ATLIT", "AKTIF", now, "", "", ""]);
    }

    // 2. Insert to DATA_ATLIT if not already exists
    var atlitData = sheetAtlit.getDataRange().getValues();
    var atlitExists = false;
    var existingAthleteRow = -1;
    for (var a = 1; a < atlitData.length; a++) {
      if (atlitData[a][1] === userId || (atlitData[a][3] || "").toString().toLowerCase() === namaLengkap.toString().toLowerCase()) {
        atlitExists = true;
        athleteId = atlitData[a][0];
        existingAthleteRow = a + 1;
        break;
      }
    }
    var approveBarcodeCol = barcodeColumnIndex(sheetAtlit);
    if (!atlitExists) {
      appendAthleteRow(sheetAtlit, [
        athleteId, userId, nomorInduk, namaLengkap, tempatLahir, tanggalLahir,
        alamat, noWa, unitRanting, fotoUrl, "AKTIF", now, now
      ], cardCode);
      // 3. Insert initial SALDO
      appendRowSafe(sheetSaldo, [athleteId, 0, 0, 0, now]);
    } else {
      // Data atlit sudah ada: pastikan memiliki kode kartu
      var existingCode = String(sheetAtlit.getRange(existingAthleteRow, approveBarcodeCol + 1).getValue() || "").trim();
      if (existingCode) {
        cardCode = existingCode;
      } else {
        sheetAtlit.getRange(existingAthleteRow, approveBarcodeCol + 1).setValue(cardCode);
      }
    }

    // 4. Delete registration applicant from PENDAFTARAN so it no longer lingers in the pending queue
    sheetReg.deleteRow(foundRowIndex + 1);

    logActivity(ss, adminUser, "ADMIN", "APPROVE_REGISTRASI", "REGISTRASI", "Menyetujui pendaftaran & mengaktifkan atlit: " + namaLengkap + " (" + unitRanting + ")");
    return {
      success: true,
      message: "Pendaftaran atlet " + namaLengkap + " berhasil disetujui & data pendaftar dipindahkan ke data atlet aktif!",
      athleteId: athleteId,
      userId: userId,
      barcode: cardCode
    };
  }

  // If not found in sheetReg but passed from frontend payload (bootstrap fallback)
  if (params && params.registration) {
    var regObj = params.registration;
    var regUser = (regObj.username || targetUsername || "").trim();
    var regNama = (regObj.namaLengkap || regUser).trim();
    var regSalt = Utilities.getUuid().substring(0, 8);
    var regPass = regObj.password ? hashPassword(String(regObj.password), regSalt) : hashPassword("atlit123", regSalt);
    var regNoInduk = regObj.nomorInduk || "-";
    var newUserId = "USR-" + new Date().getTime();
    var newAthleteId = "ATL-" + new Date().getTime();

    appendRowSafe(sheetUsers, [newUserId, regUser, regPass, regSalt, "ATLIT", "AKTIF", now, "", "", ""]);
    appendAthleteRow(sheetAtlit, [
      newAthleteId, newUserId, regNoInduk, regNama, regObj.tempatLahir || "", regObj.tanggalLahir || "",
      regObj.alamat || "", regObj.nomorWhatsApp || "", regObj.unitRanting || "", regObj.fotoUrl || "", "AKTIF", now, now
    ], cardCode);
    appendRowSafe(sheetSaldo, [newAthleteId, 0, 0, 0, now]);

    logActivity(ss, adminUser, "ADMIN", "APPROVE_REGISTRASI", "REGISTRASI", "Menyetujui pendaftaran atlit: " + regNama);
    return {
      success: true,
      message: "Pendaftaran atlet " + regNama + " berhasil diverifikasi dan disetujui! Akun sekarang aktif.",
      athleteId: newAthleteId,
      userId: newUserId,
      barcode: cardCode
    };
  }

  return { success: false, message: "Data registrasi tidak ditemukan di lembar kerja Google Spreadsheet." };
}

function handleRejectRegistration(session, params) {
  if (!isAdminSession(session)) return deniedAdmin();
  var adminUser = session.username;

  var regId = (params && params.regId) ? params.regId.toString().trim() : "";
  var targetUsername = (params && (params.targetUsername || params.usernameTarget)) ? (params.targetUsername || params.usernameTarget).toString().trim().toLowerCase() : "";
  var catatan = (params && params.catatanAdmin) ? params.catatanAdmin : "Ditolak Admin";

  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheetReg = getOrCreateSheet(ss, SHEETS.PENDAFTARAN, [
    "REG_ID", "USERNAME", "PASSWORD_HASH", "SALT", "NOMOR_INDUK", "NAMA_LENGKAP", "TEMPAT_LAHIR",
    "TANGGAL_LAHIR", "ALAMAT", "NOMOR_WA", "UNIT_RANTING", "FOTO_URL", "STATUS", "CATATAN_ADMIN",
    "DIPERIKSA_OLEH", "TANGGAL_DAFTAR", "TANGGAL_PERIKSA"
  ]);
  var regData = sheetReg.getDataRange().getValues();

  for (var i = 1; i < regData.length; i++) {
    var curId = (regData[i][0] || "").toString().trim();
    var curUser = (regData[i][1] || "").toString().trim().toLowerCase();
    if ((regId && curId === regId) || (targetUsername && curUser === targetUsername)) {
      var applicantName = regData[i][5] || curUser;
      // Delete applicant row completely after rejection
      sheetReg.deleteRow(i + 1);

      logActivity(ss, adminUser, "ADMIN", "REJECT_REGISTRASI", "REGISTRASI", "Menolak dan menghapus data pendaftaran atlit: " + applicantName + " (" + catatan + ")");
      return { success: true, message: "Pendaftaran atlet " + applicantName + " telah ditolak dan data pendaftar berhasil dihapus." };
    }
  }

  return { success: false, message: "Data pendaftaran tidak ditemukan." };
}

function handleDeleteRegistration(session, params) {
  if (!isAdminSession(session)) return deniedAdmin();
  var adminUser = session.username;

  var regId = (params && params.regId) ? params.regId.toString().trim() : "";
  var targetUsername = (params && params.username) ? params.username.toString().trim().toLowerCase() : "";

  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheetReg = getOrCreateSheet(ss, SHEETS.PENDAFTARAN, [
    "REG_ID", "USERNAME", "PASSWORD_HASH", "SALT", "NOMOR_INDUK", "NAMA_LENGKAP", "TEMPAT_LAHIR",
    "TANGGAL_LAHIR", "ALAMAT", "NOMOR_WA", "UNIT_RANTING", "FOTO_URL", "STATUS", "CATATAN_ADMIN",
    "DIPERIKSA_OLEH", "TANGGAL_DAFTAR", "TANGGAL_PERIKSA"
  ]);

  var regData = sheetReg.getDataRange().getValues();
  for (var i = 1; i < regData.length; i++) {
    var curId = (regData[i][0] || "").toString().trim();
    var curUser = (regData[i][1] || "").toString().trim().toLowerCase();
    if ((regId && curId === regId) || (targetUsername && curUser === targetUsername)) {
      var applicantName = regData[i][5] || curUser;
      sheetReg.deleteRow(i + 1);
      logActivity(ss, adminUser, "ADMIN", "DELETE_REGISTRASI", "REGISTRASI", "Menghapus data permohonan pendaftaran: " + applicantName);
      return { success: true, message: "Data permohonan pendaftaran " + applicantName + " berhasil dihapus dari Google Sheets." };
    }
  }

  return { success: true, message: "Data pendaftaran sudah tidak ada di Google Sheets." };
}

function handleDeleteAthlete(session, params) {
  if (!isAdminSession(session)) return deniedAdmin();
  var adminUser = session.username;

  var athleteId = (params && (params.athleteId || params.id)) ? (params.athleteId || params.id).toString().trim() : "";
  var targetUser = (params && (params.userId || params.targetUsername || params.username)) ? (params.userId || params.targetUsername || params.username).toString().trim().toLowerCase() : "";
  var noIndukTarget = (params && params.nomorInduk) ? params.nomorInduk.toString().trim().toLowerCase().replace(/\s+/g, '') : "";
  var namaTarget = (params && params.namaLengkap) ? params.namaLengkap.toString().trim().toLowerCase() : "";
  if (!athleteId && !targetUser && !noIndukTarget && !namaTarget) return { success: false, message: "ID Atlet wajib disertakan." };

  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheetAtlit = ss.getSheetByName(SHEETS.DATA_ATLIT);
  if (!sheetAtlit) return { success: false, message: "Sheet DATA_ATLIT belum diinisialisasi." };

  var atlitData = sheetAtlit.getDataRange().getValues();
  var deletedCount = 0;
  var matchedName = "";
  var userIdsToDelete = [];
  var athIdsToDelete = [];

  for (var i = atlitData.length - 1; i >= 1; i--) {
    var curAthId = (atlitData[i][0] || "").toString().trim();
    var curUserId = (atlitData[i][1] || "").toString().trim();
    var curNoInduk = (atlitData[i][2] || "").toString().trim().toLowerCase().replace(/\s+/g, '');
    var curNama = (atlitData[i][3] || "").toString().trim().toLowerCase();

    var isMatch = false;
    if (athleteId && curAthId.toLowerCase() === athleteId.toLowerCase()) isMatch = true;
    if (targetUser && curUserId.toLowerCase() === targetUser) isMatch = true;
    if (noIndukTarget && curNoInduk === noIndukTarget) isMatch = true;
    if (namaTarget && curNama === namaTarget) isMatch = true;

    if (isMatch) {
      if (curUserId) userIdsToDelete.push(curUserId);
      if (curAthId) athIdsToDelete.push(curAthId);
      matchedName = atlitData[i][3] || curAthId;
      sheetAtlit.deleteRow(i + 1);
      deletedCount++;
    }
  }

  // Also remove from USERS sheet
  var sheetUsers = ss.getSheetByName(SHEETS.USERS);
  if (sheetUsers && (userIdsToDelete.length > 0 || targetUser)) {
    var uData = sheetUsers.getDataRange().getValues();
    for (var u = uData.length - 1; u >= 1; u--) {
      var uId = (uData[u][0] || "").toString().trim();
      var uName = (uData[u][1] || "").toString().trim().toLowerCase();
      if (userIdsToDelete.indexOf(uId) !== -1 || (targetUser && uName === targetUser)) {
        sheetUsers.deleteRow(u + 1);
      }
    }
  }

  // Also remove from SALDO sheet
  var sheetSaldo = ss.getSheetByName(SHEETS.SALDO);
  if (sheetSaldo && (athIdsToDelete.length > 0 || athleteId)) {
    var sData = sheetSaldo.getDataRange().getValues();
    for (var s = sData.length - 1; s >= 1; s--) {
      var sAthId = (sData[s][0] || "").toString().trim();
      if (athIdsToDelete.indexOf(sAthId) !== -1 || (athleteId && sAthId.toLowerCase() === athleteId.toLowerCase())) {
        sheetSaldo.deleteRow(s + 1);
      }
    }
  }

  // Also remove from PENDAFTARAN sheet if still lingering
  var sheetReg = ss.getSheetByName(SHEETS.PENDAFTARAN);
  if (sheetReg && (targetUser || noIndukTarget)) {
    var rData = sheetReg.getDataRange().getValues();
    for (var r = rData.length - 1; r >= 1; r--) {
      var rUser = (rData[r][1] || "").toString().trim().toLowerCase();
      var rNo = (rData[r][4] || "").toString().trim().toLowerCase().replace(/\s+/g, '');
      if ((targetUser && rUser === targetUser) || (noIndukTarget && rNo === noIndukTarget)) {
        sheetReg.deleteRow(r + 1);
      }
    }
  }

  logActivity(ss, adminUser, "ADMIN", "DELETE_ATLIT", "ATLIT", "Menghapus data anggota/atlet: " + (matchedName || athleteId));
  return { success: true, message: "Data anggota " + (matchedName || athleteId) + " berhasil dihapus permanen dari Google Sheets." };
}

function handleResetDatabase(session, params) {
  if (!isAdminSession(session)) return deniedAdmin();
  var adminUser = session.username;

  var ss = SpreadsheetApp.getActiveSpreadsheet();

  var sheetsToClear = [
    SHEETS.DATA_ATLIT,
    SHEETS.PENDAFTARAN,
    SHEETS.SETORAN,
    SHEETS.PENARIKAN,
    SHEETS.SALDO,
    SHEETS.MUTASI
  ];

  for (var k = 0; k < sheetsToClear.length; k++) {
    var sh = ss.getSheetByName(sheetsToClear[k]);
    if (sh && sh.getLastRow() > 1) {
      sh.deleteRows(2, sh.getLastRow() - 1);
    }
  }

  var sheetUsers = ss.getSheetByName(SHEETS.USERS);
  if (sheetUsers) {
    if (sheetUsers.getLastRow() > 1) {
      sheetUsers.deleteRows(2, sheetUsers.getLastRow() - 1);
    }
    var salt = Utilities.getUuid().substring(0, 8);
    var hash = hashPassword("admin123", salt);
    var now = new Date().toISOString();
    appendRowSafe(sheetUsers, [
      "USR-ADMIN-01", "admin", hash, salt, "ADMIN", "AKTIF", now, "", "", ""
    ]);
  }

  logActivity(ss, adminUser, "ADMIN", "RESET_DATABASE", "SISTEM", "Mengosongkan seluruh basis data atlit dan transaksi.");
  return { success: true, message: "Seluruh data atlit, transaksi, dan riwayat di Google Sheets berhasil dikosongkan dan direset ke kondisi awal." };
}

// ================= MUTATION & BALANCE HELPERS =================
function getAthleteBalanceValue(ss, athleteId) {
  var sheetSaldo = ss.getSheetByName(SHEETS.SALDO);
  var data = sheetSaldo.getDataRange().getValues();
  for (var i = 1; i < data.length; i++) {
    if (data[i][0] === athleteId) {
      return parseInt(data[i][1], 10) || 0;
    }
  }
  return 0;
}

function mutateBalance(ss, athleteId, nominal, type, refNo, keterangan, actor) {
  var sheetSaldo = ss.getSheetByName(SHEETS.SALDO);
  var sheetMutasi = ss.getSheetByName(SHEETS.MUTASI);
  var data = sheetSaldo.getDataRange().getValues();
  var rowIndex = -1;
  var saldoSebelum = 0;
  var totalSetoran = 0;
  var totalPenarikan = 0;

  for (var i = 1; i < data.length; i++) {
    if (data[i][0] === athleteId) {
      rowIndex = i + 1;
      saldoSebelum = parseInt(data[i][1], 10) || 0;
      totalSetoran = parseInt(data[i][2], 10) || 0;
      totalPenarikan = parseInt(data[i][3], 10) || 0;
      break;
    }
  }

  var saldoBaru = type === "KREDIT" ? saldoSebelum + nominal : saldoSebelum - nominal;
  var now = new Date().toISOString();

  if (type === "KREDIT") {
    totalSetoran += nominal;
  } else {
    totalPenarikan += nominal;
  }

  if (rowIndex > 0) {
    sheetSaldo.getRange(rowIndex, 2).setValue(saldoBaru);
    sheetSaldo.getRange(rowIndex, 3).setValue(totalSetoran);
    sheetSaldo.getRange(rowIndex, 4).setValue(totalPenarikan);
    sheetSaldo.getRange(rowIndex, 5).setValue(now);
  } else {
    appendRowSafe(sheetSaldo, [athleteId, saldoBaru, totalSetoran, totalPenarikan, now]);
  }

  // Append Mutasi record
  var mutasiId = "MUT-" + new Date().getTime();
  appendRowSafe(sheetMutasi, [
    mutasiId, refNo, athleteId, type, keterangan, nominal, saldoSebelum, saldoBaru, now, actor
  ]);

  return { saldoSebelum: saldoSebelum, saldoBaru: saldoBaru };
}

// ================= DRIVE RECEIPT UPLOAD =================
function getOrCreateDriveFolder(folderName) {
  var folders = DriveApp.getFoldersByName(folderName);
  if (folders.hasNext()) {
    return folders.next();
  }
  var folder = DriveApp.createFolder(folderName);
  folder.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return folder;
}

function handleUploadProof(session, params) {
  var base64Data = String(params.fileBase64 || "");
  var fileName = String(params.fileName || ("bukti_" + new Date().getTime() + ".jpg")).replace(/[^a-zA-Z0-9._-]/g, "_").substring(0, 80);
  var mimeType = String(params.mimeType || "image/jpeg").toLowerCase();
  var allowedMime = { "image/jpeg": true, "image/png": true, "image/webp": true, "application/pdf": true };

  if (!base64Data) {
    return { success: false, message: "Data file base64 wajib dikirim." };
  }
  if (base64Data.length > MAX_PROOF_BASE64_CHARS) {
    return { success: false, message: "Ukuran file terlalu besar (maksimal ±3 MB)." };
  }
  if (!allowedMime[mimeType]) {
    return { success: false, message: "Tipe file tidak diizinkan. Gunakan JPG, PNG, WEBP, atau PDF." };
  }
  if (base64Data.indexOf("data:") === 0) {
    var commaIdx = base64Data.indexOf(",");
    base64Data = commaIdx >= 0 ? base64Data.substring(commaIdx + 1) : base64Data;
  }

  try {
    var rawData = Utilities.base64Decode(base64Data);
    var blob = Utilities.newBlob(rawData, mimeType, fileName);
    var folder = getOrCreateDriveFolder(DRIVE_FOLDER_NAME);
    var file = folder.createFile(blob);
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    
    return {
      success: true,
      fileUrl: file.getUrl(),
      fileDownloadUrl: "https://drive.google.com/uc?export=view&id=" + file.getId(),
      fileId: file.getId()
    };
  } catch (err) {
    return { success: false, message: "Gagal menyimpan file ke Google Drive: " + err.toString() };
  }
}

// ================= READ QUERIES =================
function findAthleteByUserId(ss, userId) {
  var sheetAtlit = ss.getSheetByName(SHEETS.DATA_ATLIT);
  if (!sheetAtlit) return null;
  var barcodeCol = barcodeColumnIndex(sheetAtlit);
  var data = sheetAtlit.getDataRange().getValues();
  var target = String(userId || "").trim();
  for (var i = 1; i < data.length; i++) {
    if (String(data[i][1] || "").trim() === target) {
      return {
        id: String(data[i][0] || ""),
        userId: String(data[i][1] || ""),
        nomorInduk: String(data[i][2] || ""),
        namaLengkap: String(data[i][3] || ""),
        tempatLahir: String(data[i][4] || ""),
        tanggalLahir: String(data[i][5] || ""),
        alamat: String(data[i][6] || ""),
        nomorWhatsApp: String(data[i][7] || ""),
        unitRanting: String(data[i][8] || ""),
        fotoUrl: String(data[i][9] || ""),
        status: String(data[i][10] || ""),
        barcode: String(data[i][barcodeCol] || "").trim()
      };
    }
  }
  return null;
}

function handleGetDashboard(session, params) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();

  if (session.role === "ADMIN") {
    var sheetSaldo = ss.getSheetByName(SHEETS.SALDO);
    var sheetAtlit = ss.getSheetByName(SHEETS.DATA_ATLIT);
    var sheetSetoran = ss.getSheetByName(SHEETS.SETORAN);
    var sheetPenarikan = ss.getSheetByName(SHEETS.PENARIKAN);
    var sheetReg = ss.getSheetByName(SHEETS.PENDAFTARAN);

    var saldoData = sheetSaldo.getDataRange().getValues();
    var totalSaldo = 0;
    var totalMasuk = 0;
    var totalKeluar = 0;

    for (var s = 1; s < saldoData.length; s++) {
      totalSaldo += parseInt(saldoData[s][1], 10) || 0;
      totalMasuk += parseInt(saldoData[s][2], 10) || 0;
      totalKeluar += parseInt(saldoData[s][3], 10) || 0;
    }

    var atlitData = sheetAtlit.getDataRange().getValues();
    var atlitAktif = 0;
    for (var a = 1; a < atlitData.length; a++) {
      if (atlitData[a][10] === "AKTIF") atlitAktif++;
    }

    // Pending counts
    var pendingReg = countPending(sheetReg, 12);
    var pendingSetoran = countPending(sheetSetoran, 9);
    var pendingPenarikan = countPending(sheetPenarikan, 9);

    // Settings for endapan
    var saldoEndapanWajib = 20000;
    var totalTargetEndapan = atlitAktif * saldoEndapanWajib;
    var totalEndapanTerkunci = Math.min(totalSaldo, totalTargetEndapan);
    var totalSaldoBebasLikuid = Math.max(0, totalSaldo - totalEndapanTerkunci);
    var persentaseKepatuhanEndapan = totalTargetEndapan > 0 ? Math.round((totalEndapanTerkunci / totalTargetEndapan) * 100) : 0;

    // Recent transactions
    var recentTrx = [];
    var allTrx = handleGetTransactions(session, { type: null });
    if (allTrx && allTrx.deposits) {
      for (var d = 0; d < allTrx.deposits.length; d++) recentTrx.push(allTrx.deposits[d]);
    }
    if (allTrx && allTrx.withdrawals) {
      for (var w = 0; w < allTrx.withdrawals.length; w++) recentTrx.push(allTrx.withdrawals[w]);
    }
    recentTrx.sort(function(a, b) {
      return new Date(b.tanggalPengajuan).getTime() - new Date(a.tanggalPengajuan).getTime();
    });

    return {
      success: true,
      stats: {
        totalSaldoSeluruhAtlit: totalSaldo,
        totalUangMasuk: totalMasuk,
        totalUangKeluar: totalKeluar,
        totalAtlitAktif: atlitAktif,
        pendingPendaftaran: pendingReg,
        pendingSetoran: pendingSetoran,
        pendingPenarikan: pendingPenarikan,
        totalPendingApproval: pendingReg + pendingSetoran + pendingPenarikan,
        totalTargetEndapan: totalTargetEndapan,
        totalEndapanTerkunci: totalEndapanTerkunci,
        totalSaldoBebasLikuid: totalSaldoBebasLikuid,
        persentaseKepatuhanEndapan: persentaseKepatuhanEndapan,
        chartDataBulanan: (totalMasuk > 0 || totalKeluar > 0 || totalSaldo > 0) ? [
          { bulan: 'Periode Lalu', setoran: 0, penarikan: 0, saldo: 0 },
          { bulan: 'Bulan Ini', setoran: totalMasuk, penarikan: totalKeluar, saldo: totalSaldo }
        ] : [],
        transaksiTerbaru: recentTrx.slice(0, 7)
      }
    };
  } else {
    // Athlete Dashboard
    var athleteId = session.athleteId;
    var balance = getAthleteBalanceValue(ss, athleteId);
    var totals = getAthleteTotals(ss, athleteId);

    var athTrx = [];
    var athAll = handleGetTransactions(session, { athleteId: athleteId });
    if (athAll && athAll.deposits) {
      for (var ad = 0; ad < athAll.deposits.length; ad++) athTrx.push(athAll.deposits[ad]);
    }
    if (athAll && athAll.withdrawals) {
      for (var aw = 0; aw < athAll.withdrawals.length; aw++) athTrx.push(athAll.withdrawals[aw]);
    }
    athTrx.sort(function(a, b) {
      return new Date(b.tanggalPengajuan).getTime() - new Date(a.tanggalPengajuan).getTime();
    });

    return {
      success: true,
      stats: {
        saldoSaatIni: balance,
        totalSetoran: totals.setoran,
        totalPenarikan: totals.penarikan,
        totalTransaksi: totals.count,
        pendingSetoranCount: totals.pendingSetoran,
        pendingPenarikanCount: totals.pendingPenarikan,
        saldoEndapanWajib: 20000,
        saldoEndapanTerkunci: Math.min(balance, 20000),
        saldoBebasDitarik: Math.max(0, balance - 20000),
        statusEndapan: balance >= 20000 ? "TERPENUHI" : (balance > 0 ? "KURANG" : "BELUM_ADA"),
        transaksiTerbaru: athTrx.slice(0, 5)
      }
    };
  }
}

function countPending(sheet, statusColZeroIndexed) {
  var data = sheet.getDataRange().getValues();
  var count = 0;
  for (var i = 1; i < data.length; i++) {
    if (data[i][statusColZeroIndexed] === "MENUNGGU_PERSETUJUAN") count++;
  }
  return count;
}

function getAthleteTotals(ss, athleteId) {
  var sheetSaldo = ss.getSheetByName(SHEETS.SALDO);
  var sData = sheetSaldo.getDataRange().getValues();
  var setoran = 0;
  var penarikan = 0;
  for (var i = 1; i < sData.length; i++) {
    if (sData[i][0] === athleteId) {
      setoran = parseInt(sData[i][2], 10) || 0;
      penarikan = parseInt(sData[i][3], 10) || 0;
      break;
    }
  }

  var sheetSetoran = ss.getSheetByName(SHEETS.SETORAN);
  var pendingSet = 0;
  var setRows = sheetSetoran.getDataRange().getValues();
  for (var s = 1; s < setRows.length; s++) {
    if (setRows[s][2] === athleteId && setRows[s][9] === "MENUNGGU_PERSETUJUAN") pendingSet++;
  }

  var sheetPenarikan = ss.getSheetByName(SHEETS.PENARIKAN);
  var pendingPen = 0;
  var penRows = sheetPenarikan.getDataRange().getValues();
  for (var p = 1; p < penRows.length; p++) {
    if (penRows[p][2] === athleteId && penRows[p][9] === "MENUNGGU_PERSETUJUAN") pendingPen++;
  }

  return { setoran: setoran, penarikan: penarikan, pendingSetoran: pendingSet, pendingPenarikan: pendingPen, count: 0 };
}

function handleGetDigitalPassbook(session, params) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var athleteId = session.role === "ADMIN" && params.athleteId ? params.athleteId : session.athleteId;
  
  if (!athleteId) return { success: false, message: "ID Atlit diperlukan." };

  var sheetMutasi = ss.getSheetByName(SHEETS.MUTASI);
  var sheetAtlit = ss.getSheetByName(SHEETS.DATA_ATLIT);
  var sheetSaldo = ss.getSheetByName(SHEETS.SALDO);

  // Athlete Info
  var atlitRow = null;
  var atlitData = sheetAtlit.getDataRange().getValues();
  for (var a = 1; a < atlitData.length; a++) {
    if (atlitData[a][0] === athleteId) {
      atlitRow = {
        id: String(atlitData[a][0] || ""),
        nomorInduk: String(atlitData[a][2] || ""),
        namaLengkap: String(atlitData[a][3] || ""),
        unitRanting: String(atlitData[a][8] || ""),
        nomorWhatsApp: String(atlitData[a][7] || "")
      };
      break;
    }
  }

  var currentBalance = getAthleteBalanceValue(ss, athleteId);

  // Mutations
  var mutations = [];
  var mutData = sheetMutasi.getDataRange().getValues();
  for (var m = 1; m < mutData.length; m++) {
    if (mutData[m][2] === athleteId) {
      mutations.push({
        id: mutData[m][0],
        nomorReferensi: mutData[m][1],
        athleteId: mutData[m][2],
        jenisMutasi: mutData[m][3],
        keterangan: mutData[m][4],
        nominal: parseInt(mutData[m][5], 10) || 0,
        saldoSebelum: parseInt(mutData[m][6], 10) || 0,
        saldoSesudah: parseInt(mutData[m][7], 10) || 0,
        waktu: mutData[m][8],
        petugas: mutData[m][9]
      });
    }
  }

  return {
    success: true,
    athlete: atlitRow,
    saldoSaatIni: currentBalance,
    mutasi: mutations
  };
}

function handleUpdateAthlete(session, params) {
  // Admin boleh mengubah data atlit mana pun. Anggota HANYA data dirinya (berdasarkan sesi, bukan parameter).
  var isAdmin = isAdminSession(session);
  var targetAthleteId = isAdmin ? (params.athleteId || "") : (session.athleteId || "");
  var targetUserId = isAdmin ? (params.userId || "") : (session.userId || "");
  if (!targetAthleteId && !targetUserId) return { success: false, message: "ID Atlit atau User ID tidak terdeteksi." };

  // Kode kartu (barcode) minimal 8 karakter agar tidak mudah ditebak
  if (params.barcode !== undefined && params.barcode !== null && String(params.barcode).trim() !== "" && String(params.barcode).trim().length < BARCODE_MIN_LENGTH) {
    return { success: false, message: "Kode barcode minimal " + BARCODE_MIN_LENGTH + " karakter." };
  }
  // Anggota tidak boleh mengubah status akun sendiri
  if (!isAdmin && params.status !== undefined && String(params.status).trim() !== "") {
    return { success: false, message: "Hanya Admin yang dapat mengubah status akun." };
  }

  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheetAtlit = ss.getSheetByName(SHEETS.DATA_ATLIT);
  if (!sheetAtlit) return { success: false, message: "Sheet DATA_ATLIT belum diinisialisasi." };
  var barcodeCol = barcodeColumnIndex(sheetAtlit);
  var data = sheetAtlit.getDataRange().getValues();

  var foundIndex = -1;
  for (var i = 1; i < data.length; i++) {
    var tAth = String(targetAthleteId || "").trim();
    var tUsr = String(targetUserId || "").trim();
    if ((tAth && String(data[i][0] || "").trim() === tAth) || (tUsr && String(data[i][1] || "").trim() === tUsr)) {
      foundIndex = i + 1;
      break;
    }
  }

  // If athlete record does not yet exist in DATA_ATLIT, append it automatically
  if (foundIndex === -1 && targetAthleteId) {
    var nowIso = new Date().toISOString();
    var createdCode = (params.barcode && String(params.barcode).trim()) ? String(params.barcode).trim() : (isAdmin ? generateCardCode() : "");
    appendAthleteRow(sheetAtlit, [
      targetAthleteId,
      targetUserId || ("USR-" + targetAthleteId),
      params.nomorInduk || "",
      params.namaLengkap || "",
      params.tempatLahir || "",
      params.tanggalLahir || "",
      params.alamat || "",
      params.nomorWhatsApp || "",
      params.unitRanting || "",
      params.fotoUrl || "",
      isAdmin && params.status ? params.status : "AKTIF",
      nowIso,
      nowIso
    ], createdCode);

    // Ensure SALDO entry
    var sheetSaldo = ss.getSheetByName(SHEETS.SALDO);
    if (sheetSaldo) {
      appendRowSafe(sheetSaldo, [targetAthleteId, 0, 0, 0, nowIso]);
    }

    logActivity(ss, session.username || "System", session.role || "ADMIN", "CREATE_ATLIT", "ATLIT", "Menambahkan data atlit baru ke spreadsheet: " + (params.namaLengkap || targetAthleteId));
    return { success: true, message: "Data atlit berhasil disimpan ke Google Sheets!", barcode: createdCode };
  }

  if (foundIndex > 0) {
    if (params.nomorInduk !== undefined) sheetAtlit.getRange(foundIndex, 3).setValue(safeCell(params.nomorInduk));
    if (params.namaLengkap !== undefined) sheetAtlit.getRange(foundIndex, 4).setValue(safeCell(params.namaLengkap));
    if (params.tempatLahir !== undefined) sheetAtlit.getRange(foundIndex, 5).setValue(safeCell(params.tempatLahir));
    if (params.tanggalLahir !== undefined) sheetAtlit.getRange(foundIndex, 6).setValue(safeCell(params.tanggalLahir));
    if (params.alamat !== undefined) sheetAtlit.getRange(foundIndex, 7).setValue(safeCell(params.alamat));
    if (params.nomorWhatsApp !== undefined) sheetAtlit.getRange(foundIndex, 8).setValue(safeCell(params.nomorWhatsApp));
    if (params.unitRanting !== undefined) sheetAtlit.getRange(foundIndex, 9).setValue(safeCell(params.unitRanting));
    if (params.fotoUrl !== undefined) sheetAtlit.getRange(foundIndex, 10).setValue(safeCell(params.fotoUrl));
    if (params.barcode !== undefined) sheetAtlit.getRange(foundIndex, barcodeCol + 1).setValue(safeCell(params.barcode));
    if (isAdmin && params.status !== undefined && String(params.status).trim() !== "") {
      sheetAtlit.getRange(foundIndex, 11).setValue(safeCell(params.status));
      var targetUid = data[foundIndex - 1][1];
      if (targetUid) {
        var sheetUsersUpdate = ss.getSheetByName(SHEETS.USERS);
        if (sheetUsersUpdate) {
          var uDataUpdate = sheetUsersUpdate.getDataRange().getValues();
          for (var u = 1; u < uDataUpdate.length; u++) {
            if (String(uDataUpdate[u][0] || "").trim() === String(targetUid).trim()) {
              sheetUsersUpdate.getRange(u + 1, 6).setValue(safeCell(params.status));
              // Saat akun dinonaktifkan, sesi lama harus gugur
              if (params.status !== "AKTIF") {
                sheetUsersUpdate.getRange(u + 1, 9).setValue("");
                sheetUsersUpdate.getRange(u + 1, 10).setValue("");
              }
              break;
            }
          }
        }
      }
    }
    sheetAtlit.getRange(foundIndex, 13).setValue(new Date().toISOString());

    logActivity(ss, session.username || "Admin", session.role || "ADMIN", "UPDATE_ATLIT", "ATLIT", "Memperbarui status/identitas atlit di spreadsheet: " + (params.namaLengkap || data[foundIndex - 1][3]) + " (Status: " + (params.status || data[foundIndex - 1][10] || "AKTIF") + ")");
    return { success: true, message: "Status dan identitas atlit berhasil diperbarui di Google Sheets!" };
  }

  return { success: false, message: "Data atlit tidak ditemukan di spreadsheet." };
}

function handleSyncDatabase(session, params) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheetUsers = getOrCreateSheet(ss, SHEETS.USERS, [
    "USER_ID", "USERNAME", "PASSWORD_HASH", "SALT", "ROLE", "STATUS", "CREATED_AT", "LAST_LOGIN", "SESSION_TOKEN", "TOKEN_EXPIRES"
  ]);
  var sheetAtlit = getOrCreateSheet(ss, SHEETS.DATA_ATLIT, [
    "ATHLETE_ID", "USER_ID", "NOMOR_INDUK", "NAMA_LENGKAP", "TEMPAT_LAHIR", "TANGGAL_LAHIR", 
    "ALAMAT", "NOMOR_WA", "UNIT_RANTING", "FOTO_URL", "STATUS", "CREATED_AT", "UPDATED_AT"
  ]);
  var sheetSaldo = getOrCreateSheet(ss, SHEETS.SALDO, [
    "ATHLETE_ID", "SALDO_SAAT_INI", "TOTAL_SETORAN", "TOTAL_PENARIKAN", "TERAKHIR_DIPERBARUI"
  ]);
  var sheetReg = getOrCreateSheet(ss, SHEETS.PENDAFTARAN, [
    "REG_ID", "USERNAME", "PASSWORD_HASH", "SALT", "NOMOR_INDUK", "NAMA_LENGKAP", "TEMPAT_LAHIR",
    "TANGGAL_LAHIR", "ALAMAT", "NOMOR_WA", "UNIT_RANTING", "FOTO_URL", "STATUS", "CATATAN_ADMIN",
    "DIPERIKSA_OLEH", "TANGGAL_DAFTAR", "TANGGAL_PERIKSA"
  ]);

  var athletes = params.athletes || [];
  var existingAtlit = sheetAtlit.getDataRange().getValues();
  var atlitCount = 0;

  for (var a = 0; a < athletes.length; a++) {
    var ath = athletes[a];
    var found = false;
    for (var i = 1; i < existingAtlit.length; i++) {
      if (existingAtlit[i][0] === ath.id || existingAtlit[i][1] === ath.userId) {
        found = true;
        break;
      }
    }
    if (!found) {
      var now = new Date().toISOString();
      appendAthleteRow(sheetAtlit, [
        ath.id,
        ath.userId || ("USR-" + ath.id),
        ath.nomorInduk || "",
        ath.namaLengkap || "",
        ath.tempatLahir || "",
        ath.tanggalLahir || "",
        ath.alamat || "",
        ath.nomorWhatsApp || "",
        ath.unitRanting || "",
        ath.fotoUrl || "",
        ath.status || "AKTIF",
        ath.createdAt || now,
        now
      ], ath.barcode || "");

      appendRowSafe(sheetSaldo, [ath.id, ath.saldoSaatIni || 0, ath.totalSetoran || 0, ath.totalPenarikan || 0, now]);
      atlitCount++;
    }
  }

  // Ensure default admin & users exist
  var existingUsers = sheetUsers.getDataRange().getValues();
  var usersList = params.users || [];
  for (var u = 0; u < usersList.length; u++) {
    var usr = usersList[u];
    var uFound = false;
    for (var k = 1; k < existingUsers.length; k++) {
      if (existingUsers[k][1] === usr.username) {
        uFound = true;
        break;
      }
    }
    if (!uFound) {
      var salt = usr.salt || Utilities.getUuid().substring(0, 8);
      var hash = hashPassword(usr.passwordHash || "admin123", salt);
      appendRowSafe(sheetUsers, [
        usr.userId || ("USR-" + new Date().getTime()),
        usr.username,
        hash,
        salt,
        usr.role || "ADMIN",
        usr.status || "AKTIF",
        usr.createdAt || new Date().toISOString(),
        "", "", ""
      ]);
    }
  }

  // Sync pending athlete registrations
  var pendings = params.pendings || [];
  var existingReg = sheetReg.getDataRange().getValues();
  var regCount = 0;
  for (var p = 0; p < pendings.length; p++) {
    var reg = pendings[p];
    var rFound = false;
    for (var r = 1; r < existingReg.length; r++) {
      if (existingReg[r][0] === reg.id || (existingReg[r][1] && existingReg[r][1].toString().toLowerCase() === (reg.username || "").toLowerCase() && existingReg[r][12] === "MENUNGGU_PERSETUJUAN")) {
        rFound = true;
        break;
      }
    }
    if (!rFound) {
      var rNow = new Date().toISOString();
      // Password pendaftar DISIMPAN SEBAGAI HASH + salt (bukan plaintext) di sheet PENDAFTARAN
      var rSalt = Utilities.getUuid().substring(0, 8);
      var rHash = reg.password ? hashPassword(String(reg.password), rSalt) : hashPassword("atlit123", rSalt);
      appendRowSafe(sheetReg, [
        reg.id || ("REG-" + Date.now()),
        reg.username,
        rHash,
        rSalt,
        reg.nomorInduk || "-",
        reg.namaLengkap || "",
        reg.tempatLahir || "",
        reg.tanggalLahir || "",
        reg.alamat || "",
        reg.nomorWhatsApp || "",
        reg.unitRanting || "",
        reg.fotoUrl || "",
        reg.status || "MENUNGGU_PERSETUJUAN",
        reg.catatanAdmin || "",
        reg.diperiksaOleh || "",
        reg.tanggalDaftar || rNow,
        reg.tanggalPemeriksaan || ""
      ]);
      regCount++;
    }
  }

  var actorName = session ? (session.username || "admin") : (params.username || "admin");
  var actorRole = session ? (session.role || "ADMIN") : "ADMIN";
  logActivity(ss, actorName, actorRole, "SYNC_DATABASE", "SISTEM", "Sinkronisasi database berhasil (" + atlitCount + " atlit, " + regCount + " pendaftaran disinkronkan)");

  return {
    success: true,
    message: "Sinkronisasi data ke Google Spreadsheet berhasil! (" + atlitCount + " atlit, " + regCount + " pendaftar baru tersinkron)",
    syncedAthletes: atlitCount,
    syncedRegistrations: regCount
  };
}

function logActivity(ss, actor, role, action, kategori, detail) {
  try {
    var sheet = ss.getSheetByName(SHEETS.LOG_AKTIVITAS);
    if (sheet) {
      appendRowSafe(sheet, [
        "LOG-" + new Date().getTime(),
        new Date().toISOString(),
        actor,
        role,
        action,
        kategori,
        detail
      ]);
    }
  } catch (e) {
    // Fail safe
  }
}

// ================= FULL DATA FETCHING & SYNCHRONIZATION =================
function handleGetAthletes(session, params) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheetAtlit = ss.getSheetByName(SHEETS.DATA_ATLIT);
  var sheetSaldo = ss.getSheetByName(SHEETS.SALDO);
  if (!sheetAtlit) return { success: false, message: "Sheet DATA_ATLIT belum ada.", athletes: [] };

  // Admin: seluruh anggota. Anggota: HANYA data dirinya sendiri (melindungi PII anggota lain).
  var isAdmin = isAdminSession(session);
  var myUserId = String(session.userId || "").trim();
  var myAthleteId = String(session.athleteId || "").trim();

  var barcodeCol = barcodeColumnIndex(sheetAtlit);
  var atlitData = sheetAtlit.getDataRange().getValues();
  var saldoData = sheetSaldo ? sheetSaldo.getDataRange().getValues() : [];
  var saldoMap = {};
  for (var s = 1; s < saldoData.length; s++) {
    saldoMap[saldoData[s][0]] = {
      saldoSaatIni: parseInt(saldoData[s][1], 10) || 0,
      totalSetoran: parseInt(saldoData[s][2], 10) || 0,
      totalPenarikan: parseInt(saldoData[s][3], 10) || 0
    };
  }

  var athletes = [];
  for (var i = 1; i < atlitData.length; i++) {
    var row = atlitData[i];
    var athId = row[0];
    if (!athId) continue;
    if (!isAdmin) {
      var rowUserId = String(row[1] || "").trim();
      var rowAthId = String(athId || "").trim();
      if (!((myUserId && rowUserId === myUserId) || (myAthleteId && rowAthId === myAthleteId))) continue;
    }
    var sal = saldoMap[athId] || { saldoSaatIni: 0, totalSetoran: 0, totalPenarikan: 0 };
    var noInduk = String(row[2] || "");
    var angkatan = "";
    var niw = "";
    if (noInduk.indexOf("/") !== -1) {
      var parts = noInduk.split("/");
      angkatan = parts[0].trim();
      niw = parts[1].trim();
    }

    athletes.push({
      id: String(athId || ""),
      userId: String(row[1] || ""),
      nomorInduk: noInduk,
      angkatan: angkatan,
      niw: niw,
      namaLengkap: String(row[3] || ""),
      tempatLahir: String(row[4] || ""),
      tanggalLahir: String(row[5] || ""),
      alamat: String(row[6] || ""),
      nomorWhatsApp: String(row[7] || ""),
      unitRanting: String(row[8] || ""),
      fotoUrl: String(row[9] || ""),
      status: String(row[10] || "AKTIF"),
      createdAt: row[11],
      updatedAt: row[12],
      barcode: String(row[barcodeCol] || "").trim(),
      saldoSaatIni: sal.saldoSaatIni,
      totalSetoran: sal.totalSetoran,
      totalPenarikan: sal.totalPenarikan
    });
  }

  return { success: true, athletes: athletes };
}

function handleGetTransactions(session, params) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var athleteId = session.role === "ADMIN" && params.athleteId ? params.athleteId : session.athleteId;
  var targetType = params.type;

  var result = { success: true, deposits: [], withdrawals: [] };

  if (!targetType || targetType === "SETORAN") {
    var sheetSetoran = ss.getSheetByName(SHEETS.SETORAN);
    if (sheetSetoran) {
      var data = sheetSetoran.getDataRange().getValues();
      for (var i = 1; i < data.length; i++) {
        var row = data[i];
        if (athleteId && row[2] !== athleteId) continue;
        result.deposits.push({
          id: row[0],
          nomorTransaksi: row[1],
          athleteId: row[2],
          nominal: parseInt(row[3], 10) || 0,
          metodePembayaran: row[4],
          namaBankPengirim: row[5],
          nomorRekeningPengirim: row[6],
          buktiTransferUrl: row[7],
          keterangan: row[8],
          status: row[9],
          catatanAdmin: row[10],
          disetujuiOleh: row[11],
          tanggalPengajuan: row[12],
          tanggalPersetujuan: row[13]
        });
      }
    }
  }

  if (!targetType || targetType === "PENARIKAN") {
    var sheetPenarikan = ss.getSheetByName(SHEETS.PENARIKAN);
    if (sheetPenarikan) {
      var pData = sheetPenarikan.getDataRange().getValues();
      for (var p = 1; p < pData.length; p++) {
        var pRow = pData[p];
        if (athleteId && pRow[2] !== athleteId) continue;
        result.withdrawals.push({
          id: pRow[0],
          nomorTransaksi: pRow[1],
          athleteId: pRow[2],
          nominal: parseInt(pRow[3], 10) || 0,
          keperluan: pRow[4],
          metodePenyaluran: pRow[5],
          namaBankPenerima: pRow[6],
          nomorRekeningPenerima: pRow[7],
          namaPenerimaRekening: pRow[8],
          status: pRow[9],
          catatanAdmin: pRow[10],
          disetujuiOleh: pRow[11],
          tanggalPengajuan: pRow[12],
          tanggalPersetujuan: pRow[13]
        });
      }
    }
  }

  return result;
}

function handleGetBalance(session, params) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var athleteId = session.role === "ADMIN" && params.athleteId ? params.athleteId : session.athleteId;
  var currentBalance = getAthleteBalanceValue(ss, athleteId);
  return { success: true, athleteId: athleteId, saldoSaatIni: currentBalance };
}

function handleGetPendingRegistrations(session, params) {
  if (!isAdminSession(session)) return deniedAdmin();
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheetReg = getOrCreateSheet(ss, SHEETS.PENDAFTARAN, [
    "REG_ID", "USERNAME", "PASSWORD_HASH", "SALT", "NOMOR_INDUK", "NAMA_LENGKAP", "TEMPAT_LAHIR",
    "TANGGAL_LAHIR", "ALAMAT", "NOMOR_WA", "UNIT_RANTING", "FOTO_URL", "STATUS", "CATATAN_ADMIN",
    "DIPERIKSA_OLEH", "TANGGAL_DAFTAR", "TANGGAL_PERIKSA"
  ]);

  var data = sheetReg.getDataRange().getValues();
  var registrations = [];
  for (var i = 1; i < data.length; i++) {
    var row = data[i];
    if (!row[0]) continue;
    var rowStatus = (row[12] || "MENUNGGU_PERSETUJUAN").toString().trim();
    if (rowStatus !== "MENUNGGU_PERSETUJUAN") continue;

    var noInduk = (row[4] || "").toString();
    var angkatan = "";
    var niw = "";
    if (noInduk.indexOf("/") !== -1) {
      var parts = noInduk.split("/");
      angkatan = parts[0].trim();
      niw = parts[1].trim();
    }
    var tgl = row[15] ? new Date(row[15]).toISOString() : new Date().toISOString();

    registrations.push({
      id: String(row[0] || ""),
      username: String(row[1] || ""),
      nomorInduk: noInduk || "-",
      angkatan: angkatan,
      niw: niw,
      namaLengkap: String(row[5] || ""),
      tempatLahir: String(row[6] || ""),
      tanggalLahir: String(row[7] || ""),
      alamat: String(row[8] || ""),
      nomorWhatsApp: String(row[9] || ""),
      unitRanting: String(row[10] || ""),
      fotoUrl: String(row[11] || ""),
      status: rowStatus || "MENUNGGU_PERSETUJUAN",
      catatanAdmin: String(row[13] || ""),
      diperiksaOleh: String(row[14] || ""),
      tanggalDaftar: tgl,
      tanggalPengajuan: tgl,
      tanggalPemeriksaan: String(row[16] || "")
    });
  }
  return { success: true, registrations: registrations };
}

function handleGetReports(session, params) {
  if (!isAdminSession(session)) return deniedAdmin();
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheetMutasi = ss.getSheetByName(SHEETS.MUTASI);
  var sheetAtlit = ss.getSheetByName(SHEETS.DATA_ATLIT);

  if (!sheetMutasi) return { success: true, mutations: [], totalKredit: 0, totalDebit: 0, saldoNetto: 0, totalTransaksi: 0, athletesList: [] };

  var data = sheetMutasi.getDataRange().getValues();
  var mutations = [];
  var totalKredit = 0;
  var totalDebit = 0;

  var athleteFilter = params.athleteId;
  var jenisFilter = params.jenis;
  var startDate = params.startDate ? new Date(params.startDate).getTime() : 0;
  var endDate = params.endDate ? new Date(params.endDate).getTime() + 86400000 : 9999999999999;

  for (var i = 1; i < data.length; i++) {
    var row = data[i];
    var athId = row[2];
    var mutType = row[3];
    var nominal = parseInt(row[5], 10) || 0;
    var waktuStr = row[8];
    var waktuTime = waktuStr ? new Date(waktuStr).getTime() : 0;

    if (athleteFilter && athleteFilter !== "ALL" && athId !== athleteFilter) continue;
    if (jenisFilter === "SETORAN" && mutType !== "KREDIT") continue;
    if (jenisFilter === "PENARIKAN" && mutType !== "DEBIT") continue;
    if (waktuTime < startDate || waktuTime > endDate) continue;

    if (mutType === "KREDIT") totalKredit += nominal;
    if (mutType === "DEBIT") totalDebit += nominal;

    mutations.push({
      id: row[0],
      nomorReferensi: row[1],
      athleteId: athId,
      jenisMutasi: mutType,
      keterangan: row[4],
      nominal: nominal,
      saldoSebelum: parseInt(row[6], 10) || 0,
      saldoSesudah: parseInt(row[7], 10) || 0,
      waktu: waktuStr,
      petugas: row[9]
    });
  }

  var atlitList = [];
  if (sheetAtlit) {
    var aData = sheetAtlit.getDataRange().getValues();
    for (var a = 1; a < aData.length; a++) {
      atlitList.push({ id: aData[a][0], namaLengkap: aData[a][3], unitRanting: aData[a][8] });
    }
  }

  return {
    success: true,
    mutations: mutations,
    totalKredit: totalKredit,
    totalDebit: totalDebit,
    saldoNetto: totalKredit - totalDebit,
    totalTransaksi: mutations.length,
    athletesList: atlitList
  };
}

// ================= REKAP DANA ENDAPAN SPREADSHEET =================
function handleGetRekapEndapan(session, params) {
  if (!isAdminSession(session)) return deniedAdmin();
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheetAtlit = ss.getSheetByName(SHEETS.DATA_ATLIT);
  var sheetSaldo = ss.getSheetByName(SHEETS.SALDO);
  var sheetSettings = ss.getSheetByName(SHEETS.PENGATURAN);

  var saldoEndapanWajib = 50000;
  if (sheetSettings) {
    var setVals = sheetSettings.getDataRange().getValues();
    for (var s = 1; s < setVals.length; s++) {
      if (setVals[s][0] === "saldoEndapan") {
        saldoEndapanWajib = parseInt(setVals[s][1], 10) || 50000;
      }
    }
  }

  var atlitData = sheetAtlit ? sheetAtlit.getDataRange().getValues() : [];
  var saldoData = sheetSaldo ? sheetSaldo.getDataRange().getValues() : [];
  var saldoMap = {};
  for (var k = 1; k < saldoData.length; k++) {
    saldoMap[saldoData[k][0]] = parseInt(saldoData[k][1], 10) || 0;
  }

  var rincian = [];
  var rantingMap = {};
  var totalSaldoKas = 0;
  var totalEndapanTerkunci = 0;
  var totalSaldoBebas = 0;
  var jumlahTerpenuhi = 0;
  var jumlahKurang = 0;

  for (var i = 1; i < atlitData.length; i++) {
    var row = atlitData[i];
    var athId = row[0];
    if (!athId || row[10] !== "AKTIF") continue;

    var saldo = saldoMap[athId] || 0;
    totalSaldoKas += saldo;

    var terkunci = Math.min(saldo, saldoEndapanWajib);
    var bebas = Math.max(0, saldo - saldoEndapanWajib);
    var kekurangan = Math.max(0, saldoEndapanWajib - saldo);
    var persen = Math.min(100, Math.round((saldo / saldoEndapanWajib) * 100));
    var status = "TERPENUHI";
    if (saldo === 0) status = "BELUM_ADA";
    else if (saldo < saldoEndapanWajib) status = "KURANG";

    if (status === "TERPENUHI") jumlahTerpenuhi++;
    else jumlahKurang++;

    totalEndapanTerkunci += terkunci;
    totalSaldoBebas += bebas;

    var ranting = row[8] || "Pusat Cabang";
    if (!rantingMap[ranting]) {
      rantingMap[ranting] = { totalAtlit: 0, target: 0, terkumpul: 0 };
    }
    rantingMap[ranting].totalAtlit++;
    rantingMap[ranting].target += saldoEndapanWajib;
    rantingMap[ranting].terkumpul += terkunci;

    var noInduk = row[2] || "";
    var angkatan = "";
    var niw = "";
    if (noInduk.indexOf("/") !== -1) {
      var parts = noInduk.split("/");
      angkatan = parts[0].trim();
      niw = parts[1].trim();
    }

    rincian.push({
      athleteId: athId,
      userId: row[1],
      namaLengkap: row[3],
      nomorInduk: noInduk,
      angkatan: angkatan,
      niw: niw,
      unitRanting: ranting,
      saldoSaatIni: saldo,
      saldoEndapanWajib: saldoEndapanWajib,
      saldoEndapanTerkunci: terkunci,
      saldoBebasDitarik: bebas,
      statusPemenuhan: status,
      kekuranganEndapan: kekurangan,
      persentaseTerpenuhi: persen
    });
  }

  var rekapRanting = [];
  for (var rKey in rantingMap) {
    var rData = rantingMap[rKey];
    var rPersen = rData.target > 0 ? Math.round((rData.terkumpul / rData.target) * 100) : 0;
    rekapRanting.push({
      unitRanting: rKey,
      totalAtlit: rData.totalAtlit,
      targetEndapan: rData.target,
      endapanTerkumpul: rData.terkumpul,
      persentase: rPersen
    });
  }

  var totalTarget = rincian.length * saldoEndapanWajib;
  var persentaseKepatuhan = totalTarget > 0 ? Math.round((totalEndapanTerkunci / totalTarget) * 100) : 0;

  return {
    success: true,
    rekap: {
      saldoEndapanWajibPerAtlit: saldoEndapanWajib,
      totalAtlitAktif: rincian.length,
      totalTargetEndapan: totalTarget,
      totalEndapanTerkunci: totalEndapanTerkunci,
      totalSaldoBebasDitarik: totalSaldoBebas,
      totalSaldoKasAtlit: totalSaldoKas,
      jumlahAtlitTerpenuhi: jumlahTerpenuhi,
      jumlahAtlitBelumTerpenuhi: jumlahKurang,
      persentaseKepatuhan: persentaseKepatuhan,
      rekapPerRanting: rekapRanting,
      rincianAtlit: rincian
    }
  };
}

function handleGetSettings(session, params) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEETS.PENGATURAN);
  var settings = {};
  if (sheet) {
    var data = sheet.getDataRange().getValues();
    for (var i = 1; i < data.length; i++) {
      var k = data[i][0];
      var v = data[i][1];
      if (k === "minimalSetoran" || k === "minimalPenarikan" || k === "saldoEndapan") {
        v = parseInt(v, 10) || 0;
      }
      settings[k] = v;
    }
  }
  return { success: true, settings: settings };
}

function handleUpdateSettings(session, params) {
  if (session.role !== "ADMIN") return { success: false, message: "Akses ditolak." };
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEETS.PENGATURAN);
  if (!sheet) return { success: false, message: "Sheet PENGATURAN belum ada." };

  var newSet = params.settings || {};
  var data = sheet.getDataRange().getValues();
  for (var k in newSet) {
    var found = false;
    for (var i = 1; i < data.length; i++) {
      if (data[i][0] === k) {
        sheet.getRange(i + 1, 2).setValue(safeCell(newSet[k]));
        found = true;
        break;
      }
    }
    if (!found) {
      appendRowSafe(sheet, [k, newSet[k], "Pengaturan sistem " + k]);
    }
  }

  logActivity(ss, session.username, "ADMIN", "UPDATE_SETTINGS", "SISTEM", "Memperbarui konfigurasi sistem di spreadsheet");
  return { success: true, message: "Pengaturan sistem berhasil diperbarui di Google Sheets!" };
}

function handleChangePassword(session, params) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheetUsers = ss.getSheetByName(SHEETS.USERS);
  if (!sheetUsers) return { success: false, message: "Sheet USERS belum diinisialisasi." };

  // Hanya boleh mengubah password akun SENDIRI (berdasarkan sesi). Tidak ada "password universal".
  var username = String(session.username || "").trim().toLowerCase();
  var oldPass = String(params.oldPassword || "");
  var newPass = String(params.newPassword || "");

  if (!oldPass || !newPass) return { success: false, message: "Password lama dan baru wajib diisi." };
  if (newPass.length < 6) return { success: false, message: "Password baru minimal 6 karakter." };
  if (oldPass === newPass) return { success: false, message: "Password baru tidak boleh sama dengan password lama." };

  var data = sheetUsers.getDataRange().getValues();
  for (var i = 1; i < data.length; i++) {
    if (String(data[i][1] || "").trim().toLowerCase() === username) {
      var dbHash = String(data[i][2] || "").toLowerCase();
      var salt = String(data[i][3] || "");
      var checkHash = hashPassword(oldPass, salt);
      if (!dbHash || checkHash !== dbHash) {
        recordFailedAttempt("pwchange", username);
        return { success: false, message: "Password lama tidak sesuai." };
      }
      var newSalt = Utilities.getUuid().substring(0, 8);
      var newHash = hashPassword(newPass, newSalt);
      sheetUsers.getRange(i + 1, 3).setValue(newHash);
      sheetUsers.getRange(i + 1, 4).setValue(newSalt);
      clearFailedAttempts("pwchange", username);
      logActivity(ss, data[i][1], session.role, "GANTI_PASSWORD", "AUTH", "Mengubah password akun sendiri");
      return { success: true, message: "Password berhasil diubah di Google Sheets!" };
    }
  }
  return { success: false, message: "Pengguna tidak ditemukan." };
}

function handleGetActivityLogs(session, params) {
  if (!isAdminSession(session)) return deniedAdmin();
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEETS.LOG_AKTIVITAS);
  if (!sheet) return { success: true, logs: [] };
  var data = sheet.getDataRange().getValues();
  var logs = [];
  for (var i = Math.max(1, data.length - 100); i < data.length; i++) {
    logs.push({
      id: data[i][0],
      waktu: data[i][1],
      actor: data[i][2],
      role: data[i][3],
      action: data[i][4],
      kategori: data[i][5],
      detail: data[i][6]
    });
  }
  return { success: true, logs: logs.reverse() };
}

function handleGetAthletesCredentials(session, params) {
  if (session.role !== "ADMIN") return { success: false, message: "Akses ditolak. Khusus Administrator." };
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheetUsers = ss.getSheetByName(SHEETS.USERS);
  var sheetAtlit = ss.getSheetByName(SHEETS.DATA_ATLIT);

  var atlitData = sheetAtlit ? sheetAtlit.getDataRange().getValues() : [];
  var usersData = sheetUsers ? sheetUsers.getDataRange().getValues() : [];

  var userMap = {};
  for (var u = 1; u < usersData.length; u++) {
    var uRow = usersData[u];
    var uId = uRow[0];
    var uName = (uRow[1] || "").toString();
    // Password tidak pernah dikembalikan ke klien (hanya hash yang tersimpan di server)
    userMap[uId] = { username: uName, lastLogin: uRow[7] || "", passwordText: "" };
    userMap[uName.toLowerCase()] = { username: uName, lastLogin: uRow[7] || "", passwordText: "" };
  }

  var list = [];
  for (var i = 1; i < atlitData.length; i++) {
    var row = atlitData[i];
    var athId = String(row[0] || "");
    if (!athId) continue;
    var userId = String(row[1] || "");
    var noInduk = String(row[2] || "-");
    var nama = String(row[3] || "");
    var hp = String(row[7] || "");
    var unit = String(row[8] || "");
    var status = String(row[10] || "AKTIF");
    var angkatan = "";
    var niw = "";
    if (noInduk.indexOf("/") !== -1) {
      var parts = noInduk.split("/");
      angkatan = parts[0].trim();
      niw = parts[1].trim();
    }

    var userInfo = userMap[userId] || userMap[athId.toLowerCase()] || { username: "atlit-" + athId.toLowerCase(), passwordText: "", lastLogin: "" };

    list.push({
      athleteId: athId,
      userId: userId,
      username: userInfo.username,
      passwordText: "",
      namaLengkap: nama,
      nomorInduk: noInduk,
      angkatan: angkatan,
      niw: niw,
      unitRanting: unit,
      nomorWhatsApp: hp,
      status: status,
      lastLogin: userInfo.lastLogin
    });
  }

  return { success: true, credentials: list };
}

function handleResetAthletePassword(session, params) {
  if (!isAdminSession(session)) return deniedAdmin();
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheetUsers = ss.getSheetByName(SHEETS.USERS);
  var sheetAtlit = ss.getSheetByName(SHEETS.DATA_ATLIT);
  var athleteId = String(params.athleteId || "").trim();
  var newPassword = String(params.newPassword || "");
  if (!athleteId || !newPassword) return { success: false, message: "ID Atlit dan password baru wajib diisi." };
  if (newPassword.length < 6) return { success: false, message: "Password baru minimal 6 karakter." };

  // Resolusi ATHLETE_ID -> USER_ID lewat DATA_ATLIT (USER_ID tidak selalu "USR-" + ATHLETE_ID)
  var targetUserId = "";
  if (sheetAtlit) {
    var atlitRows = sheetAtlit.getDataRange().getValues();
    for (var a = 1; a < atlitRows.length; a++) {
      if (String(atlitRows[a][0] || "").trim() === athleteId || String(atlitRows[a][1] || "").trim() === athleteId) {
        targetUserId = String(atlitRows[a][1] || "").trim();
        break;
      }
    }
  }

  var data = sheetUsers.getDataRange().getValues();
  for (var i = 1; i < data.length; i++) {
    var uId = String(data[i][0] || "").trim();
    var isTarget = (targetUserId && uId === targetUserId) || uId === athleteId || uId === ("USR-" + athleteId) ||
      (!targetUserId && params.username && String(data[i][1] || "").trim().toLowerCase() === String(params.username).trim().toLowerCase());
    if (!isTarget) continue;
    if (String(data[i][4] || "").trim() === "ADMIN") {
      return { success: false, message: "Password admin tidak dapat direset lewat fitur ini." };
    }
    var salt = Utilities.getUuid().substring(0, 8);
    var newHash = hashPassword(newPassword, salt);
    sheetUsers.getRange(i + 1, 3).setValue(newHash);
    sheetUsers.getRange(i + 1, 4).setValue(salt);
    // Password TIDAK disimpan sebagai plaintext. Sesi aktif akun tersebut digugurkan (wajib login ulang).
    sheetUsers.getRange(i + 1, 9).setValue("");
    sheetUsers.getRange(i + 1, 10).setValue("");

    logActivity(ss, session.username, "ADMIN", "RESET_PASSWORD_ATLIT", "AUTH", "Reset password atlit ID: " + athleteId);
    return { success: true, message: "Password atlit berhasil direset!" };
  }
  return { success: false, message: "Akun atlit tidak ditemukan di sheet USERS." };
}

function handleGetNotices(session, params) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEETS.PENGATURAN);
  if (!sheet) return { success: true, notices: [] };
  var data = sheet.getDataRange().getValues();
  for (var i = 1; i < data.length; i++) {
    if (data[i][0] === "app_notices") {
      try {
        var list = JSON.parse(data[i][1] || "[]");
        if (params && params.activeOnly) {
          list = list.filter(function(n) { return n.aktif; });
        }
        return { success: true, notices: list };
      } catch (e) {
        return { success: true, notices: [] };
      }
    }
  }
  return { success: true, notices: [] };
}

function handleSaveNotice(session, params) {
  if (session.role !== "ADMIN") return { success: false, message: "Akses ditolak." };
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEETS.PENGATURAN);
  if (!sheet) return { success: false, message: "Sheet PENGATURAN belum ada." };

  var noticeData = params.notice || {};
  var notices = [];
  var rowIndex = -1;
  var data = sheet.getDataRange().getValues();
  for (var i = 1; i < data.length; i++) {
    if (data[i][0] === "app_notices") {
      rowIndex = i + 1;
      try { notices = JSON.parse(data[i][1] || "[]"); } catch (e) { notices = []; }
      break;
    }
  }

  var now = new Date().toISOString();
  if (noticeData.id) {
    var found = false;
    for (var j = 0; j < notices.length; j++) {
      if (notices[j].id === noticeData.id) {
        noticeData.updatedAt = now;
        notices[j] = Object.assign({}, notices[j], noticeData);
        found = true;
        break;
      }
    }
    if (!found) {
      noticeData.createdAt = now;
      noticeData.updatedAt = now;
      notices.unshift(noticeData);
    }
  } else {
    noticeData.id = "NTC-" + new Date().getTime();
    noticeData.createdAt = now;
    noticeData.updatedAt = now;
    notices.unshift(noticeData);
  }

  var jsonStr = JSON.stringify(notices);
  if (rowIndex > 0) {
    sheet.getRange(rowIndex, 2).setValue(jsonStr);
  } else {
    appendRowSafe(sheet, ["app_notices", jsonStr, "Daftar Pengumuman & Notice Aplikasi"]);
  }

  logActivity(ss, session.username, "ADMIN", "SAVE_NOTICE", "SISTEM", "Menyimpan notice: " + (noticeData.judul || noticeData.id));
  return { success: true, message: "Notice berhasil disimpan!", notice: noticeData };
}

function handleDeleteNotice(session, params) {
  if (session.role !== "ADMIN") return { success: false, message: "Akses ditolak." };
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEETS.PENGATURAN);
  if (!sheet) return { success: false, message: "Sheet PENGATURAN belum ada." };

  var noticeId = params.id;
  var rowIndex = -1;
  var notices = [];
  var data = sheet.getDataRange().getValues();
  for (var i = 1; i < data.length; i++) {
    if (data[i][0] === "app_notices") {
      rowIndex = i + 1;
      try { notices = JSON.parse(data[i][1] || "[]"); } catch (e) { notices = []; }
      break;
    }
  }

  notices = notices.filter(function(n) { return n.id !== noticeId; });
  if (rowIndex > 0) {
    sheet.getRange(rowIndex, 2).setValue(JSON.stringify(notices));
  }

  logActivity(ss, session.username, "ADMIN", "DELETE_NOTICE", "SISTEM", "Menghapus notice ID: " + noticeId);
  return { success: true, message: "Notice berhasil dihapus!" };
}

function handleGetAdminProfile(session, params) {
  if (!isAdminSession(session)) return deniedAdmin();
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEETS.PENGATURAN);
  var adminProfile = {
    userId: "USR-ADMIN-01",
    username: "admin",
    namaLengkap: "Mas Bambang Wijaya, S.Pd",
    jabatan: "Bendahara Cabang",
    nomorWhatsApp: "081233445566",
    email: "admin@ikspikediri.org",
    alamat: "Padepokan IKS PI Kera Sakti Cabang Kota Kediri, Jawa Timur",
    unitRanting: "Pengurus Cabang Kota Kediri",
    catatan: "Mewujudkan pengelolaan tabungan atlit yang amanah, transparan, dan berprestasi.",
    fotoUrl: "",
    status: "AKTIF",
    createdAt: "2026-01-10T08:00:00.000Z"
  };

  if (sheet) {
    var data = sheet.getDataRange().getValues();
    for (var i = 1; i < data.length; i++) {
      if (data[i][0] === "admin_profile") {
        try {
          var parsed = JSON.parse(data[i][1] || "{}");
          adminProfile = Object.assign(adminProfile, parsed);
        } catch (e) {}
        break;
      }
    }
  }

  return { success: true, profile: adminProfile };
}

function handleUpdateAdminProfile(session, params) {
  if (session.role !== "ADMIN") return { success: false, message: "Akses ditolak." };
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEETS.PENGATURAN);
  if (!sheet) return { success: false, message: "Sheet PENGATURAN belum siap." };

  var dataToSave = params.data || {};
  var currentProfile = handleGetAdminProfile(session, {}).profile || {};
  var updated = Object.assign(currentProfile, dataToSave);

  var rowIndex = -1;
  var rows = sheet.getDataRange().getValues();
  for (var i = 1; i < rows.length; i++) {
    if (rows[i][0] === "admin_profile") {
      rowIndex = i + 1;
      break;
    }
  }

  var jsonStr = JSON.stringify(updated);
  if (rowIndex > 0) {
    sheet.getRange(rowIndex, 2).setValue(jsonStr);
  } else {
    appendRowSafe(sheet, ["admin_profile", jsonStr, "Data Profil Administrator Cabang"]);
  }

  logActivity(ss, session.username, "ADMIN", "UPDATE_PROFILE", "PROFIL", "Memperbarui profil administrator: " + (updated.namaLengkap || session.username));
  return { success: true, message: "Profil Administrator berhasil diperbarui!", profile: updated };
}
`;

