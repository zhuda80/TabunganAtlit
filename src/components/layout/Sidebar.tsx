import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  LayoutDashboard,
  Users,
  UserCheck,
  ArrowDownLeft,
  ArrowUpRight,
  ReceiptText,
  BookOpen,
  FileSpreadsheet,
  History,
  Settings,
  User,
  PlusCircle,
  MinusCircle,
  QrCode,
  ShieldCheck,
  type LucideIcon,
} from 'lucide-react';

interface NavItem {
  name: string;
  path: string;
  icon: LucideIcon;
}
interface NavGroup {
  label: string;
  items: NavItem[];
}

const adminGroups: NavGroup[] = [
  {
    label: 'Utama',
    items: [{ name: 'Dashboard', path: '/admin/dashboard', icon: LayoutDashboard }],
  },
  {
    label: 'Persetujuan',
    items: [
      { name: 'Setoran', path: '/admin/deposit-approvals', icon: ArrowDownLeft },
      { name: 'Penarikan', path: '/admin/withdrawal-approvals', icon: ArrowUpRight },
      { name: 'Registrasi Atlit', path: '/admin/registration-approvals', icon: UserCheck },
    ],
  },
  {
    label: 'Data & Laporan',
    items: [
      { name: 'Data Atlit', path: '/admin/athletes', icon: Users },
      { name: 'Studio Custom QR', path: '/admin/custom-qr', icon: QrCode },
      { name: 'Semua Transaksi', path: '/admin/transactions', icon: ReceiptText },
      { name: 'Laporan Keuangan', path: '/admin/reports', icon: FileSpreadsheet },
      { name: 'Log Aktivitas', path: '/admin/activity-logs', icon: History },
    ],
  },
  {
    label: 'Sistem',
    items: [
      { name: 'Pengaturan & Script', path: '/admin/settings', icon: Settings },
      { name: 'Profil Admin', path: '/admin/profile', icon: User },
    ],
  },
];

const athleteGroups: NavGroup[] = [
  {
    label: 'Utama',
    items: [{ name: 'Dashboard', path: '/athlete/dashboard', icon: LayoutDashboard }],
  },
  {
    label: 'Tabungan',
    items: [
      { name: 'Setor Tabungan', path: '/athlete/deposit', icon: PlusCircle },
      { name: 'Tarik Tabungan', path: '/athlete/withdraw', icon: MinusCircle },
      { name: 'Buku Tabungan Digital', path: '/athlete/passbook', icon: BookOpen },
      { name: 'Riwayat Transaksi', path: '/athlete/transactions', icon: ReceiptText },
    ],
  },
  {
    label: 'Akun',
    items: [{ name: 'Profil Saya', path: '/athlete/profile', icon: User }],
  },
];

export const Sidebar: React.FC = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';
  const groups = isAdmin ? adminGroups : athleteGroups;

  return (
    <aside className="relative hidden lg:flex lg:flex-col w-72 bg-white border-r border-slate-200 shrink-0">
      {/* Rel warna di tepi kiri — aksen fullcolor */}
      <div className="absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b from-amber-400 via-rose-500 to-violet-500" aria-hidden="true"></div>

      {/* Navigation — logo sudah tampil di navbar, sidebar murni navigasi */}
      <nav className="flex-1 overflow-y-auto px-3 pt-5 pb-4 space-y-5">
        {groups.map((group) => (
          <div key={group.label}>
            <div className="px-3 pb-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
              {group.label}
            </div>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-3 py-2 rounded-xl text-sm transition-all group ${
                        isActive
                          ? 'bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 font-bold shadow-md shadow-amber-500/25'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 font-medium'
                      }`
                    }
                  >
                    <Icon className="w-4 h-4 shrink-0 transition-transform group-hover:scale-110" />
                    <span className="truncate">{item.name}</span>
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Kartu pengguna */}
      <div className="p-3 border-t border-slate-200">
        <div className="flex items-center gap-3 p-3 rounded-xl bg-gradient-to-br from-indigo-50 via-white to-fuchsia-50 border border-indigo-100">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-amber-300 to-orange-500 flex items-center justify-center text-slate-950 font-bold text-sm ring-2 ring-white shadow overflow-hidden shrink-0">
            {user?.fotoUrl ? (
              <img src={user.fotoUrl} alt={user.namaLengkap} className="w-full h-full object-cover" />
            ) : (
              user?.namaLengkap ? user.namaLengkap.charAt(0).toUpperCase() : 'U'
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-slate-900 leading-tight truncate">{user?.namaLengkap || user?.username}</p>
            <p className="text-[11px] text-slate-500 truncate flex items-center gap-1">
              {isAdmin ? (
                <>
                  <ShieldCheck className="w-3 h-3 text-amber-600" /> Pengurus Cabang
                </>
              ) : (
                <>
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> Atlit • {user?.unitRanting || 'Kota Kediri'}
                </>
              )}
            </p>
          </div>
        </div>
        <p className="mt-3 text-center text-[10px] font-mono tracking-wide text-slate-400">
          © 2026 IKS PI CABANG KOTA KEDIRI
        </p>
      </div>
    </aside>
  );
};
