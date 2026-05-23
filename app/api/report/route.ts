import { NextResponse } from 'next/server';
import { readBody } from '@/lib/api-helpers';
import {
  generateRecommendationInsights,
} from '@/app/lib/recommendation-engine';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const PDF_TIMEOUT_MS = 20000;

type ReportRecommendation = {
  id: string;
  title: string;
  description: string;
  action: string;
  priority: 'high' | 'medium' | 'low';
  quickWin: boolean;
  estimatedImpact: number;
  impactLabel: 'high' | 'medium' | 'low';
};

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function normalizeTextArray(input: unknown): string[] {
  if (!Array.isArray(input)) return [];
  return input
    .map((item) => {
      if (typeof item === 'string') return item.trim();
      if (item && typeof item === 'object' && 'text' in item && typeof (item as any).text === 'string') {
        return (item as any).text.trim();
      }
      return '';
    })
    .filter(Boolean);
}

function sanitizeFilename(input: string): string {
  return input
    .replace(/[^a-zA-Z0-9\s_-]/g, '')
    .trim()
    .replace(/\s+/g, '_')
    .slice(0, 80);
}

function clampScore(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

function clampRating(value: number): number {
  return Math.max(0, Math.min(5, value));
}

function dedupeStrings(values: string[]): string[] {
  return Array.from(new Set(values.map((value) => value.trim()).filter(Boolean)));
}

function sortRecommendationItems(items: ReportRecommendation[]): ReportRecommendation[] {
  const priorityWeight: Record<ReportRecommendation['priority'], number> = {
    high: 0,
    medium: 1,
    low: 2,
  };

  return [...items].sort((a, b) => {
    const priorityDiff = priorityWeight[a.priority] - priorityWeight[b.priority];
    if (priorityDiff !== 0) return priorityDiff;

    const impactDiff = b.estimatedImpact - a.estimatedImpact;
    if (impactDiff !== 0) return impactDiff;

    return a.title.localeCompare(b.title);
  });
}

function impactLabel(points: number): ReportRecommendation['impactLabel'] {
  if (points >= 12) return 'high';
  if (points >= 7) return 'medium';
  return 'low';
}

function escapeAttr(value: string): string {
  return escapeHtml(value).replace(/\n/g, ' ');
}

function normalizeRecommendationArray(input: unknown): ReportRecommendation[] {
  if (!Array.isArray(input)) return [];
  return sortRecommendationItems(
    input
    .map((item) => {
      if (!item || typeof item !== 'object') return null;
      const title = typeof (item as any).title === 'string' ? (item as any).title.trim() : '';
      const description =
        typeof (item as any).description === 'string' ? (item as any).description.trim() : '';
      const action = typeof (item as any).action === 'string' ? (item as any).action.trim() : '';
      const priorityRaw = typeof (item as any).priority === 'string' ? (item as any).priority.trim().toLowerCase() : '';
      const priority: ReportRecommendation['priority'] =
        priorityRaw === 'high' || priorityRaw === 'medium' || priorityRaw === 'low'
          ? (priorityRaw as ReportRecommendation['priority'])
          : 'medium';
      const quickWin = Boolean((item as any).quickWin);
      const estimatedImpact =
        Number.isFinite(Number((item as any).estimatedImpact)) && Number((item as any).estimatedImpact) >= 0
          ? Math.round(Number((item as any).estimatedImpact))
          : 0;

      if (!title && !action && !description) return null;

      return {
        id: typeof (item as any).id === 'string' ? (item as any).id.trim() : title || action || description,
        title: title || 'Recommendation',
        description,
        action,
        priority,
        quickWin,
        estimatedImpact,
        impactLabel: impactLabel(estimatedImpact),
      };
    })
    .filter((item): item is ReportRecommendation => item !== null)
    .slice(0, 6)
  );
}

function normalizeRecommendationItems(input: unknown): ReportRecommendation[] {
  return normalizeRecommendationArray(input);
}

export async function POST(req: Request) {
  try {
    const body = await readBody(req);

    const doctorName = typeof body.doctorName === 'string' ? body.doctorName.trim() : '';
    const specialty = typeof body.specialty === 'string' ? body.specialty.trim() : '';
    const city = typeof body.city === 'string' ? body.city.trim() : '';
    const score = typeof body.score === 'number' ? body.score : Number(body.score);
    const grade = typeof body.grade === 'string' ? body.grade.trim().toUpperCase() : '';
    const rating = typeof body.rating === 'number' ? body.rating : Number(body.rating);
    const reviewCount =
      typeof body.reviewCount === 'number' ? body.reviewCount : Number(body.reviewCount);
    const issues = normalizeTextArray(body.issues);
    const weaknesses = normalizeTextArray(body.weaknesses);
    const strengths = normalizeTextArray(body.strengths);
    const actionItems = normalizeTextArray(body.actionItems);
    const improvementSuggestions = normalizeTextArray(body.improvementSuggestions);
    const recommendationItems = normalizeRecommendationArray(body.recommendations);
    const quickWinItems = normalizeRecommendationItems(body.quickWins);
    const website = typeof body.website === 'string' ? body.website.trim() : '';
    const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
    const address = typeof body.address === 'string' ? body.address.trim() : '';
    const categories = Array.isArray(body.categories)
      ? body.categories.map((category) => String(category || '').trim()).filter(Boolean)
      : [];
    const mapsUrl = typeof body.mapsUrl === 'string' ? body.mapsUrl.trim() : '';

    const fallbackInsights = generateRecommendationInsights({
      score: Number.isFinite(score) ? clampScore(score) : 0,
      rating: Number.isFinite(rating) ? clampRating(rating) : null,
      reviewCount: Number.isFinite(reviewCount) ? Math.round(reviewCount) : null,
      hasWebsite: !!website,
      hasPhone: !!phone,
      hasAddress: !!address,
      categories,
    });

    console.info('[report] request received', {
      doctorName,
      specialty,
      city,
      hasDoctorName: !!doctorName,
      hasSpecialty: !!specialty,
      hasCity: !!city,
      hasScore: Number.isFinite(score),
      hasGrade: !!grade,
      hasRating: Number.isFinite(rating),
      hasReviewCount: Number.isFinite(reviewCount),
      hasWebsite: !!website,
      hasMapsUrl: !!mapsUrl,
      issuesCount: issues.length,
      weaknessesCount: weaknesses.length,
      strengthsCount: strengths.length,
      recommendationItemCount: recommendationItems.length,
      quickWinCount: quickWinItems.length,
    });

    const safeScore = Number.isFinite(score) ? clampScore(score) : NaN;
    const safeRating = Number.isFinite(rating) ? clampRating(rating) : NaN;
    const safeReviewCount = Number.isFinite(reviewCount) && reviewCount >= 0 ? Math.round(reviewCount) : NaN;

    if (
      !doctorName ||
      !specialty ||
      !city ||
      !Number.isFinite(safeScore) ||
      !grade ||
      !['A', 'B', 'C', 'D', 'F'].includes(grade) ||
      !Number.isFinite(safeRating) ||
      !Number.isFinite(safeReviewCount)
    ) {
      console.warn('[report] invalid request payload', {
        doctorName: !!doctorName,
        specialty: !!specialty,
        city: !!city,
        score: Number.isFinite(safeScore),
        grade: !!grade && ['A', 'B', 'C', 'D', 'F'].includes(grade),
        rating: Number.isFinite(safeRating),
        reviewCount: Number.isFinite(safeReviewCount),
      });

      return NextResponse.json(
        {
          success: false,
          error: 'invalid_request',
          message:
            'doctorName, specialty, city, score, grade, rating, and reviewCount are required and must be valid values.',
        },
        { status: 400 }
      );
    }

    const safeDoctor = escapeHtml(doctorName);
    const safeSpecialty = escapeHtml(specialty);
    const safeCity = escapeHtml(city);
    const safeGrade = escapeHtml(grade);
    const safeWebsite = website ? escapeAttr(website) : '';
    const safeMapsUrl = mapsUrl ? escapeAttr(mapsUrl) : '';
    const recommendations = recommendationItems.length
      ? recommendationItems
      : fallbackInsights.recommendations.map((item) => ({
          id: item.id,
          title: item.title,
          description: item.description,
          action: item.action,
          priority: item.priority,
          quickWin: item.quickWin,
          estimatedImpact: item.estimatedImpact,
          impactLabel: item.impactLabel as ReportRecommendation['impactLabel'],
        }));

    const quickWins = quickWinItems.length
      ? quickWinItems
      : recommendations.filter((item) => item.quickWin);

    const actionPlanItems = actionItems.length > 0 ? dedupeStrings(actionItems) : fallbackInsights.actionItems;
    const improvementPlanItems =
      improvementSuggestions.length > 0 ? dedupeStrings(improvementSuggestions) : fallbackInsights.improvementSuggestions;

    const issueList = issues.length > 0 ? issues : weaknesses;

    const issuesHtml =
      issueList.length > 0
        ? issueList.map((issue) => `<li>${escapeHtml(issue)}</li>`).join('')
        : '<li>No critical issues detected.</li>';

    const strengthsHtml =
      strengths.length > 0
        ? strengths.map((strength) => `<li>${escapeHtml(strength)}</li>`).join('')
        : '<li>No strengths submitted.</li>';

    const mergedSuggestionLines = Array.from(new Set([...actionPlanItems, ...improvementPlanItems])).slice(0, 4);

    const recommendationsHtml = recommendations
      .map(
        (recommendation) =>
          `<li><strong>${escapeHtml(recommendation.title)}</strong> ` +
          `<span class="rec-meta">[${escapeHtml(recommendation.priority.toUpperCase())} | +${recommendation.estimatedImpact} impact | ${escapeHtml(recommendation.impactLabel.toUpperCase())}${recommendation.quickWin ? ' | Quick win' : ''}]</span><br/>` +
          `${escapeHtml(recommendation.action || recommendation.description)}</li>`
      )
      .join('');

    const quickWinsHtml = quickWins.length
      ? quickWins
          .slice(0, 3)
          .map(
            (recommendation) =>
              `<li><strong>${escapeHtml(recommendation.title)}</strong> <span class="rec-meta">[+${recommendation.estimatedImpact} impact]</span><br/>${escapeHtml(recommendation.action || recommendation.description)}</li>`
          )
          .join('')
      : '';

    const suggestionLinesHtml = mergedSuggestionLines
      .map((line) => `<li>${escapeHtml(line)}</li>`)
      .join('');

    const websiteHtml = safeWebsite
      ? `<a class="info-link" href="${safeWebsite}">${escapeHtml(website)}</a>`
      : '<span class="empty">Not available</span>';

    const mapsHtml = safeMapsUrl
      ? `<a class="info-link" href="${safeMapsUrl}">Open Google Maps Listing</a>`
      : '<span class="empty">Not available</span>';

    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8" />
          <title>The Doc Mirror Report</title>
          <style>
            body {
              font-family: Arial, Helvetica, sans-serif;
              color: #0a2540;
              margin: 0;
              padding: 0;
              background: #ffffff;
            }
            .header {
              background: linear-gradient(135deg, #0a2540 0%, #102f55 100%);
              color: #ffffff;
              padding: 28px 32px;
            }
            .brand {
              font-size: 13px;
              letter-spacing: 1.2px;
              text-transform: uppercase;
              opacity: 0.85;
            }
            .title {
              margin-top: 8px;
              font-size: 30px;
              font-weight: 700;
            }
            .subtitle {
              margin-top: 6px;
              font-size: 15px;
              opacity: 0.92;
            }
            .content {
              padding: 28px 32px 34px;
            }
            .meta {
              display: table;
              width: 100%;
              table-layout: fixed;
              border: 1px solid #dbe5ef;
              border-radius: 12px;
              margin-bottom: 18px;
              overflow: hidden;
            }
            .meta-col {
              display: table-cell;
              vertical-align: top;
              padding: 14px 16px;
              border-right: 1px solid #e6edf4;
              background: #ffffff;
            }
            .meta-col:last-child {
              border-right: none;
            }
            .meta-label {
              font-size: 11px;
              text-transform: uppercase;
              letter-spacing: 0.8px;
              color: #5a6f83;
              margin-bottom: 4px;
            }
            .meta-value {
              font-size: 14px;
              font-weight: 600;
              color: #0a2540;
              line-height: 1.4;
              word-break: break-word;
            }
            .hero {
              border: 1px solid #dbe5ef;
              border-radius: 14px;
              padding: 20px;
              margin-bottom: 20px;
              background: #f6f9fc;
            }
            .doctor {
              font-size: 24px;
              font-weight: 700;
              margin: 0 0 12px;
            }
            .metrics {
              display: table;
              width: 100%;
              table-layout: fixed;
            }
            .metric {
              display: table-cell;
              vertical-align: top;
              padding-right: 12px;
            }
            .metric:last-child {
              padding-right: 0;
            }
            .metric-label {
              font-size: 11px;
              text-transform: uppercase;
              letter-spacing: 0.8px;
              color: #3d4d5c;
              margin-bottom: 6px;
            }
            .metric-value {
              font-size: 30px;
              font-weight: 700;
              color: #0a2540;
            }
            .metric-value.small {
              font-size: 24px;
            }
            .sections {
              display: table;
              width: 100%;
              table-layout: fixed;
            }
            .section-col {
              display: table-cell;
              vertical-align: top;
              width: 50%;
            }
            .section-col.left {
              padding-right: 10px;
            }
            .section-col.right {
              padding-left: 10px;
            }
            .card {
              border: 1px solid #dbe5ef;
              border-radius: 12px;
              padding: 16px;
              min-height: 220px;
            }
            .recommendations {
              border: 1px solid #cdd9e7;
              border-radius: 12px;
              padding: 16px;
              margin-top: 16px;
              background: #f5f8fc;
            }
            .card h3 {
              margin: 0 0 12px;
              font-size: 16px;
              color: #0a2540;
            }
            .recommendations h3 {
              margin: 0 0 12px;
              font-size: 16px;
              color: #0a2540;
            }
            .card ul {
              margin: 0;
              padding-left: 18px;
            }
            .recommendations ul {
              margin: 0;
              padding-left: 18px;
            }
            .quick-wins {
              margin-top: 14px;
            }
            .card li {
              margin-bottom: 8px;
              line-height: 1.45;
              font-size: 13px;
              color: #20374f;
            }
            .recommendations li {
              margin-bottom: 8px;
              line-height: 1.45;
              font-size: 13px;
              color: #20374f;
            }
            .rec-meta {
              font-size: 11px;
              color: #5a6f83;
              font-weight: 600;
            }
            .info-link {
              color: #0f4f9f;
              text-decoration: underline;
            }
            .empty {
              color: #6f8296;
            }
            .footer {
              margin-top: 18px;
              font-size: 11px;
              color: #5a6f83;
            }
          </style>
        </head>
        <body>
          <div class="header">
            <div class="brand">The Doc Mirror</div>
            <div class="title">Visibility Report</div>
            <div class="subtitle">See yourself before your patients do</div>
          </div>

          <div class="content">
            <div class="hero">
              <p class="doctor">${safeDoctor}</p>
              <div class="metrics">
                <div class="metric">
                  <div class="metric-label">Visibility Score</div>
                  <div class="metric-value">${safeScore}</div>
                </div>
                <div class="metric">
                  <div class="metric-label">Grade</div>
                  <div class="metric-value">${safeGrade}</div>
                </div>
                <div class="metric">
                  <div class="metric-label">Google Rating</div>
                  <div class="metric-value small">${safeRating.toFixed(1)}</div>
                </div>
                <div class="metric">
                  <div class="metric-label">Review Count</div>
                  <div class="metric-value small">${safeReviewCount}</div>
                </div>
              </div>
            </div>

            <div class="meta">
              <div class="meta-col">
                <div class="meta-label">Specialty</div>
                <div class="meta-value">${safeSpecialty}</div>
              </div>
              <div class="meta-col">
                <div class="meta-label">City</div>
                <div class="meta-value">${safeCity}</div>
              </div>
              <div class="meta-col">
                <div class="meta-label">Website</div>
                <div class="meta-value">${websiteHtml}</div>
              </div>
              <div class="meta-col">
                <div class="meta-label">Google Maps</div>
                <div class="meta-value">${mapsHtml}</div>
              </div>
            </div>

            <div class="sections">
              <div class="section-col left">
                <div class="card">
                  <h3>Areas for Improvement</h3>
                  <ul>${issuesHtml}</ul>
                </div>
              </div>
              <div class="section-col right">
                <div class="card">
                  <h3>Strengths</h3>
                  <ul>${strengthsHtml}</ul>
                </div>
              </div>
            </div>

            <div class="recommendations">
              <h3>Recommendations</h3>
              <ul>${recommendationsHtml}</ul>
              ${quickWinsHtml ? `<h3 class="quick-wins">Quick Wins</h3><ul>${quickWinsHtml}</ul>` : ''}
              ${suggestionLinesHtml ? `<h3 style="margin-top:14px">Action Plan</h3><ul>${suggestionLinesHtml}</ul>` : ''}
            </div>

            <div class="footer">Generated by The Doc Mirror report service.</div>
          </div>
        </body>
      </html>
    `;

    // Lazy require keeps the route safe if pdf dependency is temporarily absent.
    const htmlPdf = require('html-pdf-node');
    const file = { content: html };
    const options = {
      format: 'A4',
      printBackground: true,
      margin: {
        top: '10mm',
        right: '10mm',
        bottom: '10mm',
        left: '10mm',
      },
    };

    const pdfBuffer: Buffer = await Promise.race([
      htmlPdf.generatePdf(file, options),
      new Promise<never>((_, reject) => {
        setTimeout(() => reject(new Error(`PDF generation timed out after ${PDF_TIMEOUT_MS}ms`)), PDF_TIMEOUT_MS);
      }),
    ]);

    console.info('[report] pdf generated successfully', {
      doctorName,
      bytes: pdfBuffer.length,
    });

    const fileName = `${sanitizeFilename(doctorName) || 'doc_mirror'}_visibility_report.pdf`;

    return new NextResponse(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${fileName}"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : String(error);
    console.error('[report] failed to generate pdf report:', errMsg);
    if (error instanceof Error && error.stack) {
      console.error('[report] error stack:', error.stack);
    }

    return NextResponse.json(
      {
        success: false,
        error: 'internal_error',
        message: 'Unable to generate PDF report.',
      },
      { status: 500 }
    );
  }
}