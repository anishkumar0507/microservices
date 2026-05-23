import {
  type RecommendationItem,
  generateRecommendationInsights,
} from '@/app/lib/recommendation-engine';

export type VisibilityScoreInput = {
  rating?: number | null;
  reviewCount?: number | null;
  hasWebsite?: boolean;
  hasPhone?: boolean;
  categories?: string[] | null;
  hasAddress?: boolean;
};

export type VisibilityScoreResult = {
  score: number;
  grade: 'A' | 'B' | 'C' | 'D' | 'F';
  issues: string[];
  strengths: string[];
  weaknesses: string[];
  actionItems: string[];
  improvementSuggestions: string[];
  recommendations: RecommendationItem[];
  quickWins: RecommendationItem[];
  fixes: Array<{
    title: string;
    steps: string;
    impact: 'high' | 'medium' | 'low';
    priority: 'high' | 'medium' | 'low';
    quickWin: boolean;
    estimatedImpact: number;
  }>;
};

function clampScore(score: number): number {
  return Math.max(0, Math.min(100, Math.round(score)));
}

function getGrade(score: number): VisibilityScoreResult['grade'] {
  if (score >= 90) return 'A';
  if (score >= 80) return 'B';
  if (score >= 70) return 'C';
  if (score >= 60) return 'D';
  return 'F';
}

function formatCategoryLabel(category: string): string {
  return category
    .replace(/_/g, ' ')
    .trim()
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

export function calculateVisibilityScore(data: VisibilityScoreInput): VisibilityScoreResult {
  // Start from a perfect score and subtract penalties for weak visibility signals.
  let score = 100;
  const issues: string[] = [];
  const strengths: string[] = [];

  const rating = typeof data.rating === 'number' && Number.isFinite(data.rating) ? data.rating : null;
  const reviewCount =
    typeof data.reviewCount === 'number' && Number.isFinite(data.reviewCount)
      ? data.reviewCount
      : null;
  const hasWebsite = data.hasWebsite === true;
  const hasPhone = data.hasPhone === true;
  const hasAddress = data.hasAddress === true;
  const categories = Array.isArray(data.categories) ? data.categories.filter(Boolean) : [];

  if (rating === null) {
    score -= 12;
    issues.push('Rating not available.');
  } else if (rating < 4.2) {
    const penalty = Math.min(20, Math.ceil((4.2 - rating) * 15));
    score -= penalty;
    issues.push(`Rating is below 4.2 (${rating.toFixed(1)}).`);
  } else {
    strengths.push(`Strong rating (${rating.toFixed(1)}).`);
  }

  if (reviewCount === null) {
    score -= 10;
    issues.push('Review count not available.');
  } else if (reviewCount < 20) {
    const penalty = Math.min(20, Math.ceil((20 - reviewCount) * 1.5));
    score -= penalty;
    issues.push(`Low review count (${reviewCount}).`);
  } else {
    strengths.push(`Healthy review volume (${reviewCount}).`);
  }

  if (!hasWebsite) {
    score -= 10;
    issues.push('Website is missing.');
  } else {
    strengths.push('Website is available.');
  }

  if (!hasPhone) {
    score -= 10;
    issues.push('Phone number is missing.');
  } else {
    strengths.push('Phone number is available.');
  }

  if (!hasAddress) {
    score -= 10;
    issues.push('Address is missing.');
  } else {
    strengths.push('Address is available.');
  }

  if (categories.length > 0) {
    strengths.push(`Categories found: ${categories.map(formatCategoryLabel).join(', ')}.`);
  } else {
    issues.push('No category information found.');
  }

  score = clampScore(score);

  const insights = generateRecommendationInsights({
    score,
    rating,
    reviewCount,
    hasWebsite,
    hasPhone,
    hasAddress,
    categories,
  });

  const mergedIssues = Array.from(new Set([...issues, ...insights.weaknesses]));
  const mergedStrengths = Array.from(new Set([...strengths, ...insights.strengths]));
  const fixes = insights.recommendations.slice(0, 5).map((recommendation) => ({
    title: recommendation.title,
    steps: recommendation.action,
    impact: recommendation.impactLabel as 'high' | 'medium' | 'low',
    priority: recommendation.priority,
    quickWin: recommendation.quickWin,
    estimatedImpact: recommendation.estimatedImpact,
  }));

  return {
    score,
    grade: getGrade(score),
    issues: mergedIssues,
    strengths: mergedStrengths,
    weaknesses: insights.weaknesses,
    actionItems: insights.actionItems,
    improvementSuggestions: insights.improvementSuggestions,
    recommendations: insights.recommendations,
    quickWins: insights.quickWins,
    fixes,
  };
}
