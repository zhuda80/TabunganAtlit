export const formatRupiah = (value: number | string | undefined | null): string => {
  if (value === undefined || value === null || isNaN(Number(value))) {
    return 'Rp 0';
  }
  const numeric = typeof value === 'string' ? parseInt(value.replace(/[^0-9]/g, ''), 10) || 0 : Math.round(value);
  return 'Rp ' + numeric.toLocaleString('id-ID');
};

export const parseRupiahInput = (value: string): number => {
  const clean = value.replace(/[^0-9]/g, '');
  return parseInt(clean, 10) || 0;
};

export const formatTanggal = (dateStr?: string | Date): string => {
  if (!dateStr) return '-';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return String(dateStr);
    return d.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return String(dateStr);
  }
};

export const formatTanggalWaktu = (dateStr?: string | Date): string => {
  if (!dateStr) return '-';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return String(dateStr);
    return d.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return String(dateStr);
  }
};

export const formatStatusBadge = (status: string) => {
  switch (status) {
    case 'DISETUJUI':
    case 'AKTIF':
      return {
        label: status === 'DISETUJUI' ? 'Disetujui' : 'Aktif',
        bg: 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30',
        dot: 'bg-emerald-400',
      };
    case 'MENUNGGU_PERSETUJUAN':
    case 'MENUNGGU_VERIFIKASI':
      return {
        label: 'Menunggu Approval',
        bg: 'bg-amber-500/10 text-amber-400 border border-amber-500/30',
        dot: 'bg-amber-400 animate-pulse',
      };
    case 'DITOLAK':
    case 'NONAKTIF':
      return {
        label: status === 'DITOLAK' ? 'Ditolak' : 'Nonaktif',
        bg: 'bg-rose-500/10 text-rose-400 border border-rose-500/30',
        dot: 'bg-rose-400',
      };
    default:
      return {
        label: status,
        bg: 'bg-slate-500/10 text-slate-300 border border-slate-500/30',
        dot: 'bg-slate-400',
      };
  }
};

export const generateUniqueCode = (prefix: string): string => {
  const d = new Date();
  const datePart = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  const randomPart = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `${prefix}-${datePart}-${randomPart}`;
};

/**
 * Kode kartu (barcode/QR) acak untuk login anggota — dipakai sebagai kredensial "sesuatu yang dimiliki",
 * jadi harus panjang & tidak mudah ditebak (20 hex char = 80 bit dari CSPRNG bila tersedia).
 */
export const generateCardCode = (): string => {
  const bytes = new Uint8Array(10);
  if (typeof globalThis !== 'undefined' && globalThis.crypto && typeof globalThis.crypto.getRandomValues === 'function') {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('').toUpperCase();
  return `IKS-${hex}`;
};

export const CARD_CODE_MIN_LENGTH = 8;

export const safeStr = (val: unknown, fallback = ''): string => {
  if (val === undefined || val === null) return fallback;
  return String(val);
};

export const normalizePhone = (val: unknown): string => {
  const raw = safeStr(val).trim();
  if (!raw) return '';
  // Recover leading '0' if Google Sheets stored an Indonesian mobile number as a numeric cell
  if (/^8\d{7,13}$/.test(raw)) {
    return '0' + raw;
  }
  return raw;
};

export const toWaMeDigits = (val: unknown): string => {
  let digits = safeStr(val).replace(/[^0-9]/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) {
    digits = '62' + digits.substring(1);
  } else if (digits.startsWith('8')) {
    digits = '62' + digits;
  }
  return digits;
};

