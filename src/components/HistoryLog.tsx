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
        return <ImageIcon className="w-4 h-4 text-cyan-500 dark:text-cyan-400" />;
      case 'video':
        return <Video className="w-4 h-4 text-purple-500 dark:text-purple-400" />;
      case 'audio':
        return <Mic className="w-4 h-4 text-emerald-500 dark:text-emerald-400" />;
      case 'link':
        return <Link2 className="w-4 h-4 text-pink-500 dark:text-pink-400" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Description */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className={`text-2xl sm:text-3xl font-extrabold flex items-center space-x-3 ${isDark ? 'text-white' : 'text-slate-900'}`}>
            <span className="p-2 rounded-xl bg-cyan-500/10 border border-cyan-400/30 text-cyan-500 dark:text-cyan-400">
              <History className="w-6 h-6" />
            </span>
            <span>Forensic Detection Archive & History</span>
          </h2>
          <p className={`text-sm mt-1 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
            Historical audit records of processed images, video streams, voice clips, and social media reel links.
          </p>
        </div>

        {records.length > 0 && (
          <button
            onClick={onClearHistory}
            className="flex items-center space-x-2 px-4 py-2 rounded-xl text-xs font-semibold bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 dark:text-rose-300 border border-rose-500/30 transition-all cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear Archive</span>
          </button>
        )}
      </div>

      {/* Filter Bar */}
      <GlassCard glowColor="cyan" className="p-4">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          {/* Search Box */}
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search records by title..."
              className={`w-full pl-9 pr-3 py-2 rounded-xl text-xs focus:outline-none focus:border-cyan-400 ${
                isDark
                  ? 'bg-slate-950/80 border border-white/10 text-white placeholder-slate-500'
                  : 'bg-slate-50 border border-slate-300 text-slate-900 placeholder-slate-400'
              }`}
            />
          </div>

          {/* Category Filter Pills */}
          <div className="flex items-center space-x-1 overflow-x-auto w-full sm:w-auto no-scrollbar">
            {['all', 'image', 'video', 'audio', 'link'].map((t) => (
              <button
                key={t}
                onClick={() => setFilterType(t)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold uppercase tracking-wider transition-all whitespace-nowrap cursor-pointer ${
                  filterType === t
                    ? 'bg-cyan-500/20 text-cyan-600 dark:text-cyan-300 border border-cyan-400/40'
                    : isDark
                    ? 'text-slate-400 hover:text-slate-200 bg-white/5'
                    : 'text-slate-600 hover:text-slate-900 bg-slate-100'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>
      </GlassCard>

      {/* Records List Table */}
      {filteredRecords.length > 0 ? (
        <div className="space-y-3">
          {filteredRecords.map((rec) => (
            <GlassCard key={rec.id} glowColor="none" className="p-4 hover:border-cyan-500/30 transition-all">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center space-x-3">
                  <div className={`p-2.5 rounded-xl border ${isDark ? 'bg-slate-950 border-white/10' : 'bg-slate-100 border-slate-200'}`}>
                    {getCategoryIcon(rec.type)}
                  </div>
                  <div>
                    <div className="flex items-center space-x-2">
                      <h4 className={`text-sm font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{rec.title}</h4>
                      <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded border ${isDark ? 'text-slate-400 bg-slate-950 border-white/5' : 'text-slate-600 bg-slate-100 border-slate-200'}`}>
                        {rec.type}
                      </span>
                    </div>
                    <p className={`text-xs mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{rec.timestamp}</p>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end space-x-4 border-t sm:border-t-0 border-white/5 pt-3 sm:pt-0">
                  <div className="text-right">
                    <span
                      className={`inline-block text-xs font-black px-2.5 py-1 rounded ${
                        rec.verdict === 'DEEPFAKE'
                          ? 'bg-rose-500/20 text-rose-500 dark:text-rose-300 border border-rose-500/40'
                          : 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/40'
                      }`}
                    >
                      {rec.verdict} ({rec.probability}%)
                    </span>
                  </div>

                  <button
                    onClick={() => onOpenReport(rec.title, rec.type, rec.verdict, rec.probability, rec.details)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all flex items-center space-x-1.5 cursor-pointer ${
                      isDark
                        ? 'bg-white/10 hover:bg-white/20 text-white border-white/10'
                        : 'bg-slate-900 hover:bg-slate-800 text-white border-slate-800'
                    }`}
                  >
                    <FileCheck className="w-3.5 h-3.5 text-cyan-400" />
                    <span>View Report</span>
                  </button>
                </div>
              </div>
            </GlassCard>
          ))}
        </div>
      ) : (
        <GlassCard glowColor="none" className="p-12 text-center text-slate-500">
          <History className={`w-12 h-12 mx-auto mb-2 ${isDark ? 'text-slate-600' : 'text-slate-400'}`} />
          <p className="text-sm">No forensic scan records found in archive</p>
        </GlassCard>
      )}
    </div>
  );
};
