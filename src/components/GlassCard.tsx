import React from 'react';
import { useTheme } from '../context/ThemeContext';

interface GlassCardProps {
  children: React.ReactNode;
  className?: string;
  glowColor?: 'blue' | 'violet' | 'cyan' | 'teal' | 'orange' | 'purple' | 'emerald' | 'amber' | 'rose' | 'none';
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
    blue: 'hover:border-[#2563EB]/60 hover:shadow-[0_14px_38px_-14px_rgba(37,99,235,0.45)]',
    violet: 'hover:border-[#7C3AED]/60 hover:shadow-[0_14px_38px_-14px_rgba(124,58,237,0.45)]',
    cyan: 'hover:border-[#06B6D4]/60 hover:shadow-[0_14px_38px_-14px_rgba(6,182,212,0.4)]',
    teal: 'hover:border-[#0D9488]/60 hover:shadow-[0_14px_38px_-14px_rgba(13,148,136,0.45)]',
    orange: 'hover:border-[#F97316]/60 hover:shadow-[0_14px_38px_-14px_rgba(249,115,22,0.45)]',
    purple: 'hover:border-[#7C3AED]/60',
    emerald: 'hover:border-[#0D9488]/60',
    amber: 'hover:border-[#F97316]/60',
    rose: 'hover:border-rose-400/50',
    none: ''
  };

  const borderHoverLight: Record<string, string> = {
    blue: 'hover:border-[#2563EB] hover:shadow-[0_12px_30px_-14px_rgba(37,99,235,0.28)]',
    violet: 'hover:border-[#7C3AED] hover:shadow-[0_12px_30px_-14px_rgba(124,58,237,0.28)]',
    cyan: 'hover:border-[#06B6D4] hover:shadow-[0_12px_30px_-14px_rgba(6,182,212,0.28)]',
    teal: 'hover:border-[#0D9488] hover:shadow-[0_12px_30px_-14px_rgba(13,148,136,0.28)]',
    orange: 'hover:border-[#F97316] hover:shadow-[0_12px_30px_-14px_rgba(249,115,22,0.28)]',
    purple: 'hover:border-[#7C3AED]',
    emerald: 'hover:border-[#0D9488]',
    amber: 'hover:border-[#F97316]',
    rose: 'hover:border-rose-400',
    none: ''
  };

  return (
    <div
      id={id}
      onClick={onClick}
      className={`relative backdrop-blur-xl transition-all duration-200 rounded-2xl p-6 ${
        isDark
          ? `bg-[#101A3C]/82 border border-[#223266] text-slate-100 shadow-[0_14px_40px_-16px_rgba(4,8,24,0.85)] ${borderHoverDark[glowColor]}`
          : `bg-white/95 border border-[#DCE5F5] text-[#101A3C] shadow-[0_10px_28px_-14px_rgba(16,26,60,0.12)] ${borderHoverLight[glowColor]}`
      } ${onClick ? 'cursor-pointer' : ''} ${className}`}
    >
      {children}
    </div>
  );
};
