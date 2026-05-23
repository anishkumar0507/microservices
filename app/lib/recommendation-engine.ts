export type RecommendationPriority = 'high' | 'medium' | 'low';

export type RecommendationItem = {
  id: string;
  title: string;
  description: string;
  action: string;
  priority: RecommendationPriority;
  quickWin: boolean;
  estimatedImpact: number;
  impactLabel: string;
};

export type RecommendationInput = {
  score: number;
  rating: number | null;
  reviewCount: number | null;
  hasWebsite: boolean;
  hasPhone: boolean;
  hasAddress: boolean;
  categories: string[];
};

export type RecommendationInsights = {
  strengths: string[];
  weaknesses: string[];
  actionItems: string[];
  improvementSuggestions: string[];
  recommendations: RecommendationItem[];
  quickWins: RecommendationItem[];
};

function uniqueStrings(values: string[]): string[] {
  return Array.from(
    new Set(
      values
        .map((value) => value.trim())
        .filter(Boolean)
    )
  );
}

function impactLabel(points: number): string {
  if (points >= 12) return 'high';
  if (points >= 7) return 'medium';
  return 'low';
}

function priorityRank(priority: RecommendationPriority): number {
  if (priority === 'high') return 0;
  if (priority === 'medium') return 1;
  return 2;
}

function sortRecommendations(recommendations: RecommendationItem[]): RecommendationItem[] {
  return [...recommendations].sort((a, b) => {
    const priorityDiff = priorityRank(a.priority) - priorityRank(b.priority);
    if (priorityDiff !== 0) return priorityDiff;

    const impactDiff = b.estimatedImpact - a.estimatedImpact;
    if (impactDiff !== 0) return impactDiff;

    return a.title.localeCompare(b.title);
  });
}

function dedupeRecommendations(recommendations: RecommendationItem[]): RecommendationItem[] {
  const byId = new Map<string, RecommendationItem>();

  recommendations.forEach((recommendation) => {
    if (!byId.has(recommendation.id)) {
      byId.set(recommendation.id, recommendation);
    }
  });

  return Array.from(byId.values());
}

function makeRecommendation(
  id: string,
  title: string,
  description: string,
  action: string,
  priority: RecommendationPriority,
  quickWin: boolean,
  estimatedImpact: number
): RecommendationItem {
  return {
    id,
    title,
    description,
    action,
    priority,
    quickWin,
    estimatedImpact,
    impactLabel: impactLabel(estimatedImpact),
  };
}

