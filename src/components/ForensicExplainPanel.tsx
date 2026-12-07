import React from 'react';
import { AnomalyRegion, RagInsight } from '../types';
import { BookOpen, FileCheck, Lightbulb, MapPin } from 'lucide-react';

interface ForensicExplainPanelProps {
  isDark: boolean;
  plainSummary?: string;
  simpleExplanation?: string[];
  technicalBreakdown?: string[];
  ragInsights?: RagInsight[];
  anomalyRegions?: AnomalyRegion[];
  analysisMode?: string;
  activeRegionId?: string | null;
  onSelectRegion?: (regionId: string | null) => void;
}

export const ForensicExplainPanel: React.FC<ForensicExplainPanelProps> = ({
  isDark,
  plainSummary,
  simpleExplanation,
  technicalBreakdown,
  ragInsights,
  anomalyRegions,
  analysisMode,
  activeRegionId,
  onSelectRegion
}) => {
  return (
    <div className="space-y-5">
      {/* Plain-Language Summary */}
      {(plainSummary || (simpleExplanation && simpleExplanation.length > 0)) && (
        <div
          className={`p-4 rounded-xl border space-y-3 ${
            isDark ? 'bg-[#091029]/85 border-[#06B6D4]/30' : 'bg-[#F0FDFF] border-[#BAE6FD]'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h5
              className={`text-xs font-bold uppercase tracking-wider flex items-center space-x-2 ${
                isDark ? 'text-[#22D3EE]' : 'text-[#0891B2]'
              }`}
            >
              <Lightbulb className="w-4 h-4 text-[#F97316]" />
              <span>What This Means (Plain Language)</span>
            </h5>
            {analysisMode && (
              <span
                className={`text-[10px] font-semibold px-2.5 py-0.5 rounded-full border ${
                  isDark
                    ? 'bg-[#101A3C] text-[#93C5FD] border-[#2563EB]/40'
                    : 'bg-white text-[#101A3C] border-[#BFDBFE]'
                }`}
              >
                {analysisMode}
              </span>
            )}
          </div>

          {plainSummary && (
            <p className={`text-sm leading-relaxed font-medium ${isDark ? 'text-slate-100' : 'text-[#101A3C]'}`}>
              {plainSummary}
            </p>
          )}

          {simpleExplanation && simpleExplanation.length > 0 && (
            <ul className="space-y-1.5 pt-1">
              {simpleExplanation.map((item, idx) => (
                <li
                  key={idx}
                  className={`text-xs flex items-start space-x-2 leading-relaxed ${
                    isDark ? 'text-slate-300' : 'text-slate-700'
                  }`}
                >
                  <span className="text-[#06B6D4] font-bold mt-0.5">•</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Region-by-Region Problem Breakdown */}
      {anomalyRegions && anomalyRegions.length > 0 && (
        <div
          className={`p-4 rounded-xl border space-y-2.5 ${
            isDark ? 'bg-[#091029]/85 border-[#223266]' : 'bg-[#F8FAFF] border-[#DCE5F5]'
          }`}
        >
          <h5
            className={`text-xs font-bold uppercase tracking-wider flex items-center space-x-2 ${
              isDark ? 'text-slate-200' : 'text-[#101A3C]'
            }`}
          >
            <MapPin className="w-4 h-4 text-rose-500" />
            <span>Detected Problem Areas ({anomalyRegions.length})</span>
          </h5>
          <div className="space-y-2">
            {anomalyRegions.map((reg) => {
              const isSelected = activeRegionId === reg.id;
              return (
                <div
                  key={reg.id}
                  onMouseEnter={() => onSelectRegion?.(reg.id)}
                  onMouseLeave={() => onSelectRegion?.(null)}
                  onClick={() => onSelectRegion?.(isSelected ? null : reg.id)}
                  className={`p-3 rounded-lg border text-xs transition-colors ${
                    onSelectRegion ? 'cursor-pointer' : ''
                  } ${
                    isSelected
                      ? isDark
                        ? 'bg-rose-500/15 border-rose-400/60'
                        : 'bg-rose-50 border-rose-400'
                      : isDark
                      ? 'bg-[#101A3C]/70 border-[#24356B] hover:border-[#2563EB]/50'
                      : 'bg-white border-[#DCE5F5] hover:border-[#2563EB]/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className={`font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                      {reg.locationName ? `${reg.locationName} — ` : ''}
                      {reg.label}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                        reg.severity === 'HIGH'
                          ? 'bg-rose-500/20 text-rose-500 dark:text-rose-300'
                          : reg.severity === 'MEDIUM'
                          ? 'bg-amber-500/20 text-amber-600 dark:text-amber-300'
                          : 'bg-slate-500/20 text-slate-500 dark:text-slate-300'
                      }`}
                    >
                      {reg.severity}
                    </span>
                  </div>
                  <p className={isDark ? 'text-slate-300' : 'text-slate-600'}>
                    {reg.humanReason || reg.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Forensic RAG Knowledge Matches */}
      {ragInsights && ragInsights.length > 0 && (
        <div
          className={`p-4 rounded-xl border space-y-2.5 ${
            isDark ? 'bg-[#091029]/85 border-[#7C3AED]/30' : 'bg-[#FAF8FF] border-[#DDD6FE]'
          }`}
        >
          <h5
            className={`text-xs font-bold uppercase tracking-wider flex items-center space-x-2 ${
              isDark ? 'text-[#C4B5FD]' : 'text-[#5B21B6]'
            }`}
          >
            <BookOpen className="w-4 h-4 text-[#7C3AED]" />
            <span>Forensic Knowledge Base (RAG Context)</span>
          </h5>
          <div className="space-y-2">
            {ragInsights.map((doc) => (
              <div
                key={doc.id}
                className={`p-3 rounded-lg border text-xs space-y-1 ${
                  isDark ? 'bg-[#101A3C]/70 border-[#24356B]' : 'bg-white border-[#E5DEFF]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={`font-bold ${isDark ? 'text-[#C4B5FD]' : 'text-[#6D28D9]'}`}>
                    {doc.title}
                  </span>
                  <span className={`text-[10px] font-mono ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                    {doc.category}
                  </span>
                </div>
                <p className={isDark ? 'text-slate-300' : 'text-slate-600'}>{doc.plainExplanation}</p>
                <p className={`text-[11px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  <strong>How to verify:</strong> {doc.whereToLook}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Technical Signal Telemetry */}
      {technicalBreakdown && technicalBreakdown.length > 0 && (
        <div
          className={`p-4 rounded-xl border space-y-1.5 ${
            isDark ? 'bg-[#091029]/85 border-[#223266]' : 'bg-[#F8FAFF] border-[#DCE5F5]'
          }`}
        >
          <h5
            className={`text-xs font-bold uppercase tracking-wider mb-2 flex items-center space-x-2 ${
              isDark ? 'text-slate-200' : 'text-[#101A3C]'
            }`}
          >
            <FileCheck className="w-4 h-4 text-[#06B6D4]" />
            <span>Signal Telemetry Measurements</span>
          </h5>
          {technicalBreakdown.map((item, idx) => (
            <div key={idx} className={`text-xs flex items-start space-x-2 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
              <span className="text-[#06B6D4] font-bold">•</span>
              <span className="font-mono text-[11px] leading-relaxed">{item}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
