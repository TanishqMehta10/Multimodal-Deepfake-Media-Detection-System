import React, { useState } from 'react';
import { DetectionRecord, MediaCategory, Verdict } from '../types';
import { GlassCard } from './GlassCard';
import { useTheme } from '../context/ThemeContext';
import {
  History,
  Search,
  Image as ImageIcon,
  Video,
  Mic,
  Link2,
  FileCheck,
  Trash2,
  ExternalLink
} from 'lucide-react';

interface HistoryLogProps {
  records: DetectionRecord[];
  onOpenReport: (title: string, type: MediaCategory, verdict: Verdict, probability: number, details: any) => void;
  onClearHistory: () => void;
}

export const HistoryLog: React.FC<HistoryLogProps> = ({
  records,
  onOpenReport,
  onClearHistory
}) => {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const [filterType, setFilterType] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const filteredRecords = records.filter((r) => {
    const matchesType = filterType === 'all' || r.type === filterType;
    const q = searchQuery.toLowerCase();
    const urlStr = typeof (r.details as any)?.url === 'string' ? (r.details as any).url.toLowerCase() : '';
    const matchesSearch = r.title.toLowerCase().includes(q) || urlStr.includes(q);
    return matchesType && matchesSearch;
  });

  const getCategoryIcon = (type: MediaCategory) => {
    switch (type) {
      case 'image':
        return <ImageIcon className="w-4 h-4 text-[#2563EB]" />;
      case 'video':
        return <Video className="w-4 h-4 text-[#7C3AED]" />;
      case 'audio':
        return <Mic className="w-4 h-4 text-[#0D9488]" />;
      case 'link':
        return <Link2 className="w-4 h-4 text-[#F97316]" />;
    }
  };

  const verdictBadge = (verdict: Verdict) => {
    if (verdict === 'DEEPFAKE') return 'bg-rose-500/15 text-rose-500 dark:text-rose-300 border-rose-500/40';
    if (verdict === 'SUSPICIOUS' || verdict === 'UNCERTAIN') return 'bg-amber-500/15 text-amber-600 dark:text-amber-300 border-amber-500/40';
    return 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/40';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className={`text-2xl font-extrabold flex items-center space-x-3 ${isDark ? 'text-white' : 'text-[#101A3C]'}`}>
            <span className={`p-2 rounded-xl border ${isDark ? 'bg-[#06B6D4]/20 border-[#06B6D4]/45 text-[#22D3EE]' : 'bg-[#06B6D4]/10 border-[#06B6D4]/30 text-[#0891B2]'}`}>
              <History className="w-5 h-5" />
            </span>
            <span>Forensic Detection Archive</span>
          </h2>
          <p className={`text-sm mt-1 ${isDark ? 'text-slate-300/80' : 'text-slate-600'}`}>
            Persisted local audit log of scanned images, videos, voice recordings, and public links.
          </p>
        </div>

        {records.length > 0 && (
          <button
            onClick={onClearHistory}
            className="flex items-center space-x-2 px-4 py-2 rounded-xl text-xs font-semibold bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 dark:text-rose-300 border border-rose-500/30 transition-colors cursor-pointer self-start md:self-auto"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear Archive</span>
          </button>
        )}
      </div>

      <GlassCard className="p-4">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search records by title or link..."
              className={`w-full pl-9 pr-3 py-2 rounded-xl text-xs focus:outline-none focus:border-[#2563EB] ${
                isDark ? 'bg-[#091029] border border-[#223266] text-white placeholder-slate-500' : 'bg-[#F8FAFF] border border-[#D8E2F3] text-[#101A3C] placeholder-slate-400'
              }`}
            />
          </div>

          <div className="flex items-center space-x-1 overflow-x-auto w-full sm:w-auto no-scrollbar">
            {['all', 'image', 'video', 'audio', 'link'].map((t) => {
              const filterColors: Record<string, string> = {
                all: 'bg-[#06B6D4] text-[#081026]',
                image: 'bg-[#2563EB] text-white',
                video: 'bg-[#7C3AED] text-white',
                audio: 'bg-[#0D9488] text-white',
                link: 'bg-[#F97316] text-white'
              };
              return (
                <button
                  key={t}
                  onClick={() => setFilterType(t)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold uppercase tracking-wider cursor-pointer transition-colors ${
                    filterType === t
                      ? filterColors[t]
                      : isDark
                      ? 'text-slate-300 hover:text-white bg-[#091029] border border-[#223266]'
                      : 'text-slate-600 hover:text-[#101A3C] bg-[#EEF3FB]'
                  }`}
                >
                  {t}
                </button>
              );
            })}
          </div>
        </div>
      </GlassCard>

      {filteredRecords.length > 0 ? (
        <div className="space-y-3">
          {filteredRecords.map((rec) => {
            const details = rec.details as any;
            const imgProof = details?.previewImageBase64 || details?.elaHeatmapBase64;
            const videoSnaps =
              rec.type === 'video' && Array.isArray(details?.videoSnapshots)
                ? (details.videoSnapshots as Array<{ timestamp: string; imageBase64: string }>)
                : rec.type === 'video' && details?.flaggedKeyframeBase64
                ? [{ timestamp: details?.flaggedTimestamp || 'Peak', imageBase64: details.flaggedKeyframeBase64 }]
                : [];
            const linkUrl = rec.type === 'link' ? details?.url : undefined;
            const linkThumb =
              rec.type === 'link' ? details?.previewImageBase64 || details?.thumbnailUrl : undefined;
            const audioWave = rec.type === 'audio' ? details?.waveformPreviewBase64 : undefined;

            return (
              <GlassCard key={rec.id} className="p-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start space-x-3 min-w-0">
                    {rec.type === 'image' && imgProof ? (
                      <img
                        src={imgProof}
                        alt={rec.title}
                        onClick={() => onOpenReport(rec.title, rec.type, rec.verdict, rec.probability, rec.details)}
                        className={`w-14 h-14 rounded-xl object-cover border shrink-0 cursor-pointer ${
                          isDark ? 'border-slate-700 bg-slate-950' : 'border-slate-200 bg-slate-100'
                        }`}
                      />
                    ) : rec.type === 'link' && linkThumb ? (
                      <img
                        src={linkThumb}
                        alt={rec.title}
                        onClick={() => onOpenReport(rec.title, rec.type, rec.verdict, rec.probability, rec.details)}
                        className={`w-14 h-14 rounded-xl object-cover border shrink-0 cursor-pointer ${
                          isDark ? 'border-slate-700 bg-slate-950' : 'border-slate-200 bg-slate-100'
                        }`}
                      />
                    ) : (
                      <div className={`p-2.5 rounded-xl border shrink-0 ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-100 border-slate-200'}`}>
                        {getCategoryIcon(rec.type)}
                      </div>
                    )}

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className={`text-sm font-bold truncate max-w-md ${isDark ? 'text-white' : 'text-slate-900'}`}>{rec.title}</h4>
                        <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded border ${isDark ? 'text-slate-400 bg-slate-950 border-slate-800' : 'text-slate-600 bg-slate-100 border-slate-200'}`}>
                          {rec.type}
                        </span>
                        {videoSnaps.length > 0 && (
                          <span className={`text-[10px] font-semibold px-2 py-0.5 rounded border ${isDark ? 'text-indigo-300 bg-indigo-500/10 border-indigo-500/30' : 'text-indigo-700 bg-indigo-50 border-indigo-200'}`}>
                            {videoSnaps.length} {videoSnaps.length === 1 ? 'snapshot' : 'snapshots'}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">{rec.timestamp}</p>

                      {linkUrl && (
                        <a
                          href={linkUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-1 inline-flex items-center space-x-1 text-[11px] font-mono text-sky-500 hover:underline max-w-full truncate"
                        >
                          <ExternalLink className="w-3 h-3 shrink-0" />
                          <span className="truncate max-w-xs sm:max-w-md">{linkUrl}</span>
                        </a>
                      )}

                      {videoSnaps.length > 0 && (
                        <div className="mt-2 flex items-center gap-1.5 overflow-x-auto pb-0.5">
                          {videoSnaps.map((snap, sIdx) => (
                            <button
                              key={sIdx}
                              type="button"
                              onClick={() => onOpenReport(rec.title, rec.type, rec.verdict, rec.probability, rec.details)}
                              title={`Snapshot @ ${snap.timestamp}`}
                              className={`relative rounded-lg overflow-hidden border shrink-0 cursor-pointer ${
                                isDark ? 'border-slate-700' : 'border-slate-300'
                              }`}
                            >
                              <img src={snap.imageBase64} alt={`Frame ${snap.timestamp}`} className="w-16 h-10 object-cover bg-slate-950" />
                              <span className="absolute bottom-0 left-0 right-0 bg-slate-950/75 text-white text-[9px] font-mono text-center leading-tight">
                                {snap.timestamp}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}

                      {audioWave && (
                        <div className="mt-2 flex items-center gap-2">
                          <img
                            src={audioWave}
                            alt="Waveform proof"
                            onClick={() => onOpenReport(rec.title, rec.type, rec.verdict, rec.probability, rec.details)}
                            className={`h-8 w-40 rounded-md object-cover border cursor-pointer ${
                              isDark ? 'border-slate-700' : 'border-slate-300'
                            }`}
                          />
                          {(rec.details as any)?.durationSeconds !== undefined && (
                            <span className="text-[11px] font-mono text-slate-500">
                              {(rec.details as any).durationSeconds}s • {(rec.details as any).spectralCutoffHz} Hz
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end space-x-4 border-t sm:border-t-0 border-slate-200 dark:border-slate-800 pt-3 sm:pt-0 shrink-0">
                    <span className={`inline-block text-xs font-black px-2.5 py-1 rounded border ${verdictBadge(rec.verdict)}`}>
                      {rec.verdict} ({rec.probability}%)
                    </span>

                    <button
                      onClick={() => onOpenReport(rec.title, rec.type, rec.verdict, rec.probability, rec.details)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold border flex items-center space-x-1.5 cursor-pointer transition-colors ${
                        isDark ? 'bg-[#2563EB] hover:bg-[#1D4ED8] text-white border-[#3B82F6]' : 'bg-[#101A3C] hover:bg-[#1B2B5E] text-white border-[#101A3C]'
                      }`}
                    >
                      <FileCheck className="w-3.5 h-3.5 text-[#06B6D4]" />
                      <span>View Report</span>
                    </button>
                  </div>
                </div>
              </GlassCard>
            );
          })}
        </div>
      ) : (
        <GlassCard className="p-12 text-center text-slate-500">
          <History className="w-10 h-10 mx-auto mb-2 opacity-50" />
          <p className="text-sm">No forensic scan records in archive yet.</p>
        </GlassCard>
      )}
    </div>
  );
};
