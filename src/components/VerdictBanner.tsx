import React from 'react';
import { Verdict } from '../types';
import { AlertTriangle, CheckCircle2, HelpCircle, ShieldAlert } from 'lucide-react';

interface VerdictBannerProps {
  verdict: Verdict;
  probability: number;
  confidence?: number;
  eyebrow: string;
  headline: string;
  subtitle: string;
  scoreLabel?: string;
  isDark: boolean;
}

export const VerdictBanner: React.FC<VerdictBannerProps> = ({
  verdict,
  probability,
  confidence,
  eyebrow,
  headline,
  subtitle,
  scoreLabel = 'Manipulation Risk',
  isDark
}) => {
  const styleMap: Record<Verdict, { box: string; iconWrap: string; icon: React.ReactNode }> = {
    DEEPFAKE: {
      box: isDark ? 'bg-rose-500/10 border-rose-500/35 text-rose-200' : 'bg-rose-50 border-rose-300 text-rose-900',
      iconWrap: 'bg-rose-500/20 text-rose-500',
      icon: <ShieldAlert className="w-7 h-7" />
    },
    SUSPICIOUS: {
      box: isDark ? 'bg-amber-500/10 border-amber-500/35 text-amber-200' : 'bg-amber-50 border-amber-300 text-amber-900',
      iconWrap: 'bg-amber-500/20 text-amber-500',
      icon: <AlertTriangle className="w-7 h-7" />
    },
    UNCERTAIN: {
      box: isDark ? 'bg-slate-500/10 border-slate-500/35 text-slate-200' : 'bg-slate-100 border-slate-300 text-slate-900',
      iconWrap: 'bg-slate-500/20 text-slate-400',
      icon: <HelpCircle className="w-7 h-7" />
    },
    AUTHENTIC: {
      box: isDark ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-200' : 'bg-emerald-50 border-emerald-300 text-emerald-900',
      iconWrap: 'bg-emerald-500/20 text-emerald-500',
      icon: <CheckCircle2 className="w-7 h-7" />
    }
  };

  const st = styleMap[verdict] || styleMap.UNCERTAIN;

  return (
    <div className={`p-5 rounded-xl border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6 ${st.box}`}>
      <div className="flex items-start sm:items-center space-x-3.5">
        <div className={`p-3 rounded-xl shrink-0 ${st.iconWrap}`}>{st.icon}</div>
        <div>
          <div className={`text-[11px] uppercase font-bold tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
            {eyebrow}
          </div>
          <div className="text-xl sm:text-2xl font-extrabold tracking-tight">{headline}</div>
          <p className="text-xs opacity-90 mt-0.5 leading-relaxed">{subtitle}</p>
        </div>
      </div>

      <div className={`text-left sm:text-right shrink-0 border-t sm:border-t-0 pt-3 sm:pt-0 w-full sm:w-auto ${isDark ? 'border-white/10' : 'border-black/10'}`}>
        <div className={`text-3xl font-black tabular-nums ${isDark ? 'text-white' : 'text-slate-900'}`}>{probability}%</div>
        <div className={`text-[10px] uppercase font-bold ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>{scoreLabel}</div>
        {confidence !== undefined && (
          <div className={`text-[10px] mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            Confidence: {confidence}%
          </div>
        )}
      </div>
    </div>
  );
};
