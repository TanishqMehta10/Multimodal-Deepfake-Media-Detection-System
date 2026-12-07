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
            isDark ? 'bg-sky-950/30 border-sky-500/25' : 'bg-sky-50/80 border-sky-200'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h5
              className={`text-xs font-bold uppercase tracking-wider flex items-center space-x-2 ${
                isDark ? 'text-sky-300' : 'text-sky-900'
              }`}
            >
              <Lightbulb className="w-4 h-4 text-amber-500" />
              <span>What This Means (Plain Language)</span>
            </h5>
            {analysisMode && (
              <span
                className={`text-[10px] font-semibold px-2.5 py-0.5 rounded-full border ${
                  isDark
                    ? 'bg-slate-900/80 text-slate-300 border-white/10'
                    : 'bg-white text-slate-700 border-sky-200'
                }`}
              >
                {analysisMode}
              </span>
            )}
          </div>

          {plainSummary && (
            <p className={`text-sm leading-relaxed font-medium ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>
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
                  <span className="text-sky-500 font-bold mt-0.5">•</span>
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
            isDark ? 'bg-slate-950/60 border-white/10' : 'bg-slate-50 border-slate-200'
          }`}
        >
          <h5
            className={`text-xs font-bold uppercase tracking-wider flex items-center space-x-2 ${
              isDark ? 'text-slate-200' : 'text-slate-800'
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
                      ? 'bg-slate-900/70 border-white/10 hover:border-white/20'
                      : 'bg-white border-slate-200 hover:border-slate-300'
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
            isDark ? 'bg-slate-950/60 border-white/10' : 'bg-slate-50 border-slate-200'
          }`}
        >
          <h5
            className={`text-xs font-bold uppercase tracking-wider flex items-center space-x-2 ${
              isDark ? 'text-slate-200' : 'text-slate-800'
            }`}
          >
            <BookOpen className="w-4 h-4 text-indigo-500" />
            <span>Forensic Knowledge Base (RAG Context)</span>
          </h5>
          <div className="space-y-2">
            {ragInsights.map((doc) => (
              <div
                key={doc.id}
                className={`p-3 rounded-lg border text-xs space-y-1 ${
                  isDark ? 'bg-slate-900/60 border-white/5' : 'bg-white border-slate-200'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={`font-bold ${isDark ? 'text-indigo-300' : 'text-indigo-700'}`}>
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
            isDark ? 'bg-slate-950/60 border-white/10' : 'bg-slate-50 border-slate-200'
          }`}
        >
          <h5
            className={`text-xs font-bold uppercase tracking-wider mb-2 flex items-center space-x-2 ${
              isDark ? 'text-slate-300' : 'text-slate-800'
            }`}
          >
            <FileCheck className="w-4 h-4 text-emerald-500" />
            <span>Signal Telemetry Measurements</span>
          </h5>
          {technicalBreakdown.map((item, idx) => (
            <div key={idx} className={`text-xs flex items-start space-x-2 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
              <span className="text-emerald-500 font-bold">•</span>
              <span className="font-mono text-[11px] leading-relaxed">{item}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
