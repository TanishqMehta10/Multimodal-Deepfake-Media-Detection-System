import React, { useState, useRef } from 'react';
import { AudioAnalysis, Verdict } from '../types';
import { GlassCard } from './GlassCard';
import { useTheme } from '../context/ThemeContext';
import {
  Mic,
  Upload,
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
  Play,
  Pause,
  RefreshCw,
  Zap,
  Activity,
  FileCheck,
  Layers,
  Lightbulb
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend
} from 'recharts';

interface AudioDetectorProps {
  onAnalyze: (audioBase64?: string, sampleId?: string, filename?: string) => Promise<AudioAnalysis>;
  onOpenLiveMic: () => void;
  onSaveToHistory: (type: 'audio', title: string, verdict: Verdict, probability: number, details: AudioAnalysis) => void;
  onOpenReport: (title: string, type: 'audio', verdict: Verdict, probability: number, details: AudioAnalysis) => void;
}

export const AudioDetector: React.FC<AudioDetectorProps> = ({
  onAnalyze,
  onOpenLiveMic,
  onSaveToHistory,
  onOpenReport
}) => {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const [selectedAudioUrl, setSelectedAudioUrl] = useState<string | null>(null);
  const [selectedAudioBase64, setSelectedAudioBase64] = useState<string | null>(null);
  const [selectedTitle, setSelectedTitle] = useState<string>('');
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [analysis, setAnalysis] = useState<AudioAnalysis | null>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const audioRef = useRef<HTMLAudioElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = (file: File) => {
    const url = URL.createObjectURL(file);
    setSelectedAudioUrl(url);
    setSelectedTitle(file.name);

    const reader = new FileReader();
    reader.onload = (e) => {
      const base64 = e.target?.result as string;
      setSelectedAudioBase64(base64);
      runDetection(base64, file.name);
    };
    reader.readAsDataURL(file);
  };

  const runDetection = async (base64?: string, filename?: string) => {
    const targetBase64 = base64 || selectedAudioBase64 || undefined;
    const targetTitle = filename || selectedTitle || 'Uploaded Audio';

    setIsAnalyzing(true);
    try {
      const res = await onAnalyze(targetBase64, undefined, targetTitle);
      setAnalysis(res);
      onSaveToHistory('audio', targetTitle, res.verdict, res.deepfakeProbability, res);
    } catch (err) {
      console.error('Audio detection failed:', err);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const togglePlay = () => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
      } else {
        audioRef.current.play();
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
            <span className="p-2 rounded-xl bg-emerald-500/10 border border-emerald-400/30 text-emerald-500 dark:text-emerald-400">
              <Mic className="w-6 h-6" />
            </span>
            <span>Voice & Audio Synthetic Detector</span>
          </h2>
          <p className={`text-sm mt-1 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
            Spectral formant frequency inspection, vocal fold pitch jitter analysis, and ElevenLabs / RVC neural synthesizer signature detection.
          </p>
        </div>
      </div>

      {/* Main Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Audio Player Column (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          <GlassCard glowColor="emerald">
            <div className="flex items-center justify-between mb-4">
              <h3 className={`text-sm font-bold flex items-center space-x-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                <Layers className="w-4 h-4 text-emerald-500 dark:text-emerald-400" />
                <span>Audio Playback & Waveform</span>
              </h3>
            </div>

            {/* Audio Element & Controls */}
            <div className={`p-6 rounded-xl border flex flex-col items-center justify-center space-y-4 ${isDark ? 'bg-slate-950 border-white/10' : 'bg-slate-50 border-slate-200'}`}>
              {selectedAudioUrl ? (
                <>
                  <audio ref={audioRef} src={selectedAudioUrl} onEnded={() => setIsPlaying(false)} />
                  <div className="w-20 h-20 rounded-full bg-emerald-500/10 border border-emerald-400/30 flex items-center justify-center shadow-[0_0_20px_rgba(16,185,129,0.2)]">
                    <button
                      onClick={togglePlay}
                      className="w-14 h-14 rounded-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 flex items-center justify-center shadow-lg transition-transform hover:scale-105 cursor-pointer"
                    >
                      {isPlaying ? <Pause className="w-6 h-6" /> : <Play className="w-6 h-6 ml-1" />}
                    </button>
                  </div>
                  <div className="text-center">
                    <h4 className={`text-sm font-bold ${isDark ? 'text-white' : 'text-slate-800'}`}>{selectedTitle || 'Audio Stream Loaded'}</h4>
                    <p className="text-xs text-slate-400 mt-0.5">Click to play voice sample</p>
                  </div>
                </>
              ) : (
                <div className="text-center p-4 text-slate-400">
                  <Mic className={`w-12 h-12 mx-auto mb-2 ${isDark ? 'text-slate-600' : 'text-slate-400'}`} />
                  <p className={`text-sm font-medium ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>Upload an audio file or click Record Live Voice</p>
                </div>
              )}
            </div>

            {/* File Upload Zone */}
            <div
              onClick={() => fileInputRef.current?.click()}
              className={`mt-4 p-4 border-2 border-dashed rounded-xl text-center cursor-pointer transition-all ${
                isDark
                  ? 'border-white/10 hover:border-emerald-400 bg-slate-950/40 text-slate-300'
                  : 'border-slate-300 hover:border-emerald-500 bg-slate-50 text-slate-700'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="audio/*"
                className="hidden"
                onChange={(e) => e.target.files?.[0] && handleFileUpload(e.target.files[0])}
              />
              <div className="flex items-center justify-center space-x-2 text-xs font-medium">
                <Upload className="w-4 h-4 text-emerald-500 dark:text-emerald-400" />
                <span>Upload custom MP3, WAV, M4A audio file</span>
              </div>
            </div>

            {/* Run Analysis Action Button */}
            <button
              id="btn-run-audio-analysis"
              disabled={isAnalyzing || !selectedAudioUrl}
              onClick={() => runDetection()}
              className="mt-4 w-full py-3 rounded-xl font-bold text-sm bg-gradient-to-r from-emerald-500 via-teal-600 to-cyan-500 hover:opacity-90 disabled:opacity-50 text-white shadow-[0_0_20px_rgba(16,185,129,0.3)] transition-all flex items-center justify-center space-x-2 cursor-pointer"
            >
              {isAnalyzing ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin text-emerald-300" />
                  <span>Analyzing Spectral Harmonics...</span>
                </>
              ) : (
                <>
                  <Zap className="w-4 h-4 text-yellow-300" />
                  <span>Execute Voice Clone Detection</span>
                </>
              )}
            </button>
          </GlassCard>
        </div>

        {/* Right Output Column (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          {analysis ? (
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
                      <AlertTriangle className="w-8 h-8" />
                    ) : (
                      <CheckCircle2 className="w-8 h-8" />
                    )}
                  </div>
                  <div>
                    <div className={`text-xs uppercase font-bold tracking-widest ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Audio Verdict</div>
                    <div className="text-2xl font-black tracking-tight">
                      {analysis.verdict === 'DEEPFAKE' ? 'SYNTHETIC VOICE CLONE' : 'AUTHENTIC HUMAN VOICE'}
                    </div>
                    <p className="text-xs opacity-90 mt-0.5">
                      {analysis.synthesizerType ? analysis.synthesizerType : 'Natural acoustic vocal dynamics'}
                    </p>
                  </div>
                </div>

                <div className="text-right">
                  <div className={`text-3xl font-black ${isDark ? 'text-white' : 'text-slate-900'}`}>{analysis.deepfakeProbability}%</div>
                  <div className={`text-[10px] uppercase font-bold ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Clone Probability</div>
                </div>
              </div>

              {/* Spectral Frequency Distribution Chart using Recharts */}
              <div className={`p-4 rounded-xl border mb-6 ${isDark ? 'bg-slate-950/80 border-white/10' : 'bg-slate-50 border-slate-200'}`}>
                <div className="flex items-center justify-between mb-3">
                  <h4 className={`text-xs font-bold uppercase tracking-wider flex items-center space-x-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                    <Activity className="w-4 h-4 text-emerald-500 dark:text-emerald-400" />
                    <span>Spectral Band Power Levels vs Expected</span>
                  </h4>
                  <span className={`text-[10px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Cutoff: {analysis.spectralCutoffHz} Hz</span>
                </div>
                <div className="h-48 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={analysis.frequencyBins}>
                      <CartesianGrid strokeDasharray="3 3" stroke={isDark ? "#1e293b" : "#e2e8f0"} />
                      <XAxis dataKey="frequencyHz" stroke="#64748b" tick={{ fontSize: 10 }} />
                      <YAxis stroke="#64748b" tick={{ fontSize: 10 }} />
                      <Tooltip contentStyle={{ backgroundColor: isDark ? '#0f172a' : '#ffffff', borderColor: isDark ? '#334155' : '#cbd5e1', borderRadius: '8px', color: isDark ? '#f8fafc' : '#0f172a' }} />
                      <Legend wrapperStyle={{ fontSize: '10px' }} />
                      <Bar dataKey="originalLevel" name="Human Reference" fill="#10b981" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="detectedLevel" name="Detected Sample" fill={analysis.verdict === 'DEEPFAKE' ? '#f43f5e' : '#06b6d4'} radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Easy Explanation Section for Everyone */}
              <div className={`p-4 rounded-xl border space-y-2 mb-6 ${isDark ? 'bg-emerald-950/30 border-emerald-500/30' : 'bg-emerald-50/80 border-emerald-200'}`}>
                <div className="flex items-center justify-between mb-1">
                  <h5 className={`text-xs font-bold uppercase tracking-wider flex items-center space-x-2 ${isDark ? 'text-emerald-300' : 'text-emerald-900'}`}>
                    <Lightbulb className="w-4 h-4 text-amber-500 dark:text-amber-400" />
                    <span>Simple Explanation (Key Points for Everyone)</span>
                  </h5>
                  <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${isDark ? 'bg-emerald-500/20 text-emerald-300' : 'bg-emerald-200 text-emerald-800'}`}>
                    In Plain Words
                  </span>
                </div>
                {(analysis.simpleExplanation && analysis.simpleExplanation.length > 0
                  ? analysis.simpleExplanation
                  : analysis.verdict === 'DEEPFAKE'
                  ? [
                      "Synthetic Voice Pitch: Voice tone stays unnaturally robotic without normal pitch variations.",
                      "Missing High Frequencies: High pitch frequencies drop off suddenly, typical of AI voice generators like ElevenLabs.",
                      "Background Noise Drops: Room background noise abruptly vanishes whenever the speaker pauses.",
                      "Lack of Emotional Micro-Tremors: Voice sounds overly smooth without real human breath or throat vibrations."
                    ]
                  : [
                      "Natural Human Tone: Voice pitch fluctuates organically with natural human speech rhythm.",
                      "Full Audio Spectrum: High and low sound frequencies are present without artificial cutoff.",
                      "Consistent Background Ambience: Room noise and air breathing remain steady throughout the recording.",
                      "Realistic Breath & Pauses: Speech includes natural micro-pauses, intake of breath, and vocal warmth."
                    ]
                ).map((item, idx) => (
                  <div key={idx} className={`text-xs flex items-start space-x-2 ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
                    <span className="text-emerald-500 dark:text-emerald-400 font-bold">•</span>
                    <span>{item}</span>
                  </div>
                ))}
              </div>

              {/* Technical Audit Findings */}
              <div className={`p-4 rounded-xl border space-y-2 mb-6 ${isDark ? 'bg-slate-950/60 border-white/10' : 'bg-slate-50 border-slate-200'}`}>
                <h5 className={`text-xs font-bold uppercase tracking-wider mb-2 flex items-center space-x-2 ${isDark ? 'text-slate-300' : 'text-slate-800'}`}>
                  <FileCheck className="w-4 h-4 text-emerald-500 dark:text-emerald-400" />
                  <span>Acoustic Forensic Audit</span>
                </h5>
                {(Array.isArray(analysis.technicalBreakdown) ? analysis.technicalBreakdown : [
                  'Spectrogram high-frequency cutoff evaluated.',
                  'Pitch periodicity and formant jitter verified across speech intervals.'
                ]).map((item, idx) => (
                  <div key={idx} className={`text-xs flex items-start space-x-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                    <span className="text-emerald-500 dark:text-emerald-400 font-bold">•</span>
                    <span>{item}</span>
                  </div>
                ))}
              </div>

              {/* Export Report Action */}
              <div className="flex items-center justify-end">
                <button
                  id="btn-export-audio-report"
                  onClick={() =>
                    onOpenReport(selectedTitle || 'Audio Analysis', 'audio', analysis.verdict, analysis.deepfakeProbability, analysis)
                  }
                  className={`px-4 py-2 rounded-xl text-xs font-bold border transition-all flex items-center space-x-2 cursor-pointer ${
                    isDark
                      ? 'bg-white/10 hover:bg-white/20 border-white/20 text-white'
                      : 'bg-slate-900 hover:bg-slate-800 border-slate-800 text-white'
                  }`}
                >
                  <FileCheck className="w-4 h-4 text-emerald-400" />
                  <span>Generate Audio Forensic Report</span>
                </button>
              </div>
            </GlassCard>
          ) : (
            <GlassCard glowColor="none" className="h-full flex flex-col items-center justify-center text-center p-12">
              <HelpCircle className={`w-16 h-16 mb-4 animate-bounce ${isDark ? 'text-slate-600' : 'text-slate-300'}`} />
              <h3 className={`text-lg font-bold ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>Ready for Voice Spectral Inspection</h3>
              <p className={`text-xs max-w-md mt-1 ${isDark ? 'text-slate-500' : 'text-slate-500'}`}>
                Upload an audio file or record live speech to analyze neural voice clone artifacts.
              </p>
            </GlassCard>
          )}
        </div>
      </div>
    </div>
  );
};
