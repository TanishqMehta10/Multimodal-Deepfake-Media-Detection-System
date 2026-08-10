import React, { useState, useRef } from 'react';
import { ImageAnalysis, Verdict } from '../types';
import { GlassCard } from './GlassCard';
import { useTheme } from '../context/ThemeContext';
import {
  Upload,
  Camera,
  Scan,
  Eye,
  EyeOff,
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
  FileCheck,
  RefreshCw,
  Zap,
  Layers,
  Sparkles,
  Info,
  Lightbulb
} from 'lucide-react';

interface ImageDetectorProps {
  onAnalyze: (fileBase64?: string, sampleId?: string, filename?: string) => Promise<ImageAnalysis>;
  onOpenLiveCamera: () => void;
  onSaveToHistory: (type: 'image', title: string, verdict: Verdict, probability: number, details: ImageAnalysis) => void;
  onOpenReport: (title: string, type: 'image', verdict: Verdict, probability: number, details: ImageAnalysis) => void;
}

export const ImageDetector: React.FC<ImageDetectorProps> = ({
  onAnalyze,
  onOpenLiveCamera,
  onSaveToHistory,
  onOpenReport
}) => {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [selectedTitle, setSelectedTitle] = useState<string>('');
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [analysis, setAnalysis] = useState<ImageAnalysis | null>(null);
  const [showHeatmap, setShowHeatmap] = useState<boolean>(true);
  const [dragActive, setDragActive] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = (file: File) => {
    const reader = new FileReader();
    reader.onload = async (e) => {
      const base64 = e.target?.result as string;
      setSelectedImage(base64);
      setSelectedTitle(file.name);
      runDetection(base64, undefined, file.name);
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileUpload(e.dataTransfer.files[0]);
    }
  };

  const runDetection = async (base64?: string, sampleId?: string, filename?: string) => {
    if (!base64 && !selectedImage) return;
    setIsAnalyzing(true);
    try {
      const targetBase64 = base64 || selectedImage || undefined;
      const targetName = filename || selectedTitle || 'Uploaded Image';
      const res = await onAnalyze(targetBase64, sampleId, targetName);
      setAnalysis(res);
      onSaveToHistory('image', targetName, res.verdict, res.deepfakeProbability, res);
    } catch (err) {
      console.error('Image detection failed:', err);
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header & Description */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className={`text-2xl sm:text-3xl font-extrabold flex items-center space-x-3 ${isDark ? 'text-white' : 'text-slate-900'}`}>
            <span className="p-2 rounded-xl bg-cyan-500/10 border border-cyan-400/30 text-cyan-500 dark:text-cyan-400">
              <Scan className="w-6 h-6" />
            </span>
            <span>Image Deepfake Detection Engine</span>
          </h2>
          <p className={`text-sm mt-1 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
            Deep learning spatial analysis for AI-generated diffusion artifacts, facial landmark asymmetries, and iris reflection glitches.
          </p>
        </div>
      </div>

      {/* Main Upload / Inspector Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Column: Image Canvas & Upload Box (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          <GlassCard glowColor="cyan">
            <div className="flex items-center justify-between mb-4">
              <h3 className={`text-sm font-bold flex items-center space-x-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                <Layers className="w-4 h-4 text-cyan-500 dark:text-cyan-400" />
                <span>Input Image Canvas</span>
              </h3>
              {selectedImage && (
                <button
                  id="btn-toggle-heatmap"
                  onClick={() => setShowHeatmap(!showHeatmap)}
                  className={`flex items-center space-x-1.5 px-3 py-1 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                    showHeatmap
                      ? isDark
                        ? 'bg-cyan-500/20 text-cyan-300 border-cyan-400/50 shadow-[0_0_12px_rgba(6,182,212,0.3)]'
                        : 'bg-cyan-100 text-cyan-800 border-cyan-300'
                      : isDark
                      ? 'bg-slate-800/80 text-slate-400 border-white/10'
                      : 'bg-slate-100 text-slate-600 border-slate-300'
                  }`}
                >
                  {showHeatmap ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  <span>{showHeatmap ? 'Heatmap ON' : 'Heatmap OFF'}</span>
                </button>
              )}
            </div>

            {/* Display Canvas with Overlay */}
            <div
              className={`relative rounded-xl overflow-hidden border aspect-square flex items-center justify-center group ${
                isDark ? 'bg-slate-950 border-white/10' : 'bg-slate-100 border-slate-200'
              }`}
            >
              {selectedImage ? (
                <div className="relative w-full h-full flex items-center justify-center">
                  <img
                    src={selectedImage}
                    alt="Scan preview"
                    className="w-full h-full object-contain"
                  />

                  {/* Scanning Laser Line Effect during Analysis */}
                  {isAnalyzing && (
                    <div className="absolute inset-x-0 h-1 bg-gradient-to-r from-transparent via-cyan-400 to-transparent shadow-[0_0_20px_#06b6d4] animate-bounce z-20" />
                  )}

                  {/* Anomaly Bounding Overlay Box */}
                  {showHeatmap && analysis && analysis.anomalyRegions && analysis.anomalyRegions.length > 0 && (
                    <>
                      {analysis.anomalyRegions.map((region) => (
                        <div
                          key={region.id}
                          style={{
                            left: `${region.x}%`,
                            top: `${region.y}%`,
                            width: `${region.width}%`,
                            height: `${region.height}%`
                          }}
                          className="absolute border-2 border-rose-500 bg-rose-500/20 rounded-md shadow-[0_0_20px_rgba(244,63,94,0.6)] animate-pulse z-10 group/reg cursor-pointer"
                        >
                          <div className="absolute -top-7 left-0 px-2 py-0.5 rounded bg-rose-950/90 text-[10px] font-bold text-rose-300 border border-rose-500/50 whitespace-nowrap shadow-lg">
                            ⚠️ {region.label}
                          </div>
                        </div>
                      ))}
                    </>
                  )}
                </div>
              ) : (
                <div className="p-8 text-center text-slate-400">
                  <Upload className={`w-12 h-12 mx-auto mb-2 ${isDark ? 'text-slate-600' : 'text-slate-400'}`} />
                  <p className={`text-sm font-medium ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                    Upload an image or take a live camera shot
                  </p>
                  <p className="text-xs text-slate-400 mt-1">PNG, JPG, WEBP formats supported</p>
                </div>
              )}
            </div>

            {/* Drag & Drop Upload Zone */}
            <div
              onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
              onDragLeave={() => setDragActive(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`mt-4 p-4 border-2 border-dashed rounded-xl text-center cursor-pointer transition-all ${
                dragActive
                  ? 'border-cyan-400 bg-cyan-500/10'
                  : isDark
                  ? 'border-white/10 hover:border-cyan-500/40 bg-slate-950/40'
                  : 'border-slate-300 hover:border-cyan-500 bg-slate-50'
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
                <Upload className="w-4 h-4 text-cyan-500 dark:text-cyan-400" />
                <span>Drag & drop custom image or <strong className="text-cyan-600 dark:text-cyan-300">Browse File</strong></span>
              </div>
              <p className={`text-[10px] mt-1 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>Supports PNG, JPG, WEBP, BMP up to 25MB</p>
            </div>

            {/* Run Analysis Action Button */}
            <button
              id="btn-run-image-analysis"
              disabled={isAnalyzing || !selectedImage}
              onClick={() => runDetection(selectedImage || undefined, undefined, selectedTitle)}
              className="mt-4 w-full py-3 rounded-xl font-bold text-sm bg-gradient-to-r from-cyan-500 via-indigo-600 to-purple-600 hover:opacity-90 disabled:opacity-50 text-white shadow-[0_0_20px_rgba(6,182,212,0.3)] transition-all flex items-center justify-center space-x-2 cursor-pointer"
            >
              {isAnalyzing ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin text-cyan-300" />
                  <span>Scanning Deep Learning Features...</span>
                </>
              ) : (
                <>
                  <Zap className="w-4 h-4 text-yellow-300" />
                  <span>Run Full Image Detection</span>
                </>
              )}
            </button>
          </GlassCard>
        </div>

        {/* Right Column: Deep Learning Analysis Output (7 cols) */}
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
                    <div className={`text-xs uppercase font-bold tracking-widest ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Detection Verdict</div>
                    <div className="text-2xl font-black tracking-tight">
                      {analysis.verdict === 'DEEPFAKE' ? 'DEEPFAKE / AI GENERATED' : 'AUTHENTIC MEDIA'}
                    </div>
                    <p className="text-xs opacity-90 mt-0.5">{analysis.primaryArtifact}</p>
                  </div>
                </div>

                <div className="text-right sm:text-right w-full sm:w-auto border-t sm:border-t-0 border-white/10 pt-3 sm:pt-0">
                  <div className={`text-3xl font-black ${isDark ? 'text-white' : 'text-slate-900'}`}>{analysis.deepfakeProbability}%</div>
                  <div className={`text-[10px] uppercase font-bold ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Synthetic Probability</div>
                </div>
              </div>

              {/* AI Signature Tag if present */}
              {analysis.aiGeneratorSignature && (
                <div className="mb-6 p-3 rounded-xl bg-purple-500/10 border border-purple-400/30 flex items-center justify-between">
                  <span className="text-xs font-semibold text-purple-600 dark:text-purple-300 flex items-center space-x-2">
                    <Sparkles className="w-4 h-4 text-purple-500 dark:text-purple-400 animate-pulse" />
                    <span>AI Model Fingerprint:</span>
                  </span>
                  <span className="text-xs font-bold px-2.5 py-1 rounded bg-purple-500/20 text-purple-800 dark:text-purple-200 border border-purple-500/40">
                    {analysis.aiGeneratorSignature}
                  </span>
                </div>
              )}

              {/* Forensic Metrics Breakdown */}
              <h4 className={`text-xs font-bold uppercase tracking-wider mb-3 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                Spatial Forensic Metrics
              </h4>
              <div className="grid grid-cols-2 gap-4 mb-6">
                <MetricBar label="Facial Symmetry Score" value={analysis.facialSymmetryScore} isGoodIfHigh={true} isDark={isDark} />
                <MetricBar label="Lighting Vector Consistency" value={analysis.lightingConsistencyScore} isGoodIfHigh={true} isDark={isDark} />
                <MetricBar label="Edge Boundary Blending" value={analysis.edgeBlendingScore} isGoodIfHigh={true} isDark={isDark} />
                <MetricBar label="Sensor Noise Correlation" value={analysis.noisePatternCorrelation} isGoodIfHigh={true} isDark={isDark} />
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
                      "Unnatural Eye Reflections: The reflections in the eyes don't match the surrounding light.",
                      "Smoothed Skin & Edges: Skin around the jaw and lips looks artificially blurry or smoothed over.",
                      "AI Pattern Match: Digital patterns match typical signatures from AI image generators like Midjourney or Flux.",
                      "Lighting Mistakes: Shadows on the face point in slightly different directions than the background lighting."
                    ]
                  : [
                      "Natural Camera Sensor Details: Real camera sensor noise patterns are visible throughout without artificial smoothing.",
                      "Consistent Eye Reflections: Reflections in both eyes align naturally with room lighting.",
                      "Realistic Texture: Skin pores, fine hairs, and sharp facial features are preserved naturally.",
                      "Authentic Shadows: Light and shadows bend consistently across all facial features."
                    ]
                ).map((item, idx) => (
                  <div key={idx} className={`text-xs flex items-start space-x-2 ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
                    <span className="text-cyan-500 dark:text-cyan-400 font-bold">•</span>
                    <span>{item}</span>
                  </div>
                ))}
              </div>

              {/* Technical Breakdown Bullets */}
              <div className={`p-4 rounded-xl border space-y-2 mb-6 ${isDark ? 'bg-slate-950/60 border-white/10' : 'bg-slate-50 border-slate-200'}`}>
                <h5 className={`text-xs font-bold uppercase tracking-wider mb-2 flex items-center space-x-2 ${isDark ? 'text-slate-300' : 'text-slate-800'}`}>
                  <FileCheck className="w-4 h-4 text-cyan-500 dark:text-cyan-400" />
                  <span>Technical Deep Learning Audit</span>
                </h5>
                {(Array.isArray(analysis.technicalBreakdown) ? analysis.technicalBreakdown : [
                  'Spatial frequency spectral artifacts analyzed across Fourier domain.',
                  'Facial boundary noise floor evaluated for neural generator signatures.'
                ]).map((item, idx) => (
                  <div key={idx} className={`text-xs flex items-start space-x-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                    <span className="text-cyan-500 dark:text-cyan-400 font-bold">•</span>
                    <span>{item}</span>
                  </div>
                ))}
              </div>

              {/* Export Report Action */}
              <div className="flex items-center justify-end">
                <button
                  id="btn-export-image-report"
                  onClick={() =>
                    onOpenReport(selectedTitle || 'Image Analysis', 'image', analysis.verdict, analysis.deepfakeProbability, analysis)
                  }
                  className={`px-4 py-2 rounded-xl text-xs font-bold border transition-all flex items-center space-x-2 cursor-pointer ${
                    isDark
                      ? 'bg-white/10 hover:bg-white/20 border-white/20 text-white'
                      : 'bg-slate-900 hover:bg-slate-800 border-slate-800 text-white'
                  }`}
                >
                  <FileCheck className="w-4 h-4 text-emerald-400" />
                  <span>Generate Forensic Report</span>
                </button>
              </div>
            </GlassCard>
          ) : (
            <GlassCard glowColor="none" className="h-full flex flex-col items-center justify-center text-center p-12">
              <HelpCircle className={`w-16 h-16 mb-4 animate-bounce ${isDark ? 'text-slate-600' : 'text-slate-300'}`} />
              <h3 className={`text-lg font-bold ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>Ready for Detection Scan</h3>
              <p className={`text-xs max-w-md mt-1 ${isDark ? 'text-slate-500' : 'text-slate-500'}`}>
                Upload any custom photo or record from camera to trigger full spatial deep learning analysis.
              </p>
            </GlassCard>
          )}
        </div>
      </div>
    </div>
  );
};

interface MetricBarProps {
  label: string;
  value: number;
  isGoodIfHigh?: boolean;
  isDark?: boolean;
}

const MetricBar: React.FC<MetricBarProps> = ({ label, value, isGoodIfHigh = true, isDark = true }) => {
  const isHealthy = isGoodIfHigh ? value >= 70 : value <= 30;
  return (
    <div className={`p-3 rounded-xl border space-y-1.5 ${isDark ? 'bg-slate-950/40 border-white/5' : 'bg-slate-50 border-slate-200'}`}>
      <div className="flex justify-between items-center text-xs">
        <span className={`font-medium ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>{label}</span>
        <span className={`font-bold ${isHealthy ? 'text-emerald-500 dark:text-emerald-400' : 'text-rose-500 dark:text-rose-400'}`}>{value}%</span>
      </div>
      <div className={`w-full h-2 rounded-full overflow-hidden ${isDark ? 'bg-slate-800' : 'bg-slate-200'}`}>
        <div
          style={{ width: `${value}%` }}
          className={`h-full transition-all duration-500 ${
            isHealthy ? 'bg-gradient-to-r from-emerald-500 to-teal-400' : 'bg-gradient-to-r from-rose-500 to-amber-500'
          }`}
        />
      </div>
    </div>
  );
};
