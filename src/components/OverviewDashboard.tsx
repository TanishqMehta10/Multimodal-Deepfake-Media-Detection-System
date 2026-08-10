import React from 'react';
import { MediaCategory } from '../types';
import { GlassCard } from './GlassCard';
import { useTheme } from '../context/ThemeContext';
import {
  Scan,
  Video,
  Mic,
  Link2,
  Sparkles,
  ArrowRight,
  Terminal,
  Cpu,
  Layers,
  Radio,
  Camera
} from 'lucide-react';

interface OverviewDashboardProps {
  onNavigate: (tab: MediaCategory) => void;
  onOpenFastApiModal: () => void;
  onOpenLiveCamera: () => void;
  onOpenLiveMic: () => void;
}

export const OverviewDashboard: React.FC<OverviewDashboardProps> = ({
  onNavigate,
  onOpenFastApiModal,
  onOpenLiveCamera,
  onOpenLiveMic
}) => {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <div className="space-y-8">
      {/* Hero Welcome Banner with Glass Max Morphism theme */}
      <GlassCard glowColor="cyan" className="relative overflow-hidden p-8 border-cyan-500/30">
        {/* Background glowing particles/radial effect */}
        <div className="absolute -right-20 -top-20 w-80 h-80 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -left-20 -bottom-20 w-80 h-80 bg-purple-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-2xl space-y-3">
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-400/30 text-cyan-600 dark:text-cyan-300 text-xs font-bold">
              <Sparkles className="w-3.5 h-3.5 text-cyan-500 dark:text-cyan-400 animate-pulse" />
              <span>Next-Gen Multimodal Deepfake Defense</span>
            </div>

            <h1 className={`text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight leading-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>
              TruthLens AI - Synthetic Media Detection Platform
            </h1>

            <p className={`text-sm sm:text-base leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
              Detect synthetic face swaps, neural voice clones, diffusion artifacts, and viral misinformation across <strong>Images</strong>, <strong>Videos</strong>, <strong>Voice Audio</strong>, and <strong>Social Reel Links</strong>.
            </p>
          </div>
        </div>
      </GlassCard>

      {/* 4 Feature Module Launcher Grid */}
      <div>
        <h3 className={`text-xs font-bold uppercase tracking-wider mb-4 flex items-center space-x-2 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
          <Layers className="w-4 h-4 text-cyan-500 dark:text-cyan-400" />
          <span>Multimodal Detection Features</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <FeatureCard
            id="card-feat-image"
            title="Image Detector"
            desc="Spatial Fourier FFT analysis, facial landmark asymmetry & diffusion noise grids."
            icon={Scan}
            badge="Image Scan"
            onClick={() => onNavigate('image')}
            isDark={isDark}
          />

          <FeatureCard
            id="card-feat-video"
            title="Video Detector"
            desc="Frame-by-frame 3D pose tensor, face swap boundaries & lip sync offset tracking."
            icon={Video}
            badge="Video Scan"
            onClick={() => onNavigate('video')}
            isDark={isDark}
          />

          <FeatureCard
            id="card-feat-audio"
            title="Voice & Audio"
            desc="ElevenLabs / RVC neural vocal clone detection, pitch jitter & spectral roll-off."
            icon={Mic}
            badge="Voice Scan"
            onClick={() => onNavigate('audio')}
            isDark={isDark}
          />

          <FeatureCard
            id="card-feat-link"
            title="Reel & Link Analyzer"
            desc="Inspect Instagram Reels, YouTube Shorts, or TikTok URLs for viral synthetic media."
            icon={Link2}
            badge="Social Links"
            onClick={() => onNavigate('link')}
            isDark={isDark}
          />
        </div>
      </div>

      {/* Technology & Deep Learning Architecture Overview */}
      <GlassCard glowColor="purple">
        <div className="flex items-center space-x-3 mb-4">
          <div className="p-2 rounded-xl bg-purple-500/10 border border-purple-400/30 text-purple-500 dark:text-purple-400">
            <Cpu className="w-5 h-5" />
          </div>
          <div>
            <h3 className={`text-lg font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>Production Deep Learning Pipeline</h3>
            <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Under the hood architecture powering TruthLens AI</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className={`p-4 rounded-xl border space-y-2 ${isDark ? 'bg-slate-950/60 border-white/5' : 'bg-slate-50 border-slate-200'}`}>
            <div className="font-bold text-cyan-600 dark:text-cyan-400 flex items-center space-x-1.5">
              <Scan className="w-4 h-4" />
              <span>1. Spatial Fourier Discriminator</span>
            </div>
            <p className={`leading-relaxed ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
              Examines high-frequency spectral noise patterns in pixel grids to identify generative diffusion model latent artifacts and blending boundaries.
            </p>
          </div>

          <div className={`p-4 rounded-xl border space-y-2 ${isDark ? 'bg-slate-950/60 border-white/5' : 'bg-slate-50 border-slate-200'}`}>
            <div className="font-bold text-purple-600 dark:text-purple-400 flex items-center space-x-1.5">
              <Video className="w-4 h-4" />
              <span>2. Temporal Pose & Lip Sync Tensor</span>
            </div>
            <p className={`leading-relaxed ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
              Tracks 3D facial mesh keypoints across video frames to detect micro-flicker, blinking rate anomalies, and phoneme-to-viseme timing discrepancies.
            </p>
          </div>

          <div className={`p-4 rounded-xl border space-y-2 ${isDark ? 'bg-slate-950/60 border-white/5' : 'bg-slate-50 border-slate-200'}`}>
            <div className="font-bold text-emerald-600 dark:text-emerald-400 flex items-center space-x-1.5">
              <Mic className="w-4 h-4" />
              <span>3. Vocal Formant & Phase Inspection</span>
            </div>
            <p className={`leading-relaxed ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
              Analyzes acoustic STFT spectrograms for steep 14kHz neural codec frequency roll-offs and unnatural fundamental pitch jitter flatness.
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
  isDark?: boolean;
}> = ({ id, title, desc, icon: Icon, badge, onClick, isDark = true }) => (
  <GlassCard
    id={id}
    glowColor="cyan"
    onClick={onClick}
    className="group flex flex-col justify-between hover:scale-[1.02] transition-transform duration-300 cursor-pointer"
  >
    <div>
      <div className="flex items-center justify-between mb-4">
        <div className="p-3 rounded-xl bg-cyan-500/10 border border-cyan-400/30 text-cyan-500 dark:text-cyan-400 group-hover:bg-cyan-500/20 transition-all">
          <Icon className="w-6 h-6" />
        </div>
        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${isDark ? 'bg-white/5 text-slate-300 border-white/10' : 'bg-slate-100 text-slate-600 border-slate-200'}`}>
          {badge}
        </span>
      </div>

      <h3 className={`text-lg font-extrabold group-hover:text-cyan-500 dark:group-hover:text-cyan-300 transition-colors ${isDark ? 'text-white' : 'text-slate-900'}`}>{title}</h3>
      <p className={`text-xs mt-2 leading-relaxed ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>{desc}</p>
    </div>

    <div className={`mt-6 pt-4 border-t flex items-center justify-between text-xs font-bold text-cyan-600 dark:text-cyan-400 group-hover:translate-x-1 transition-transform ${isDark ? 'border-white/5' : 'border-slate-200'}`}>
      <span>Launch Detector</span>
      <ArrowRight className="w-4 h-4" />
    </div>
  </GlassCard>
);
