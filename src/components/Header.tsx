import React from 'react';
import { MediaCategory } from '../types';
import { useTheme } from '../context/ThemeContext';
import {
  ShieldCheck,
  Image as ImageIcon,
  Video,
  Mic,
  Link2,
  History,
  LayoutDashboard,
  Sun,
  Moon
} from 'lucide-react';

interface HeaderProps {
  activeTab: 'overview' | MediaCategory | 'history';
  setActiveTab: (tab: 'overview' | MediaCategory | 'history') => void;
  historyCount: number;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  historyCount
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

  const activePillMap: Record<string, string> = {
    overview: 'bg-gradient-to-r from-[#2563EB] to-[#4F46E5] text-white border-white/20 shadow-[0_4px_16px_rgba(37,99,235,0.5)]',
    image: 'bg-gradient-to-r from-[#2563EB] to-[#06B6D4] text-white border-white/20 shadow-[0_4px_16px_rgba(37,99,235,0.5)]',
    video: 'bg-gradient-to-r from-[#7C3AED] to-[#6366F1] text-white border-white/20 shadow-[0_4px_16px_rgba(124,58,237,0.5)]',
    audio: 'bg-gradient-to-r from-[#0D9488] to-[#14B8A6] text-white border-white/20 shadow-[0_4px_16px_rgba(13,148,136,0.5)]',
    link: 'bg-gradient-to-r from-[#F97316] to-[#FB923C] text-white border-white/20 shadow-[0_4px_16px_rgba(249,115,22,0.5)]',
    history: 'bg-gradient-to-r from-[#2563EB] to-[#7C3AED] text-white border-white/20 shadow-[0_4px_16px_rgba(37,99,235,0.5)]'
  };

  return (
    <header
      className={`sticky top-0 z-40 backdrop-blur-xl transition-colors duration-200 ${
        isDark
          ? 'bg-gradient-to-r from-[#0A112E] via-[#101A3C] to-[#192D7A] border-b border-white/10 shadow-[0_8px_30px_rgba(10,17,46,0.4)]'
          : 'bg-gradient-to-r from-white/95 via-[#F5F8FF]/95 to-[#EBF2FF]/95 border-b border-[#D5E2FA] shadow-[0_6px_24px_-10px_rgba(37,99,235,0.16)]'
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
                isDark
                  ? 'bg-gradient-to-br from-[#2563EB]/35 via-[#101A3C] to-[#7C3AED]/45 border-[#06B6D4]/50 text-[#22D3EE] shadow-[0_0_18px_rgba(37,99,235,0.45)]'
                  : 'bg-gradient-to-br from-[#2563EB] via-[#4F46E5] to-[#7C3AED] border-[#2563EB]/30 text-white shadow-[0_6px_16px_-4px_rgba(37,99,235,0.5)]'
              }`}
            >
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className={`text-lg font-extrabold tracking-tight ${isDark ? 'text-white' : 'text-[#101A3C]'}`}>
                  TruthLens
                </span>
              </div>
              <p className={`text-[11px] hidden sm:block ${isDark ? 'text-slate-300/80' : 'text-slate-500'}`}>
                Digital Media Forensics & Explainable RAG
              </p>
            </div>
          </div>

          {/* Center Navigation */}
          <nav
            className={`hidden lg:flex items-center space-x-1 p-1 rounded-2xl border backdrop-blur-md ${
              isDark ? 'bg-white/8 border-white/15' : 'bg-[#EEF3FF] border-[#D5E2FA]'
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
                  className={`flex items-center space-x-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer border ${
                    isActive
                      ? activePillMap[tab.id]
                      : isDark
                      ? 'text-slate-200/85 hover:text-white hover:bg-white/10 border-transparent'
                      : 'text-[#334155] hover:text-[#101A3C] hover:bg-white/90 border-transparent'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                  {tab.badge !== undefined && (
                    <span
                      className={`ml-1 px-1.5 py-0.2 text-[10px] font-bold rounded-full ${
                        isActive
                          ? 'bg-white/25 text-white'
                          : isDark
                          ? 'bg-[#06B6D4]/25 text-[#67E8F9]'
                          : 'bg-[#2563EB]/12 text-[#2563EB]'
                      }`}
                    >
                      {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right Controls */}
          <div className="flex items-center space-x-2">
            <button
              id="btn-theme-toggle"
              onClick={toggleTheme}
              title={`Switch to ${isDark ? 'Light' : 'Dark'} Theme`}
              className={`flex items-center space-x-1.5 px-3 py-2 rounded-xl border transition-colors cursor-pointer ${
                isDark
                  ? 'bg-white/10 hover:bg-white/18 border-white/15 text-slate-100'
                  : 'bg-[#EEF3FF] hover:bg-[#E0EAFF] border-[#D5E2FA] text-[#101A3C]'
              }`}
            >
              {isDark ? <Sun className="w-4 h-4 text-[#F97316]" /> : <Moon className="w-4 h-4 text-[#2563EB]" />}
              <span className="text-[11px] font-semibold hidden sm:inline">
                {isDark ? 'Light' : 'Dark'}
              </span>
            </button>
          </div>
        </div>

        {/* Mobile Nav */}
        <div
          className={`lg:hidden flex items-center space-x-1 overflow-x-auto py-2 border-t no-scrollbar ${
            isDark ? 'border-white/10' : 'border-[#D5E2FA]'
          }`}
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap border ${
                  isActive
                    ? activePillMap[tab.id]
                    : isDark
                    ? 'text-slate-200/85 border-transparent hover:bg-white/10'
                    : 'text-[#334155] border-transparent hover:bg-[#EEF3FF]'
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
