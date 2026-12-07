import React from 'react';
import { useTheme } from '../context/ThemeContext';

interface GlassCardProps {
  children: React.ReactNode;
  className?: string;
  glowColor?: 'cyan' | 'purple' | 'emerald' | 'amber' | 'rose' | 'none';
  onClick?: () => void;
  id?: string;
}

export const GlassCard: React.FC<GlassCardProps> = ({
  children,
  className = '',
  glowColor = 'none',
  onClick,
  id
}) => {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const borderHoverDark: Record<string, string> = {
    cyan: 'hover:border-sky-400/40',
    purple: 'hover:border-indigo-400/40',
    emerald: 'hover:border-emerald-400/40',
    amber: 'hover:border-amber-400/40',
    rose: 'hover:border-rose-400/40',
    none: ''
  };

  const borderHoverLight: Record<string, string> = {
    cyan: 'hover:border-sky-400',
    purple: 'hover:border-indigo-400',
    emerald: 'hover:border-emerald-400',
    amber: 'hover:border-amber-400',
    rose: 'hover:border-rose-400',
    none: ''
  };

  return (
    <div
      id={id}
      onClick={onClick}
      className={`relative backdrop-blur-xl transition-colors duration-200 rounded-2xl p-6 ${
        isDark
          ? `bg-slate-900/75 border border-slate-800 text-slate-100 shadow-lg ${borderHoverDark[glowColor]}`
          : `bg-white/95 border border-slate-200 text-slate-900 shadow-sm ${borderHoverLight[glowColor]}`
      } ${onClick ? 'cursor-pointer' : ''} ${className}`}
    >
      {children}
    </div>
  );
};
