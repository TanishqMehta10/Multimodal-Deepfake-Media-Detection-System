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
  Trash2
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
    const matchesSearch = r.title.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesType && matchesSearch;
  });

  const getCategoryIcon = (type: MediaCategory) => {
    switch (type) {
      case 'image':
        return <ImageIcon className="w-4 h-4 text-sky-500" />;
      case 'video':
        return <Video className="w-4 h-4 text-indigo-500" />;
      case 'audio':
        return <Mic className="w-4 h-4 text-emerald-500" />;
      case 'link':
        return <Link2 className="w-4 h-4 text-pink-500" />;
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
          <h2 className={`text-2xl font-extrabold flex items-center space-x-3 ${isDark ? 'text-white' : 'text-slate-900'}`}>
            <span className={`p-2 rounded-xl border ${isDark ? 'bg-sky-500/10 border-sky-500/30 text-sky-400' : 'bg-sky-50 border-sky-200 text-sky-600'}`}>
              <History className="w-5 h-5" />
            </span>
            <span>Forensic Detection Archive</span>
          </h2>
          <p className={`text-sm mt-1 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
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
              placeholder="Search records by title..."
              className={`w-full pl-9 pr-3 py-2 rounded-xl text-xs focus:outline-none focus:border-sky-500 ${
                isDark ? 'bg-slate-950 border border-slate-800 text-white placeholder-slate-500' : 'bg-slate-50 border border-slate-300 text-slate-900 placeholder-slate-400'
              }`}
            />
          </div>

          <div className="flex items-center space-x-1 overflow-x-auto w-full sm:w-auto no-scrollbar">
            {['all', 'image', 'video', 'audio', 'link'].map((t) => (
              <button
                key={t}
                onClick={() => setFilterType(t)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold uppercase tracking-wider cursor-pointer ${
                  filterType === t
                    ? 'bg-sky-600 text-white'
                    : isDark
                    ? 'text-slate-400 hover:text-slate-200 bg-slate-800'
                    : 'text-slate-600 hover:text-slate-900 bg-slate-100'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>
      </GlassCard>

      {filteredRecords.length > 0 ? (
        <div className="space-y-3">
          {filteredRecords.map((rec) => (
            <GlassCard key={rec.id} className="p-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center space-x-3">
                  <div className={`p-2.5 rounded-xl border ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-100 border-slate-200'}`}>
                    {getCategoryIcon(rec.type)}
                  </div>
                  <div>
                    <div className="flex items-center space-x-2">
                      <h4 className={`text-sm font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{rec.title}</h4>
                      <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded border ${isDark ? 'text-slate-400 bg-slate-950 border-slate-800' : 'text-slate-600 bg-slate-100 border-slate-200'}`}>
                        {rec.type}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">{rec.timestamp}</p>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end space-x-4 border-t sm:border-t-0 border-slate-200 dark:border-slate-800 pt-3 sm:pt-0">
                  <span className={`inline-block text-xs font-black px-2.5 py-1 rounded border ${verdictBadge(rec.verdict)}`}>
                    {rec.verdict} ({rec.probability}%)
                  </span>

                  <button
                    onClick={() => onOpenReport(rec.title, rec.type, rec.verdict, rec.probability, rec.details)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border flex items-center space-x-1.5 cursor-pointer ${
                      isDark ? 'bg-slate-800 hover:bg-slate-700 text-white border-slate-700' : 'bg-slate-900 hover:bg-slate-800 text-white border-slate-800'
                    }`}
                  >
                    <FileCheck className="w-3.5 h-3.5 text-sky-400" />
                    <span>View Report</span>
                  </button>
                </div>
              </div>
            </GlassCard>
          ))}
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
