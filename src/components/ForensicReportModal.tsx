import React, { useEffect, useMemo, useState } from 'react';
import { Verdict } from '../types';
import { Download, Printer, X, FileCheck, Award, Lock, Lightbulb, Image as ImageIcon, Film, Link2, Mic, ExternalLink } from 'lucide-react';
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
    delete cleanDetails.previewImageBase64;
    delete cleanDetails.elaHeatmapBase64;
    delete cleanDetails.fftSpectrumBase64;
    delete cleanDetails.aiSaliencyBase64;
    delete cleanDetails.flaggedKeyframeBase64;
    delete cleanDetails.waveformPreviewBase64;
    if (Array.isArray(cleanDetails.videoSnapshots)) {
      cleanDetails.videoSnapshots = cleanDetails.videoSnapshots.map((s: any) => ({
        frame: s.frame,
        timestamp: s.timestamp,
        anomalyScore: s.anomalyScore
      }));
    }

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
    const exportDetails = { ...(reportData.details || {}) };
    delete exportDetails.fftSpectrumBase64;

    const jsonString = JSON.stringify(
      {
        certificateHash,
        timestamp,
        system: 'TruthLens AI Digital Forensics Engine v3.0',
        reportData: { ...reportData, details: exportDetails }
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#060B1D]/85 backdrop-blur-md print:bg-white print:p-0">
      <div
        className={`relative w-full max-w-2xl border rounded-2xl p-6 sm:p-8 shadow-2xl max-h-[90vh] overflow-y-auto print:max-w-none print:shadow-none print:border-none print:bg-white print:text-black ${
          isDark ? 'bg-[#101A3C] border-[#2563EB]/40 text-slate-100' : 'bg-white border-[#C9D8F5] text-[#101A3C]'
        }`}
      >
        <div className={`flex items-center justify-between pb-4 border-b mb-6 print:hidden ${isDark ? 'border-[#24356B]' : 'border-[#DCE5F5]'}`}>
          <div className="flex items-center space-x-2">
            <Award className="w-5 h-5 text-[#06B6D4]" />
            <h3 className={`text-base font-bold ${isDark ? 'text-white' : 'text-[#101A3C]'}`}>Forensic Verification Report</h3>
          </div>
          <button
            onClick={onClose}
            className={`p-1.5 rounded-lg cursor-pointer ${isDark ? 'bg-[#0B122B] hover:bg-[#192754] text-slate-300 hover:text-white' : 'bg-[#EEF3FB] hover:bg-[#DCE5F5] text-slate-600'}`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-5">
          <div className={`p-5 rounded-xl border flex flex-col sm:flex-row items-center justify-between gap-4 ${isDark ? 'bg-[#091029] border-[#24356B]' : 'bg-[#F4F7FC] border-[#DCE5F5]'}`}>
            <div className="flex items-center space-x-3">
              <div className={`w-11 h-11 rounded-xl border flex items-center justify-center ${isDark ? 'bg-[#2563EB]/20 border-[#2563EB]/45 text-[#06B6D4]' : 'bg-[#101A3C] border-[#101A3C] text-[#06B6D4]'}`}>
                <Lock className="w-5 h-5" />
              </div>
              <div>
                <h2 className={`text-lg font-extrabold ${isDark ? 'text-white' : 'text-[#101A3C]'}`}>TruthLens Forensic Certificate</h2>
                <p className="text-xs text-slate-500">PyTorch DL + Signal Forensics + RAG Report</p>
              </div>
            </div>

            <div className="text-center sm:text-right">
              <div className="text-xs font-mono text-[#06B6D4] font-bold">{certificateHash}</div>
              <div className="text-[10px] text-slate-500 mt-0.5">{timestamp}</div>
            </div>
          </div>

          <div className={`p-5 rounded-xl border flex flex-col sm:flex-row items-center justify-between gap-4 ${isDark ? 'bg-[#091029] border-[#24356B]' : 'bg-[#F8FAFF] border-[#DCE5F5]'}`}>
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

          <div className={`p-5 rounded-xl border space-y-3 break-inside-avoid ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
            <h4 className={`text-xs font-bold uppercase tracking-wider flex items-center space-x-2 ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
              {reportData.type === 'image' && <ImageIcon className="w-4 h-4 text-sky-500" />}
              {reportData.type === 'video' && <Film className="w-4 h-4 text-indigo-500" />}
              {reportData.type === 'link' && <Link2 className="w-4 h-4 text-pink-500" />}
              {reportData.type === 'audio' && <Mic className="w-4 h-4 text-emerald-500" />}
              <span>Captured Forensic Proof & Media Evidence</span>
            </h4>

            {reportData.type === 'image' && (() => {
              const proofItems = [
                { label: 'Analyzed Source Image', src: reportData.details?.previewImageBase64 },
                { label: 'ELA Tampering Heatmap', src: reportData.details?.elaHeatmapBase64 },
                { label: 'Neural Attention Map', src: reportData.details?.aiSaliencyBase64 }
              ].filter((x) => Boolean(x.src));

              return proofItems.length > 0 ? (
                <div className={`grid grid-cols-1 ${proofItems.length >= 2 ? 'sm:grid-cols-2' : ''} ${proofItems.length >= 3 ? 'md:grid-cols-3' : ''} gap-3`}>
                  {proofItems.map((item, idx) => (
                    <div key={idx} className={`rounded-xl overflow-hidden border ${isDark ? 'border-slate-800 bg-slate-900' : 'border-slate-200 bg-white'}`}>
                      <img src={item.src} alt={item.label} className="w-full h-40 object-contain bg-slate-950" />
                      <div className={`px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                        {item.label}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500">
                  No visual snapshot attached to this legacy archive entry. New scans automatically embed source image proof.
                </p>
              );
            })()}

            {reportData.type === 'video' && (() => {
              const snaps: Array<{ frame: number; timestamp: string; anomalyScore: number; imageBase64: string }> =
                Array.isArray(reportData.details?.videoSnapshots) && reportData.details.videoSnapshots.length > 0
                  ? reportData.details.videoSnapshots
                  : reportData.details?.flaggedKeyframeBase64
                  ? [
                      {
                        frame: 0,
                        timestamp: reportData.details?.flaggedTimestamp || 'Peak',
                        anomalyScore: reportData.probability,
                        imageBase64: reportData.details.flaggedKeyframeBase64
                      }
                    ]
                  : [];

              return (
                <div className="space-y-3">
                  <div className="flex flex-wrap gap-2 text-[11px]">
                    {reportData.details?.durationSeconds !== undefined && (
                      <span className={`px-2.5 py-1 rounded-lg border font-mono ${isDark ? 'bg-slate-900 border-slate-800 text-slate-300' : 'bg-white border-slate-200 text-slate-700'}`}>
                        Duration: {reportData.details.durationSeconds}s
                      </span>
                    )}
                    {reportData.details?.fps !== undefined && (
                      <span className={`px-2.5 py-1 rounded-lg border font-mono ${isDark ? 'bg-slate-900 border-slate-800 text-slate-300' : 'bg-white border-slate-200 text-slate-700'}`}>
                        FPS: {reportData.details.fps}
                      </span>
                    )}
                    {reportData.details?.totalFrames !== undefined && (
                      <span className={`px-2.5 py-1 rounded-lg border font-mono ${isDark ? 'bg-slate-900 border-slate-800 text-slate-300' : 'bg-white border-slate-200 text-slate-700'}`}>
                        Frames: {reportData.details.totalFrames}
                      </span>
                    )}
                    {reportData.details?.temporalConsistencyScore !== undefined && (
                      <span className={`px-2.5 py-1 rounded-lg border font-mono ${isDark ? 'bg-slate-900 border-slate-800 text-slate-300' : 'bg-white border-slate-200 text-slate-700'}`}>
                        Temporal Consistency: {reportData.details.temporalConsistencyScore}%
                      </span>
                    )}
                  </div>

                  {snaps.length > 0 ? (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      {snaps.map((snap, idx) => (
                        <div key={idx} className={`rounded-xl overflow-hidden border ${isDark ? 'border-slate-800 bg-slate-900' : 'border-slate-200 bg-white'}`}>
                          <div className="relative">
                            <img src={snap.imageBase64} alt={`Snapshot ${snap.timestamp}`} className="w-full h-28 object-cover bg-slate-950" />
                            <span className="absolute bottom-1.5 left-1.5 px-1.5 py-0.5 rounded bg-slate-950/80 text-white text-[10px] font-mono font-bold">
                              @{snap.timestamp}
                            </span>
                            <span
                              className={`absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded text-[10px] font-bold ${
                                snap.anomalyScore >= 65
                                  ? 'bg-rose-600/90 text-white'
                                  : snap.anomalyScore >= 40
                                  ? 'bg-amber-500/90 text-slate-950'
                                  : 'bg-emerald-600/90 text-white'
                              }`}
                            >
                              {snap.anomalyScore}%
                            </span>
                          </div>
                          <div className={`px-2 py-1 text-[10px] font-mono ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                            Snapshot #{idx + 1} (Frame {snap.frame})
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500">
                      No frame snapshots attached to this legacy archive entry. New video scans capture 3–5 timeline snapshots automatically.
                    </p>
                  )}
                </div>
              );
            })()}

            {reportData.type === 'link' && (() => {
              const linkUrl: string = reportData.details?.url || '';
              const previewSrc = reportData.details?.previewImageBase64 || reportData.details?.thumbnailUrl;
              const elaSrc = reportData.details?.elaHeatmapBase64;
              return (
                <div className="space-y-3">
                  <div className={`p-3 rounded-xl border space-y-1.5 ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded border ${isDark ? 'bg-pink-500/15 border-pink-500/30 text-pink-300' : 'bg-pink-50 border-pink-200 text-pink-700'}`}>
                        {reportData.details?.platform || 'web'}
                      </span>
                      {reportData.details?.author && (
                        <span className="text-xs text-slate-500 font-medium">Publisher: {reportData.details.author}</span>
                      )}
                    </div>
                    {linkUrl && (
                      <a
                        href={linkUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-mono text-sky-500 hover:underline flex items-center gap-1.5 break-all"
                      >
                        <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                        <span>{linkUrl}</span>
                      </a>
                    )}
                    {reportData.details?.description && (
                      <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>{reportData.details.description}</p>
                    )}
                  </div>

                  {(previewSrc || elaSrc) && (
                    <div className={`grid grid-cols-1 ${previewSrc && elaSrc ? 'sm:grid-cols-2' : ''} gap-3`}>
                      {previewSrc && (
                        <div className={`rounded-xl overflow-hidden border ${isDark ? 'border-slate-800 bg-slate-900' : 'border-slate-200 bg-white'}`}>
                          <img src={previewSrc} alt="Inspected link preview" className="w-full h-36 object-contain bg-slate-950" />
                          <div className={`px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                            Fetched Media Preview
                          </div>
                        </div>
                      )}
                      {elaSrc && (
                        <div className={`rounded-xl overflow-hidden border ${isDark ? 'border-slate-800 bg-slate-900' : 'border-slate-200 bg-white'}`}>
                          <img src={elaSrc} alt="Thumbnail ELA Heatmap" className="w-full h-36 object-contain bg-slate-950" />
                          <div className={`px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                            Thumbnail ELA Heatmap
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })()}

            {reportData.type === 'audio' && (
              <div className="space-y-3">
                {reportData.details?.waveformPreviewBase64 && (
                  <div className={`rounded-xl overflow-hidden border ${isDark ? 'border-slate-800 bg-slate-900' : 'border-slate-200 bg-white'}`}>
                    <img
                      src={reportData.details.waveformPreviewBase64}
                      alt="Captured acoustic waveform"
                      className="w-full h-24 object-cover bg-slate-950"
                    />
                    <div className={`px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                      Acoustic Waveform Envelope Proof
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                  {reportData.details?.durationSeconds !== undefined && (
                    <div className={`p-2 rounded-lg border font-mono ${isDark ? 'bg-slate-900 border-slate-800 text-slate-300' : 'bg-white border-slate-200 text-slate-700'}`}>
                      <div className="text-[10px] text-slate-500">Duration</div>
                      <div className="font-bold">{reportData.details.durationSeconds}s</div>
                    </div>
                  )}
                  {reportData.details?.sampleRateHz !== undefined && (
                    <div className={`p-2 rounded-lg border font-mono ${isDark ? 'bg-slate-900 border-slate-800 text-slate-300' : 'bg-white border-slate-200 text-slate-700'}`}>
                      <div className="text-[10px] text-slate-500">Sample Rate</div>
                      <div className="font-bold">{reportData.details.sampleRateHz} Hz</div>
                    </div>
                  )}
                  {reportData.details?.spectralCutoffHz !== undefined && (
                    <div className={`p-2 rounded-lg border font-mono ${isDark ? 'bg-slate-900 border-slate-800 text-slate-300' : 'bg-white border-slate-200 text-slate-700'}`}>
                      <div className="text-[10px] text-slate-500">85% Roll-Off</div>
                      <div className="font-bold">{reportData.details.spectralCutoffHz} Hz</div>
                    </div>
                  )}
                  {reportData.details?.pitchJitter !== undefined && (
                    <div className={`p-2 rounded-lg border font-mono ${isDark ? 'bg-slate-900 border-slate-800 text-slate-300' : 'bg-white border-slate-200 text-slate-700'}`}>
                      <div className="text-[10px] text-slate-500">YIN F0 Jitter</div>
                      <div className="font-bold">{reportData.details.pitchJitter}</div>
                    </div>
                  )}
                </div>

                {Array.isArray(reportData.details?.frequencyBins) && reportData.details.frequencyBins.length > 0 && (
                  <div className="grid grid-cols-5 gap-2 pt-1">
                    {reportData.details.frequencyBins.map((bin: any, bIdx: number) => (
                      <div key={bIdx} className={`p-2 rounded-lg border text-center ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
                        <div className="text-[10px] font-bold text-slate-500">{bin.frequencyHz}</div>
                        <div className={`text-xs font-mono font-bold ${isDark ? 'text-sky-400' : 'text-sky-700'}`}>{bin.detectedLevel}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className={`p-5 rounded-xl border space-y-2 ${isDark ? 'bg-[#091029]/90 border-[#06B6D4]/30' : 'bg-[#F0FDFF] border-[#BAE6FD]'}`}>
            <h4 className={`text-xs font-bold uppercase tracking-wider flex items-center space-x-2 ${isDark ? 'text-[#22D3EE]' : 'text-[#0891B2]'}`}>
              <Lightbulb className="w-4 h-4 text-[#F97316]" />
              <span>Plain-Language Explanation</span>
            </h4>
            {reportData.details?.plainSummary && (
              <p className={`text-xs leading-relaxed font-medium ${isDark ? 'text-slate-100' : 'text-[#101A3C]'}`}>
                {reportData.details.plainSummary}
              </p>
            )}
            {Array.isArray(reportData.details?.simpleExplanation) &&
              reportData.details.simpleExplanation.map((item: string, idx: number) => (
                <div key={idx} className={`text-xs flex items-start space-x-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                  <span className="text-[#06B6D4] font-bold">•</span>
                  <span>{item}</span>
                </div>
              ))}
          </div>

          {Array.isArray(reportData.details?.technicalBreakdown) && (
            <div className={`p-5 rounded-xl border space-y-2 ${isDark ? 'bg-[#091029] border-[#24356B]' : 'bg-[#F8FAFF] border-[#DCE5F5]'}`}>
              <h4 className={`text-xs font-bold uppercase tracking-wider flex items-center space-x-2 ${isDark ? 'text-slate-200' : 'text-[#101A3C]'}`}>
                <FileCheck className="w-4 h-4 text-[#0D9488]" />
                <span>Technical Telemetry Log</span>
              </h4>
              {reportData.details.technicalBreakdown.map((item: string, idx: number) => (
                <div key={idx} className={`text-[11px] font-mono flex items-start space-x-2 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                  <span className="text-[#0D9488] font-bold">•</span>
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
            className="px-5 py-2 rounded-xl text-xs font-bold bg-[#2563EB] hover:bg-[#1D4ED8] shadow-[0_6px_18px_-4px_rgba(37,99,235,0.45)] text-white flex items-center space-x-2 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Export JSON</span>
          </button>
        </div>
      </div>
    </div>
  );
};
