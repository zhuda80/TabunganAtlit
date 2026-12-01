import React from 'react';
import { TrendingUp, TrendingDown, LucideIcon } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  /** Varian warna: setiap varian adalah ubin gradien fullcolor dengan teks gelap (kontras tinggi). */
  variant?: 'gold' | 'blue' | 'emerald' | 'rose' | 'violet' | 'default';
  trend?: {
    value: string;
    isPositive?: boolean;
  };
  onClick?: () => void;
}

const variantStyles = {
  gold: {
    card: 'border-amber-300/70 bg-gradient-to-br from-amber-300 via-amber-400 to-orange-400',
    iconBox: 'bg-white/70 text-amber-900',
    valColor: 'text-slate-950',
  },
  emerald: {
    card: 'border-emerald-300/70 bg-gradient-to-br from-emerald-300 via-emerald-400 to-teal-400',
    iconBox: 'bg-white/70 text-emerald-900',
    valColor: 'text-slate-950',
  },
  rose: {
    card: 'border-rose-300/70 bg-gradient-to-br from-rose-300 via-rose-400 to-pink-400',
    iconBox: 'bg-white/70 text-rose-900',
    valColor: 'text-slate-950',
  },
  blue: {
    card: 'border-sky-300/70 bg-gradient-to-br from-sky-300 via-sky-400 to-cyan-400',
    iconBox: 'bg-white/70 text-sky-900',
    valColor: 'text-slate-950',
  },
  violet: {
    card: 'border-violet-300/70 bg-gradient-to-br from-violet-300 via-violet-400 to-indigo-400',
    iconBox: 'bg-white/70 text-violet-900',
    valColor: 'text-slate-950',
  },
  default: {
    card: 'border-slate-200 bg-white',
    iconBox: 'bg-slate-100 text-slate-700',
    valColor: 'text-slate-900',
  },
};

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  subtitle,
  icon: Icon,
  variant = 'default',
  trend,
  onClick,
}) => {
  const style = variantStyles[variant];
  const isDefault = variant === 'default';

  return (
    <div
      onClick={onClick}
      className={`relative overflow-hidden rounded-2xl p-5 border shadow-card transition-all duration-200 ${style.card} ${
        onClick ? 'cursor-pointer hover:-translate-y-0.5 hover:shadow-card-hover' : ''
      }`}
    >
      {/* Kilau lembut di pojok kanan atas */}
      {!isDefault && (
        <div
          className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-white/30 blur-2xl"
          aria-hidden="true"
        ></div>
      )}

      <div className="relative flex items-start justify-between gap-4">
        <div className="min-w-0 space-y-1">
          <p
            className={`text-[11px] font-bold uppercase tracking-wider ${
              isDefault ? 'text-slate-500' : 'text-slate-950/70'
            }`}
          >
            {title}
          </p>
          <h3 className={`text-2xl md:text-3xl font-extrabold tracking-tight tabular-nums truncate ${style.valColor}`}>
            {value}
          </h3>
          {subtitle && (
            <p className={`text-xs ${isDefault ? 'text-slate-500' : 'text-slate-950/70'}`}>{subtitle}</p>
          )}
        </div>

        <div className={`p-3 rounded-2xl shrink-0 shadow-sm ${style.iconBox}`}>
          <Icon className="w-6 h-6" />
        </div>
      </div>

      {trend && (
        <div
          className={`relative mt-3 pt-3 flex items-center justify-between text-xs ${
            isDefault ? 'border-t border-slate-100' : 'border-t border-slate-950/10'
          }`}
        >
          <span
            className={`inline-flex items-center gap-1 font-bold ${
              isDefault ? (trend.isPositive ? 'text-emerald-600' : 'text-rose-600') : 'text-slate-950/90'
            }`}
          >
            {trend.isPositive ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
            {trend.value}
          </span>
          <span className={isDefault ? 'text-slate-400' : 'text-slate-950/60'}>vs periode lalu</span>
        </div>
      )}
    </div>
  );
};
