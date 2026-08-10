import React from 'react';
import { MediaCategory } from '../types';
import { useTheme } from '../context/ThemeContext';
import {
  ShieldAlert,
  Image as ImageIcon,
  Video,
  Mic,
  Link2,
  History,
  LayoutDashboard,
  Terminal,
  Cpu,
  Sparkles,
  Sun,
  Moon
} from 'lucide-react';

interface HeaderProps {
  activeTab: 'overview' | MediaCategory | 'history';
  setActiveTab: (tab: 'overview' | MediaCategory | 'history') => void;
  onOpenFastApiModal: () => void;
  historyCount: number;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  onOpenFastApiModal,
  historyCount
}) => {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  const tabs = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'image', label: 'Image Detector', icon: ImageIcon },
    { id: 'video', label: 'Video Detector', icon: Video },
    { id: 'audio', label: 'Voice & Audio', icon: Mic },
    { id: 'link', label: 'Reel & Social Links', icon: Link2 },
    { id: 'history', label: 'Forensic Archive', icon: History, badge: historyCount > 0 ? historyCount : undefined }
  ];

  return (
    <header
      className={`sticky top-0 z-40 backdrop-blur-2xl transition-colors duration-300 ${
        isDark
          ? 'bg-slate-950/80 border-b border-white/10 shadow-2xl'
          : 'bg-white/85 border-b border-slate-200/80 shadow-sm'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          
          {/* Logo & Brand */}
          <div
            id="brand-logo"
            onClick={() => setActiveTab('overview')}
            className="flex items-center space-x-3 cursor-pointer group"
          >
            <div className="relative flex items-center justify-center w-12 h-12 rounded-xl bg-gradient-to-tr from-cyan-500 via-indigo-600 to-purple-600 p-0.5 shadow-[0_0_20px_rgba(6,182,212,0.4)] group-hover:shadow-[0_0_30px_rgba(168,85,247,0.6)] transition-all">
              <div className={`w-full h-full ${isDark ? 'bg-slate-950' : 'bg-slate-900'} rounded-[10px] flex items-center justify-center`}>
                <ShieldAlert className="w-6 h-6 text-cyan-400 group-hover:scale-110 transition-transform duration-300" />
              </div>
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className={`text-xl font-bold bg-gradient-to-r ${isDark ? 'from-white via-slate-100 to-slate-400' : 'from-slate-900 via-slate-800 to-slate-600'} bg-clip-text text-transparent`}>
                  TruthLens
                </span>
              </div>
              <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'} hidden sm:block`}>
                Multimodal Deepfake Detection System
              </p>
            </div>
          </div>

          {/* Center Navigation Tabs */}
          <nav
            className={`hidden lg:flex items-center space-x-1 p-1.5 rounded-2xl border backdrop-blur-xl ${
              isDark
                ? 'bg-slate-900/60 border-white/10'
                : 'bg-slate-100/80 border-slate-200'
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
                  className={`relative flex items-center space-x-2 px-3.5 py-2 rounded-xl text-xs font-medium transition-all duration-200 cursor-pointer ${
                    isActive
                      ? isDark
                        ? 'text-white bg-gradient-to-r from-cyan-500/20 via-indigo-500/20 to-purple-500/20 border border-cyan-400/40 shadow-[0_0_15px_rgba(6,182,212,0.2)]'
                        : 'text-cyan-900 bg-cyan-50 border border-cyan-300 shadow-sm font-semibold'
                      : isDark
                      ? 'text-slate-400 hover:text-slate-200 hover:bg-white/5'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-cyan-500 dark:text-cyan-400' : isDark ? 'text-slate-400' : 'text-slate-500'}`} />
                  <span>{tab.label}</span>
                  {tab.badge !== undefined && (
                    <span className="ml-1 px-1.5 py-0.5 text-[10px] font-bold bg-cyan-500/20 text-cyan-600 dark:text-cyan-300 rounded-full border border-cyan-500/40">
                      {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right Action Controls */}
          <div className="flex items-center space-x-2.5">
            {/* Light / Dark Mode Toggle Button */}
            <button
              id="btn-theme-toggle"
              onClick={toggleTheme}
              title={`Switch to ${isDark ? 'Light' : 'Dark'} Theme`}
              className={`p-2.5 rounded-xl border transition-all cursor-pointer flex items-center justify-center ${
                isDark
                  ? 'bg-slate-900/80 hover:bg-slate-800 border-white/10 text-amber-400 hover:shadow-[0_0_15px_rgba(251,191,36,0.2)]'
                  : 'bg-slate-100 hover:bg-slate-200 border-slate-300 text-indigo-600 hover:shadow-sm'
              }`}
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Row */}
        <div
          className={`lg:hidden flex items-center space-x-1 overflow-x-auto py-2 border-t no-scrollbar ${
            isDark ? 'border-white/5' : 'border-slate-200'
          }`}
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${
                  isActive
                    ? isDark
                      ? 'text-white bg-cyan-500/20 border border-cyan-400/40'
                      : 'text-cyan-900 bg-cyan-100 border border-cyan-300 font-bold'
                    : isDark
                    ? 'text-slate-400 hover:text-slate-200'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-cyan-500 dark:text-cyan-400' : ''}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
};
