import React, { useMemo, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { IksPiLogo } from '../../components/common/IksPiLogo';
import { PWAInstallButton } from '../../components/common/PWAInstallButton';
import { BarcodeScanner } from '../../components/common/BarcodeScanner';
import {
  Lock,
  User,
  Eye,
  EyeOff,
  ShieldAlert,
  CheckCircle2,
  ArrowRight,
  HelpCircle,
  Phone,
  MessageSquare,
  QrCode,
  KeyRound,
  Sparkles,
  RefreshCw,
  Clock,
  ShieldCheck,
  LineChart,
  Smartphone,
} from 'lucide-react';
import { Modal } from '../../components/ui/Modal';

/** Baca kontak sekretariat dari cache pengaturan (localStorage) untuk info bantuan. */
const readKontakSekretariat = (): string => {
  try {
    const raw = localStorage.getItem('ikspi_tabungan_live_settings');
    if (!raw) return '';
    const parsed = JSON.parse(raw);
    const value = parsed?.kontakSekretariat;
    return typeof value === 'string' ? value.trim() : '';
  } catch {
    return '';
  }
};

/** "0812-3456-7890 (Humas)" → "6281234567890" untuk tautan wa.me */
const toWaNumber = (kontak: string): string => {
  let digits = kontak.replace(/\D/g, '');
  if (digits.startsWith('0')) digits = '62' + digits.slice(1);
  return digits;
};

export const LoginPage: React.FC = () => {
  const { login, loginWithBarcode, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();

  const [loginMethod, setLoginMethod] = useState<'CREDENTIALS' | 'BARCODE'>('CREDENTIALS');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);
  const [isForgotModalOpen, setIsForgotModalOpen] = useState(false);
  const [barcodeVerifying, setBarcodeVerifying] = useState(false);
  const [scannedSuccessName, setScannedSuccessName] = useState<string | null>(null);
  const [sessionExpiredNotice, setSessionExpiredNotice] = useState<string | null>(null);

  const kontakSekretariat = useMemo(() => (isForgotModalOpen ? readKontakSekretariat() : ''), [isForgotModalOpen]);
  const waNumber = useMemo(() => toWaNumber(kontakSekretariat), [kontakSekretariat]);
  const waLink = useMemo(
    () =>
      `https://wa.me/${waNumber}?text=${encodeURIComponent(
        'Halo Admin IKS PI Kota Kediri, saya atlit lupa password akun tabungan. Mohon bantuan reset password akun saya.'
      )}`,
    [waNumber]
  );

  // Check if session expired notice was saved
  React.useEffect(() => {
    try {
      const notice = sessionStorage.getItem('ikspi_session_expired_notice');
      if (notice) {
        setSessionExpiredNotice(notice);
        sessionStorage.removeItem('ikspi_session_expired_notice');
      }
    } catch {
      // ignore
    }
  }, []);

  // If already authenticated, redirect
  React.useEffect(() => {
    if (isAuthenticated && user) {
      if (user.role === 'ADMIN') {
        navigate('/admin/dashboard', { replace: true });
      } else {
        navigate('/athlete/dashboard', { replace: true });
      }
    }
  }, [isAuthenticated, user, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!username.trim() || !password) {
      setErrorMsg('Silakan masukkan username dan password.');
      return;
    }

    setLoading(true);
    const result = await login(username, password);
    setLoading(false);

    if (!result.success) {
      setErrorMsg(result.message);
    }
  };

  const handleBarcodeScanned = async (scannedCode: string) => {
    if (barcodeVerifying || loading) return;
    setErrorMsg('');
    setBarcodeVerifying(true);

    try {
      const res = await loginWithBarcode(scannedCode);
      if (res.success) {
        setScannedSuccessName(res.message.replace('Login Berhasil! Selamat datang, ', '') || 'Anggota');
        // Redirect ditangani oleh useEffect
      } else {
        setErrorMsg(res.message || `Kode kartu "${scannedCode}" tidak dikenali.`);
        setBarcodeVerifying(false);
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Gagal memproses login barcode.');
      setBarcodeVerifying(false);
    }
  };

  const switchMethod = (m: 'CREDENTIALS' | 'BARCODE') => {
    setLoginMethod(m);
    setErrorMsg('');
  };

  const fitur = [
    { icon: LineChart, bg: 'bg-amber-400', text: 'Tabungan transparan', desc: 'Saldo, setoran, dan penarikan tercatat real-time di buku tabungan digital.' },
    { icon: ShieldCheck, bg: 'bg-emerald-400', text: 'Aman berbasis token', desc: 'Sesi terenkripsi, tanpa password universal, login kartu dengan kode unik.' },
    { icon: Smartphone, bg: 'bg-sky-300', text: 'Bisa dipasang di HP', desc: 'Pasang sebagai aplikasi (PWA) tanpa install dari Play Store.' },
  ];

  return (
    <div className="min-h-screen bg-canvas relative overflow-hidden">
      {/* Blobs warna latar */}
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <div className="absolute -top-24 -left-24 h-80 w-80 rounded-full bg-amber-200/50 blur-3xl"></div>
        <div className="absolute top-1/3 -right-24 h-96 w-96 rounded-full bg-violet-200/50 blur-3xl"></div>
        <div className="absolute -bottom-24 left-1/3 h-80 w-80 rounded-full bg-rose-200/40 blur-3xl"></div>
      </div>

      <div className="relative w-full max-w-6xl mx-auto lg:grid lg:grid-cols-[1.05fr_1fr] lg:items-center lg:gap-10 min-h-screen px-4 py-8 sm:px-8">
        {/* ===== Panel brand (hanya desktop) ===== */}
        <aside className="hidden lg:flex relative rounded-3xl bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-600 p-10 text-white shadow-2xl overflow-hidden min-h-[660px] flex-col justify-between">
          <div className="absolute -top-20 -right-20 h-72 w-72 rounded-full bg-white/10 blur-2xl" aria-hidden="true"></div>
          <div className="absolute bottom-16 -left-16 h-64 w-64 rounded-full bg-amber-400/20 blur-3xl" aria-hidden="true"></div>

          <div className="relative">
            <IksPiLogo size="md" showSubtitle={true} tone="light" />
          </div>

          <div className="relative space-y-8">
            <div>
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400 text-slate-950 text-[11px] font-extrabold tracking-wider uppercase">
                Portal Resmi • Cabang Kota Kediri
              </span>
              <h1 className="mt-4 text-4xl xl:text-5xl font-extrabold leading-tight tracking-tight">
                Tabungan Digital
                <br />
                Atlit <span className="text-amber-300">IKS PI</span>
              </h1>
              <p className="mt-3 text-sm text-white/85 max-w-md leading-relaxed">
                Catat, setor, dan pantau tabungan atlet & anggota IKS PI Kera Sakti Cabang Kota Kediri dengan mudah dan transparan.
              </p>
            </div>

            <ul className="space-y-3.5">
              {fitur.map((f) => {
                const Icon = f.icon;
                return (
                  <li key={f.text} className="flex items-start gap-3.5">
                    <span className={`mt-0.5 p-2 rounded-xl ${f.bg} text-slate-950 shadow-md shrink-0`}>
                      <Icon className="w-4 h-4" />
                    </span>
                    <div>
                      <p className="text-sm font-bold">{f.text}</p>
                      <p className="text-xs text-white/80 leading-relaxed">{f.desc}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>

          <p className="relative text-[11px] text-white/70 font-mono tracking-wide">
            KEJURCAB & KEJURDA IKS PI KERA SAKTI KOTA KEDIRI
          </p>
        </aside>

        {/* ===== Kolom form ===== */}
        <div className="w-full max-w-md mx-auto">
          {/* Logo untuk mobile */}
          <div className="lg:hidden text-center mb-6">
            <div className="flex justify-center mb-3">
              <IksPiLogo size="lg" showSubtitle={true} />
            </div>
            <p className="text-xs text-slate-500">
              Portal Tabungan Digital Resmi Atlet & Anggota IKS PI Cabang Kota Kediri
            </p>
          </div>

          <div className="card p-6 sm:p-8 animate-fade-up">
            {/* Method Switcher Tabs */}
            <div className="grid grid-cols-2 gap-1 p-1 rounded-2xl bg-slate-100 border border-slate-200 mb-6">
              <button
                type="button"
                onClick={() => switchMethod('CREDENTIALS')}
                className={`py-2.5 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                  loginMethod === 'CREDENTIALS'
                    ? 'bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white'
                }`}
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>Username & Sandi</span>
              </button>

              <button
                type="button"
                onClick={() => switchMethod('BARCODE')}
                className={`py-2.5 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 relative cursor-pointer ${
                  loginMethod === 'BARCODE'
                    ? 'bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white'
                }`}
              >
                <QrCode className="w-3.5 h-3.5" />
                <span>Scan Kartu</span>
                <span className="px-1.5 py-0.2 rounded-full bg-emerald-100 text-emerald-700 text-[9px] font-mono font-bold border border-emerald-200">
                  Cepat
                </span>
              </button>
            </div>

            <div className="mb-5">
              <h2 className="text-xl font-extrabold text-slate-900 mb-1 tracking-tight">
                {loginMethod === 'CREDENTIALS' ? 'Masuk ke Akun' : 'Scan Kartu Anggota'}
              </h2>
              <p className="text-xs text-slate-500 leading-relaxed">
                {loginMethod === 'CREDENTIALS'
                  ? 'Gunakan username dan password yang telah diverifikasi oleh pengurus cabang.'
                  : 'Pindai kode QR / barcode pada kartu anggota Anda untuk masuk seketika.'}
              </p>
            </div>

            {/* Success message banner during barcode login */}
            {scannedSuccessName && (
              <div className="mb-5 p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center gap-3 animate-pop">
                <span className="p-2 rounded-xl bg-emerald-500 text-white shrink-0">
                  <CheckCircle2 className="w-5 h-5 animate-bounce" />
                </span>
                <div>
                  <p className="text-xs font-bold text-emerald-800">Login Berhasil Terverifikasi!</p>
                  <p className="text-xs text-emerald-700">
                    Selamat datang, <strong>{scannedSuccessName}</strong>. Mengalihkan...
                  </p>
                </div>
              </div>
            )}

            {/* Verifying Spinner */}
            {barcodeVerifying && !scannedSuccessName && (
              <div className="mb-5 p-3.5 rounded-2xl bg-amber-50 border border-amber-200 flex items-center gap-3 animate-pulse">
                <span className="p-2 rounded-xl bg-amber-400 text-slate-950 shrink-0">
                  <RefreshCw className="w-4 h-4 animate-spin" />
                </span>
                <div>
                  <p className="text-xs font-bold text-amber-800">Memverifikasi kode kartu...</p>
                  <p className="text-[11px] text-amber-700">Mencocokkan identitas anggota ke sistem.</p>
                </div>
              </div>
            )}

            {/* Session Expiry Banner */}
            {sessionExpiredNotice && (
              <div className="mb-5 p-4 rounded-2xl bg-amber-50 border border-amber-200 flex items-start gap-3 text-amber-800 animate-fade-up">
                <Clock className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div className="text-xs">
                  <p className="font-bold mb-0.5">Sesi Berakhir Otomatis</p>
                  <p className="text-amber-800/90 leading-relaxed">{sessionExpiredNotice}</p>
                </div>
              </div>
            )}

            {errorMsg && (
              <div className="mb-5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-2.5 text-xs text-rose-700">
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-rose-500" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* TAB 1: USERNAME & PASSWORD FORM */}
            {loginMethod === 'CREDENTIALS' && (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">Username</label>
                    <span className="text-[10px] text-amber-700 font-semibold bg-amber-100 border border-amber-200 px-2 py-0.5 rounded-full">
                      Bisa pakai Nomor Induk
                    </span>
                  </div>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                      <User className="w-4 h-4" />
                    </div>
                    <input
                      type="text"
                      required
                      autoComplete="username"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="Contoh: admin, username, atau 128/0089"
                      className="input pl-10 font-mono"
                    />
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1.5 leading-relaxed">
                    Atlit dapat login menggunakan <strong className="text-slate-700">Username</strong> atau{' '}
                    <strong className="text-slate-700">Angkatan / NIW</strong> (contoh: <code className="px-1 py-0.5 bg-slate-100 rounded text-[10px]">128/0089</code>).
                  </p>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">Password</label>
                    <button
                      type="button"
                      onClick={() => setIsForgotModalOpen(true)}
                      className="text-[11px] text-amber-700 hover:text-amber-800 font-semibold hover:underline cursor-pointer"
                    >
                      Lupa Password?
                    </button>
                  </div>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                      <Lock className="w-4 h-4" />
                    </div>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Masukkan password"
                      className="input pl-10 pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                      className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="btn-primary w-full mt-2 py-3 text-sm shadow-glow-amber"
                >
                  {loading ? (
                    <span className="inline-block w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin"></span>
                  ) : (
                    <>
                      <span>Masuk Aplikasi</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>
            )}

            {/* TAB 2: SCAN BARCODE / QR CODE */}
            {loginMethod === 'BARCODE' && (
              <div className="space-y-4">
                <BarcodeScanner
                  onScan={handleBarcodeScanned}
                  isScanningActive={!barcodeVerifying && !scannedSuccessName}
                />

                <div className="p-3.5 rounded-2xl bg-gradient-to-br from-indigo-50 to-fuchsia-50 border border-indigo-100 space-y-1.5 text-xs">
                  <p className="font-semibold text-violet-700 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Belum punya kode kartu?</span>
                  </p>
                  <p className="text-slate-600 text-[11px] leading-relaxed">
                    Kode kartu (<code className="font-mono text-[10px] px-1 py-0.5 bg-white rounded border border-slate-200">IKS-…</code>) dibuat otomatis
                    saat pendaftaran disetujui. Lihat atau atur ulang di halaman <em>Profil Saya</em>, lalu cetak kartu di pengurus.
                  </p>
                </div>
              </div>
            )}

            {/* Registration link */}
            <div className="mt-5 text-center">
              <p className="text-xs text-slate-500">
                Belum memiliki akun tabungan?{' '}
                <Link to="/register" className="font-bold text-amber-700 hover:text-amber-800 underline underline-offset-4">
                  Daftar Atlit Baru
                </Link>
              </p>
            </div>

            {/* Android Mobile Install Link */}
            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-center">
              <PWAInstallButton variant="minimal" />
            </div>
          </div>

          {/* Security / Perguruan Notice */}
          <div className="mt-6 text-center text-[11px] text-slate-400 font-mono leading-relaxed">
            <p>KEJURCAB & KEJURDA IKS PI KERA SAKTI KOTA KEDIRI</p>
            <p className="mt-0.5">Keamanan Berbasis Token Sesi & LockService Transaksi Google Sheets</p>
          </div>
        </div>
      </div>

      {/* Forgot Password Modal */}
      <Modal
        isOpen={isForgotModalOpen}
        onClose={() => setIsForgotModalOpen(false)}
        title="Bantuan Lupa Password Akun"
        subtitle="Informasi pemulihan kredensial akun atlit"
        maxWidth="md"
      >
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex items-start gap-3 text-xs text-amber-800 leading-relaxed">
            <HelpCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-amber-800 mb-1">Password Dikelola oleh Pengurus Cabang</p>
              <p>
                Untuk menjaga keamanan dana tabungan, password akun <strong>tidak dapat dilihat oleh siapa pun</strong> — termasuk admin.
                Admin/Bendahara hanya dapat <strong>mengatur ulang (reset) password</strong> Anda melalui menu{' '}
                <em>Pengaturan Sistem &gt; Kredensial &amp; Password Atlit</em>. Segera ganti password baru tersebut setelah login pertama.
              </p>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-200 space-y-2 text-xs">
            <p className="font-bold text-slate-900 flex items-center gap-1.5">
              <Phone className="w-4 h-4 text-emerald-600" />
              <span>Kontak Sekretariat Cabang Kota Kediri:</span>
            </p>
            <p className="text-slate-600">
              Silakan hubungi pengurus melalui WhatsApp resmi untuk meminta reset password akun Anda:
            </p>
            {kontakSekretariat ? (
              <p className="font-mono text-emerald-700 font-bold text-sm">{kontakSekretariat}</p>
            ) : (
              <p className="text-slate-500 text-[11px] italic">
                Nomor kontak belum diatur — hubungi pelatih / pengurus ranting Anda untuk diteruskan ke sekretariat cabang.
              </p>
            )}
          </div>

          <div className="flex flex-col sm:flex-row gap-2 pt-2">
            {waNumber.length >= 9 && (
              <a href={waLink} target="_blank" rel="noreferrer" className="btn-success flex-1 py-2.5 text-xs">
                <MessageSquare className="w-4 h-4" />
                <span>Hubungi Admin via WhatsApp</span>
              </a>
            )}
            <button
              type="button"
              onClick={() => setIsForgotModalOpen(false)}
              className={`btn-outline py-2.5 text-xs ${waNumber.length >= 9 ? 'px-4' : 'flex-1'}`}
            >
              Tutup
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
