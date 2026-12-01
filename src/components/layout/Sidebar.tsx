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
  Sparkles,
  QrCode,
} from 'lucide-react';
import { IksPiLogo } from '../common/IksPiLogo';

export const Sidebar: React.FC = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';

  const adminNav = [
    { name: 'Dashboard', path: '/admin/dashboard', icon: LayoutDashboard },
    { name: 'Persetujuan Setoran', path: '/admin/deposit-approvals', icon: ArrowDownLeft },
    { name: 'Persetujuan Penarikan', path: '/admin/withdrawal-approvals', icon: ArrowUpRight },
    { name: 'Verifikasi Registrasi', path: '/admin/registration-approvals', icon: UserCheck },
    { name: 'Data Atlit', path: '/admin/athletes', icon: Users },
    { name: 'Studio Custom QR', path: '/admin/custom-qr', icon: QrCode },
    { name: 'Semua Transaksi', path: '/admin/transactions', icon: ReceiptText },
    { name: 'Laporan Keuangan', path: '/admin/reports', icon: FileSpreadsheet },
    { name: 'Log Aktivitas', path: '/admin/activity-logs', icon: History },
    { name: 'Pengaturan & Script', path: '/admin/settings', icon: Settings },
    { name: 'Profil Admin', path: '/admin/profile', icon: User },
  ];

  const athleteNav = [
    { name: 'Dashboard', path: '/athlete/dashboard', icon: LayoutDashboard },
    { name: 'Setor Tabungan', path: '/athlete/deposit', icon: PlusCircle },
    { name: 'Tarik Tabungan', path: '/athlete/withdraw', icon: MinusCircle },
    { name: 'Buku Tabungan Digital', path: '/athlete/passbook', icon: BookOpen },
    { name: 'Riwayat Transaksi', path: '/athlete/transactions', icon: ReceiptText },
    { name: 'Profil Saya', path: '/athlete/profile', icon: User },
  ];

  const items = isAdmin ? adminNav : athleteNav;

  return (
    <aside className="relative hidden lg:flex lg:flex-col w-72 bg-white border-r border-slate-200 shrink-0">
      {/* Rel warna di tepi kiri — aksen fullcolor */}
      <div className="absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b from-amber-400 via-rose-500 to-violet-500" aria-hidden="true"></div>

      {/* Brand Header */}
      <div className="p-5 border-b border-slate-200">
        <IksPiLogo size="sm" showSubtitle={true} />
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        <div className="px-3 pb-2 text-[10px] font-bold uppercase tracking-wider text-amber-600 font-mono">
          {isAdmin ? 'Menu Pengurus Cabang' : 'Menu Tabungan Atlit'}
        </div>

        {items.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm transition-all group ${
                  isActive
                    ? 'bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 font-bold shadow-md shadow-amber-500/25'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 font-medium border border-transparent'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0 transition-transform group-hover:scale-110" />
              <span className="truncate">{item.name}</span>
            </NavLink>
          );
        })}
      </nav>

      {/* Info Widget */}
      <div className="p-3 m-3 rounded-xl bg-gradient-to-br from-indigo-50 via-white to-fuchsia-50 border border-indigo-100 text-xs text-slate-600">
        <div className="flex items-center gap-1.5 text-violet-700 font-bold mb-1">
          <Sparkles className="w-3.5 h-3.5" />
          <span>IKS PI Peduli Atlit</span>
        </div>
        <p className="text-[11px] leading-relaxed text-slate-600">
          Disiplin menabung untuk masa depan dan prestasi pesilat IKS PI Kera Sakti.
        </p>
      </div>

      {/* Footer Branch Tag */}
      <div className="p-3 border-t border-slate-200 text-center">
        <p className="text-[10px] font-mono text-slate-400">
          © 2026 IKS PI CABANG KOTA KEDIRI
        </p>
      </div>
    </aside>
  );
};
