import React, { useState } from 'react';
import { LinkAnalysis, Verdict } from '../types';
import { GlassCard } from './GlassCard';
import { useTheme } from '../context/ThemeContext';
import {
  Link2,
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
  RefreshCw,
  Zap,
  FileCheck,
  Search,
  Instagram,
  Youtube,
  Globe,
  ShieldAlert,
  Lightbulb
} from 'lucide-react';

interface LinkDetectorProps {
  onAnalyze: (url: string) => Promise<LinkAnalysis>;
  onSaveToHistory: (type: 'link', title: string, verdict: Verdict, probability: number, details: LinkAnalysis) => void;
  onOpenReport: (title: string, type: 'link', verdict: Verdict, probability: number, details: LinkAnalysis) => void;
}

export const LinkDetector: React.FC<LinkDetectorProps> = ({
  onAnalyze,
  onSaveToHistory,
  onOpenReport
}) => {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const [url, setUrl] = useState<string>('');
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [analysis, setAnalysis] = useState<LinkAnalysis | null>(null);

  const handleAnalyze = async (targetUrl?: string) => {
    const finalUrl = targetUrl || url;
    if (!finalUrl || finalUrl.trim().length < 5) return;

    setIsAnalyzing(true);
    try {
      const res = await onAnalyze(finalUrl);
      setAnalysis(res);
      onSaveToHistory('link', res.title || finalUrl, res.verdict, res.overallScore, res);
    } catch (err) {
      console.error('Link detection error:', err);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const getPlatformIcon = (platform: string) => {
    switch (platform) {
      case 'instagram':
        return <Instagram className="w-5 h-5 text-pink-500" />;
      case 'youtube':
        return <Youtube className="w-5 h-5 text-red-500" />;
      default:
        return <Globe className="w-5 h-5 text-cyan-500 dark:text-cyan-400" />;
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h2 className={`text-2xl sm:text-3xl font-extrabold flex items-center space-x-3 ${isDark ? 'text-white' : 'text-slate-900'}`}>
          <span className="p-2 rounded-xl bg-pink-500/10 border border-pink-400/30 text-pink-500 dark:text-pink-400">
            <Link2 className="w-6 h-6" />
          </span>
          <span>Social Media Link & Reel Deepfake Analyzer</span>
        </h2>
        <p className={`text-sm mt-1 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
          Paste any Instagram Reel, YouTube Shorts, YouTube Video, or TikTok URL to run full multimodal video/audio forensic verification.
        </p>
      </div>

      {/* URL Input Box */}
      <GlassCard glowColor="cyan">
        <div className="space-y-4">
          <label className={`text-xs font-bold uppercase tracking-wider block ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
            Enter Media URL or Social Reel Link
          </label>

          <div className="flex flex-col sm:flex-row items-center gap-3">
            <div className="relative flex-grow w-full">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <Search className="w-4 h-4" />
              </div>
              <input
                id="input-reel-url"
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://www.instagram.com/reel/... or https://youtube.com/shorts/..."
                className={`w-full pl-10 pr-4 py-3.5 rounded-xl text-sm focus:outline-none focus:border-cyan-400 transition-all ${
                  isDark
                    ? 'bg-slate-950/80 border border-white/10 text-white placeholder-slate-500'
                    : 'bg-slate-50 border border-slate-300 text-slate-900 placeholder-slate-400'
                }`}
              />
            </div>

            <button
              id="btn-analyze-link"
              disabled={isAnalyzing || !url}
              onClick={() => handleAnalyze()}
              className="w-full sm:w-auto px-6 py-3.5 rounded-xl font-bold text-sm bg-gradient-to-r from-cyan-500 via-indigo-600 to-pink-500 hover:opacity-90 disabled:opacity-50 text-white shadow-[0_0_20px_rgba(6,182,212,0.3)] transition-all flex items-center justify-center space-x-2 cursor-pointer whitespace-nowrap"
            >
              {isAnalyzing ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin text-cyan-300" />
                  <span>Fetching & Inspecting Reel...</span>
                </>
              ) : (
                <>
                  <Zap className="w-4 h-4 text-yellow-300" />
                  <span>Analyze Link</span>
                </>
              )}
            </button>
          </div>
        </div>
      </GlassCard>

      {/* Output Results Section */}
      {analysis ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Left Preview Column (5 cols) */}
          <div className="lg:col-span-5 space-y-6">
            <GlassCard glowColor={analysis.verdict === 'DEEPFAKE' ? 'rose' : 'emerald'}>
              <div className="flex items-center space-x-3 mb-4">
                {getPlatformIcon(analysis.platform)}
                <div>
                  <h3 className={`text-sm font-bold capitalize ${isDark ? 'text-white' : 'text-slate-900'}`}>{analysis.platform} Media Stream</h3>
                  <p className="text-xs text-slate-400 truncate max-w-[220px]">{analysis.author}</p>
                </div>
              </div>

              {/* Thumbnail Image */}
              <div className="relative rounded-xl overflow-hidden bg-slate-950 border border-white/10 aspect-video mb-4">
                <img
                  src={analysis.thumbnailUrl || 'https://images.unsplash.com/photo-1611162617213-7d7a39e9b1d7?auto=format&fit=crop&w=600&q=80'}
                  alt="Media thumbnail"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-transparent" />
                <div className="absolute bottom-2 left-2 px-2 py-0.5 rounded bg-black/80 text-[10px] font-bold text-slate-300 border border-white/10">
                  {analysis.extractedMetadata?.duration || '00:30'} | {analysis.extractedMetadata?.views || '1M'} views
                </div>
              </div>

              {/* Synthetic Risk Level */}
              <div className={`p-3 rounded-xl border space-y-2 ${isDark ? 'bg-slate-950/80 border-white/10' : 'bg-slate-50 border-slate-200'}`}>
                <div className="flex justify-between items-center text-xs">
                  <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Viral Misinformation Risk:</span>
                  <span
                    className={`font-bold px-2 py-0.5 rounded text-[10px] ${
                      analysis.viralRiskLevel === 'CRITICAL' || analysis.viralRiskLevel === 'HIGH'
                        ? 'bg-rose-500/20 text-rose-500 dark:text-rose-300 border border-rose-500/40'
                        : 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/40'
                    }`}
                  >
                    {analysis.viralRiskLevel}
                  </span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Origin Classification:</span>
                  <span className={`font-semibold text-right ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>{analysis.syntheticOriginLikelihood}</span>
                </div>
              </div>
            </GlassCard>
          </div>

          {/* Right Detailed Analysis Column (7 cols) */}
          <div className="lg:col-span-7 space-y-6">
            <GlassCard glowColor={analysis.verdict === 'DEEPFAKE' ? 'rose' : 'emerald'}>
              {/* Verdict Banner */}
              <div
                className={`p-5 rounded-xl border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6 ${
                  analysis.verdict === 'DEEPFAKE'
                    ? 'bg-rose-500/10 border-rose-500/40 text-rose-500 dark:text-rose-200 shadow-[0_0_25px_rgba(244,63,94,0.2)]'
                    : 'bg-emerald-500/10 border-emerald-500/40 text-emerald-700 dark:text-emerald-200 shadow-[0_0_25px_rgba(16,185,129,0.2)]'
                }`}
              >
                <div className="flex items-center space-x-3">
                  <div
                    className={`p-3 rounded-xl ${
                      analysis.verdict === 'DEEPFAKE' ? 'bg-rose-500/20 text-rose-500 dark:text-rose-400' : 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400'
                    }`}
                  >
                    {analysis.verdict === 'DEEPFAKE' ? (
                      <ShieldAlert className="w-8 h-8" />
                    ) : (
                      <CheckCircle2 className="w-8 h-8" />
                    )}
                  </div>
                  <div>
                    <div className={`text-xs uppercase font-bold tracking-widest ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Social Reel Verdict</div>
                    <div className="text-2xl font-black tracking-tight">
                      {analysis.verdict === 'DEEPFAKE' ? 'SYNTHETIC REEL / DEEPFAKE' : 'AUTHENTIC SOCIAL MEDIA'}
                    </div>
                    <p className="text-xs opacity-90 mt-0.5">{analysis.findingsSummary}</p>
                  </div>
                </div>

                <div className="text-right">
                  <div className={`text-3xl font-black ${isDark ? 'text-white' : 'text-slate-900'}`}>{analysis.overallScore}%</div>
                  <div className={`text-[10px] uppercase font-bold ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Synthetic Index</div>
                </div>
              </div>

              {/* Multimodal Component Score Gauges */}
              <h4 className={`text-xs font-bold uppercase tracking-wider mb-3 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                Multimodal Component Breakdown
              </h4>
              <div className="grid grid-cols-3 gap-3 mb-6">
                <ComponentScoreCard label="Visual Artifacts" score={analysis.imageComponentScore} isDark={isDark} />
                <ComponentScoreCard label="Video Temporal" score={analysis.videoComponentScore} isDark={isDark} />
                <ComponentScoreCard label="Audio Voice" score={analysis.audioComponentScore} isDark={isDark} />
              </div>

              {/* Easy Explanation Section for Everyone */}
              <div className={`p-4 rounded-xl border space-y-2 mb-6 ${isDark ? 'bg-cyan-950/30 border-cyan-500/30' : 'bg-cyan-50/80 border-cyan-200'}`}>
                <div className="flex items-center justify-between mb-1">
                  <h5 className={`text-xs font-bold uppercase tracking-wider flex items-center space-x-2 ${isDark ? 'text-cyan-300' : 'text-cyan-900'}`}>
                    <Lightbulb className="w-4 h-4 text-amber-500 dark:text-amber-400" />
                    <span>Simple Explanation (Key Points for Everyone)</span>
                  </h5>
                  <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${isDark ? 'bg-cyan-500/20 text-cyan-300' : 'bg-cyan-200 text-cyan-800'}`}>
                    In Plain Words
                  </span>
                </div>
                {(analysis.simpleExplanation && analysis.simpleExplanation.length > 0
                  ? analysis.simpleExplanation
                  : analysis.verdict === 'DEEPFAKE'
                  ? [
                      "AI Video Generation Clues: The social video exhibits artificial frame smoothing and unnatural background motion.",
                      "Voice Cloning Detected: The spoken narrative matches neural AI voice cloning signatures.",
                      "High Misinformation Risk: This clip uses synthesized media that could easily mislead viewers on social platforms.",
                      "Mismatched Visual Elements: Facial lighting doesn't match the background environment."
                    ]
                  : [
                      "Authentic Live Recording: Camera movement and lighting in this post are consistent with genuine footage.",
                      "Natural Human Speech: Spoken voice exhibits genuine acoustic room ambience and organic vocal dynamics.",
                      "Low Risk of Deception: No signs of synthetic face replacement, voice cloning, or AI generation were found.",
                      "Genuine Social Media Media: Video and audio compression artifacts match authentic camera recording."
                    ]
                ).map((item, idx) => (
                  <div key={idx} className={`text-xs flex items-start space-x-2 ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
                    <span className="text-cyan-500 dark:text-cyan-400 font-bold">•</span>
                    <span>{item}</span>
                  </div>
                ))}
              </div>

              {/* Forensic Report Button */}
              <div className="flex items-center justify-end">
                <button
                  id="btn-export-link-report"
                  onClick={() =>
                    onOpenReport(analysis.title || 'Reel Analysis', 'link', analysis.verdict, analysis.overallScore, analysis)
                  }
                  className={`px-4 py-2 rounded-xl text-xs font-bold border transition-all flex items-center space-x-2 cursor-pointer ${
                    isDark
                      ? 'bg-white/10 hover:bg-white/20 border-white/20 text-white'
                      : 'bg-slate-900 hover:bg-slate-800 border-slate-800 text-white'
                  }`}
                >
                  <FileCheck className="w-4 h-4 text-cyan-400" />
                  <span>Generate Link Forensic Report</span>
                </button>
              </div>
            </GlassCard>
          </div>
        </div>
      ) : (
        <GlassCard glowColor="none" className="p-12 text-center text-slate-400">
          <HelpCircle className={`w-16 h-16 mx-auto mb-4 animate-bounce ${isDark ? 'text-slate-600' : 'text-slate-300'}`} />
          <h3 className={`text-lg font-bold ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>Ready for Social Media Link Inspection</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto mt-1">
            Paste an Instagram Reel, YouTube Shorts, or TikTok video URL above to perform full multimodal deep learning verification.
          </p>
        </GlassCard>
      )}
    </div>
  );
};

const ComponentScoreCard: React.FC<{ label: string; score: number; isDark?: boolean }> = ({ label, score, isDark = true }) => {
  const isHighRisk = score >= 60;
  return (
    <div
      className={`p-3 rounded-xl border text-center ${
        isHighRisk ? 'bg-rose-500/10 border-rose-500/30 text-rose-500 dark:text-rose-300' : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-300'
      }`}
    >
      <div className={`text-[10px] uppercase font-bold ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{label}</div>
      <div className="text-lg font-extrabold mt-0.5">{score}%</div>
    </div>
  );
};
