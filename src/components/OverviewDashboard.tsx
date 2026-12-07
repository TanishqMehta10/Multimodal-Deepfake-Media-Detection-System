import React from 'react';
import { MediaCategory } from '../types';
import { GlassCard } from './GlassCard';
import { useTheme } from '../context/ThemeContext';
import {
  Scan,
  Video,
  Mic,
  Link2,
  ArrowRight,
  BookOpen,
  Layers,
  Camera,
  Radio,
  ShieldCheck,
  Sparkles,
  Play,
  Check
} from 'lucide-react';

interface OverviewDashboardProps {
  onNavigate: (tab: MediaCategory) => void;
  onOpenLiveCamera: () => void;
  onOpenLiveMic: () => void;
}

export const OverviewDashboard: React.FC<OverviewDashboardProps> = ({
  onNavigate,
  onOpenLiveCamera,
  onOpenLiveMic
}) => {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <div className="space-y-8">
      {/* Split 2-Column Hero Workstation Card */}
      <div
        className={`relative overflow-hidden rounded-3xl border p-6 sm:p-8 lg:p-10 transition-colors ${
          isDark
            ? 'bg-gradient-to-br from-[#101A3C] via-[#132052] to-[#1A1B54] border-[#2563EB]/35 shadow-[0_24px_60px_-20px_rgba(4,8,28,0.85)]'
            : 'bg-gradient-to-r from-[#FFFFFF] via-[#F4F8FF] to-[#DCE9FF] border-[#CBD8F5] shadow-[0_20px_50px_-20px_rgba(37,99,235,0.22)]'
        }`}
      >
        {/* Ambient right-side atmospheric wave */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -right-24 -top-24 w-[480px] h-[480px] rounded-full blur-3xl ${
            isDark
              ? 'bg-gradient-to-br from-[#2563EB]/35 via-[#7C3AED]/30 to-[#06B6D4]/20'
              : 'bg-gradient-to-br from-[#2563EB]/30 via-[#4F46E5]/20 to-[#06B6D4]/25'
          }`}
        />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left Copy Column */}
          <div className="lg:col-span-7 space-y-4">
            <div
              className={`inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full border text-xs font-semibold ${
                isDark
                  ? 'bg-[#091029]/80 border-[#2563EB]/45 text-[#67E8F9]'
                  : 'bg-white/90 border-[#CBD8F5] text-[#1D4ED8] shadow-xs'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#06B6D4]" />
              <span>Guard the Truth • Explainable Multimodal Forensics</span>
            </div>

            <h1
              className={`text-3xl sm:text-4xl lg:text-[2.65rem] font-extrabold tracking-tight leading-[1.14] ${
                isDark ? 'text-white' : 'text-[#101A3C]'
              }`}
            >
              Verify Photos, Videos, Voice & Social Links with{' '}
              <span
                className={`bg-clip-text text-transparent ${
                  isDark
                    ? 'bg-gradient-to-r from-[#38BDF8] via-[#60A5FA] to-[#A78BFA]'
                    : 'bg-gradient-to-r from-[#2563EB] via-[#4F46E5] to-[#7C3AED]'
                }`}
              >
                Clear Region-Level Proof
              </span>
            </h1>

            <p className={`text-sm sm:text-[15px] leading-relaxed max-w-2xl ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
              Combines Error Level Analysis (ELA), sensor noise-floor mapping, copy-move keypoint matching, STFT acoustics, and a Forensic RAG engine to pinpoint <strong>where</strong> media was edited or synthesized and explain it in plain human language.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                onClick={() => onNavigate('image')}
                className="px-5 py-2.5 rounded-full text-xs sm:text-sm font-bold bg-gradient-to-r from-[#2563EB] to-[#4F46E5] hover:from-[#1D4ED8] hover:to-[#4338CA] text-white shadow-[0_10px_24px_-6px_rgba(37,99,235,0.65)] transition-all flex items-center space-x-2 cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>Inspect Media</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                onClick={onOpenLiveCamera}
                className={`px-4 py-2.5 rounded-full text-xs sm:text-sm font-semibold border transition-colors flex items-center space-x-2 cursor-pointer ${
                  isDark
                    ? 'bg-[#091029]/75 hover:bg-[#192754] border-[#2E4286] text-slate-100'
                    : 'bg-white/95 hover:bg-white border-[#CBD8F5] text-[#101A3C] shadow-xs'
                }`}
              >
                <Camera className="w-4 h-4 text-[#2563EB] dark:text-[#60A5FA]" />
                <span>Live Camera</span>
              </button>
              <button
                onClick={onOpenLiveMic}
                className={`px-4 py-2.5 rounded-full text-xs sm:text-sm font-semibold border transition-colors flex items-center space-x-2 cursor-pointer ${
                  isDark
                    ? 'bg-[#091029]/75 hover:bg-[#192754] border-[#2E4286] text-slate-100'
                    : 'bg-white/95 hover:bg-white border-[#CBD8F5] text-[#101A3C] shadow-xs'
                }`}
              >
                <Radio className="w-4 h-4 text-[#0D9488] dark:text-[#5EEAD4]" />
                <span>Live Mic</span>
              </button>
            </div>
          </div>

          {/* Right Multimodal Holographic Artwork Stage */}
          <div className="lg:col-span-5 hidden md:flex items-center justify-center">
            <div className="relative w-full max-w-[390px] h-[250px] rounded-2xl overflow-hidden bg-gradient-to-br from-[#1D4ED8] via-[#2563EB] to-[#6D28D9] p-5 shadow-[0_20px_50px_-14px_rgba(37,99,235,0.6)] border border-white/25">
              {/* Glowing neon cyan-violet platform ring */}
              <div className="absolute -bottom-8 left-1/2 -translate-x-1/2 w-64 h-24 rounded-full bg-[#06B6D4]/45 blur-xl" />
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 w-56 h-7 rounded-full border-2 border-[#22D3EE]/80 bg-gradient-to-r from-[#06B6D4]/30 via-[#3B82F6]/30 to-[#7C3AED]/40 shadow-[0_0_28px_rgba(6,182,212,0.8)]" />

              {/* Card 1: Photo Frame */}
              <div className="absolute left-5 top-8 w-28 h-24 rounded-xl bg-white/15 backdrop-blur-md border border-white/35 p-2 shadow-xl -rotate-6">
                <div className="w-full h-full rounded-lg bg-gradient-to-b from-[#38BDF8]/50 via-[#2563EB]/40 to-[#101A3C]/70 relative overflow-hidden flex items-end justify-center">
                  <svg viewBox="0 0 100 50" className="w-full h-10 text-white/80 fill-current">
                    <path d="M0 50 L28 18 L52 38 L74 12 L100 50 Z" opacity="0.65" />
                  </svg>
                  <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 rounded-full bg-[#22D3EE]" />
                </div>
              </div>

              {/* Card 2: Video Frame */}
              <div className="absolute left-24 top-5 w-32 h-24 rounded-xl bg-[#101A3C]/55 backdrop-blur-md border border-white/40 shadow-2xl flex items-center justify-center">
                <div className="w-10 h-10 rounded-full bg-white/95 text-[#2563EB] flex items-center justify-center shadow-lg">
                  <Play className="w-4 h-4 ml-0.5 fill-current" />
                </div>
                <div className="absolute bottom-2 left-2.5 right-2.5 h-1 rounded-full bg-white/25 overflow-hidden">
                  <div className="w-2/3 h-full bg-[#22D3EE] rounded-full" />
                </div>
              </div>

              {/* Card 3: Audio Waveform Card */}
              <div className="absolute right-12 top-16 w-32 h-20 rounded-xl bg-white/15 backdrop-blur-md border border-white/35 p-2.5 shadow-xl rotate-3 flex items-center justify-center">
                <svg viewBox="0 0 120 44" className="w-full h-10">
                  {[12, 22, 34, 18, 40, 28, 36, 16, 30, 24, 38, 20, 14].map((h, i) => (
                    <rect
                      key={i}
                      x={4 + i * 9}
                      y={(44 - h) / 2}
                      width="4.5"
                      height={h}
                      rx="2"
                      fill={i % 2 === 0 ? '#67E8F9' : '#FFFFFF'}
                      opacity="0.92"
                    />
                  ))}
                </svg>
              </div>

              {/* Floating Verified Shield Badge */}
              <div className="absolute right-4 bottom-8 w-16 h-20 rounded-2xl bg-gradient-to-b from-[#38BDF8] to-[#2563EB] p-[2px] shadow-[0_10px_30px_rgba(6,182,212,0.65)]">
                <div className="w-full h-full rounded-[14px] bg-[#101A3C]/85 backdrop-blur-md flex flex-col items-center justify-center">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#22D3EE] to-[#0D9488] flex items-center justify-center text-white shadow">
                    <Check className="w-4 h-4 stroke-[3]" />
                  </div>
                  <span className="text-[9px] font-bold text-[#67E8F9] mt-1 tracking-wider uppercase">Verified</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 4 Modality Launchers */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h3 className={`text-xs font-extrabold uppercase tracking-wider flex items-center space-x-2 ${isDark ? 'text-slate-200' : 'text-[#101A3C]'}`}>
              <Layers className="w-4 h-4 text-[#2563EB] dark:text-[#06B6D4]" />
              <span>Forensic Inspection Modules</span>
            </h3>
            <p className={`text-xs mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              Choose a modality to launch deep learning, signal forensics, and proof capture
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <FeatureCard
            id="card-feat-image"
            title="Image Forensics"
            desc="ELA compression heatmap, noise-floor map, ORB clone detection, 2D FFT, and localized region explanations."
            icon={Scan}
            badge="Photo / Doc"
            accent="blue"
            watermark="image"
            onClick={() => onNavigate('image')}
            isDark={isDark}
          />
          <FeatureCard
            id="card-feat-video"
            title="Video Forensics"
            desc="Evenly sampled keyframes across the timeline, temporal noise drift, 3–5 proof snapshots, and flicker chart."
            icon={Video}
            badge="MP4 / WebM"
            accent="violet"
            watermark="video"
            onClick={() => onNavigate('video')}
            isDark={isDark}
          />
          <FeatureCard
            id="card-feat-audio"
            title="Voice & Audio"
            desc="STFT spectral band power vs reference, 85% roll-off cutoff, YIN pitch jitter, and acoustic waveform proof."
            icon={Mic}
            badge="WAV / MP3"
            accent="teal"
            watermark="audio"
            onClick={() => onNavigate('audio')}
            isDark={isDark}
          />
          <FeatureCard
            id="card-feat-link"
            title="Social Link Check"
            desc="SSRF-safe oEmbed & OpenGraph extraction plus real spatial forensics on fetched preview thumbnails."
            icon={Link2}
            badge="URL / Post"
            accent="orange"
            watermark="link"
            onClick={() => onNavigate('link')}
            isDark={isDark}
          />
        </div>
      </div>

      {/* Pipeline Stages */}
      <GlassCard>
        <div className="flex items-center space-x-3 mb-4">
          <div
            className={`p-2 rounded-xl border ${
              isDark ? 'bg-[#7C3AED]/20 border-[#7C3AED]/45 text-[#C4B5FD]' : 'bg-[#7C3AED]/10 border-[#7C3AED]/30 text-[#7C3AED]'
            }`}
          >
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <h3 className={`text-base font-bold ${isDark ? 'text-white' : 'text-[#101A3C]'}`}>How TruthLens Evaluates Authenticity</h3>
            <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>3-stage grounded verification pipeline</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className={`p-4 rounded-xl border space-y-1.5 ${isDark ? 'bg-[#091029]/90 border-[#06B6D4]/30' : 'bg-[#F0FAFF] border-[#BAE6FD]'}`}>
            <div className="font-bold text-[#0891B2] dark:text-[#22D3EE]">1. Multi-Signal Extraction</div>
            <p className={`leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
              Computes JPEG Error Level Analysis, SRM high-pass sensor noise residuals, ORB copy-move matching, 2D FFT spectral peaks, and EXIF metadata.
            </p>
          </div>
          <div className={`p-4 rounded-xl border space-y-1.5 ${isDark ? 'bg-[#091029]/90 border-[#7C3AED]/30' : 'bg-[#F7F4FF] border-[#DDD6FE]'}`}>
            <div className="font-bold text-[#7C3AED] dark:text-[#C4B5FD]">2. Forensic RAG Retrieval</div>
            <p className={`leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
              Matches triggered signal anomalies against our curated forensic knowledge base using TF-IDF + signal-tag scoring to retrieve exact tampering explanations.
            </p>
          </div>
          <div className={`p-4 rounded-xl border space-y-1.5 ${isDark ? 'bg-[#091029]/90 border-[#2563EB]/30' : 'bg-[#EFF5FF] border-[#BFDBFE]'}`}>
            <div className="font-bold text-[#2563EB] dark:text-[#60A5FA]">3. Evidence & Plain Proof</div>
            <p className={`leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
              Preserves analyzed images, 3–5 video snapshots, source URLs, and acoustic waveform envelopes directly inside Archive history and PDF/JSON reports.
            </p>
          </div>
        </div>
      </GlassCard>
    </div>
  );
};

type FeatureAccent = 'blue' | 'violet' | 'teal' | 'orange';

const ACCENT_MAP: Record<
  FeatureAccent,
  {
    darkIcon: string;
    lightIcon: string;
    button: string;
    lightBg: string;
    darkBg: string;
    lightBadge: string;
    watermarkColor: string;
  }
> = {
  blue: {
    darkIcon: 'bg-[#2563EB]/25 border-[#3B82F6]/45 text-[#60A5FA]',
    lightIcon: 'bg-[#2563EB]/12 border-[#2563EB]/25 text-[#2563EB]',
    button: 'bg-gradient-to-r from-[#2563EB] to-[#3B82F6] hover:from-[#1D4ED8] hover:to-[#2563EB] shadow-[0_8px_20px_-6px_rgba(37,99,235,0.6)]',
    lightBg: 'bg-gradient-to-br from-white via-[#F9FBFF] to-[#E6F0FF]',
    darkBg: 'bg-gradient-to-br from-[#101A3C] via-[#101A3C] to-[#13295E]',
    lightBadge: 'bg-[#EFF5FF] text-[#1D4ED8] border-[#BFDBFE]',
    watermarkColor: 'text-[#2563EB]'
  },
  violet: {
    darkIcon: 'bg-[#7C3AED]/25 border-[#8B5CF6]/45 text-[#C4B5FD]',
    lightIcon: 'bg-[#7C3AED]/12 border-[#7C3AED]/25 text-[#7C3AED]',
    button: 'bg-gradient-to-r from-[#7C3AED] to-[#6366F1] hover:from-[#6D28D9] hover:to-[#4F46E5] shadow-[0_8px_20px_-6px_rgba(124,58,237,0.6)]',
    lightBg: 'bg-gradient-to-br from-white via-[#FCFaff] to-[#EFE8FF]',
    darkBg: 'bg-gradient-to-br from-[#101A3C] via-[#101A3C] to-[#281959]',
    lightBadge: 'bg-[#F5F0FF] text-[#6D28D9] border-[#DDD6FE]',
    watermarkColor: 'text-[#7C3AED]'
  },
  teal: {
    darkIcon: 'bg-[#0D9488]/25 border-[#14B8A6]/45 text-[#5EEAD4]',
    lightIcon: 'bg-[#0D9488]/12 border-[#0D9488]/25 text-[#0D9488]',
    button: 'bg-gradient-to-r from-[#0D9488] to-[#14B8A6] hover:from-[#0F766E] hover:to-[#0D9488] shadow-[0_8px_20px_-6px_rgba(13,148,136,0.6)]',
    lightBg: 'bg-gradient-to-br from-white via-[#F8FFFE] to-[#E0FBF6]',
    darkBg: 'bg-gradient-to-br from-[#101A3C] via-[#101A3C] to-[#0D3342]',
    lightBadge: 'bg-[#EBFFFA] text-[#0F766E] border-[#99F6E4]',
    watermarkColor: 'text-[#0D9488]'
  },
  orange: {
    darkIcon: 'bg-[#F97316]/25 border-[#FB923C]/45 text-[#FDBA74]',
    lightIcon: 'bg-[#F97316]/12 border-[#F97316]/25 text-[#EA580C]',
    button: 'bg-gradient-to-r from-[#F97316] to-[#FB923C] hover:from-[#EA580C] hover:to-[#F97316] shadow-[0_8px_20px_-6px_rgba(249,115,22,0.6)]',
    lightBg: 'bg-gradient-to-br from-white via-[#FFFAF5] to-[#FFEDD5]',
    darkBg: 'bg-gradient-to-br from-[#101A3C] via-[#101A3C] to-[#3B2118]',
    lightBadge: 'bg-[#FFF5EC] text-[#C2410C] border-[#FED7AA]',
    watermarkColor: 'text-[#F97316]'
  }
};

const CardWatermark: React.FC<{ kind: 'image' | 'video' | 'audio' | 'link'; colorClass: string }> = ({
  kind,
  colorClass
}) => {
  if (kind === 'image') {
    return (
      <svg viewBox="0 0 120 72" className={`w-28 h-20 opacity-20 ${colorClass} fill-current`}>
        <path d="M0 72 L32 28 L58 52 L84 18 L120 72 Z" />
      </svg>
    );
  }
  if (kind === 'video') {
    return (
      <svg viewBox="0 0 80 80" className={`w-20 h-20 opacity-15 ${colorClass}`} fill="none" stroke="currentColor" strokeWidth="4">
        <circle cx="44" cy="44" r="28" />
        <circle cx="44" cy="44" r="8" />
        <circle cx="44" cy="24" r="4" fill="currentColor" />
        <circle cx="44" cy="64" r="4" fill="currentColor" />
        <circle cx="24" cy="44" r="4" fill="currentColor" />
        <circle cx="64" cy="44" r="4" fill="currentColor" />
      </svg>
    );
  }
  if (kind === 'audio') {
    return (
      <svg viewBox="0 0 96 56" className={`w-24 h-16 opacity-20 ${colorClass} fill-current`}>
        {[12, 24, 38, 18, 46, 30, 42, 20, 32, 16].map((h, i) => (
          <rect key={i} x={i * 9} y={56 - h} width="5" height={h} rx="2.5" />
        ))}
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 80 80" className={`w-20 h-20 opacity-15 ${colorClass}`} fill="none" stroke="currentColor" strokeWidth="2.5">
      <circle cx="46" cy="46" r="26" />
      <ellipse cx="46" cy="46" rx="12" ry="26" />
      <line x1="20" y1="46" x2="72" y2="46" />
      <line x1="24" y1="34" x2="68" y2="34" />
      <line x1="24" y1="58" x2="68" y2="58" />
    </svg>
  );
};

const FeatureCard: React.FC<{
  id: string;
  title: string;
  desc: string;
  icon: any;
  badge: string;
  accent: FeatureAccent;
  watermark: 'image' | 'video' | 'audio' | 'link';
  onClick: () => void;
  isDark: boolean;
}> = ({ id, title, desc, icon: Icon, badge, accent, watermark, onClick, isDark }) => {
  const st = ACCENT_MAP[accent];
  return (
    <GlassCard
      id={id}
      glowColor={accent}
      onClick={onClick}
      className={`group overflow-hidden flex flex-col justify-between cursor-pointer ${
        isDark ? st.darkBg : st.lightBg
      }`}
    >
      <div className="pointer-events-none absolute -bottom-1 -right-1">
        <CardWatermark kind={watermark} colorClass={st.watermarkColor} />
      </div>

      <div className="relative z-10">
        <div className="flex items-center justify-between mb-4">
          <div className={`p-2.5 rounded-xl border ${isDark ? st.darkIcon : st.lightIcon}`}>
            <Icon className="w-5 h-5" />
          </div>
          <span
            className={`text-[10px] font-bold px-2.5 py-1 rounded-full border ${
              isDark ? 'bg-[#091029]/90 text-slate-200 border-[#24356B]' : st.lightBadge
            }`}
          >
            {badge}
          </span>
        </div>
        <h3 className={`text-base font-extrabold ${isDark ? 'text-white' : 'text-[#101A3C]'}`}>{title}</h3>
        <p className={`text-xs mt-1.5 leading-relaxed ${isDark ? 'text-slate-300/85' : 'text-slate-600'}`}>{desc}</p>
      </div>

      <div className="relative z-10 mt-5 pt-2">
        <span
          className={`inline-flex items-center space-x-2 px-4 py-2 rounded-full text-xs font-bold text-white transition-all ${st.button}`}
        >
          <span>Start Analysis</span>
          <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
        </span>
      </div>
    </GlassCard>
  );
};
