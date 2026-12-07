import React, { useState, useRef, useEffect } from 'react';
import { AudioAnalysis, Verdict } from '../types';
import { GlassCard } from './GlassCard';
import { VerdictBanner } from './VerdictBanner';
import { ForensicExplainPanel } from './ForensicExplainPanel';
import { useTheme } from '../context/ThemeContext';
import {
  Mic,
  Upload,
  Play,
  Pause,
  RefreshCw,
  Zap,
  Activity,
  FileCheck,
  Layers,
  Radio,
  AlertCircle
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
  onAnalyze: (input: { file?: File; base64?: string; filename?: string }) => Promise<AudioAnalysis>;
  onOpenLiveMic: () => void;
  onSaveToHistory: (type: 'audio', title: string, verdict: Verdict, probability: number, details: AudioAnalysis) => void;
  onOpenReport: (title: string, type: 'audio', verdict: Verdict, probability: number, details: AudioAnalysis) => void;
  externalScan?: { audioUrl: string; title: string; analysis: AudioAnalysis } | null;
}

export const AudioDetector: React.FC<AudioDetectorProps> = ({
  onAnalyze,
  onOpenLiveMic,
  onSaveToHistory,
  onOpenReport,
  externalScan
}) => {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const [selectedAudioUrl, setSelectedAudioUrl] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [selectedTitle, setSelectedTitle] = useState<string>('');
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<AudioAnalysis | null>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const audioRef = useRef<HTMLAudioElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (externalScan) {
      setSelectedAudioUrl(externalScan.audioUrl);
      setSelectedFile(null);
      setSelectedTitle(externalScan.title);
      setAnalysis(externalScan.analysis);
      setErrorMsg(null);
      setIsPlaying(false);
    }
  }, [externalScan]);

  useEffect(() => {
    return () => {
      if (selectedAudioUrl && selectedAudioUrl.startsWith('blob:')) {
        URL.revokeObjectURL(selectedAudioUrl);
      }
    };
  }, [selectedAudioUrl]);

  const handleFileUpload = (file: File) => {
    if (selectedAudioUrl && selectedAudioUrl.startsWith('blob:')) {
      URL.revokeObjectURL(selectedAudioUrl);
    }
    const url = URL.createObjectURL(file);
    setSelectedAudioUrl(url);
    setSelectedFile(file);
    setSelectedTitle(file.name);
    setIsPlaying(false);
    runDetection({ file, filename: file.name });
  };

  const runDetection = async (override?: { file?: File; base64?: string; filename?: string }) => {
    const fileToScan = override?.file || selectedFile || undefined;
    const base64ToScan = override?.base64 || (!fileToScan && selectedAudioUrl?.startsWith('data:') ? selectedAudioUrl : undefined);
    const title = override?.filename || selectedTitle || 'Uploaded Audio';
    if (!fileToScan && !base64ToScan) return;

    setIsAnalyzing(true);
    setErrorMsg(null);
    try {
      const res = await onAnalyze({ file: fileToScan, base64: base64ToScan, filename: title });
      setAnalysis(res);
      onSaveToHistory('audio', title, res.verdict, res.deepfakeProbability, res);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to analyze audio. Ensure the FastAPI backend is running.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const togglePlay = () => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
      } else {
        audioRef.current.play().catch(() => {});
      }
      setIsPlaying(!isPlaying);
    }
  };

  const headlineMap: Record<Verdict, string> = {
    DEEPFAKE: 'SYNTHETIC VOICE CLONE DETECTED',
    SUSPICIOUS: 'SUSPICIOUS VOCAL ARTIFACTS',
    UNCERTAIN: 'INCONCLUSIVE AUDIO SCAN',
    AUTHENTIC: 'AUTHENTIC HUMAN VOICE'
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className={`text-2xl font-extrabold flex items-center space-x-3 ${isDark ? 'text-white' : 'text-[#101A3C]'}`}>
            <span className={`p-2 rounded-xl border ${isDark ? 'bg-[#0D9488]/20 border-[#0D9488]/45 text-[#5EEAD4]' : 'bg-[#0D9488]/10 border-[#0D9488]/30 text-[#0D9488]'}`}>
              <Mic className="w-5 h-5" />
            </span>
            <span>Voice & Audio Acoustic Forensics</span>
          </h2>
          <p className={`text-sm mt-1 ${isDark ? 'text-slate-300/80' : 'text-slate-600'}`}>
            Measures STFT frequency roll-off, fundamental pitch (F0) jitter, spectral flatness, and silence-gate dropouts.
          </p>
        </div>

        <button
          onClick={onOpenLiveMic}
          className={`px-4 py-2 rounded-xl text-xs font-semibold border transition-colors flex items-center space-x-2 cursor-pointer self-start md:self-auto ${
            isDark ? 'bg-[#101A3C] hover:bg-[#192754] border-[#0D9488]/45 text-slate-100' : 'bg-white hover:bg-[#F0FDFA] border-[#99F6E4] text-[#101A3C]'
          }`}
        >
          <Radio className="w-4 h-4 text-[#0D9488]" />
          <span>Record Live Microphone</span>
        </button>
      </div>

      {errorMsg && (
        <div className={`p-4 rounded-xl border flex items-center space-x-3 text-xs ${isDark ? 'bg-rose-500/10 border-rose-500/40 text-rose-200' : 'bg-rose-50 border-rose-300 text-rose-800'}`}>
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 space-y-5">
          <GlassCard>
            <div className="flex items-center justify-between mb-4">
              <h3 className={`text-sm font-bold flex items-center space-x-2 ${isDark ? 'text-white' : 'text-[#101A3C]'}`}>
                <Layers className="w-4 h-4 text-[#0D9488]" />
                <span>Audio Sample Player</span>
              </h3>
            </div>

            <div className={`p-6 rounded-xl border flex flex-col items-center justify-center space-y-3 ${isDark ? 'bg-[#091029] border-[#223266]' : 'bg-[#F4F7FC] border-[#D8E2F3]'}`}>
              {selectedAudioUrl ? (
                <>
                  <audio ref={audioRef} src={selectedAudioUrl} onEnded={() => setIsPlaying(false)} />
                  <button
                    onClick={togglePlay}
                    className="w-14 h-14 rounded-full bg-[#0D9488] hover:bg-[#0F766E] shadow-[0_8px_20px_-4px_rgba(13,148,136,0.5)] text-white flex items-center justify-center transition-all cursor-pointer"
                  >
                    {isPlaying ? <Pause className="w-6 h-6" /> : <Play className="w-6 h-6 ml-0.5" />}
                  </button>
                  <div className="text-center">
                    <h4 className={`text-sm font-bold ${isDark ? 'text-white' : 'text-slate-800'}`}>{selectedTitle || 'Audio Loaded'}</h4>
                    <p className="text-xs text-slate-500 mt-0.5">Click play to listen to sample</p>
                  </div>
                </>
              ) : (
                <div className="text-center p-4 text-slate-400">
                  <Mic className="w-10 h-10 mx-auto mb-2 opacity-60" />
                  <p className={`text-sm font-medium ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>Upload an audio clip or record live speech</p>
                </div>
              )}
            </div>

            <div
              onClick={() => fileInputRef.current?.click()}
              className={`mt-4 p-4 border-2 border-dashed rounded-xl text-center cursor-pointer transition-colors ${
                isDark ? 'border-[#2B3E7B] hover:border-[#0D9488] bg-[#091029]/60 text-slate-300' : 'border-[#99F6E4] hover:border-[#0D9488] bg-[#F0FDFA] text-slate-700'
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
                <Upload className="w-4 h-4 text-[#0D9488]" />
                <span>Upload WAV, MP3, OGG, FLAC, or M4A</span>
              </div>
            </div>

            <button
              id="btn-run-audio-analysis"
              disabled={isAnalyzing || !selectedAudioUrl}
              onClick={() => runDetection()}
              className="mt-4 w-full py-2.5 rounded-xl font-bold text-sm bg-[#0D9488] hover:bg-[#0F766E] shadow-[0_8px_20px_-4px_rgba(13,148,136,0.45)] disabled:opacity-50 text-white transition-all flex items-center justify-center space-x-2 cursor-pointer"
            >
              {isAnalyzing ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Analyzing Spectral Harmonics...</span>
                </>
              ) : (
                <>
                  <Zap className="w-4 h-4" />
                  <span>Re-Run Voice Scan</span>
                </>
              )}
            </button>
          </GlassCard>
        </div>

        <div className="lg:col-span-7 space-y-6">
          {analysis ? (
            <GlassCard>
              <VerdictBanner
                verdict={analysis.verdict}
                probability={analysis.deepfakeProbability}
                confidence={analysis.confidence}
                eyebrow="Audio Forensic Verdict"
                headline={headlineMap[analysis.verdict]}
                subtitle={analysis.synthesizerType || 'Acoustic waveform & spectral verification'}
                isDark={isDark}
              />

              <div className="grid grid-cols-3 gap-3 mb-6 text-center">
                <div className={`p-3 rounded-xl border ${isDark ? 'bg-[#091029]/80 border-[#223266]' : 'bg-[#F8FAFF] border-[#DCE5F5]'}`}>
                  <div className="text-[10px] uppercase font-bold text-slate-500">85% Cutoff</div>
                  <div className="text-sm font-extrabold mt-0.5">{analysis.spectralCutoffHz} Hz</div>
                </div>
                <div className={`p-3 rounded-xl border ${isDark ? 'bg-[#091029]/80 border-[#223266]' : 'bg-[#F8FAFF] border-[#DCE5F5]'}`}>
                  <div className="text-[10px] uppercase font-bold text-slate-500">Pitch Jitter</div>
                  <div className="text-sm font-extrabold mt-0.5">{analysis.pitchJitter}</div>
                </div>
                <div className={`p-3 rounded-xl border ${isDark ? 'bg-[#091029]/80 border-[#223266]' : 'bg-[#F8FAFF] border-[#DCE5F5]'}`}>
                  <div className="text-[10px] uppercase font-bold text-slate-500">Room Tone</div>
                  <div className="text-sm font-extrabold mt-0.5">{analysis.backgroundNoiseContinuity}%</div>
                </div>
              </div>

              <div className={`p-4 rounded-xl border mb-6 ${isDark ? 'bg-[#091029]/90 border-[#223266]' : 'bg-[#F8FAFF] border-[#DCE5F5]'}`}>
                <div className="flex items-center justify-between mb-3">
                  <h4 className={`text-xs font-bold uppercase tracking-wider flex items-center space-x-2 ${isDark ? 'text-slate-200' : 'text-[#101A3C]'}`}>
                    <Activity className="w-4 h-4 text-[#0D9488]" />
                    <span>Measured Spectral Band Power vs Human Reference</span>
                  </h4>
                </div>
                <div className="h-48 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={analysis.frequencyBins}>
                      <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#1E2C59' : '#e2e8f0'} />
                      <XAxis dataKey="frequencyHz" stroke="#64748b" tick={{ fontSize: 10 }} />
                      <YAxis domain={[0, 100]} stroke="#64748b" tick={{ fontSize: 10 }} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: isDark ? '#101A3C' : '#ffffff',
                          borderColor: isDark ? '#0D9488' : '#cbd5e1',
                          borderRadius: '10px',
                          color: isDark ? '#f8fafc' : '#101A3C',
                          fontSize: '12px'
                        }}
                      />
                      <Legend wrapperStyle={{ fontSize: '11px' }} />
                      <Bar dataKey="originalLevel" name="Human Speech Ref" fill="#06B6D4" radius={[4, 4, 0, 0]} />
                      <Bar
                        dataKey="detectedLevel"
                        name="Measured Audio"
                        fill={analysis.verdict === 'DEEPFAKE' ? '#f43f5e' : '#0D9488'}
                        radius={[4, 4, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <ForensicExplainPanel
                isDark={isDark}
                plainSummary={analysis.plainSummary}
                simpleExplanation={analysis.simpleExplanation}
                ragInsights={analysis.ragInsights}
                technicalBreakdown={analysis.technicalBreakdown}
                analysisMode={analysis.analysisMode}
              />

              <div className="flex items-center justify-end mt-6">
                <button
                  id="btn-export-audio-report"
                  onClick={() =>
                    onOpenReport(selectedTitle || 'Audio Analysis', 'audio', analysis.verdict, analysis.deepfakeProbability, analysis)
                  }
                  className={`px-4 py-2 rounded-xl text-xs font-bold border transition-colors flex items-center space-x-2 cursor-pointer ${
                    isDark ? 'bg-[#2563EB] hover:bg-[#1D4ED8] border-[#3B82F6] text-white' : 'bg-[#101A3C] hover:bg-[#1B2B5E] border-[#101A3C] text-white'
                  }`}
                >
                  <FileCheck className="w-4 h-4 text-[#06B6D4]" />
                  <span>Generate Audio Forensic Report</span>
                </button>
              </div>
            </GlassCard>
          ) : (
            <GlassCard className="h-full flex flex-col items-center justify-center text-center p-12">
              <Mic className={`w-12 h-12 mb-3 ${isDark ? 'text-slate-600' : 'text-slate-300'}`} />
              <h3 className={`text-base font-bold ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>Ready for Voice Inspection</h3>
              <p className="text-xs text-slate-500 max-w-md mt-1">
                Upload an audio recording or capture live microphone audio to inspect spectral roll-off, pitch stability, and vocal synthesis clues.
              </p>
            </GlassCard>
          )}
        </div>
      </div>
    </div>
  );
};
