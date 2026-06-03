import * as cheerio from "cheerio";

export interface SEOResult {
  seoScore: number;
  issues: string[];
  strengths: string[];
  recommendations: string[];
}

export async function analyzeSEO(
  url: string
): Promise<SEOResult> {
  const issues: string[] = [];
  const strengths: string[] = [];
  const recommendations: string[] = [];

  let seoScore = 100;

  try {
    // VALID URL CHECK
    if (
      !url.startsWith("http://") &&
      !url.startsWith("https://")
    ) {
      throw new Error("Invalid URL");
    }

    // TIMEOUT PROTECTION
    const controller = new AbortController();

    const timeout = setTimeout(() => {
      controller.abort();
    }, 10000);

    // SAFE FETCH
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        "User-Agent":
          "Mozilla/5.0 SEO Analyzer",
      },
    });

    clearTimeout(timeout);

    if (!response.ok) {
      throw new Error(
        `Failed to fetch website: ${response.status}`
      );
    }

    const html = await response.text();

    const $ = cheerio.load(html);

    // HTTPS CHECK
    if (url.startsWith("https://")) {
      strengths.push("HTTPS enabled");
    } else {
      issues.push("Website is not using HTTPS");
      recommendations.push(
        "Use HTTPS for better security and SEO"
      );
      seoScore -= 10;
    }

    // META TITLE
    const title = $("title").text();

    if (title && title.length > 10) {
      strengths.push("Meta title found");
    } else {
      issues.push("Missing or weak meta title");
      recommendations.push(
        "Add a proper meta title"
      );
      seoScore -= 10;
    }

    // META DESCRIPTION
    const metaDescription = $(
      'meta[name="description"]'
    ).attr("content");

    if (
      metaDescription &&
      metaDescription.length > 50
    ) {
      strengths.push(
        "Meta description found"
      );
    } else {
      issues.push(
        "Missing meta description"
      );
      recommendations.push(
        "Add a meta description"
      );
      seoScore -= 10;
    }

    // H1 TAG
    const h1Tags = $("h1");

    if (h1Tags.length > 0) {
      strengths.push("H1 tag found");
    } else {
      issues.push("Missing H1 tag");
      recommendations.push(
        "Add at least one H1 tag"
      );
      seoScore -= 10;
    }

    // MULTIPLE H1
    if (h1Tags.length > 1) {
      issues.push(
        "Multiple H1 tags found"
      );
      recommendations.push(
        "Use only one H1 tag"
      );
      seoScore -= 5;
    }

    // CANONICAL TAG
    const canonical = $(
      'link[rel="canonical"]'
    ).attr("href");

    if (canonical) {
      strengths.push(
        "Canonical tag found"
      );
    } else {
      issues.push(
        "Missing canonical tag"
      );
      recommendations.push(
        "Add canonical tag"
      );
      seoScore -= 5;
    }

    // OPEN GRAPH TAGS
    const ogTitle = $(
      'meta[property="og:title"]'
    ).attr("content");

    if (ogTitle) {
      strengths.push(
        "Open Graph tags found"
      );
    } else {
      issues.push(
        "Missing Open Graph tags"
      );
      recommendations.push(
        "Add Open Graph tags for social sharing"
      );
      seoScore -= 5;
    }

    // SCHEMA MARKUP
    const schema = $(
      'script[type="application/ld+json"]'
    );

    if (schema.length > 0) {
      strengths.push(
        "Schema markup found"
      );
    } else {
      issues.push(
        "Missing schema markup"
      );
      recommendations.push(
        "Add structured schema markup"
      );
      seoScore -= 5;
    }

    // MOBILE VIEWPORT
    const viewport = $(
      'meta[name="viewport"]'
    ).attr("content");

    if (viewport) {
      strengths.push(
        "Mobile viewport meta tag found"
      );
    } else {
      issues.push(
        "Missing mobile viewport meta tag"
      );
      recommendations.push(
        "Add mobile viewport meta tag"
      );
      seoScore -= 5;
    }

    // IMAGE ALT CHECK
    const images = $("img");

    if (images.length > 0) {
      strengths.push(
        `${images.length} images found`
      );
    }

    images.each((_, img) => {
      const alt = $(img).attr("alt");

      if (!alt) {
        issues.push(
          "Image missing alt text"
        );
        recommendations.push(
          "Add alt text to all images"
        );
        seoScore -= 2;
      }
    });

    // TOO MANY IMAGES
    if (images.length > 50) {
      issues.push(
        "Too many images may affect performance"
      );
      seoScore -= 3;
    }

    // INTERNAL LINKS
    const links = $("a");

    if (links.length > 0) {
      strengths.push(
        `${links.length} links found`
      );
    } else {
      issues.push(
        "No internal links found"
      );
      recommendations.push(
        "Add internal links"
      );
      seoScore -= 5;
    }

    // FAVICON CHECK
    const favicon = $(
      'link[rel="icon"]'
    ).attr("href");

    if (favicon) {
      strengths.push("Favicon found");
    } else {
      issues.push("Missing favicon");
      recommendations.push(
        "Add favicon"
      );
      seoScore -= 3;
    }

    // ROBOTS.TXT CHECK
    try {
      const robots = await fetch(
        `${url}/robots.txt`
      );

      if (robots.ok) {
        strengths.push(
          "robots.txt found"
        );
      } else {
        issues.push(
          "robots.txt missing"
        );
        seoScore -= 3;
      }
    } catch {
      issues.push(
        "robots.txt check failed"
      );
    }

    // SITEMAP CHECK
    try {
      const sitemap = await fetch(
        `${url}/sitemap.xml`
      );

      if (sitemap.ok) {
        strengths.push(
          "Sitemap found"
        );
      } else {
        issues.push(
          "Sitemap missing"
        );
        seoScore -= 3;
      }
    } catch {
      issues.push(
        "Sitemap check failed"
      );
    }

    // PHONE NUMBER CHECK
    const bodyText = $("body").text();

    const phoneRegex =
      /(\+91[\-\s]?)?[0]?(91)?[789]\d{9}/g;

    if (phoneRegex.test(bodyText)) {
      strengths.push(
        "Phone number found"
      );
    }

    // LIMIT SCORE
    if (seoScore < 0) {
      seoScore = 0;
    }

    if (seoScore > 100) {
      seoScore = 100;
    }

    return {
      seoScore,
      issues: [...new Set(issues)],
      strengths: [...new Set(strengths)],
      recommendations: [
        ...new Set(recommendations),
      ],
    };
  } catch (error) {
    return {
      seoScore: 0,
      issues: [
        `Error: ${
          error instanceof Error
            ? error.message
            : "Unknown error"
        }`,
      ],
      strengths: [],
      recommendations: [
        "Check the website URL and try again",
      ],
    };
  }
}