import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Navbar } from './Navbar';
import { Sidebar } from './Sidebar';
import { BottomNav } from './BottomNav';
import { NoticeBanner } from '../common/NoticeBanner';
import { OfflineIndicator } from '../common/OfflineIndicator';

const SIDEBAR_STORAGE_KEY = 'sidebar_collapsed';

export const AppLayout: React.FC = () => {
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const handleToggleSidebar = () => {
    setIsSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  return (
    <div className="relative min-h-screen bg-canvas text-slate-900 flex flex-col antialiased">
      {/* Dekorasi latar: blobs warna lembut agar halaman tidak polos */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
        <div className="absolute -top-32 right-[10%] h-72 w-72 rounded-full bg-amber-200/40 blur-3xl"></div>
        <div className="absolute top-[40%] -left-24 h-80 w-80 rounded-full bg-indigo-200/40 blur-3xl"></div>
        <div className="absolute bottom-[-10%] right-[30%] h-72 w-72 rounded-full bg-rose-200/30 blur-3xl"></div>
      </div>

      <div className="relative z-10 flex flex-col flex-1 min-h-screen">
        <Navbar isSidebarCollapsed={isSidebarCollapsed} onToggleSidebar={handleToggleSidebar} />
        <NoticeBanner />
        <OfflineIndicator />
        <div className="flex-1 flex overflow-hidden">
          <Sidebar isCollapsed={isSidebarCollapsed} onToggle={handleToggleSidebar} />
          <main className="flex-1 overflow-y-auto pb-24 lg:pb-8">
            <div className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8 animate-fade-up">
              <Outlet />
            </div>
          </main>
        </div>
        <BottomNav />
      </div>
    </div>
  );
};
