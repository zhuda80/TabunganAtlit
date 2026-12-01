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
  ChevronLeft,
  ChevronRight,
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

interface SidebarProps {
  isCollapsed?: boolean;
  onToggle?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ isCollapsed = false, onToggle }) => {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';
  const groups = isAdmin ? adminGroups : athleteGroups;

  return (
    <aside
      className={`relative hidden lg:flex lg:flex-col bg-white border-r border-slate-200 shrink-0 transition-all duration-300 ease-in-out ${
        isCollapsed ? 'w-20' : 'w-72'
      }`}
    >
      {/* Rel warna di tepi kiri — aksen fullcolor */}
      <div className="absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b from-amber-400 via-rose-500 to-violet-500" aria-hidden="true"></div>

      {/* Tombol collapse/expand di tepi kanan sidebar */}
      {onToggle && (
        <button
          type="button"
          onClick={onToggle}
          title={isCollapsed ? 'Perluas Sidebar' : 'Ciutkan Sidebar'}
          aria-label={isCollapsed ? 'Perluas Sidebar' : 'Ciutkan Sidebar'}
          aria-expanded={!isCollapsed}
          className="absolute -right-3.5 top-5 z-20 flex items-center justify-center w-7 h-7 rounded-full bg-white border border-slate-200 text-slate-500 hover:text-amber-600 hover:border-amber-300 shadow-sm hover:shadow transition-all cursor-pointer"
        >
          {isCollapsed ? (
            <ChevronRight className="w-4 h-4" />
          ) : (
            <ChevronLeft className="w-4 h-4" />
          )}
        </button>
      )}

      {/* Navigation — logo sudah tampil di navbar, sidebar murni navigasi */}
      <nav className={`flex-1 overflow-y-auto overflow-x-hidden pt-5 pb-4 ${isCollapsed ? 'px-2.5 space-y-3' : 'px-3 space-y-5'}`}>
        {groups.map((group, groupIndex) => (
          <div key={group.label}>
            {isCollapsed ? (
              groupIndex > 0 && <div className="border-t border-slate-200/80 mx-2 mb-3" aria-hidden="true" />
            ) : (
              <div className="px-3 pb-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400 truncate">
                {group.label}
              </div>
            )}
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    title={isCollapsed ? item.name : undefined}
                    aria-label={item.name}
                    className={({ isActive }) =>
                      `flex items-center rounded-xl text-sm transition-all group ${
                        isCollapsed ? 'justify-center p-2.5' : 'gap-3 px-3 py-2'
                      } ${
                        isActive
                          ? 'bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 font-bold shadow-md shadow-amber-500/25'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 font-medium'
                      }`
                    }
                  >
                    <Icon
                      className={`${
                        isCollapsed ? 'w-5 h-5' : 'w-4 h-4'
                      } shrink-0 transition-transform group-hover:scale-110`}
                    />
                    {!isCollapsed && <span className="truncate">{item.name}</span>}
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Kartu pengguna */}
      <div className="p-3 border-t border-slate-200">
        <div
          title={isCollapsed ? `${user?.namaLengkap || user?.username}` : undefined}
          className={`flex items-center rounded-xl bg-gradient-to-br from-indigo-50 via-white to-fuchsia-50 border border-indigo-100 ${
            isCollapsed ? 'justify-center p-2' : 'gap-3 p-3'
          }`}
        >
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-amber-300 to-orange-500 flex items-center justify-center text-slate-950 font-bold text-sm ring-2 ring-white shadow overflow-hidden shrink-0">
            {user?.fotoUrl ? (
              <img src={user.fotoUrl} alt={user.namaLengkap} className="w-full h-full object-cover" />
            ) : (
              user?.namaLengkap ? user.namaLengkap.charAt(0).toUpperCase() : 'U'
            )}
          </div>
          {!isCollapsed && (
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
          )}
        </div>
        {!isCollapsed && (
          <p className="mt-3 text-center text-[10px] font-mono tracking-wide text-slate-400 truncate">
            © 2026 IKS PI CABANG KOTA KEDIRI
          </p>
        )}
      </div>
    </aside>
  );
};
