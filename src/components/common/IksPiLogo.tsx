import React, { useState, useEffect } from 'react';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showSubtitle?: boolean;
  customLogoUrl?: string;
  /** Varianta teks: 'dark' untuk latar terang (default), 'light' untuk latar gradien gelap */
  tone?: 'dark' | 'light';
}

export const IksPiLogo: React.FC<LogoProps> = ({
  size = 'md',
  showSubtitle = true,
  customLogoUrl,
  tone = 'dark',
}) => {
  const [logoSrc, setLogoSrc] = useState<string | null>(customLogoUrl || null);
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    if (customLogoUrl) {
      setLogoSrc(customLogoUrl);
      setImageError(false);
      return;
    }

    const loadSettingsLogo = () => {
      try {
        const raw = localStorage.getItem('ikspi_kediri_tabungan_settings');
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && parsed.logoUrl) {
            setLogoSrc(parsed.logoUrl);
            setImageError(false);
            return;
          }
        }
        setLogoSrc(null);
      } catch {
        setLogoSrc(null);
      }
    };

    loadSettingsLogo();

    // Listen for custom settings update event
    const handleUpdate = () => loadSettingsLogo();
    window.addEventListener('ikspi_settings_updated', handleUpdate);
    return () => {
      window.removeEventListener('ikspi_settings_updated', handleUpdate);
    };
  }, [customLogoUrl]);

  const sizeMap = {
    sm: 'w-9 h-9 text-[11px]',
    md: 'w-11 h-11 text-sm',
    lg: 'w-16 h-16 text-lg',
    xl: 'w-24 h-24 text-2xl',
  };

  const currentSizeClass = sizeMap[size];
  const isLight = tone === 'light';

  return (
    <div className="flex items-center gap-3">
      {/* Insignia / Crest — emas penuh, monogram gelap */}
      <div
        className={`relative flex items-center justify-center rounded-xl bg-gradient-to-br from-amber-300 via-amber-400 to-orange-500 shadow-md shadow-amber-500/30 p-0.5 shrink-0 ${currentSizeClass}`}
      >
        {logoSrc && !imageError ? (
          <div className="w-full h-full bg-white rounded-[10px] flex items-center justify-center overflow-hidden">
            <img
              src={logoSrc}
              alt="Logo Tabungan IKS PI"
              className="w-full h-full object-contain p-0.5 rounded-[9px]"
              onError={() => setImageError(true)}
            />
          </div>
        ) : (
          <span className="font-serif font-black text-slate-950 tracking-tighter drop-shadow-sm select-none">
            IKS
          </span>
        )}
      </div>

      {/* Typography */}
      <div>
        <div className="flex items-center gap-1.5">
          <h1
            className={`font-extrabold tracking-tight leading-tight text-sm md:text-base ${
              isLight ? 'text-white' : 'text-slate-900'
            }`}
          >
            TABUNGAN ATLIT{' '}
            <span className={isLight ? 'text-amber-300' : 'text-amber-600'}>IKS PI</span>
          </h1>
        </div>
        {showSubtitle && (
          <p
            className={`text-[10px] md:text-xs font-medium tracking-wider uppercase font-mono ${
              isLight ? 'text-white/80' : 'text-slate-500'
            }`}
          >
            KERA SAKTI • CABANG KOTA KEDIRI
          </p>
        )}
      </div>
    </div>
  );
};
