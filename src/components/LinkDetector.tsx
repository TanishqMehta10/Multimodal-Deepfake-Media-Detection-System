import React, { useState } from 'react';
import { LinkAnalysis, Verdict } from '../types';
import { GlassCard } from './GlassCard';
import { VerdictBanner } from './VerdictBanner';
import { ForensicExplainPanel } from './ForensicExplainPanel';
import { useTheme } from '../context/ThemeContext';
import {
  Link2,
  RefreshCw,
  Zap,
  FileCheck,
  Search,
  Instagram,
  Youtube,
  Globe,
  AlertCircle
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
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<LinkAnalysis | null>(null);
  const [showEla, setShowEla] = useState<boolean>(false);
  const [activeRegionId, setActiveRegionId] = useState<string | null>(null);

  const handleAnalyze = async () => {
    const finalUrl = url.trim();
    if (finalUrl.length < 4) return;

    setIsAnalyzing(true);
    setErrorMsg(null);
    setShowEla(false);
    try {
      const res = await onAnalyze(finalUrl);
      setAnalysis(res);
      onSaveToHistory('link', res.title || finalUrl, res.verdict, res.overallScore, res);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to inspect link. Ensure URL is public and FastAPI is running.');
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
        return <Globe className="w-5 h-5 text-sky-500" />;
    }
  };

  const headlineMap: Record<Verdict, string> = {
    DEEPFAKE: 'HIGH SYNTHETIC / TAMPERING RISK',
    SUSPICIOUS: 'SUSPICIOUS VISUAL ARTIFACTS',
    UNCERTAIN: 'DIRECT MEDIA RESTRICTED BY PLATFORM',
    AUTHENTIC: 'LOW ANOMALY RISK'
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className={`text-2xl font-extrabold flex items-center space-x-3 ${isDark ? 'text-white' : 'text-[#101A3C]'}`}>
          <span className={`p-2 rounded-xl border ${isDark ? 'bg-[#F97316]/20 border-[#F97316]/45 text-[#FDBA74]' : 'bg-[#F97316]/10 border-[#F97316]/30 text-[#EA580C]'}`}>
            <Link2 className="w-5 h-5" />
          </span>
          <span>Social Media Link & Preview Forensics</span>
        </h2>
        <p className={`text-sm mt-1 ${isDark ? 'text-slate-300/80' : 'text-slate-600'}`}>
          Safely fetches public oEmbed/OpenGraph metadata and runs ELA, noise, and Vision+RAG forensics on the preview image.
        </p>
      </div>

      <GlassCard glowColor="orange">
        <div className="space-y-3">
          <label className={`text-xs font-bold uppercase tracking-wider block ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
            Public Media URL (YouTube, Shorts, Instagram, TikTok, X, or Web Page)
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
                onKeyDown={(e) => e.key === 'Enter' && handleAnalyze()}
                placeholder="https://www.youtube.com/watch?v=... or public post URL"
                className={`w-full pl-10 pr-4 py-3 rounded-xl text-sm focus:outline-none focus:border-[#F97316] transition-colors ${
                  isDark
                    ? 'bg-[#091029] border border-[#223266] text-white placeholder-slate-500'
                    : 'bg-[#F8FAFF] border border-[#D8E2F3] text-[#101A3C] placeholder-slate-400'
                }`}
              />
            </div>

            <button
              id="btn-analyze-link"
              disabled={isAnalyzing || !url.trim()}
              onClick={handleAnalyze}
              className="w-full sm:w-auto px-6 py-3 rounded-xl font-bold text-sm bg-[#F97316] hover:bg-[#EA580C] shadow-[0_8px_20px_-4px_rgba(249,115,22,0.45)] disabled:opacity-50 text-white transition-all flex items-center justify-center space-x-2 cursor-pointer whitespace-nowrap"
            >
              {isAnalyzing ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Inspecting Link...</span>
                </>
              ) : (
                <>
                  <Zap className="w-4 h-4" />
                  <span>Analyze Link</span>
                </>
              )}
            </button>
          </div>
        </div>
      </GlassCard>

      {errorMsg && (
        <div className={`p-4 rounded-xl border flex items-center space-x-3 text-xs ${isDark ? 'bg-rose-500/10 border-rose-500/40 text-rose-200' : 'bg-rose-50 border-rose-300 text-rose-800'}`}>
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
          <span>{errorMsg}</span>
        </div>
      )}

      {analysis ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 space-y-5">
            <GlassCard>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center space-x-3 min-w-0">
                  {getPlatformIcon(analysis.platform)}
                  <div className="min-w-0">
                    <h3 className={`text-sm font-bold truncate ${isDark ? 'text-white' : 'text-slate-900'}`}>{analysis.title}</h3>
                    <p className="text-xs text-slate-500 truncate">{analysis.author}</p>
                  </div>
                </div>
                {analysis.elaHeatmapBase64 && (
                  <button
                    onClick={() => setShowEla(!showEla)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer shrink-0 ${
                      showEla
                        ? 'bg-[#06B6D4] text-[#081026] border-[#06B6D4] font-bold'
                        : isDark
                        ? 'bg-[#0B122B] border-[#223266] text-slate-300'
                        : 'bg-[#EEF3FB] border-[#D8E2F3] text-[#101A3C]'
                    }`}
                  >
                    {showEla ? 'Thumbnail' : 'ELA Map'}
                  </button>
                )}
              </div>

              <div className={`relative rounded-xl overflow-hidden border aspect-video mb-4 flex items-center justify-center ${isDark ? 'bg-[#080E23] border-[#223266]' : 'bg-[#F4F7FC] border-[#D8E2F3]'}`}>
                {analysis.thumbnailUrl ? (
                  <>
                    <img
                      src={showEla && analysis.elaHeatmapBase64 ? analysis.elaHeatmapBase64 : analysis.thumbnailUrl}
                      alt={analysis.title}
                      className="w-full h-full object-contain"
                    />
                    {!showEla &&
                      analysis.anomalyRegions?.map((reg) => (
                        <div
                          key={reg.id}
                          style={{ left: `${reg.x}%`, top: `${reg.y}%`, width: `${reg.width}%`, height: `${reg.height}%` }}
                          className={`absolute border-2 rounded ${
                            activeRegionId === reg.id ? 'border-amber-400 bg-amber-400/20' : 'border-rose-500 bg-rose-500/15'
                          }`}
                        />
                      ))}
                  </>
                ) : (
                  <div className="text-center p-6 text-xs text-slate-500">
                    <Globe className="w-8 h-8 mx-auto mb-2 opacity-50" />
                    <p>Platform blocked public preview thumbnail</p>
                  </div>
                )}
              </div>

              <div className={`p-3 rounded-xl border space-y-2 text-xs ${isDark ? 'bg-[#091029]/80 border-[#223266]' : 'bg-[#F8FAFF] border-[#DCE5F5]'}`}>
                <div className="flex justify-between">
                  <span className="text-slate-500">Risk Rating:</span>
                  <span className="font-bold">{analysis.viralRiskLevel}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Assessment:</span>
                  <span className="font-semibold text-right">{analysis.syntheticOriginLikelihood}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Metadata Status:</span>
                  <span className="text-right max-w-[190px] truncate">{analysis.extractedMetadata.compressionArtifacts}</span>
                </div>
              </div>
            </GlassCard>
          </div>

          <div className="lg:col-span-7 space-y-6">
            <GlassCard>
              <VerdictBanner
                verdict={analysis.verdict}
                probability={analysis.overallScore}
                eyebrow="Social Link Forensic Verdict"
                headline={headlineMap[analysis.verdict]}
                subtitle={analysis.findingsSummary}
                scoreLabel="Thumbnail / Link Risk"
                isDark={isDark}
              />

              <ForensicExplainPanel
                isDark={isDark}
                plainSummary={analysis.plainSummary}
                simpleExplanation={analysis.simpleExplanation}
                anomalyRegions={analysis.anomalyRegions}
                ragInsights={analysis.ragInsights}
                analysisMode={analysis.analysisMode}
                activeRegionId={activeRegionId}
                onSelectRegion={setActiveRegionId}
              />

              <div className="flex items-center justify-end mt-6">
                <button
                  id="btn-export-link-report"
                  onClick={() =>
                    onOpenReport(analysis.title || 'Link Analysis', 'link', analysis.verdict, analysis.overallScore, analysis)
                  }
                  className={`px-4 py-2 rounded-xl text-xs font-bold border transition-colors flex items-center space-x-2 cursor-pointer ${
                    isDark ? 'bg-[#2563EB] hover:bg-[#1D4ED8] border-[#3B82F6] text-white' : 'bg-[#101A3C] hover:bg-[#1B2B5E] border-[#101A3C] text-white'
                  }`}
                >
                  <FileCheck className="w-4 h-4 text-[#06B6D4]" />
                  <span>Generate Link Forensic Report</span>
                </button>
              </div>
            </GlassCard>
          </div>
        </div>
      ) : (
        <GlassCard className="p-12 text-center">
          <Link2 className={`w-12 h-12 mx-auto mb-3 ${isDark ? 'text-slate-600' : 'text-slate-300'}`} />
          <h3 className={`text-base font-bold ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>Ready for Public Link Inspection</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto mt-1">
            Paste a public YouTube, Shorts, or social post URL above. For login-gated clips, download the file and use Video Detector directly.
          </p>
        </GlassCard>
      )}
    </div>
  );
};
