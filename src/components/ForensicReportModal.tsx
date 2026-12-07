import React, { useEffect, useMemo, useState } from 'react';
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

function stableHash(input: string): string {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).toUpperCase().padStart(8, '0');
}

export const ForensicReportModal: React.FC<ForensicReportModalProps> = ({
  isOpen,
  onClose,
  reportData
}) => {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const fallbackHash = useMemo(() => {
    if (!reportData) return 'TL-00000000';
    const seed = `${reportData.title}|${reportData.type}|${reportData.verdict}|${reportData.probability}`;
    return `TL-${stableHash(seed)}-${reportData.type.toUpperCase()}`;
  }, [reportData]);

  const [serverCert, setServerCert] = useState<{
    certificateId: string;
    generatedAt: string;
    legalDisclaimer?: string;
  } | null>(null);

  useEffect(() => {
    if (!isOpen || !reportData) {
      setServerCert(null);
      return;
    }

    const cleanDetails = { ...(reportData.details || {}) };
    delete cleanDetails.elaHeatmapBase64;
    delete cleanDetails.fftSpectrumBase64;
    delete cleanDetails.aiSaliencyBase64;
    delete cleanDetails.flaggedKeyframeBase64;

    let cancelled = false;
    fetch('/api/export-report', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        record: {
          title: reportData.title,
          type: reportData.type,
          verdict: reportData.verdict,
          probability: reportData.probability,
          details: cleanDetails
        }
      })
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (!cancelled && json?.success && json?.report) {
          setServerCert({
            certificateId: json.certificateId,
            generatedAt: json.report.generatedAt,
            legalDisclaimer: json.report.legalDisclaimer
          });
        }
      })
      .catch(() => {
        // Fallback to deterministic client hash if backend is unreachable
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, reportData]);

  if (!isOpen || !reportData) return null;

  const certificateHash = serverCert?.certificateId || fallbackHash;
  const timestamp = serverCert?.generatedAt || new Date().toISOString();

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadJson = () => {
    const cleanDetails = { ...(reportData.details || {}) };
    delete cleanDetails.elaHeatmapBase64;
    delete cleanDetails.fftSpectrumBase64;
    delete cleanDetails.aiSaliencyBase64;
    delete cleanDetails.flaggedKeyframeBase64;

    const jsonString = JSON.stringify(
      {
        certificateHash,
        timestamp,
        system: 'TruthLens AI Digital Forensics Engine v3.0',
        reportData: { ...reportData, details: cleanDetails }
      },
      null,
      2
    );
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `TruthLens-Report-${certificateHash}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const badgeClass =
    reportData.verdict === 'DEEPFAKE'
      ? 'bg-rose-500/15 border-rose-500/40 text-rose-500 dark:text-rose-300'
      : reportData.verdict === 'SUSPICIOUS' || reportData.verdict === 'UNCERTAIN'
      ? 'bg-amber-500/15 border-amber-500/40 text-amber-600 dark:text-amber-300'
      : 'bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-300';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md print:bg-white print:p-0">
      <div
        className={`relative w-full max-w-2xl border rounded-2xl p-6 sm:p-8 shadow-2xl max-h-[90vh] overflow-y-auto print:max-w-none print:shadow-none print:border-none print:bg-white print:text-black ${
          isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-300 text-slate-900'
        }`}
      >
        <div className={`flex items-center justify-between pb-4 border-b mb-6 print:hidden ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
          <div className="flex items-center space-x-2">
            <Award className="w-5 h-5 text-sky-500" />
            <h3 className={`text-base font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>Forensic Verification Report</h3>
          </div>
          <button
            onClick={onClose}
            className={`p-1.5 rounded-lg cursor-pointer ${isDark ? 'bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white' : 'bg-slate-100 hover:bg-slate-200 text-slate-600'}`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-5">
          <div className={`p-5 rounded-xl border flex flex-col sm:flex-row items-center justify-between gap-4 ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
            <div className="flex items-center space-x-3">
              <div className={`w-11 h-11 rounded-xl border flex items-center justify-center ${isDark ? 'bg-sky-500/15 border-sky-500/40 text-sky-400' : 'bg-sky-50 border-sky-200 text-sky-600'}`}>
                <Lock className="w-5 h-5" />
              </div>
              <div>
                <h2 className={`text-lg font-extrabold ${isDark ? 'text-white' : 'text-slate-900'}`}>TruthLens Forensic Certificate</h2>
                <p className="text-xs text-slate-500">PyTorch DL + Signal Forensics + RAG Report</p>
              </div>
            </div>

            <div className="text-center sm:text-right">
              <div className="text-xs font-mono text-sky-500 font-bold">{certificateHash}</div>
              <div className="text-[10px] text-slate-500 mt-0.5">{timestamp}</div>
            </div>
          </div>

          <div className={`p-5 rounded-xl border flex flex-col sm:flex-row items-center justify-between gap-4 ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
            <div>
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Target Media</span>
              <h3 className={`text-base font-extrabold ${isDark ? 'text-white' : 'text-slate-900'}`}>{reportData.title}</h3>
              <p className="text-xs text-slate-500 capitalize">Modality: {reportData.type}</p>
            </div>

            <div className={`px-4 py-3 rounded-xl border text-center ${badgeClass}`}>
              <div className="text-[10px] font-bold uppercase tracking-wider">Verdict</div>
              <div className="text-lg font-black">{reportData.verdict}</div>
              <div className="text-xs font-bold">{reportData.probability}% Risk</div>
            </div>
          </div>

          <div className={`p-5 rounded-xl border space-y-2 ${isDark ? 'bg-sky-950/30 border-sky-500/30' : 'bg-sky-50 border-sky-200'}`}>
            <h4 className={`text-xs font-bold uppercase tracking-wider flex items-center space-x-2 ${isDark ? 'text-sky-300' : 'text-sky-900'}`}>
              <Lightbulb className="w-4 h-4 text-amber-500" />
              <span>Plain-Language Explanation</span>
            </h4>
            {reportData.details?.plainSummary && (
              <p className={`text-xs leading-relaxed font-medium ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>
                {reportData.details.plainSummary}
              </p>
            )}
            {Array.isArray(reportData.details?.simpleExplanation) &&
              reportData.details.simpleExplanation.map((item: string, idx: number) => (
                <div key={idx} className={`text-xs flex items-start space-x-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                  <span className="text-sky-500 font-bold">•</span>
                  <span>{item}</span>
                </div>
              ))}
          </div>

          {Array.isArray(reportData.details?.technicalBreakdown) && (
            <div className={`p-5 rounded-xl border space-y-2 ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
              <h4 className={`text-xs font-bold uppercase tracking-wider flex items-center space-x-2 ${isDark ? 'text-slate-300' : 'text-slate-800'}`}>
                <FileCheck className="w-4 h-4 text-emerald-500" />
                <span>Technical Telemetry Log</span>
              </h4>
              {reportData.details.technicalBreakdown.map((item: string, idx: number) => (
                <div key={idx} className={`text-[11px] font-mono flex items-start space-x-2 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                  <span className="text-emerald-500 font-bold">•</span>
                  <span>{item}</span>
                </div>
              ))}
            </div>
          )}

          <div className="text-[10px] text-slate-500 text-center border-t border-slate-200 dark:border-slate-800 pt-4">
            {serverCert?.legalDisclaimer ||
              'Generated by TruthLens AI v3.0. Deep learning predictions, signal measurements (ELA, SRM noise residuals, FFT/STFT), and RAG-grounded observations are intended as decision-support evidence.'}
          </div>
        </div>

        <div className={`flex items-center justify-end space-x-3 mt-6 pt-4 border-t print:hidden ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
          <button
            onClick={handlePrint}
            className={`px-4 py-2 rounded-xl text-xs font-semibold border flex items-center space-x-1.5 cursor-pointer ${
              isDark ? 'bg-slate-800 hover:bg-slate-700 text-white border-slate-700' : 'bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-300'
            }`}
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print / PDF</span>
          </button>
          <button
            id="btn-download-json-report"
            onClick={handleDownloadJson}
            className="px-5 py-2 rounded-xl text-xs font-bold bg-sky-600 hover:bg-sky-500 text-white flex items-center space-x-2 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Export JSON</span>
          </button>
        </div>
      </div>
    </div>
  );
};
