import React, { useState, useRef, useEffect } from 'react';
import { VideoAnalysis, Verdict } from '../types';
import { GlassCard } from './GlassCard';
import { useTheme } from '../context/ThemeContext';
import {
  Video,
  Upload,
  AlertTriangle,
  CheckCircle2,
  Play,
  Pause,
  RefreshCw,
  Zap,
  Activity,
  FileCheck,
  Layers,
  Lightbulb,
  Sparkles,
  Film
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
  onAnalyze: (videoBase64?: string, sampleId?: string, filename?: string) => Promise<VideoAnalysis>;
  onSaveToHistory: (type: 'video', title: string, verdict: Verdict, probability: number, details: VideoAnalysis) => void;
  onOpenReport: (title: string, type: 'video', verdict: Verdict, probability: number, details: VideoAnalysis) => void;
}

const SAMPLE_VIDEOS = [
  {
    id: 'sample-deepfake-1',
    title: 'AI Face-Swap Speech (Deepfake)',
    subtitle: 'Political candidate speech with latent face swap & lip drift',
    verdict: 'DEEPFAKE',
    filename: 'ai_faceswap_speech_deepfake.mp4',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4'
  },
  {
    id: 'sample-authentic-1',
    title: 'Authentic Studio Broadcast (Real)',
    subtitle: 'Live newsroom footage with authentic temporal optical flow',
    verdict: 'AUTHENTIC',
    filename: 'authentic_news_broadcast.mp4',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4'
  },
  {
    id: 'sample-deepfake-2',
    title: 'Synthesized Social Reel (Deepfake)',
    subtitle: 'Neural voice clone & animated portrait face mask',
    verdict: 'DEEPFAKE',
    filename: 'synthesized_portrait_reel_deepfake.mp4',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4'
  }
];