export function generateRecommendationInsights(input: RecommendationInput): RecommendationInsights {
  const strengths: string[] = [];
  const weaknesses: string[] = [];
  const actionItems: string[] = [];
  const improvementSuggestions: string[] = [];
  const recommendations: RecommendationItem[] = [];

  const ratingValue = input.rating;
  const reviewCountValue = input.reviewCount;
  const hasStrongRating = ratingValue !== null && ratingValue >= 4.5;
  const hasHealthyReviewVolume = reviewCountValue !== null && reviewCountValue >= 50;
  const hasBroadCategoryCoverage = input.categories.length >= 3;

  if (hasStrongRating && hasHealthyReviewVolume) {
    strengths.push(`Strong patient trust signal: ${ratingValue!.toFixed(1)} rating with ${reviewCountValue} reviews.`);
  } else if (hasStrongRating) {
    strengths.push(`Strong patient sentiment: ${ratingValue!.toFixed(1)} rating.`);
  }
  if (hasHealthyReviewVolume) {
    strengths.push(`Strong review trust signal: ${reviewCountValue} reviews.`);
  } else if (reviewCountValue !== null && reviewCountValue >= 20) {
    strengths.push(`Meaningful review volume: ${reviewCountValue} reviews.`);
  }
  if (input.hasWebsite) {
    strengths.push('Website presence supports patient conversion.');
    if (input.score < 80) {
      recommendations.push(
        makeRecommendation(
          'website-conversion',
          'Turn your website into a booking asset',
          'A website is present, but it can do more work converting search traffic into appointments.',
          'Add specialty, city, insurance, and appointment CTAs above the fold, then link the listing directly to the most relevant landing page.',
          'medium',
          true,
          8
        )
      );
    }
  }
  if (input.hasPhone && input.hasAddress) {
    strengths.push('Core listing trust signals are complete (phone + address).');
  }
  if (input.categories.length === 1) {
    strengths.push(`Primary category is set to ${input.categories[0]}.`);
  } else if (input.categories.length >= 2) {
    strengths.push(`Service discoverability is solid with ${input.categories.length} listing categories.`);
  }
  if (hasBroadCategoryCoverage) {
    strengths.push('Category coverage is broad enough to support multiple discovery paths.');
  }

  if (input.rating === null) {
    weaknesses.push('Rating signal is missing, reducing credibility in search results.');
    recommendations.push(
      makeRecommendation(
        'rating-missing',
        'Enable and monitor review pipeline',
        'Your listing has no reliable rating signal yet.',
        'Prompt recent satisfied patients for public reviews each week and reply promptly to feedback.',
        'high',
        false,
        14
      )
    );
  } else if (input.rating < 4.2) {
    weaknesses.push(`Rating is below benchmark at ${input.rating.toFixed(1)}.`);
    recommendations.push(
      makeRecommendation(
        'rating-improve',
        'Lift your average rating',
        'Lower ratings reduce click-through and booking confidence.',
        'Close the loop on negative reviews, fix repeated complaints, and request fresh positive reviews after appointments.',
        'high',
        false,
        12
      )
    );
  } else if (input.rating < 4.5) {
    weaknesses.push(`Rating is respectable but not yet a standout at ${input.rating.toFixed(1)}.`);
    recommendations.push(
      makeRecommendation(
        'rating-strengthen',
        'Push your rating into the standout band',
        'A stronger average rating improves click-through and appointment confidence.',
        'Ask for reviews from satisfied patients within 24 hours of their visit and respond to every review with a consistent service recovery process.',
        'medium',
        true,
        7
      )
    );
  }

  if (reviewCountValue === null || reviewCountValue < 20) {
    weaknesses.push(`Review volume is low${reviewCountValue !== null ? ` (${reviewCountValue})` : ''}.`);
    recommendations.push(
      makeRecommendation(
        'review-volume',
        'Increase review volume',
        'Higher review count improves ranking and patient trust.',
        'Set a daily ask target for front desk staff and add QR-based review prompts at checkout.',
        'high',
        true,
        11
      )
    );
  } else if (reviewCountValue < 50) {
    weaknesses.push(`Review volume is solid but still growing (${reviewCountValue}).`);
    recommendations.push(
      makeRecommendation(
        'review-consistency',
        'Build a consistent review cadence',
        'A steady stream of fresh reviews keeps your profile relevant and competitive.',
        'Create a weekly review target for front desk staff and add a post-visit message or QR code to your checkout workflow.',
        'medium',
        true,
        6
      )
    );
  }

  if (!input.hasWebsite) {
    weaknesses.push('Website is missing from listing, limiting patient conversion paths.');
    recommendations.push(
      makeRecommendation(
        'website-missing',
        'Add a conversion-ready website link',
        'Without a website, patients have fewer trust and booking signals.',
        'Add your site URL to the listing and ensure it has specialty, city, and appointment CTAs above the fold.',
        'high',
        false,
        10
      )
    );
  }

  if (!input.hasPhone) {
    weaknesses.push('Phone number is missing from listing metadata.');
    recommendations.push(
      makeRecommendation(
        'phone-missing',
        'Publish a primary booking phone number',
        'Missing phone details reduce immediate call conversions.',
        'Add a verified primary number in Google Business Profile and mirror it exactly on your website and directories.',
        'medium',
        true,
        8
      )
    );
  }

  if (!input.hasAddress) {
    weaknesses.push('Address details are incomplete in listing metadata.');
    recommendations.push(
      makeRecommendation(
        'address-missing',
        'Complete address and local consistency',
        'Incomplete location data hurts map visibility and trust.',
        'Add full clinic address, suite details, and match formatting across all listings.',
        'medium',
        true,
        7
      )
    );
  }

  if (input.categories.length === 0) {
    weaknesses.push('Category coverage is incomplete.');
    recommendations.push(
      makeRecommendation(
        'categories-missing',
        'Expand category coverage',
        'Missing categories can hide your listing for relevant patient searches.',
        'Set a precise primary specialty category and add 2-4 secondary service categories.',
        'medium',
        true,
        6
      )
    );
  } else if (input.categories.length === 1) {
    recommendations.push(
      makeRecommendation(
        'categories-expand',
        'Add supporting categories',
        'One category limits discovery in nearby specialties and service-intent searches.',
        'Add 2-3 tightly related secondary categories that match services you actually deliver.',
        'medium',
        true,
        5
      )
    );
  } else if (input.categories.length >= 4) {
    recommendations.push(
      makeRecommendation(
        'categories-focus',
        'Audit category precision',
        'Too many categories can blur relevance if they are not tightly aligned to the practice.',
        'Keep the primary category anchored to the main specialty and trim any loosely related categories that dilute search intent.',
        'low',
        true,
        4
      )
    );
  }

  if (input.score < 60) {
    recommendations.push(
      makeRecommendation(
        'stabilization-sprint',
        'Run a 30-day visibility stabilization sprint',
        'Current visibility indicates systemic discoverability gaps.',
        'Prioritize listing completeness, review acquisition, and profile freshness before expanding channels.',
        'high',
        false,
        13
      )
    );
  } else if (input.score < 75) {
    recommendations.push(
      makeRecommendation(
        'growth-sprint',
        'Run a focused visibility growth sprint',
        'You are close to strong visibility but missing compounding signals.',
        'Improve review cadence, strengthen profile content, and publish recurring educational updates.',
        'medium',
        false,
        9
      )
    );
  } else {
    recommendations.push(
      makeRecommendation(
        'defend-position',
        'Defend and scale your current visibility',
        'Strong baseline should be protected with consistent weekly hygiene.',
        'Track ranking drift weekly and continue review + content cadence to prevent competitor catch-up.',
        'low',
        false,
        5
      )
    );
  }

  const sortedRecommendations = sortRecommendations(dedupeRecommendations(recommendations));

  sortedRecommendations.forEach((item) => {
      actionItems.push(`[${item.priority.toUpperCase()} | +${item.estimatedImpact}] ${item.title}: ${item.action}`);
      improvementSuggestions.push(`${item.title} (${item.impactLabel} impact): ${item.description}`);
    });

  return {
    strengths: uniqueStrings(strengths),
    weaknesses: uniqueStrings(weaknesses),
    actionItems: uniqueStrings(actionItems),
    improvementSuggestions: uniqueStrings(improvementSuggestions),
    recommendations: sortedRecommendations,
    quickWins: sortedRecommendations.filter((item) => item.quickWin),
  };
}
