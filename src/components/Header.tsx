import React from 'react';
import { HealthStatus, MediaCategory } from '../types';
import { useTheme } from '../context/ThemeContext';
import {
  ShieldCheck,
  Image as ImageIcon,
  Video,
  Mic,
  Link2,
  History,
  LayoutDashboard,
  Terminal,
  Sun,
  Moon
} from 'lucide-react';

interface HeaderProps {
  activeTab: 'overview' | MediaCategory | 'history';
  setActiveTab: (tab: 'overview' | MediaCategory | 'history') => void;
  onOpenFastApiModal: () => void;
  historyCount: number;
  health: HealthStatus | null;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  onOpenFastApiModal,
  historyCount,
  health
}) => {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  const tabs = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'image', label: 'Image', icon: ImageIcon },
    { id: 'video', label: 'Video', icon: Video },
    { id: 'audio', label: 'Voice & Audio', icon: Mic },
    { id: 'link', label: 'Social Links', icon: Link2 },
    { id: 'history', label: 'Archive', icon: History, badge: historyCount > 0 ? historyCount : undefined }
  ];

  const isOnline = health?.status === 'online';

  return (
    <header
      className={`sticky top-0 z-40 backdrop-blur-xl transition-colors duration-200 ${
        isDark ? 'bg-slate-950/90 border-b border-slate-800' : 'bg-white/90 border-b border-slate-200'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Brand */}
          <div
            id="brand-logo"
            onClick={() => setActiveTab('overview')}
            className="flex items-center space-x-3 cursor-pointer"
          >
            <div
              className={`flex items-center justify-center w-10 h-10 rounded-xl border ${
                isDark ? 'bg-slate-900 border-sky-500/40 text-sky-400' : 'bg-slate-900 border-slate-800 text-sky-400'
              }`}
            >
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className={`text-lg font-bold tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>
                  TruthLens
                </span>
                <span
                  className={`text-[10px] font-semibold px-1.5 py-0.5 rounded border ${
                    isDark ? 'bg-slate-900 text-slate-300 border-slate-700' : 'bg-slate-100 text-slate-600 border-slate-200'
                  }`}
                >
                  v2.1
                </span>
              </div>
              <p className={`text-[11px] hidden sm:block ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                Digital Media Forensics & Explainable RAG
              </p>
            </div>
          </div>

          {/* Center Navigation */}
          <nav
            className={`hidden lg:flex items-center space-x-1 p-1 rounded-xl border ${
              isDark ? 'bg-slate-900 border-slate-800' : 'bg-slate-100 border-slate-200'
            }`}
          >
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  id={`nav-tab-${tab.id}`}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    isActive
                      ? isDark
                        ? 'bg-sky-500/15 text-sky-300 border border-sky-500/40'
                        : 'bg-white text-slate-900 border border-slate-300 shadow-xs'
                      : isDark
                      ? 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 border border-transparent'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-white/60 border border-transparent'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                  {tab.badge !== undefined && (
                    <span className="ml-1 px-1.5 py-0.2 text-[10px] font-bold bg-sky-500/20 text-sky-500 rounded-full">
                      {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right Controls */}
          <div className="flex items-center space-x-2">
            {/* Live Backend Status */}
            <div
              title={
                isOnline
                  ? `Backend online (${health?.ragKbCount ?? 0} RAG rules${health?.geminiConfigured ? ', Gemini Vision active' : ', Local Signal+RAG mode'})`
                  : 'Backend unreachable — start FastAPI on port 8000'
              }
              className={`hidden md:flex items-center space-x-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-medium ${
                isOnline
                  ? isDark
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                    : 'bg-emerald-50 border-emerald-200 text-emerald-700'
                  : isDark
                  ? 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                  : 'bg-rose-50 border-rose-200 text-rose-700'
              }`}
            >
              <span className={`w-2 h-2 rounded-full ${isOnline ? 'bg-emerald-500' : 'bg-rose-500'}`} />
              <span>
                {isOnline
                  ? health?.dlStatus?.dlEnabled
                    ? 'PyTorch DL + RAG'
                    : 'Signal + RAG'
                  : 'API Offline'}
              </span>
            </div>

            <button
              id="btn-open-api-docs"
              onClick={onOpenFastApiModal}
              title="View REST API Endpoints"
              className={`p-2 rounded-lg border transition-colors cursor-pointer ${
                isDark
                  ? 'bg-slate-900 hover:bg-slate-800 border-slate-800 text-slate-300'
                  : 'bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-700'
              }`}
            >
              <Terminal className="w-4 h-4" />
            </button>

            <button
              id="btn-theme-toggle"
              onClick={toggleTheme}
              title={`Switch to ${isDark ? 'Light' : 'Dark'} Theme`}
              className={`p-2 rounded-lg border transition-colors cursor-pointer ${
                isDark
                  ? 'bg-slate-900 hover:bg-slate-800 border-slate-800 text-amber-400'
                  : 'bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-700'
              }`}
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav */}
        <div className={`lg:hidden flex items-center space-x-1 overflow-x-auto py-2 border-t no-scrollbar ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap ${
                  isActive
                    ? isDark
                      ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40'
                      : 'bg-slate-900 text-white'
                    : isDark
                    ? 'text-slate-400'
                    : 'text-slate-600'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
};
