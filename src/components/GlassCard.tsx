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
  glowColor = 'cyan',
  onClick,
  id
}) => {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const glowMapDark = {
    cyan: 'hover:shadow-[0_0_25px_rgba(6,182,212,0.25)] hover:border-cyan-400/40',
    purple: 'hover:shadow-[0_0_25px_rgba(168,85,247,0.25)] hover:border-purple-400/40',
    emerald: 'hover:shadow-[0_0_25px_rgba(16,185,129,0.25)] hover:border-emerald-400/40',
    amber: 'hover:shadow-[0_0_25px_rgba(245,158,11,0.25)] hover:border-amber-400/40',
    rose: 'hover:shadow-[0_0_25px_rgba(244,63,94,0.25)] hover:border-rose-400/40',
    none: ''
  };

  const glowMapLight = {
    cyan: 'hover:shadow-[0_10px_25px_rgba(6,182,212,0.2)] hover:border-cyan-500/50',
    purple: 'hover:shadow-[0_10px_25px_rgba(168,85,247,0.2)] hover:border-purple-500/50',
    emerald: 'hover:shadow-[0_10px_25px_rgba(16,185,129,0.2)] hover:border-emerald-500/50',
    amber: 'hover:shadow-[0_10px_25px_rgba(245,158,11,0.2)] hover:border-amber-500/50',
    rose: 'hover:shadow-[0_10px_25px_rgba(244,63,94,0.2)] hover:border-rose-500/50',
    none: ''
  };

  return (
    <div
      id={id}
      onClick={onClick}
      className={`relative backdrop-blur-2xl transition-all duration-300 rounded-2xl p-6 ${
        isDark
          ? `bg-slate-900/60 border border-white/10 text-slate-100 shadow-[0_8px_32px_0_rgba(0,0,0,0.37)] ${glowMapDark[glowColor]}`
          : `bg-white/80 border border-slate-200/80 text-slate-900 shadow-[0_8px_30px_rgb(0,0,0,0.06)] ${glowMapLight[glowColor]}`
      } ${onClick ? 'cursor-pointer' : ''} ${className}`}
    >
      {/* Glossy top highlight reflection */}
      <div
        className={`absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent ${
          isDark ? 'via-white/20' : 'via-slate-300/60'
        } to-transparent rounded-t-2xl pointer-events-none`}
      />
      {children}
    </div>
  );
};
