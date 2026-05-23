'use client';

import React from 'react';

interface AuditResultsProps {
  doctorName: string;
  score: number;
  grade: 'A' | 'B' | 'C' | 'D' | 'F';
  rating: number | null;
  reviewCount: number;
  issues: string[];
  strengths: string[];
  actionItems: string[];
  improvementSuggestions: string[];
  recommendations: Array<{
    id: string;
    title: string;
    description: string;
    action: string;
    priority: 'high' | 'medium' | 'low';
    quickWin: boolean;
    estimatedImpact: number;
    impactLabel: string;
  }>;
  quickWins: Array<{
    id: string;
    title: string;
    description: string;
    action: string;
    priority: 'high' | 'medium' | 'low';
    quickWin: boolean;
    estimatedImpact: number;
    impactLabel: string;
  }>;
  website: string | null;
  mapsUrl: string;
}

function getGradeColor(grade: string): string {
  switch (grade) {
    case 'A':
      return 'bg-emerald-100 text-emerald-800 border-emerald-300';
    case 'B':
      return 'bg-cyan-100 text-cyan-800 border-cyan-300';
    case 'C':
      return 'bg-yellow-100 text-yellow-800 border-yellow-300';
    case 'D':
      return 'bg-orange-100 text-orange-800 border-orange-300';
    case 'F':
      return 'bg-red-100 text-red-800 border-red-300';
    default:
      return 'bg-gray-100 text-gray-800 border-gray-300';
  }
}

function getScoreColor(score: number): string {
  if (score >= 90) return 'text-emerald-600';
  if (score >= 80) return 'text-cyan-600';
  if (score >= 70) return 'text-yellow-600';
  if (score >= 60) return 'text-orange-600';
  return 'text-red-600';
}

function getPriorityClasses(priority: 'high' | 'medium' | 'low'): string {
  switch (priority) {
    case 'high':
      return 'bg-red-100 text-red-800 border-red-300';
    case 'medium':
      return 'bg-amber-100 text-amber-800 border-amber-300';
    case 'low':
      return 'bg-emerald-100 text-emerald-800 border-emerald-300';
    default:
      return 'bg-slate-100 text-slate-800 border-slate-300';
  }
}

