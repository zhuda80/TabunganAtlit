import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { IksPiLogo } from '../common/IksPiLogo';
import { PWAInstallButton } from '../common/PWAInstallButton';
import { LogOut, User, ShieldCheck, Settings, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';

interface NavbarProps {
  isSidebarCollapsed?: boolean;
  onToggleSidebar?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ isSidebarCollapsed = false, onToggleSidebar }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-30 bg-white/85 backdrop-blur-md border-b border-slate-200">
      {/* Garis gradien fullcolor di tepi atas */}
      <div className="h-1 bg-gradient-to-r from-amber-400 via-rose-500 to-violet-500" aria-hidden="true"></div>

      <div className="px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Left: Sidebar toggle & Brand */}
        <div className="flex items-center gap-2 sm:gap-3">
          {onToggleSidebar && (
            <button
              type="button"
              onClick={onToggleSidebar}
              title={isSidebarCollapsed ? 'Perluas Sidebar' : 'Ciutkan Sidebar'}
              aria-label={isSidebarCollapsed ? 'Perluas Sidebar' : 'Ciutkan Sidebar'}
              aria-expanded={!isSidebarCollapsed}
              className="hidden lg:inline-flex items-center justify-center p-2 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              {isSidebarCollapsed ? (
                <PanelLeftOpen className="w-5 h-5" />
              ) : (
                <PanelLeftClose className="w-5 h-5" />
              )}
            </button>
          )}
          <Link to="/" className="flex items-center gap-3">
            <IksPiLogo size="sm" showSubtitle={false} />
            <span className="hidden md:inline-flex items-center gap-2 pl-3 border-l border-slate-200 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
              Cabang Kota Kediri
            </span>
          </Link>
        </div>

        {/* Right: User pill & actions */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* In-App Android / Mobile Install button */}
          <PWAInstallButton variant="navbar" />

          {/* Role badge */}
          <div
            className={`hidden md:flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold border ${
              user?.role === 'ADMIN'
                ? 'bg-amber-100 border-amber-200 text-amber-800'
                : 'bg-emerald-100 border-emerald-200 text-emerald-800'
            }`}
          >
            {user?.role === 'ADMIN' ? (
              <>
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>PENGURUS / ADMIN</span>
              </>
            ) : (
              <>
                <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                <span>ATLIT IKS PI</span>
              </>
            )}
          </div>

          {/* User profile pill */}
          <div className="flex items-center gap-1 pl-1 sm:pl-2 sm:border-l border-slate-200">
            <Link
              to={user?.role === 'ADMIN' ? '/admin/profile' : '/athlete/profile'}
              title={user?.role === 'ADMIN' ? 'Buka Profil Administrator Cabang' : 'Buka Profil Atlit'}
              className="flex items-center gap-2 p-1 rounded-xl hover:bg-slate-100 transition-colors group"
            >
              <div className="w-9 h-9 rounded-full bg-gradient-to-br from-amber-300 to-orange-500 flex items-center justify-center text-slate-950 font-bold text-xs ring-2 ring-amber-200 shadow overflow-hidden shrink-0 group-hover:ring-amber-400 transition-all">
                {user?.fotoUrl ? (
                  <img src={user.fotoUrl} alt={user.namaLengkap} className="w-full h-full object-cover" />
                ) : (
                  user?.namaLengkap ? user.namaLengkap.charAt(0).toUpperCase() : 'U'
                )}
              </div>
              <div className="hidden lg:block text-left">
                <p className="text-xs font-bold text-slate-900 leading-tight truncate max-w-[140px] group-hover:text-amber-700 transition-colors">
                  {user?.namaLengkap || user?.username}
                </p>
                <p className="text-[10px] text-slate-500">
                  {user?.jabatan || user?.unitRanting || (user?.role === 'ADMIN' ? 'Pengurus Cabang' : 'Atlit Aktif')}
                </p>
              </div>
            </Link>

            {/* Profile icon button */}
            <Link
              to={user?.role === 'ADMIN' ? '/admin/profile' : '/athlete/profile'}
              title={user?.role === 'ADMIN' ? 'Profil Administrator' : 'Profil Atlit'}
              className="p-2 rounded-lg text-slate-500 hover:text-amber-700 hover:bg-amber-50 transition-colors"
            >
              <User className="w-4 h-4" />
            </Link>

            {/* Settings button - ONLY FOR ADMIN */}
            {user?.role === 'ADMIN' && (
              <Link
                to="/admin/settings"
                title="Pengaturan Sistem & Script (Hanya Admin)"
                className="p-2 rounded-lg text-slate-500 hover:text-amber-700 hover:bg-amber-50 transition-colors"
              >
                <Settings className="w-4 h-4" />
              </Link>
            )}

            {/* Logout button */}
            <button
              onClick={handleLogout}
              title="Keluar dari Akun"
              className="p-2 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors ml-1 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