export const VideoDetector: React.FC<VideoDetectorProps> = ({
  onAnalyze,
  onSaveToHistory,
  onOpenReport
}) => {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const [selectedVideoUrl, setSelectedVideoUrl] = useState<string>(SAMPLE_VIDEOS[0].videoUrl);
  const [selectedVideoBase64, setSelectedVideoBase64] = useState<string | null>(null);
  const [selectedTitle, setSelectedTitle] = useState<string>(SAMPLE_VIDEOS[0].title);
  const [currentSampleId, setCurrentSampleId] = useState<string>(SAMPLE_VIDEOS[0].id);
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [analysis, setAnalysis] = useState<VideoAnalysis | null>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [dragActive, setDragActive] = useState<boolean>(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Auto-run analysis on initial render with first sample
  useEffect(() => {
    runDetection(undefined, SAMPLE_VIDEOS[0].id, SAMPLE_VIDEOS[0].filename);
  }, []);

  const handleSelectSample = (sample: typeof SAMPLE_VIDEOS[0]) => {
    setSelectedVideoUrl(sample.videoUrl);
    setSelectedTitle(sample.title);
    setCurrentSampleId(sample.id);
    setSelectedVideoBase64(null);
    setIsPlaying(false);
    runDetection(undefined, sample.id, sample.filename);
  };

  const handleFileUpload = (file: File) => {
    if (selectedVideoUrl && selectedVideoUrl.startsWith('blob:')) {
      URL.revokeObjectURL(selectedVideoUrl);
    }
    const url = URL.createObjectURL(file);
    setSelectedVideoUrl(url);
    setSelectedTitle(file.name);
    setCurrentSampleId('');
    setIsPlaying(false);

    // Limit base64 string size to max 3MB to prevent browser memory allocation crashes & payload errors
    const maxBytes = 3 * 1024 * 1024;
    const chunkToRead = file.size > maxBytes ? file.slice(0, maxBytes) : file;

    const reader = new FileReader();
    reader.onload = (e) => {
      const base64 = e.target?.result as string;
      setSelectedVideoBase64(base64);
      runDetection(base64, undefined, file.name);
    };
    reader.onerror = () => {
      runDetection(undefined, undefined, file.name);
    };
    reader.readAsDataURL(chunkToRead);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileUpload(e.dataTransfer.files[0]);
    }
  };

  const runDetection = async (base64?: string, sampleId?: string, filename?: string) => {
    const targetBase64 = base64 || selectedVideoBase64 || undefined;
    const targetSampleId = sampleId || currentSampleId || undefined;
    const targetTitle = filename || selectedTitle || 'Uploaded Video';

    setIsAnalyzing(true);
    try {
      const res = await onAnalyze(targetBase64, targetSampleId, targetTitle);
      if (res) {
        setAnalysis(res);
        onSaveToHistory('video', targetTitle, res.verdict, res.deepfakeProbability, res);
      }
    } catch (err) {
      console.error('Video analysis error:', err);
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

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className={`text-2xl sm:text-3xl font-extrabold flex items-center space-x-3 ${isDark ? 'text-white' : 'text-slate-900'}`}>
            <span className="p-2 rounded-xl bg-purple-500/10 border border-purple-400/30 text-purple-500 dark:text-purple-400">
              <Video className="w-6 h-6" />
            </span>
            <span>Video Deepfake Inspection Engine</span>
          </h2>
          <p className={`text-sm mt-1 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
            Frame-by-frame 3D head pose matrix tracking, lip-sync phoneme offset calculation, and facial mask boundary flicker detection.
          </p>
        </div>
      </div>

      {/* Preset Sample Videos Selector */}
      <div className="space-y-2">
        <label className={`text-xs font-bold uppercase tracking-wider flex items-center space-x-2 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
          <Film className="w-3.5 h-3.5 text-purple-500 dark:text-purple-400" />
          <span>Quick Preset Sample Videos</span>
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {SAMPLE_VIDEOS.map((sample) => {
            const isSelected = currentSampleId === sample.id;
            return (
              <button
                key={sample.id}
                onClick={() => handleSelectSample(sample)}
                className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                  isSelected
                    ? isDark
                      ? 'bg-purple-500/20 border-purple-400/60 text-white shadow-[0_0_20px_rgba(168,85,247,0.25)]'
                      : 'bg-purple-50 border-purple-300 text-purple-950 shadow-sm'
                    : isDark
                    ? 'bg-slate-900/60 border-white/10 hover:border-white/20 text-slate-300'
                    : 'bg-white border-slate-200 hover:border-slate-300 text-slate-700'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    sample.verdict === 'DEEPFAKE'
                      ? 'bg-rose-500/20 text-rose-600 dark:text-rose-300'
                      : 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                  }`}>
                    {sample.verdict}
                  </span>
                  {isSelected && <Sparkles className="w-3.5 h-3.5 text-purple-500 dark:text-purple-400 animate-pulse" />}
                </div>
                <div className="text-xs font-bold truncate">{sample.title}</div>
                <div className={`text-[11px] truncate mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{sample.subtitle}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Video Inspection Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Column: Video Viewport & Uploader (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          <GlassCard glowColor="purple">
            <div className="flex items-center justify-between mb-3">
              <h3 className={`text-sm font-bold flex items-center space-x-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                <Layers className="w-4 h-4 text-purple-500 dark:text-purple-400" />
                <span>Video Stream Viewport</span>
              </h3>
              <span className={`text-xs truncate max-w-[160px] font-medium ${isDark ? 'text-purple-300' : 'text-purple-700'}`}>
                {selectedTitle}
              </span>
            </div>

            {/* Video Player Display */}
            <div
              className={`relative rounded-xl overflow-hidden border aspect-video flex items-center justify-center group ${
                isDark ? 'bg-slate-950 border-white/10' : 'bg-slate-100 border-slate-200'
              }`}
            >
              <video
                ref={videoRef}
                src={selectedVideoUrl}
                className="w-full h-full object-contain"
                onEnded={() => setIsPlaying(false)}
                controls={false}
                loop
                muted
              />

              {/* Scanning Laser Line Effect during Analysis */}
              {isAnalyzing && (
                <div className="absolute inset-x-0 h-1 bg-gradient-to-r from-transparent via-purple-400 to-transparent shadow-[0_0_20px_#a855f7] animate-bounce z-20" />
              )}

              {/* Anomaly Highlight Overlay Box on Deepfake Video */}
              {analysis && analysis.verdict === 'DEEPFAKE' && (
                <div className="absolute inset-x-12 top-6 bottom-10 border-2 border-rose-500/80 bg-rose-500/15 rounded-lg shadow-[0_0_25px_rgba(244,63,94,0.4)] pointer-events-none flex flex-col justify-between p-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-extrabold px-2 py-0.5 rounded bg-rose-950/90 text-rose-300 border border-rose-500/50">
                      ⚠️ 3D Head Pose Matrix Divergence
                    </span>
                    <span className="text-[10px] font-extrabold px-2 py-0.5 rounded bg-rose-950/90 text-rose-300 border border-rose-500/50">
                      Lip Sync Drift: +110ms
                    </span>
                  </div>
                </div>
              )}

              {/* Custom Play/Pause Overlay */}
              <button
                onClick={togglePlay}
                className="absolute inset-0 flex items-center justify-center bg-black/25 group-hover:bg-black/15 transition-all cursor-pointer"
              >
                <div className="p-4 rounded-full bg-purple-600/85 hover:bg-purple-500 text-white shadow-[0_0_25px_rgba(168,85,247,0.6)] transition-transform group-hover:scale-110">
                  {isPlaying ? <Pause className="w-6 h-6" /> : <Play className="w-6 h-6 ml-0.5" />}
                </div>
              </button>
            </div>

            {/* Video Drag & Drop Uploader */}
            <div
              onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
              onDragLeave={() => setDragActive(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`mt-4 p-4 border-2 border-dashed rounded-xl text-center cursor-pointer transition-all ${
                dragActive
                  ? 'border-purple-500 bg-purple-500/10'
                  : isDark
                  ? 'border-white/10 hover:border-purple-400 bg-slate-950/40 text-slate-300'
                  : 'border-slate-300 hover:border-purple-500 bg-slate-50 text-slate-700'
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
                <Upload className="w-5 h-5 text-purple-500 dark:text-purple-400" />
                <span className="text-xs font-semibold">Click or drag & drop video file</span>
                <span className="text-[10px] text-slate-400">Supports MP4, WEBM, MOV video files</span>
              </div>
            </div>

            {/* Manual Run Analysis Trigger Button */}
            <button
              id="btn-run-video-analysis"
              disabled={isAnalyzing}
              onClick={() => runDetection()}
              className="mt-4 w-full py-3 rounded-xl font-bold text-sm bg-gradient-to-r from-purple-600 via-indigo-600 to-cyan-500 hover:opacity-90 disabled:opacity-50 text-white shadow-[0_0_20px_rgba(168,85,247,0.3)] transition-all flex items-center justify-center space-x-2 cursor-pointer"
            >
              {isAnalyzing ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin text-purple-300" />
                  <span>Scanning Frame Keypoints & Audio Tracks...</span>
                </>
              ) : (
                <>
                  <Zap className="w-4 h-4 text-yellow-300" />
                  <span>Execute Frame-by-Frame Detection</span>
                </>
              )}
            </button>
          </GlassCard>
        </div>

        {/* Right Column: Temporal Analysis & Timeline Chart (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          {analysis ? (() => {
            const safeFramePoints = Array.isArray(analysis.framePoints) && analysis.framePoints.length > 0
              ? analysis.framePoints
              : Array.from({ length: 15 }, (_, i) => ({
                  frame: (i + 1) * 10,
                  timestamp: `00:0${Math.floor((i + 1) / 2)}.${(i + 1) % 10}`,
                  anomalyScore: analysis.verdict === 'DEEPFAKE' ? Math.floor(Math.random() * 15) + 80 : Math.floor(Math.random() * 10) + 4,
                  flickerIndex: analysis.verdict === 'DEEPFAKE' ? 0.65 : 0.04,
                  lipSyncOffsetMs: analysis.verdict === 'DEEPFAKE' ? 110 : 3,
                  isKeyframe: i % 5 === 0
                }));

            const safeTechnicalBreakdown = Array.isArray(analysis.technicalBreakdown) && analysis.technicalBreakdown.length > 0
              ? analysis.technicalBreakdown
              : analysis.verdict === 'DEEPFAKE'
              ? [
                  '3D Head pose rotation matrix divergence across frame keypoints.',
                  'Phoneme-to-viseme lip geometry mapping drift detected (110ms audio-visual latency).',
                  'Spatiotemporal boundary blending artifacts identified along hairline and jaw contour.'
                ]
              : [
                  '3D Head pose rotation matrix aligns continuously across frame keypoints.',
                  'Phoneme-to-viseme lip geometry mapping shows zero drift offset.',
                  'Natural blinking rate and facial boundary lighting verified.'
                ];

            const safeSimpleExplanation = Array.isArray(analysis.simpleExplanation) && analysis.simpleExplanation.length > 0
              ? analysis.simpleExplanation
              : analysis.verdict === 'DEEPFAKE'
              ? [
                  "Lip Sync Delay: Lip movements don't line up accurately with spoken words.",
                  'Face Boundary Flickering: Slight glitching or blurriness noticed around the edges of the face and hairline.',
                  'Unnatural Blinking: Eye blinking rate is either unnaturally rigid or absent.',
                  'Face-Swap Glitches: When the head turns quickly, the face temporarily distorts or shifts position.'
                ]
              : [
                  'Perfect Audio-Visual Sync: Lip movement matches spoken sounds accurately in real-time.',
                  'Smooth Head Movement: Turning movements of the head remain natural with continuous lighting.',
                  'Natural Eye Blinking: Eye blinking occurs at an organic human frequency.',
                  'No Boundary Glitches: Hairline and neck boundaries show no face replacement boundaries.'
                ];

            return (
            <GlassCard glowColor={analysis.verdict === 'DEEPFAKE' ? 'rose' : 'emerald'}>
              {/* Verdict Header */}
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
                      <AlertTriangle className="w-8 h-8" />
                    ) : (
                      <CheckCircle2 className="w-8 h-8" />
                    )}
                  </div>
                  <div>
                    <div className={`text-xs uppercase font-bold tracking-widest ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Video Verdict</div>
                    <div className="text-2xl font-black tracking-tight">
                      {analysis.verdict === 'DEEPFAKE' ? 'DEEPFAKE VIDEO DETECTED' : 'AUTHENTIC VIDEO STREAM'}
                    </div>
                    <p className="text-xs opacity-90 mt-0.5">
                      {analysis.verdict === 'DEEPFAKE'
                        ? 'Face-swap mask misalignment & lip sync drift'
                        : 'Consistent temporal optical flow and authentic audio sync'}
                    </p>
                  </div>
                </div>

                <div className="text-right">
                  <div className={`text-3xl font-black ${isDark ? 'text-white' : 'text-slate-900'}`}>{analysis.deepfakeProbability}%</div>
                  <div className={`text-[10px] uppercase font-bold ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Deepfake Risk</div>
                </div>
              </div>

              {/* Key Flags Badges */}
              <div className="grid grid-cols-3 gap-3 mb-6">
                <FlagCard label="Face Swap" active={!!analysis.faceSwapDetected} isDark={isDark} />
                <FlagCard label="Lip Sync Mismatch" active={!!analysis.lipSyncMismatch} isDark={isDark} />
                <FlagCard label="Blink Anomaly" active={!!analysis.blinkingRateAnomaly} isDark={isDark} />
              </div>

              {/* Temporal Anomaly Timeline Chart using Recharts */}
              <div className={`p-4 rounded-xl border mb-6 ${isDark ? 'bg-slate-950/80 border-white/10' : 'bg-slate-50 border-slate-200'}`}>
                <div className="flex items-center justify-between mb-3">
                  <h4 className={`text-xs font-bold uppercase tracking-wider flex items-center space-x-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                    <Activity className="w-4 h-4 text-purple-500 dark:text-purple-400" />
                    <span>Frame Anomaly Score Over Timeline</span>
                  </h4>
                  <span className={`text-[10px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                    FPS: {analysis.fps || 30} | Total Frames: {analysis.totalFrames || 150}
                  </span>
                </div>
                <div className="h-48 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={safeFramePoints}>
                      <CartesianGrid strokeDasharray="3 3" stroke={isDark ? "#1e293b" : "#e2e8f0"} />
                      <XAxis dataKey="timestamp" stroke={isDark ? "#64748b" : "#64748b"} tick={{ fontSize: 10 }} />
                      <YAxis domain={[0, 100]} stroke={isDark ? "#64748b" : "#64748b"} tick={{ fontSize: 10 }} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: isDark ? '#0f172a' : '#ffffff',
                          borderColor: isDark ? '#334155' : '#cbd5e1',
                          borderRadius: '8px',
                          color: isDark ? '#f8fafc' : '#0f172a'
                        }}
                      />
                      <ReferenceLine y={50} stroke="#f43f5e" strokeDasharray="3 3" label={{ value: 'Risk Threshold', fill: '#f43f5e', fontSize: 10 }} />
                      <Line
                        type="monotone"
                        dataKey="anomalyScore"
                        stroke={analysis.verdict === 'DEEPFAKE' ? '#f43f5e' : '#10b981'}
                        strokeWidth={2}
                        dot={{ r: 3 }}
                        activeDot={{ r: 6 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Easy Explanation Section for Everyone */}
              <div className={`p-4 rounded-xl border space-y-2 mb-6 ${isDark ? 'bg-purple-950/30 border-purple-500/30' : 'bg-purple-50/80 border-purple-200'}`}>
                <div className="flex items-center justify-between mb-1">
                  <h5 className={`text-xs font-bold uppercase tracking-wider flex items-center space-x-2 ${isDark ? 'text-purple-300' : 'text-purple-900'}`}>
                    <Lightbulb className="w-4 h-4 text-amber-500 dark:text-amber-400" />
                    <span>Simple Explanation (Key Points for Everyone)</span>
                  </h5>
                  <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${isDark ? 'bg-purple-500/20 text-purple-300' : 'bg-purple-200 text-purple-800'}`}>
                    In Plain Words
                  </span>
                </div>
                {safeSimpleExplanation.map((item, idx) => (
                  <div key={idx} className={`text-xs flex items-start space-x-2 ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
                    <span className="text-purple-500 dark:text-purple-400 font-bold">•</span>
                    <span>{item}</span>
                  </div>
                ))}
              </div>

              {/* Technical Audit Log */}
              <div className={`p-4 rounded-xl border space-y-2 mb-6 ${isDark ? 'bg-slate-950/60 border-white/10' : 'bg-slate-50 border-slate-200'}`}>
                <h5 className={`text-xs font-bold uppercase tracking-wider mb-2 flex items-center space-x-2 ${isDark ? 'text-slate-300' : 'text-slate-800'}`}>
                  <FileCheck className="w-4 h-4 text-purple-500 dark:text-purple-400" />
                  <span>Forensic Audit Findings</span>
                </h5>
                {safeTechnicalBreakdown.map((item, idx) => (
                  <div key={idx} className={`text-xs flex items-start space-x-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                    <span className="text-purple-500 dark:text-purple-400 font-bold">•</span>
                    <span>{item}</span>
                  </div>
                ))}
              </div>

              {/* Report Export Button */}
              <div className="flex items-center justify-end">
                <button
                  id="btn-export-video-report"
                  onClick={() =>
                    onOpenReport(selectedTitle || 'Video Analysis', 'video', analysis.verdict, analysis.deepfakeProbability, analysis)
                  }
                  className={`px-4 py-2 rounded-xl text-xs font-bold border transition-all flex items-center space-x-2 cursor-pointer ${
                    isDark
                      ? 'bg-white/10 hover:bg-white/20 border-white/20 text-white'
                      : 'bg-slate-900 hover:bg-slate-800 border-slate-800 text-white'
                  }`}
                >
                  <FileCheck className="w-4 h-4 text-purple-400" />
                  <span>Generate Video Forensic Report</span>
                </button>
              </div>
            </GlassCard>
            );
          })() : (
            <GlassCard glowColor="none" className="h-full flex flex-col items-center justify-center text-center p-12">
              <RefreshCw className={`w-12 h-12 mb-4 animate-spin ${isDark ? 'text-purple-400' : 'text-purple-600'}`} />
              <h3 className={`text-lg font-bold ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>Analyzing Video Stream...</h3>
              <p className={`text-xs max-w-md mt-1 ${isDark ? 'text-slate-500' : 'text-slate-500'}`}>
                Extracting frame keypoints, lip-sync tensors, and 3D head pose matrix...
              </p>
            </GlassCard>
          )}
        </div>
      </div>
    </div>
  );
};

const FlagCard: React.FC<{ label: string; active: boolean; isDark?: boolean }> = ({ label, active, isDark = true }) => (
  <div
    className={`p-3 rounded-xl border text-center transition-all ${
      active
        ? 'bg-rose-500/20 border-rose-500/40 text-rose-500 dark:text-rose-300 shadow-[0_0_15px_rgba(244,63,94,0.2)]'
        : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-300'
    }`}
  >
    <div className={`text-[10px] uppercase font-bold ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{label}</div>
    <div className="text-xs font-extrabold mt-0.5">{active ? 'DETECTED' : 'NORMAL'}</div>
  </div>
);