export default function AuditResults({
  doctorName,
  score,
  grade,
  rating,
  reviewCount,
  issues,
  strengths,
  actionItems,
  improvementSuggestions,
  recommendations,
  quickWins,
  website,
  mapsUrl,
}: AuditResultsProps) {
  return (
    <div className="w-full max-w-4xl mx-auto bg-white rounded-2xl shadow-xl overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-slate-900 to-slate-800 px-6 md:px-8 py-6 md:py-8">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-white mb-2">{doctorName}</h1>
            <p className="text-slate-300">Professional Visibility Audit</p>
          </div>
          <div className={`flex items-center justify-center w-24 h-24 rounded-full border-4 ${getGradeColor(grade)} font-bold text-3xl`}>
            {grade}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="px-6 md:px-8 py-8">
        {/* Score Card */}
        <div className="mb-8 bg-gradient-to-br from-slate-50 to-slate-100 rounded-xl p-6 border border-slate-200">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Score */}
            <div className="flex flex-col items-center justify-center">
              <div className={`text-5xl md:text-6xl font-bold ${getScoreColor(score)} mb-2`}>
                {score}
              </div>
              <p className="text-sm font-medium text-slate-600">Visibility Score</p>
              <p className="mt-3 text-xs text-slate-500 font-semibold tracking-wide">
                {score >= 90
                  ? '🌟 Excellent'
                  : score >= 80
                  ? '⭐ Very Good'
                  : score >= 70
                  ? '👍 Good'
                  : score >= 60
                  ? '⚠️ Fair'
                  : '❌ Needs Work'}
              </p>
            </div>

            {/* Rating */}
            <div className="flex flex-col items-center justify-center border-l border-slate-300 pl-6">
              <div className="text-3xl font-bold text-slate-900 mb-2">
                {rating !== null ? rating.toFixed(1) : 'N/A'}
              </div>
              <p className="text-sm font-medium text-slate-600">Google Rating</p>
              <div className="mt-2 flex text-yellow-400">
                {rating && rating > 0
                  ? Array.from({ length: 5 }).map((_, i) => (
                      <span key={i} className={i < Math.round(rating) ? 'text-lg' : 'text-lg opacity-30'}>
                        ★
                      </span>
                    ))
                  : <span className="text-sm text-slate-500">No rating</span>}
              </div>
            </div>

            {/* Reviews */}
            <div className="flex flex-col items-center justify-center border-l border-slate-300 pl-6">
              <div className="text-3xl font-bold text-slate-900 mb-2">{reviewCount}</div>
              <p className="text-sm font-medium text-slate-600">Total Reviews</p>
              <p className="mt-2 text-xs text-slate-500">
                {reviewCount < 20
                  ? 'Build more reviews'
                  : 'Strong review volume'}
              </p>
            </div>
          </div>
        </div>

        {/* Strengths */}
        {strengths.length > 0 && (
          <div className="mb-8">
            <h2 className="text-xl font-bold text-slate-900 mb-4 flex items-center gap-2">
              <span className="w-6 h-6 bg-emerald-600 text-white rounded-full flex items-center justify-center text-sm">
                ✓
              </span>
              Strengths
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {strengths.map((strength, idx) => (
                <div
                  key={idx}
                  className="bg-emerald-50 border border-emerald-200 rounded-lg p-4 flex items-start gap-3"
                >
                  <div className="flex-shrink-0 text-emerald-600 text-lg font-bold mt-0.5">+</div>
                  <p className="text-sm text-emerald-900">{strength}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Issues */}
        {issues.length > 0 && (
          <div className="mb-8">
            <h2 className="text-xl font-bold text-slate-900 mb-4 flex items-center gap-2">
              <span className="w-6 h-6 bg-red-600 text-white rounded-full flex items-center justify-center text-sm font-bold">
                !
              </span>
              Areas for Improvement
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {issues.map((issue, idx) => (
                <div
                  key={idx}
                  className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-start gap-3"
                >
                  <div className="flex-shrink-0 text-red-600 text-lg font-bold mt-0.5">−</div>
                  <p className="text-sm text-red-900">{issue}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Recommendations */}
        {recommendations.length > 0 && (
          <div className="mb-8">
            <h2 className="text-xl font-bold text-slate-900 mb-4 flex items-center gap-2">
              <span className="w-6 h-6 bg-slate-900 text-white rounded-full flex items-center justify-center text-sm font-bold">
                →
              </span>
              Recommendations
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {recommendations.slice(0, 4).map((recommendation) => (
                <div
                  key={recommendation.id}
                  className="bg-slate-50 border border-slate-200 rounded-lg p-4 flex flex-col gap-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900">{recommendation.title}</h3>
                      <p className="mt-1 text-xs text-slate-600">{recommendation.description}</p>
                    </div>
                    <span className={`shrink-0 inline-flex items-center border rounded-full px-2 py-0.5 text-[11px] font-semibold ${getPriorityClasses(recommendation.priority)}`}>
                      {recommendation.priority.toUpperCase()}
                    </span>
                  </div>
                  <p className="text-sm text-slate-700 leading-relaxed">{recommendation.action}</p>
                  <div className="flex flex-wrap gap-2 text-[11px] font-semibold text-slate-500">
                    <span className="bg-white border border-slate-200 rounded-full px-2.5 py-1">
                      Estimated impact: +{recommendation.estimatedImpact}
                    </span>
                    <span className="bg-white border border-slate-200 rounded-full px-2.5 py-1">
                      Impact level: {recommendation.impactLabel}
                    </span>
                    {recommendation.quickWin && (
                      <span className="bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-full px-2.5 py-1">
                        Quick win
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {(quickWins.length > 0 || actionItems.length > 0 || improvementSuggestions.length > 0) && (
          <div className="mb-8 bg-slate-50 rounded-lg p-6 border border-slate-200">
            <h3 className="text-sm font-semibold text-slate-700 mb-4">Action Plan</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {quickWins.length > 0 && (
                <div>
                  <p className="text-xs uppercase tracking-wide font-semibold text-emerald-700 mb-2">Quick Wins</p>
                  <ul className="space-y-2 text-sm text-slate-700">
                    {quickWins.slice(0, 3).map((item) => (
                      <li key={item.id} className="bg-white border border-emerald-100 rounded-md p-3">
                        <div className="font-semibold text-slate-900 text-sm">{item.title}</div>
                        <div className="text-xs text-slate-600 mt-1">{item.action}</div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {actionItems.length > 0 && (
                <div>
                  <p className="text-xs uppercase tracking-wide font-semibold text-slate-700 mb-2">Action Items</p>
                  <ul className="space-y-2 text-sm text-slate-700">
                    {actionItems.slice(0, 3).map((item, idx) => (
                      <li key={`${idx}-${item}`} className="bg-white border border-slate-200 rounded-md p-3">
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {improvementSuggestions.length > 0 && (
                <div>
                  <p className="text-xs uppercase tracking-wide font-semibold text-slate-700 mb-2">Improvement Suggestions</p>
                  <ul className="space-y-2 text-sm text-slate-700">
                    {improvementSuggestions.slice(0, 3).map((item, idx) => (
                      <li key={`${idx}-${item}`} className="bg-white border border-slate-200 rounded-md p-3">
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Action Links */}
        <div className="bg-slate-50 rounded-lg p-6 border border-slate-200">
          <h3 className="text-sm font-semibold text-slate-700 mb-4">Quick Actions</h3>
          <div className="flex flex-col sm:flex-row gap-3">
            {website && (
              <a
                href={website}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                </svg>
                Visit Website
              </a>
            )}
            <a
              href={mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 bg-slate-700 hover:bg-slate-800 text-white font-medium rounded-lg transition-colors"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              View on Maps
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
