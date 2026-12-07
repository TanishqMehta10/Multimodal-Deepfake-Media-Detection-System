import React from 'react';
import { HealthStatus, MediaCategory } from '../types';
import { GlassCard } from './GlassCard';
import { useTheme } from '../context/ThemeContext';
import {
  Scan,
  Video,
  Mic,
  Link2,
  ArrowRight,
  Terminal,
  BookOpen,
  Layers,
  Camera,
  Radio,
  ShieldCheck
} from 'lucide-react';

interface OverviewDashboardProps {
  onNavigate: (tab: MediaCategory) => void;
  onOpenFastApiModal: () => void;
  onOpenLiveCamera: () => void;
  onOpenLiveMic: () => void;
  health: HealthStatus | null;
}

export const OverviewDashboard: React.FC<OverviewDashboardProps> = ({
  onNavigate,
  onOpenFastApiModal,
  onOpenLiveCamera,
  onOpenLiveMic,
  health
}) => {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <div className="space-y-8">
      {/* Workstation Hero */}
      <GlassCard className="p-7 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-2xl space-y-3">
            <div
              className={`inline-flex items-center space-x-2 px-3 py-1 rounded-full border text-xs font-semibold ${
                isDark ? 'bg-sky-500/10 border-sky-500/30 text-sky-300' : 'bg-sky-50 border-sky-200 text-sky-800'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Signal Forensics + Retrieval-Augmented Explainability</span>
            </div>

            <h1 className={`text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>
              Verify Photos, Videos, Voice & Social Links with Clear Region-Level Proof
            </h1>

            <p className={`text-sm sm:text-base leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
              Combines Error Level Analysis (ELA), sensor noise-floor mapping, copy-move keypoint matching, STFT acoustics, and a Forensic RAG engine to pinpoint <strong>where</strong> media was edited or synthesized and explain it in plain human language.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                onClick={() => onNavigate('image')}
                className="px-4 py-2.5 rounded-xl text-xs font-bold bg-sky-600 hover:bg-sky-500 text-white transition-colors flex items-center space-x-2 cursor-pointer"
              >
                <Scan className="w-4 h-4" />
                <span>Inspect Photo</span>
              </button>
              <button
                onClick={onOpenLiveCamera}
                className={`px-4 py-2.5 rounded-xl text-xs font-semibold border transition-colors flex items-center space-x-2 cursor-pointer ${
                  isDark ? 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-200' : 'bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-800'
                }`}
              >
                <Camera className="w-4 h-4" />
                <span>Live Camera</span>
              </button>
              <button
                onClick={onOpenLiveMic}
                className={`px-4 py-2.5 rounded-xl text-xs font-semibold border transition-colors flex items-center space-x-2 cursor-pointer ${
                  isDark ? 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-200' : 'bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-800'
                }`}
              >
                <Radio className="w-4 h-4" />
                <span>Live Mic</span>
              </button>
              <button
                onClick={onOpenFastApiModal}
                className={`px-4 py-2.5 rounded-xl text-xs font-semibold border transition-colors flex items-center space-x-2 cursor-pointer ${
                  isDark ? 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-300' : 'bg-white hover:bg-slate-50 border-slate-300 text-slate-700'
                }`}
              >
                <Terminal className="w-4 h-4" />
                <span>API Reference</span>
              </button>
            </div>
          </div>

          {/* Live Engine Telemetry Summary */}
          <div className={`p-4 rounded-xl border min-w-[240px] space-y-2.5 text-xs ${isDark ? 'bg-slate-950/70 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
            <div className="font-bold uppercase tracking-wider text-[11px] text-slate-500">Engine Readiness</div>
            <div className="flex justify-between">
              <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>API Status</span>
              <span className={`font-bold ${health?.status === 'online' ? 'text-emerald-500' : 'text-rose-500'}`}>
                {health?.status === 'online' ? 'Online' : 'Offline'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>PyTorch DL Models</span>
              <span className="font-bold">
                {health?.dlStatus?.dlEnabled ? `Active (${health.dlStatus.device.toUpperCase()})` : 'Disabled'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Forensic RAG KB</span>
              <span className="font-bold">{health?.ragKbCount ?? 20} Patterns</span>
            </div>
            <div className="flex justify-between">
              <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Vision LLM</span>
              <span className="font-bold">{health?.geminiConfigured ? 'Gemini Connected' : 'Local DL + RAG'}</span>
            </div>
            <div className="flex justify-between">
              <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Max Upload</span>
              <span className="font-bold">{health?.maxUploadMb ?? 50} MB</span>
            </div>
          </div>
        </div>
      </GlassCard>

      {/* 4 Modality Launchers */}
      <div>
        <h3 className={`text-xs font-bold uppercase tracking-wider mb-4 flex items-center space-x-2 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
          <Layers className="w-4 h-4 text-sky-500" />
          <span>Forensic Inspection Modules</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <FeatureCard
            id="card-feat-image"
            title="Image Forensics"
            desc="ELA compression heatmap, noise-floor map, ORB clone detection, 2D FFT, and localized region explanations."
            icon={Scan}
            badge="Photo / Doc"
            onClick={() => onNavigate('image')}
            isDark={isDark}
          />
          <FeatureCard
            id="card-feat-video"
            title="Video Forensics"
            desc="Evenly sampled keyframes across the timeline, temporal noise drift, flagged frame ELA, and flicker chart."
            icon={Video}
            badge="MP4 / WebM"
            onClick={() => onNavigate('video')}
            isDark={isDark}
          />
          <FeatureCard
            id="card-feat-audio"
            title="Voice & Audio"
            desc="STFT spectral band power vs reference, 85% roll-off cutoff, YIN pitch jitter, and silence-gate ratio."
            icon={Mic}
            badge="WAV / MP3"
            onClick={() => onNavigate('audio')}
            isDark={isDark}
          />
          <FeatureCard
            id="card-feat-link"
            title="Social Link Check"
            desc="SSRF-safe oEmbed & OpenGraph extraction plus real spatial forensics on fetched preview thumbnails."
            icon={Link2}
            badge="URL / Reel"
            onClick={() => onNavigate('link')}
            isDark={isDark}
          />
        </div>
      </div>

      {/* Pipeline Stages */}
      <GlassCard>
        <div className="flex items-center space-x-3 mb-4">
          <div className={`p-2 rounded-xl border ${isDark ? 'bg-indigo-500/10 border-indigo-500/30 text-indigo-400' : 'bg-indigo-50 border-indigo-200 text-indigo-600'}`}>
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <h3 className={`text-base font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>How TruthLens Evaluates Authenticity</h3>
            <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>3-stage grounded verification pipeline</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className={`p-4 rounded-xl border space-y-1.5 ${isDark ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
            <div className="font-bold text-sky-500">1. Multi-Signal Extraction</div>
            <p className={`leading-relaxed ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
              Computes JPEG Error Level Analysis, SRM high-pass sensor noise residuals, ORB copy-move matching, 2D FFT spectral peaks, and EXIF metadata.
            </p>
          </div>
          <div className={`p-4 rounded-xl border space-y-1.5 ${isDark ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
            <div className="font-bold text-indigo-500">2. Forensic RAG Retrieval</div>
            <p className={`leading-relaxed ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
              Matches triggered signal anomalies against our curated forensic knowledge base using TF-IDF + signal-tag scoring to retrieve exact tampering explanations.
            </p>
          </div>
          <div className={`p-4 rounded-xl border space-y-1.5 ${isDark ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
            <div className="font-bold text-emerald-500">3. Plain-Language Localization</div>
            <p className={`leading-relaxed ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
              Combines visual inspection (Gemini Vision when configured) with localized grid coordinates to explain what is wrong, where it is, and how to verify it.
            </p>
          </div>
        </div>
      </GlassCard>
    </div>
  );
};

const FeatureCard: React.FC<{
  id: string;
  title: string;
  desc: string;
  icon: any;
  badge: string;
  onClick: () => void;
  isDark: boolean;
}> = ({ id, title, desc, icon: Icon, badge, onClick, isDark }) => (
  <GlassCard id={id} glowColor="cyan" onClick={onClick} className="group flex flex-col justify-between cursor-pointer">
    <div>
      <div className="flex items-center justify-between mb-3">
        <div className={`p-2.5 rounded-xl border ${isDark ? 'bg-sky-500/10 border-sky-500/30 text-sky-400' : 'bg-sky-50 border-sky-200 text-sky-600'}`}>
          <Icon className="w-5 h-5" />
        </div>
        <span className={`text-[10px] font-semibold px-2 py-0.5 rounded border ${isDark ? 'bg-slate-800 text-slate-300 border-slate-700' : 'bg-slate-100 text-slate-600 border-slate-200'}`}>
          {badge}
        </span>
      </div>
      <h3 className={`text-base font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{title}</h3>
      <p className={`text-xs mt-1.5 leading-relaxed ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>{desc}</p>
    </div>

    <div className={`mt-5 pt-3 border-t flex items-center justify-between text-xs font-bold text-sky-500 ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
      <span>Open Tool</span>
      <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
    </div>
  </GlassCard>
);
