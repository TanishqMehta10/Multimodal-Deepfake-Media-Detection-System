import React, { useState, useRef, useEffect } from 'react';
import { VideoAnalysis, Verdict } from '../types';
import { GlassCard } from './GlassCard';
import { VerdictBanner } from './VerdictBanner';
import { ForensicExplainPanel } from './ForensicExplainPanel';
import { useTheme } from '../context/ThemeContext';
import {
  Video,
  Camera,
  Upload,
  Play,
  Pause,
  RefreshCw,
  Zap,
  Activity,
  FileCheck,
  Layers,
  AlertCircle
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine
} from 'recharts';

interface VideoDetectorProps {
  onAnalyze: (input: { file?: File; filename?: string }) => Promise<VideoAnalysis>;
  onOpenLiveVideoCamera: () => void;
  onSaveToHistory: (type: 'video', title: string, verdict: Verdict, probability: number, details: VideoAnalysis) => void;
  onOpenReport: (title: string, type: 'video', verdict: Verdict, probability: number, details: VideoAnalysis) => void;
  externalScan?: { videoUrl: string; file?: File; title: string; analysis?: VideoAnalysis; isPending?: boolean; error?: string | null } | null;
}

export const VideoDetector: React.FC<VideoDetectorProps> = ({
  onAnalyze,
  onOpenLiveVideoCamera,
  onSaveToHistory,
  onOpenReport,
  externalScan
}) => {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const [selectedVideoUrl, setSelectedVideoUrl] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [selectedTitle, setSelectedTitle] = useState<string>('');
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<VideoAnalysis | null>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [frameViewMode, setFrameViewMode] = useState<'keyframe' | 'ela'>('keyframe');
  const [activeRegionId, setActiveRegionId] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState<boolean>(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (externalScan) {
      setSelectedVideoUrl(externalScan.videoUrl);
      setSelectedFile(externalScan.file ?? null);
      setSelectedTitle(externalScan.title);
      setAnalysis(externalScan.analysis ?? null);
      setIsAnalyzing(!!externalScan.isPending);
      setErrorMsg(externalScan.error ?? null);
      setIsPlaying(false);
    }
  }, [externalScan]);

  useEffect(() => {
    return () => {
      if (selectedVideoUrl && selectedVideoUrl.startsWith('blob:')) {
        URL.revokeObjectURL(selectedVideoUrl);
      }
    };
  }, [selectedVideoUrl]);

  const handleFileUpload = (file: File) => {
    if (selectedVideoUrl && selectedVideoUrl.startsWith('blob:')) {
      URL.revokeObjectURL(selectedVideoUrl);
    }
    const url = URL.createObjectURL(file);
    setSelectedVideoUrl(url);
    setSelectedFile(file);
    setSelectedTitle(file.name);
    setIsPlaying(false);
    setActiveRegionId(null);
    runDetection(file, file.name);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileUpload(e.dataTransfer.files[0]);
    }
  };

  const runDetection = async (overrideFile?: File, overrideName?: string) => {
    const fileToScan = overrideFile || selectedFile;
    const title = overrideName || selectedTitle || 'Uploaded Video';
    if (!fileToScan) return;

    setIsAnalyzing(true);
    setErrorMsg(null);
    try {
      const res = await onAnalyze({ file: fileToScan, filename: title });
      setAnalysis(res);
      onSaveToHistory('video', title, res.verdict, res.deepfakeProbability, res);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to analyze video. Ensure the FastAPI backend is running.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const togglePlay = () => {
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause();
      } else {
        videoRef.current.play().catch(() => {});
      }
      setIsPlaying(!isPlaying);
    }
  };

  const headlineMap: Record<Verdict, string> = {
    DEEPFAKE: 'SYNTHETIC OR MANIPULATED VIDEO',
    SUSPICIOUS: 'TEMPORAL ANOMALIES DETECTED',
    UNCERTAIN: 'INCONCLUSIVE VIDEO SCAN',
    AUTHENTIC: 'AUTHENTIC VIDEO STREAM'
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className={`text-2xl font-extrabold flex items-center space-x-3 ${isDark ? 'text-white' : 'text-[#101A3C]'}`}>
            <span className={`p-2 rounded-xl border ${isDark ? 'bg-[#7C3AED]/20 border-[#7C3AED]/45 text-[#C4B5FD]' : 'bg-[#7C3AED]/10 border-[#7C3AED]/30 text-[#7C3AED]'}`}>
              <Video className="w-5 h-5" />
            </span>
            <span>Video Temporal & Keyframe Forensics</span>
          </h2>
          <p className={`text-sm mt-1 ${isDark ? 'text-slate-300/80' : 'text-slate-600'}`}>
            Samples keyframes across the full video timeline to detect temporal flicker, spliced cuts, face-swap grain disparities, and ELA anomalies.
          </p>
        </div>

        <button
          onClick={onOpenLiveVideoCamera}
          className={`px-4 py-2 rounded-xl text-xs font-semibold border transition-colors flex items-center space-x-2 cursor-pointer self-start md:self-auto ${
            isDark ? 'bg-[#101A3C] hover:bg-[#192754] border-[#7C3AED]/45 text-slate-100' : 'bg-white hover:bg-[#FAF8FF] border-[#DDD6FE] text-[#101A3C]'
          }`}
        >
          <Camera className="w-4 h-4 text-[#7C3AED]" />
          <span>Record Live Camera</span>
        </button>
      </div>

      {errorMsg && (
        <div className={`p-4 rounded-xl border flex items-center space-x-3 text-xs ${isDark ? 'bg-rose-500/10 border-rose-500/40 text-rose-200' : 'bg-rose-50 border-rose-300 text-rose-800'}`}>
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Video Player & Flagged Keyframe */}
        <div className="lg:col-span-5 space-y-5">
          <GlassCard>
            <div className="flex items-center justify-between mb-3">
              <h3 className={`text-sm font-bold flex items-center space-x-2 ${isDark ? 'text-white' : 'text-[#101A3C]'}`}>
                <Layers className="w-4 h-4 text-[#7C3AED]" />
                <span>Video Stream Viewport</span>
              </h3>
              {selectedTitle && (
                <span className={`text-xs truncate max-w-[160px] font-medium ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                  {selectedTitle}
                </span>
              )}
            </div>

            <div className={`relative rounded-xl overflow-hidden border aspect-video flex items-center justify-center group ${isDark ? 'bg-[#080E23] border-[#223266]' : 'bg-[#F4F7FC] border-[#D8E2F3]'}`}>
              {selectedVideoUrl ? (
                <>
                  <video
                    ref={videoRef}
                    src={selectedVideoUrl}
                    className="w-full h-full object-contain"
                    onEnded={() => setIsPlaying(false)}
                    controls={false}
                    loop
                  />
                  {isAnalyzing && (
                    <div className="absolute inset-0 bg-[#080E23]/70 flex flex-col items-center justify-center text-white text-xs space-y-2 z-20">
                      <RefreshCw className="w-6 h-6 animate-spin text-[#7C3AED]" />
                      <span className="font-semibold">Sampling Keyframes & Analyzing Motion...</span>
                    </div>
                  )}
                  <button
                    onClick={togglePlay}
                    className="absolute inset-0 flex items-center justify-center bg-black/20 group-hover:bg-black/10 transition-colors cursor-pointer"
                  >
                    <div className="p-3.5 rounded-full bg-[#101A3C]/85 hover:bg-[#7C3AED] text-white transition-colors">
                      {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-0.5" />}
                    </div>
                  </button>
                </>
              ) : (
                <div className="p-8 text-center text-slate-400">
                  <Video className="w-10 h-10 mx-auto mb-2 opacity-60" />
                  <p className={`text-sm font-medium ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>Upload an MP4, WebM, or MOV video</p>
                </div>
              )}
            </div>

            {/* Drag & Drop Uploader */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`mt-4 p-4 border-2 border-dashed rounded-xl text-center cursor-pointer transition-colors ${
                dragActive
                  ? 'border-[#7C3AED] bg-[#7C3AED]/10'
                  : isDark
                  ? 'border-[#2B3E7B] hover:border-[#7C3AED] bg-[#091029]/60 text-slate-300'
                  : 'border-[#DDD6FE] hover:border-[#7C3AED] bg-[#FAF8FF] text-slate-700'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="video/*"
                className="hidden"
                onChange={(e) => e.target.files?.[0] && handleFileUpload(e.target.files[0])}
              />
              <div className="flex flex-col items-center justify-center space-y-1">
                <Upload className="w-4 h-4 text-[#7C3AED]" />
                <span className="text-xs font-semibold">Click or drag & drop video file</span>
                <span className="text-[10px] text-slate-500">MP4, WebM, MOV, AVI supported</span>
              </div>
            </div>

            <button
              id="btn-run-video-analysis"
              disabled={isAnalyzing || !selectedFile}
              onClick={() => runDetection()}
              className="mt-4 w-full py-2.5 rounded-xl font-bold text-sm bg-[#7C3AED] hover:bg-[#6D28D9] shadow-[0_8px_20px_-4px_rgba(124,58,237,0.45)] disabled:opacity-50 text-white transition-all flex items-center justify-center space-x-2 cursor-pointer"
            >
              {isAnalyzing ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Scanning Timeline Keyframes...</span>
                </>
              ) : (
                <>
                  <Zap className="w-4 h-4" />
                  <span>Re-Run Video Scan</span>
                </>
              )}
            </button>
          </GlassCard>

          {/* Peak-Anomaly Keyframe Inspector */}
          {analysis?.flaggedKeyframeBase64 && (
            <GlassCard>
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h4 className={`text-xs font-bold uppercase tracking-wider ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
                    Peak-Risk Keyframe ({analysis.flaggedTimestamp || '00:00.0'})
                  </h4>
                  <p className="text-[11px] text-slate-500">Spatial localization on highest-anomaly frame</p>
                </div>
                {analysis.elaHeatmapBase64 && (
                  <div className={`flex p-0.5 rounded-lg border text-[10px] ${isDark ? 'bg-[#091029] border-[#223266]' : 'bg-[#EEF3FB] border-[#D8E2F3]'}`}>
                    <button
                      onClick={() => setFrameViewMode('keyframe')}
                      className={`px-2 py-1 rounded font-semibold cursor-pointer ${
                        frameViewMode === 'keyframe' ? 'bg-[#7C3AED] text-white' : 'text-slate-500'
                      }`}
                    >
                      Frame
                    </button>
                    <button
                      onClick={() => setFrameViewMode('ela')}
                      className={`px-2 py-1 rounded font-semibold cursor-pointer ${
                        frameViewMode === 'ela' ? 'bg-[#06B6D4] text-[#081026] font-bold' : 'text-slate-500'
                      }`}
                    >
                      ELA
                    </button>
                  </div>
                )}
              </div>

              <div className="relative rounded-xl overflow-hidden border border-[#223266] aspect-video bg-[#080E23]">
                <img
                  src={frameViewMode === 'ela' && analysis.elaHeatmapBase64 ? analysis.elaHeatmapBase64 : analysis.flaggedKeyframeBase64}
                  alt="Flagged keyframe"
                  className="w-full h-full object-contain"
                />
                {frameViewMode === 'keyframe' &&
                  analysis.anomalyRegions?.map((reg) => (
                    <div
                      key={reg.id}
                      onMouseEnter={() => setActiveRegionId(reg.id)}
                      onMouseLeave={() => setActiveRegionId(null)}
                      style={{
                        left: `${reg.x}%`,
                        top: `${reg.y}%`,
                        width: `${reg.width}%`,
                        height: `${reg.height}%`
                      }}
                      className={`absolute border-2 rounded ${
                        activeRegionId === reg.id ? 'border-amber-400 bg-amber-400/20' : 'border-rose-500 bg-rose-500/15'
                      }`}
                    >
                      <span className="absolute -top-5 left-0 px-1.5 py-0.5 rounded bg-slate-950/90 text-[9px] font-bold text-white whitespace-nowrap">
                        {reg.label}
                      </span>
                    </div>
                  ))}
              </div>
            </GlassCard>
          )}
        </div>

        {/* Right Column: Verdict, Timeline & RAG Explanations */}
        <div className="lg:col-span-7 space-y-6">
          {analysis ? (
            <GlassCard>
              <VerdictBanner
                verdict={analysis.verdict}
                probability={analysis.deepfakeProbability}
                confidence={analysis.confidence}
                eyebrow="Video Forensic Verdict"
                headline={headlineMap[analysis.verdict]}
                subtitle={
                  analysis.verdict === 'AUTHENTIC'
                    ? 'Consistent temporal noise floor and smooth frame transitions'
                    : 'Temporal instability or keyframe spatial anomalies detected'
                }
                isDark={isDark}
              />

              <div className="grid grid-cols-3 gap-3 mb-6">
                <FlagCard label="Face / Subject Disparity" active={!!analysis.faceSwapDetected} isDark={isDark} />
                <FlagCard label="Timeline Splice / Flicker" active={!!analysis.lipSyncMismatch} isDark={isDark} />
                <FlagCard label="Temporal Consistency" value={`${analysis.temporalConsistencyScore}%`} active={analysis.temporalConsistencyScore < 65} isDark={isDark} />
              </div>

              {/* Timeline Chart */}
              <div className={`p-4 rounded-xl border mb-6 ${isDark ? 'bg-[#091029]/90 border-[#223266]' : 'bg-[#F8FAFF] border-[#DCE5F5]'}`}>
                <div className="flex items-center justify-between mb-3">
                  <h4 className={`text-xs font-bold uppercase tracking-wider flex items-center space-x-2 ${isDark ? 'text-slate-200' : 'text-[#101A3C]'}`}>
                    <Activity className="w-4 h-4 text-[#7C3AED]" />
                    <span>Frame Anomaly Score Over Timeline</span>
                  </h4>
                  <span className="text-[11px] text-slate-500">
                    {analysis.fps} FPS • {analysis.durationSeconds}s • {analysis.totalFrames} frames
                  </span>
                </div>
                <div className="h-48 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={analysis.framePoints}>
                      <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#1E2C59' : '#E2E8F0'} />
                      <XAxis dataKey="timestamp" stroke="#64748b" tick={{ fontSize: 10 }} />
                      <YAxis domain={[0, 100]} stroke="#64748b" tick={{ fontSize: 10 }} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: isDark ? '#101A3C' : '#ffffff',
                          borderColor: isDark ? '#2563EB' : '#cbd5e1',
                          borderRadius: '10px',
                          color: isDark ? '#f8fafc' : '#101A3C',
                          fontSize: '12px'
                        }}
                      />
                      <ReferenceLine y={60} stroke="#F97316" strokeDasharray="3 3" />
                      <Line
                        type="monotone"
                        dataKey="anomalyScore"
                        name="Anomaly Score"
                        stroke={analysis.verdict === 'DEEPFAKE' ? '#f43f5e' : analysis.verdict === 'SUSPICIOUS' ? '#F97316' : '#06B6D4'}
                        strokeWidth={2.5}
                        dot={{ r: 3.5 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <ForensicExplainPanel
                isDark={isDark}
                plainSummary={analysis.plainSummary}
                simpleExplanation={analysis.simpleExplanation}
                anomalyRegions={analysis.anomalyRegions}
                ragInsights={analysis.ragInsights}
                technicalBreakdown={analysis.technicalBreakdown}
                analysisMode={analysis.analysisMode}
                activeRegionId={activeRegionId}
                onSelectRegion={setActiveRegionId}
              />

              <div className="flex items-center justify-end mt-6">
                <button
                  id="btn-export-video-report"
                  onClick={() =>
                    onOpenReport(selectedTitle || 'Video Analysis', 'video', analysis.verdict, analysis.deepfakeProbability, analysis)
                  }
                  className={`px-4 py-2 rounded-xl text-xs font-bold border transition-colors flex items-center space-x-2 cursor-pointer ${
                    isDark ? 'bg-[#2563EB] hover:bg-[#1D4ED8] border-[#3B82F6] text-white' : 'bg-[#101A3C] hover:bg-[#1B2B5E] border-[#101A3C] text-white'
                  }`}
                >
                  <FileCheck className="w-4 h-4 text-[#06B6D4]" />
                  <span>Generate Video Forensic Report</span>
                </button>
              </div>
            </GlassCard>
          ) : (
            <GlassCard className="h-full flex flex-col items-center justify-center text-center p-12">
              <Video className={`w-12 h-12 mb-3 ${isDark ? 'text-slate-600' : 'text-slate-300'}`} />
              <h3 className={`text-base font-bold ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>Ready for Video Inspection</h3>
              <p className="text-xs text-slate-500 max-w-md mt-1">
                Upload a video clip to sample keyframes across the timeline, inspect compression/grain shifts, and get plain-language explanations.
              </p>
            </GlassCard>
          )}
        </div>
      </div>
    </div>
  );
};

const FlagCard: React.FC<{ label: string; active: boolean; value?: string; isDark: boolean }> = ({
  label,
  active,
  value,
  isDark
}) => (
  <div
    className={`p-3 rounded-xl border text-center ${
      active
        ? 'bg-rose-500/10 border-rose-500/35 text-rose-500 dark:text-rose-300'
        : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-300'
    }`}
  >
    <div className={`text-[10px] uppercase font-bold ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>{label}</div>
    <div className="text-xs font-extrabold mt-0.5">{value ?? (active ? 'FLAGGED' : 'NORMAL')}</div>
  </div>
);
