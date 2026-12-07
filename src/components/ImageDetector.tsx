import React, { useState, useRef, useEffect } from 'react';
import { ImageAnalysis, Verdict } from '../types';
import { GlassCard } from './GlassCard';
import { VerdictBanner } from './VerdictBanner';
import { ForensicExplainPanel } from './ForensicExplainPanel';
import { useTheme } from '../context/ThemeContext';
import {
  Upload,
  Camera,
  Scan,
  Eye,
  EyeOff,
  FileCheck,
  RefreshCw,
  Zap,
  Layers,
  AlertCircle,
  Tag
} from 'lucide-react';

interface ImageDetectorProps {
  onAnalyze: (input: { file?: File; base64?: string; filename?: string }) => Promise<ImageAnalysis>;
  onOpenLiveCamera: () => void;
  onSaveToHistory: (type: 'image', title: string, verdict: Verdict, probability: number, details: ImageAnalysis) => void;
  onOpenReport: (title: string, type: 'image', verdict: Verdict, probability: number, details: ImageAnalysis) => void;
  externalScan?: { imageUrl: string; title: string; analysis?: ImageAnalysis; isPending?: boolean; error?: string | null } | null;
}

type CanvasViewMode = 'original' | 'ela' | 'fft' | 'saliency';

export const ImageDetector: React.FC<ImageDetectorProps> = ({
  onAnalyze,
  onOpenLiveCamera,
  onSaveToHistory,
  onOpenReport,
  externalScan
}) => {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const [selectedImageUrl, setSelectedImageUrl] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [selectedTitle, setSelectedTitle] = useState<string>('');
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<ImageAnalysis | null>(null);
  const [showBoxes, setShowBoxes] = useState<boolean>(true);
  const [viewMode, setViewMode] = useState<CanvasViewMode>('original');
  const [activeRegionId, setActiveRegionId] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (externalScan) {
      setSelectedImageUrl(externalScan.imageUrl);
      setSelectedFile(null);
      setSelectedTitle(externalScan.title);
      setAnalysis(externalScan.analysis ?? null);
      setIsAnalyzing(!!externalScan.isPending);
      setErrorMsg(externalScan.error ?? null);
      setViewMode('original');
    }
  }, [externalScan]);

  useEffect(() => {
    return () => {
      if (selectedImageUrl && selectedImageUrl.startsWith('blob:')) {
        URL.revokeObjectURL(selectedImageUrl);
      }
    };
  }, [selectedImageUrl]);

  const handleFileUpload = (file: File) => {
    if (selectedImageUrl && selectedImageUrl.startsWith('blob:')) {
      URL.revokeObjectURL(selectedImageUrl);
    }
    const objUrl = URL.createObjectURL(file);
    setSelectedImageUrl(objUrl);
    setSelectedFile(file);
    setSelectedTitle(file.name);
    setViewMode('original');
    setActiveRegionId(null);
    runDetection({ file, filename: file.name });
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileUpload(e.dataTransfer.files[0]);
    }
  };

  const runDetection = async (override?: { file?: File; base64?: string; filename?: string }) => {
    const fileToScan = override?.file || selectedFile || undefined;
    const base64ToScan = override?.base64 || (!fileToScan && selectedImageUrl?.startsWith('data:') ? selectedImageUrl : undefined);
    const name = override?.filename || selectedTitle || 'Uploaded Image';
    if (!fileToScan && !base64ToScan) return;

    setIsAnalyzing(true);
    setErrorMsg(null);
    try {
      const res = await onAnalyze({ file: fileToScan, base64: base64ToScan, filename: name });
      setAnalysis(res);
      onSaveToHistory('image', name, res.verdict, res.deepfakeProbability, res);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to analyze image. Ensure the FastAPI backend is running.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const displayedImage =
    viewMode === 'ela' && analysis?.elaHeatmapBase64
      ? analysis.elaHeatmapBase64
      : viewMode === 'fft' && analysis?.fftSpectrumBase64
      ? analysis.fftSpectrumBase64
      : viewMode === 'saliency' && analysis?.aiSaliencyBase64
      ? analysis.aiSaliencyBase64
      : selectedImageUrl;

  const headlineMap: Record<Verdict, string> = {
    DEEPFAKE: 'MANIPULATED OR AI-GENERATED IMAGE',
    SUSPICIOUS: 'SUSPICIOUS ANOMALIES DETECTED',
    UNCERTAIN: 'INCONCLUSIVE ANALYSIS',
    AUTHENTIC: 'AUTHENTIC PHOTOGRAPH'
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className={`text-2xl font-extrabold flex items-center space-x-3 ${isDark ? 'text-white' : 'text-slate-900'}`}>
            <span className={`p-2 rounded-xl border ${isDark ? 'bg-sky-500/10 border-sky-500/30 text-sky-400' : 'bg-sky-50 border-sky-200 text-sky-600'}`}>
              <Scan className="w-5 h-5" />
            </span>
            <span>Image & Document Forensic Inspector</span>
          </h2>
          <p className={`text-sm mt-1 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
            Detects AI generation, photo splicing, object removal, clone-stamping, and localized edits with ELA heatmaps & RAG explanations.
          </p>
        </div>

        <button
          onClick={onOpenLiveCamera}
          className={`px-4 py-2 rounded-xl text-xs font-semibold border transition-colors flex items-center space-x-2 cursor-pointer self-start md:self-auto ${
            isDark ? 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-200' : 'bg-white hover:bg-slate-50 border-slate-300 text-slate-800'
          }`}
        >
          <Camera className="w-4 h-4 text-sky-500" />
          <span>Capture Live Camera</span>
        </button>
      </div>

      {errorMsg && (
        <div className={`p-4 rounded-xl border flex items-center space-x-3 text-xs ${isDark ? 'bg-rose-500/10 border-rose-500/40 text-rose-200' : 'bg-rose-50 border-rose-300 text-rose-800'}`}>
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Image Canvas & Upload */}
        <div className="lg:col-span-5 space-y-5">
          <GlassCard>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <h3 className={`text-sm font-bold flex items-center space-x-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                <Layers className="w-4 h-4 text-sky-500" />
                <span>Inspection Viewport</span>
              </h3>

              {selectedImageUrl && (
                <button
                  id="btn-toggle-heatmap"
                  onClick={() => setShowBoxes(!showBoxes)}
                  className={`flex items-center space-x-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border cursor-pointer ${
                    showBoxes
                      ? isDark
                        ? 'bg-sky-500/15 text-sky-300 border-sky-500/40'
                        : 'bg-sky-50 text-sky-800 border-sky-300'
                      : isDark
                      ? 'bg-slate-800 text-slate-400 border-slate-700'
                      : 'bg-slate-100 text-slate-600 border-slate-300'
                  }`}
                >
                  {showBoxes ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  <span>{showBoxes ? 'Boxes ON' : 'Boxes OFF'}</span>
                </button>
              )}
            </div>

            {/* Forensics Layer Switcher */}
            {analysis && (analysis.elaHeatmapBase64 || analysis.fftSpectrumBase64 || analysis.aiSaliencyBase64) && (
              <div className={`grid grid-cols-4 gap-1 p-1 rounded-xl border mb-3 text-xs ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-100 border-slate-200'}`}>
                {(
                  [
                    { id: 'original', label: 'Original', enabled: true },
                    { id: 'ela', label: 'ELA Map', enabled: !!analysis.elaHeatmapBase64 },
                    { id: 'fft', label: '2D FFT', enabled: !!analysis.fftSpectrumBase64 },
                    { id: 'saliency', label: 'AI Focus', enabled: !!analysis.aiSaliencyBase64 }
                  ] as const
                ).map((mode) => (
                  <button
                    key={mode.id}
                    disabled={!mode.enabled}
                    onClick={() => setViewMode(mode.id)}
                    className={`py-1.5 rounded-lg font-semibold transition-colors cursor-pointer disabled:opacity-40 ${
                      viewMode === mode.id
                        ? isDark
                          ? 'bg-sky-600 text-white'
                          : 'bg-white text-slate-900 shadow-xs'
                        : isDark
                        ? 'text-slate-400 hover:text-slate-200'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>
            )}

            {/* Image Display Container */}
            <div className={`relative rounded-xl overflow-hidden border aspect-square flex items-center justify-center ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-100 border-slate-200'}`}>
              {displayedImage ? (
                <div className="relative w-full h-full flex items-center justify-center">
                  <img src={displayedImage} alt="Forensic scan" className="w-full h-full object-contain" />

                  {isAnalyzing && (
                    <div className="absolute inset-0 bg-slate-950/50 backdrop-blur-[1px] flex flex-col items-center justify-center text-white text-xs space-y-2 z-20">
                      <RefreshCw className="w-6 h-6 animate-spin text-sky-400" />
                      <span className="font-semibold">Computing ELA, FFT & RAG Analysis...</span>
                    </div>
                  )}

                  {showBoxes &&
                    viewMode === 'original' &&
                    analysis?.anomalyRegions?.map((region) => {
                      const isActive = activeRegionId === region.id;
                      return (
                        <div
                          key={region.id}
                          onMouseEnter={() => setActiveRegionId(region.id)}
                          onMouseLeave={() => setActiveRegionId(null)}
                          onClick={() => setActiveRegionId(isActive ? null : region.id)}
                          style={{
                            left: `${region.x}%`,
                            top: `${region.y}%`,
                            width: `${region.width}%`,
                            height: `${region.height}%`
                          }}
                          className={`absolute border-2 rounded cursor-pointer z-10 transition-all ${
                            isActive
                              ? 'border-amber-400 bg-amber-400/20 ring-2 ring-amber-400/50'
                              : region.severity === 'HIGH'
                              ? 'border-rose-500 bg-rose-500/15'
                              : 'border-amber-500 bg-amber-500/15'
                          }`}
                        >
                          <div className="absolute -top-6 left-0 px-1.5 py-0.5 rounded bg-slate-950/90 text-[10px] font-bold text-white border border-rose-500/50 whitespace-nowrap">
                            {region.label}
                          </div>
                        </div>
                      );
                    })}
                </div>
              ) : (
                <div className="p-8 text-center text-slate-400">
                  <Upload className="w-10 h-10 mx-auto mb-2 opacity-60" />
                  <p className={`text-sm font-medium ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                    Drop an image or use Live Camera
                  </p>
                  <p className="text-xs text-slate-500 mt-1">PNG, JPG, WEBP, BMP supported</p>
                </div>
              )}
            </div>

            {viewMode === 'ela' && analysis?.elaHeatmapBase64 && (
              <p className={`text-[11px] mt-2 leading-relaxed ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                <strong>ELA Guide:</strong> Bright yellow/orange spots indicate regions that compressed differently (often pasted objects, altered text, or erased areas).
              </p>
            )}
            {viewMode === 'fft' && analysis?.fftSpectrumBase64 && (
              <p className={`text-[11px] mt-2 leading-relaxed ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                <strong>2D FFT Guide:</strong> Symmetric bright dots or grid lines away from the center indicate periodic upsampling artifacts from AI generators.
              </p>
            )}
            {viewMode === 'saliency' && analysis?.aiSaliencyBase64 && (
              <p className={`text-[11px] mt-2 leading-relaxed ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                <strong>AI Focus Guide:</strong> Warm red/yellow areas show where the Vision Transformer concentrated when evaluating authenticity.
              </p>
            )}

            {/* Drag & Drop Upload Zone */}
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
                  ? 'border-sky-400 bg-sky-500/10'
                  : isDark
                  ? 'border-slate-700 hover:border-sky-500/60 bg-slate-950/40'
                  : 'border-slate-300 hover:border-sky-500 bg-slate-50'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => e.target.files?.[0] && handleFileUpload(e.target.files[0])}
              />
              <div className={`flex items-center justify-center space-x-2 text-xs font-medium ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                <Upload className="w-4 h-4 text-sky-500" />
                <span>
                  Drag & drop photo or <strong className="text-sky-500">Browse File</strong>
                </span>
              </div>
            </div>

            <button
              id="btn-run-image-analysis"
              disabled={isAnalyzing || !selectedImageUrl}
              onClick={() => runDetection()}
              className="mt-4 w-full py-2.5 rounded-xl font-bold text-sm bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white transition-colors flex items-center justify-center space-x-2 cursor-pointer"
            >
              {isAnalyzing ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Running Forensic Scan...</span>
                </>
              ) : (
                <>
                  <Zap className="w-4 h-4" />
                  <span>Re-Run Forensic Scan</span>
                </>
              )}
            </button>
          </GlassCard>
        </div>

        {/* Right Column: Verdict, Metrics, Region Explanations & RAG */}
        <div className="lg:col-span-7 space-y-6">
          {analysis ? (
            <GlassCard>
              <VerdictBanner
                verdict={analysis.verdict}
                probability={analysis.deepfakeProbability}
                confidence={analysis.confidence}
                eyebrow="Image Forensic Verdict"
                headline={headlineMap[analysis.verdict]}
                subtitle={analysis.primaryArtifact}
                isDark={isDark}
              />

              {analysis.aiGeneratorSignature && (
                <div className={`mb-5 p-3 rounded-xl border flex items-center justify-between gap-2 text-xs ${isDark ? 'bg-indigo-500/10 border-indigo-500/30 text-indigo-200' : 'bg-indigo-50 border-indigo-200 text-indigo-900'}`}>
                  <span className="font-semibold flex items-center space-x-2">
                    <Tag className="w-4 h-4 text-indigo-500" />
                    <span>Detected Software / Signature:</span>
                  </span>
                  <span className="font-bold">{analysis.aiGeneratorSignature}</span>
                </div>
              )}

              {/* Signal Sub-Scores */}
              <h4 className={`text-xs font-bold uppercase tracking-wider mb-3 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                Signal Integrity Scores (Higher = More Authentic)
              </h4>
              <div className="grid grid-cols-2 gap-3 mb-6">
                <MetricBar label="Compression Uniformity (ELA)" value={analysis.edgeBlendingScore} isDark={isDark} />
                <MetricBar label="Sensor Noise Consistency" value={analysis.noisePatternCorrelation} isDark={isDark} />
                <MetricBar label="FFT Spectral Authenticity" value={analysis.facialSymmetryScore} isDark={isDark} />
                <MetricBar label="Color Channel Physics (Bayer)" value={analysis.lightingConsistencyScore} isDark={isDark} />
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
                  id="btn-export-image-report"
                  onClick={() =>
                    onOpenReport(selectedTitle || 'Image Analysis', 'image', analysis.verdict, analysis.deepfakeProbability, analysis)
                  }
                  className={`px-4 py-2 rounded-xl text-xs font-bold border transition-colors flex items-center space-x-2 cursor-pointer ${
                    isDark ? 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-white' : 'bg-slate-900 hover:bg-slate-800 border-slate-800 text-white'
                  }`}
                >
                  <FileCheck className="w-4 h-4 text-emerald-400" />
                  <span>Generate Forensic Report</span>
                </button>
              </div>
            </GlassCard>
          ) : (
            <GlassCard className="h-full flex flex-col items-center justify-center text-center p-12">
              <Scan className={`w-12 h-12 mb-3 ${isDark ? 'text-slate-600' : 'text-slate-300'}`} />
              <h3 className={`text-base font-bold ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>Ready for Image Inspection</h3>
              <p className="text-xs text-slate-500 max-w-md mt-1">
                Upload any photo, screenshot, or document to inspect compression hotspots, noise continuity, and AI generation signatures.
              </p>
            </GlassCard>
          )}
        </div>
      </div>
    </div>
  );
};

const MetricBar: React.FC<{ label: string; value: number; isDark: boolean }> = ({ label, value, isDark }) => {
  const clamped = Math.max(0, Math.min(100, value));
  const isHealthy = clamped >= 65;
  return (
    <div className={`p-3 rounded-xl border space-y-1.5 ${isDark ? 'bg-slate-950/50 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
      <div className="flex justify-between items-center text-xs gap-2">
        <span className={`font-medium truncate ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>{label}</span>
        <span className={`font-bold tabular-nums ${isHealthy ? 'text-emerald-500' : clamped >= 45 ? 'text-amber-500' : 'text-rose-500'}`}>
          {clamped}%
        </span>
      </div>
      <div className={`w-full h-1.5 rounded-full overflow-hidden ${isDark ? 'bg-slate-800' : 'bg-slate-200'}`}>
        <div
          style={{ width: `${clamped}%` }}
          className={`h-full transition-all duration-300 ${
            isHealthy ? 'bg-emerald-500' : clamped >= 45 ? 'bg-amber-500' : 'bg-rose-500'
          }`}
        />
      </div>
    </div>
  );
};
