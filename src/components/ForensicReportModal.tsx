import React from 'react';
import { Verdict } from '../types';
import { Download, Printer, X, FileCheck, Award, Lock, Lightbulb } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

interface ForensicReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  reportData: {
    title: string;
    type: 'image' | 'video' | 'audio' | 'link';
    verdict: Verdict;
    probability: number;
    details: any;
  } | null;
}

export const ForensicReportModal: React.FC<ForensicReportModalProps> = ({
  isOpen,
  onClose,
  reportData
}) => {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  if (!isOpen || !reportData) return null;

  const certificateHash = `TL-${Math.floor(100000 + Math.random() * 900000)}-${reportData.type.toUpperCase()}`;
  const timestamp = new Date().toLocaleString();

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadJson = () => {
    const jsonString = JSON.stringify(
      {
        certificateHash,
        timestamp,
        system: 'TruthLens AI Multimodal Detection Engine v2.0',
        reportData
      },
      null,
      2
    );
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `TruthLens-Forensic-Certificate-${certificateHash}.json`;
    a.click();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xl animate-fade-in print:bg-white print:p-0">
      <div className={`relative w-full max-w-2xl border rounded-2xl p-6 sm:p-8 shadow-2xl max-h-[90vh] overflow-y-auto print:max-w-none print:shadow-none print:border-none print:bg-white print:text-black ${
        isDark ? 'bg-slate-900 border-white/20 text-slate-100' : 'bg-white border-slate-300 text-slate-900'
      }`}>
        
        {/* Header bar (hidden in print) */}
        <div className={`flex items-center justify-between pb-4 border-b mb-6 print:hidden ${isDark ? 'border-white/10' : 'border-slate-200'}`}>
          <div className="flex items-center space-x-2">
            <Award className="w-5 h-5 text-cyan-500 dark:text-cyan-400" />
            <h3 className={`text-lg font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>Forensic Detection Certificate</h3>
          </div>
          <button
            onClick={onClose}
            className={`p-1 rounded-lg transition-all cursor-pointer ${isDark ? 'bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white' : 'bg-slate-100 hover:bg-slate-200 text-slate-600'}`}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Printable Certificate Canvas */}
        <div className="space-y-6">
          {/* Certificate Watermark Header */}
          <div className={`p-6 rounded-xl border flex flex-col sm:flex-row items-center justify-between gap-4 ${isDark ? 'bg-slate-950/90 border-cyan-500/30' : 'bg-slate-50 border-cyan-200'}`}>
            <div className="flex items-center space-x-3">
              <div className="w-12 h-12 rounded-xl bg-cyan-500/20 border border-cyan-400/50 flex items-center justify-center text-cyan-500 dark:text-cyan-400">
                <Lock className="w-6 h-6" />
              </div>
              <div>
                <h2 className={`text-xl font-extrabold ${isDark ? 'text-white' : 'text-slate-900'}`}>TruthLens AI Certificate</h2>
                <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>Authenticity Verification & Forensic Analysis</p>
              </div>
            </div>

            <div className="text-center sm:text-right">
              <div className="text-xs font-mono text-cyan-500 dark:text-cyan-400 font-bold">{certificateHash}</div>
              <div className="text-[10px] text-slate-500 mt-0.5">{timestamp}</div>
            </div>
          </div>

          {/* Media Info & Verdict */}
          <div className={`p-5 rounded-xl border flex flex-col sm:flex-row items-center justify-between gap-4 ${isDark ? 'bg-slate-950 border-white/10' : 'bg-slate-50 border-slate-200'}`}>
            <div>
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Target Title</span>
              <h3 className={`text-lg font-extrabold ${isDark ? 'text-white' : 'text-slate-900'}`}>{reportData.title}</h3>
              <p className={`text-xs capitalize ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>Category: {reportData.type} Detection</p>
            </div>

            <div
              className={`p-4 rounded-xl border text-center ${
                reportData.verdict === 'DEEPFAKE'
                  ? 'bg-rose-500/20 border-rose-500/40 text-rose-500 dark:text-rose-300'
                  : 'bg-emerald-500/20 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
              }`}
            >
              <div className="text-[10px] font-bold uppercase tracking-wider">Verdict</div>
              <div className="text-xl font-black">{reportData.verdict}</div>
              <div className="text-xs font-bold mt-0.5">{reportData.probability}% Probability</div>
            </div>
          </div>

          {/* Plain Words Explanation Section */}
          <div className={`p-5 rounded-xl border space-y-2 ${isDark ? 'bg-cyan-950/40 border-cyan-500/30' : 'bg-cyan-50 border-cyan-200'}`}>
            <h4 className={`text-xs font-bold uppercase tracking-wider flex items-center space-x-2 ${isDark ? 'text-cyan-300' : 'text-cyan-900'}`}>
              <Lightbulb className="w-4 h-4 text-amber-500 dark:text-amber-400" />
              <span>Simple Summary (In Plain Words)</span>
            </h4>
            <div className={`space-y-1.5 text-xs ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
              {reportData.details.simpleExplanation && reportData.details.simpleExplanation.length > 0 ? (
                reportData.details.simpleExplanation.map((item: string, idx: number) => (
                  <div key={idx} className="flex items-start space-x-2">
                    <span className="text-cyan-500 dark:text-cyan-400 font-bold">•</span>
                    <span>{item}</span>
                  </div>
                ))
              ) : (
                <div className="flex items-start space-x-2">
                  <span className="text-cyan-500 font-bold">•</span>
                  <span>
                    {reportData.verdict === 'DEEPFAKE'
                      ? 'Multiple artificial anomalies detected across visual, temporal, or vocal characteristics.'
                      : 'Authentic organic features detected with consistent sensor, lighting, or vocal dynamics.'}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Technical Breakdown Section */}
          <div className={`p-5 rounded-xl border space-y-3 ${isDark ? 'bg-slate-950 border-white/10' : 'bg-slate-50 border-slate-200'}`}>
            <h4 className={`text-xs font-bold uppercase tracking-wider flex items-center space-x-2 ${isDark ? 'text-slate-300' : 'text-slate-800'}`}>
              <FileCheck className="w-4 h-4 text-cyan-500 dark:text-cyan-400" />
              <span>Deep Learning Audit Evidence</span>
            </h4>
            <div className={`space-y-1.5 text-xs ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
              {Array.isArray(reportData.details?.technicalBreakdown) ? (
                reportData.details.technicalBreakdown.map((item: string, idx: number) => (
                  <div key={idx} className="flex items-start space-x-2">
                    <span className="text-cyan-500 dark:text-cyan-400">•</span>
                    <span>{item}</span>
                  </div>
                ))
              ) : (
                <p>Full forensic spatial, temporal, and spectral feature matrices logged.</p>
              )}
            </div>
          </div>

          {/* Legal Stamp */}
          <div className="text-[10px] text-slate-500 text-center border-t border-slate-200 dark:border-white/10 pt-4">
            This certificate is generated by TruthLens AI Multimodal Detection System. Analysis relies on spatial Fourier domain analysis, temporal 3D head pose matrix tracking, and neural voice formant spectral verification.
          </div>
        </div>

        {/* Action Controls (hidden in print) */}
        <div className={`flex items-center justify-end space-x-3 mt-6 pt-4 border-t print:hidden ${isDark ? 'border-white/10' : 'border-slate-200'}`}>
          <button
            onClick={handlePrint}
            className={`px-4 py-2 rounded-xl text-xs font-semibold border flex items-center space-x-1.5 cursor-pointer ${
              isDark ? 'bg-white/10 hover:bg-white/20 text-white border-white/10' : 'bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-300'
            }`}
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print Report</span>
          </button>
          <button
            id="btn-download-json-report"
            onClick={handleDownloadJson}
            className="px-5 py-2.5 rounded-xl text-xs font-bold bg-cyan-500 hover:bg-cyan-400 text-slate-950 shadow-[0_0_20px_rgba(6,182,212,0.4)] flex items-center space-x-2 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Export Forensic JSON</span>
          </button>
        </div>
      </div>
    </div>
  );
};
