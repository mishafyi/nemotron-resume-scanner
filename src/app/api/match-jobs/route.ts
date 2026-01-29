import { NextRequest, NextResponse } from "next/server";
import { searchSampleJobs, type SampleJob } from "@/lib/sampleJobs";
import type { ResumeAnalysis } from "@/lib/resumeAnalysis";

/**
 * Match Jobs API - Finds sample jobs that match a resume analysis
 *
 * POST /api/match-jobs
 * Input: { analysis: ResumeAnalysis }
 * Output: { matches: MatchedJob[] }
 */

export interface MatchedJob {
  job: SampleJob;
  matchScore: number; // 0-100
  matchReasons: string[]; // Why this job matches
}

// Common technical terms to look for in analysis text
const TECHNICAL_TERMS = [
  "software", "engineer", "hardware", "systems", "mechanical", "electrical",
  "python", "c++", "java", "javascript", "matlab", "cad", "solidworks",
  "aerospace", "propulsion", "avionics", "gnc", "satellite", "spacecraft",
  "thermal", "structures", "mission", "operations", "test", "manufacturing",
  "design", "analysis", "simulation", "embedded", "firmware", "control",
  "project", "management", "data", "machine learning", "ai", "rf", "communications",
];

/**
 * Extract searchable keywords from resume analysis
 */
function extractKeywords(analysis: ResumeAnalysis): string[] {
  const keywords: string[] = [];

  // Add matched keywords from job-specific analysis if available
  if (analysis.jobMatch?.matchedKeywords) {
    keywords.push(...analysis.jobMatch.matchedKeywords);
  }

  // Combine all text from analysis for keyword extraction
  const allText = [
    ...(analysis.strengths || []),
    ...(analysis.improvements || []),
    ...(analysis.missingKeywords || []),
  ].join(" ").toLowerCase();

  // Find technical terms mentioned in the analysis
  for (const term of TECHNICAL_TERMS) {
    if (allText.includes(term.toLowerCase())) {
      keywords.push(term);
    }
  }

  // Add missing keywords (indicates skills they need/want)
  if (analysis.missingKeywords) {
    keywords.push(...analysis.missingKeywords.slice(0, 5));
  }

  // If space industry fit is decent, add general space terms
  if (analysis.scores?.spaceIndustryFit >= 40) {
    keywords.push("aerospace", "space", "engineer");
  }

  // Deduplicate and limit
  const uniqueKeywords = [...new Set(keywords.map((k) => k.toLowerCase()))];

  // If still no keywords, use general space industry terms
  if (uniqueKeywords.length === 0) {
    return ["engineer", "aerospace", "space", "software"];
  }

  return uniqueKeywords.slice(0, 15);
}

/**
 * Calculate how well a job matches the resume analysis
 */
function calculateMatchScore(job: SampleJob, analysis: ResumeAnalysis): number {
  let score = 50; // Base score

  // Space industry fit bonus (+15 max)
  if (analysis.scores.spaceIndustryFit >= 70) {
    score += 15;
  } else if (analysis.scores.spaceIndustryFit >= 50) {
    score += 8;
  }

  // Check if job keywords appear in strengths (+20 max)
  const jobText =
    `${job.title} ${job.category || ""} ${job.department || ""} ${job.description || ""}`.toLowerCase();
  const strengthsText = (analysis.strengths || []).join(" ").toLowerCase();

  let keywordMatches = 0;
  const importantTerms = [
    "engineer", "software", "hardware", "systems", "propulsion",
    "avionics", "gnc", "mission", "operations", "manufacturing", "test", "design",
    "mechanical", "electrical", "aerospace", "satellite", "spacecraft",
  ];

  for (const term of importantTerms) {
    if (jobText.includes(term) && strengthsText.includes(term)) {
      keywordMatches++;
    }
  }
  score += Math.min(20, keywordMatches * 5);

  // Category alignment bonus (+10)
  if (job.category) {
    const categoryLower = job.category.toLowerCase();
    if (strengthsText.includes(categoryLower)) {
      score += 10;
    }
  }

  // Remote preference (bonus if candidate likely remote-friendly) (+5)
  if (job.remote) {
    score += 5; // Remote jobs are more accessible
  }

  // Add some randomness to avoid identical scores (+/-5)
  score += Math.floor(Math.random() * 10) - 5;

  return Math.min(100, Math.max(0, score));
}

/**
 * Generate human-readable reasons why a job matches
 */
function getMatchReasons(job: SampleJob, analysis: ResumeAnalysis): string[] {
  const reasons: string[] = [];
  const jobText =
    `${job.title} ${job.category || ""} ${job.department || ""} ${job.description || ""}`.toLowerCase();
  const strengthsText = (analysis.strengths || []).join(" ").toLowerCase();

  // Check category match
  if (job.category) {
    const categoryLower = job.category.toLowerCase();
    if (
      strengthsText.includes(categoryLower) ||
      (analysis.jobMatch?.matchedKeywords || []).some((k) =>
        categoryLower.includes(k.toLowerCase())
      )
    ) {
      reasons.push(`Your ${job.category} background`);
    }
  }

  // Check for specific skill matches
  const skillTerms = [
    "python", "c++", "matlab", "cad", "solidworks", "ansys", "fea",
    "systems engineering", "project management", "testing", "manufacturing",
  ];

  for (const skill of skillTerms) {
    if (jobText.includes(skill) && strengthsText.includes(skill)) {
      reasons.push(
        `${skill.charAt(0).toUpperCase() + skill.slice(1)} skills match`
      );
      if (reasons.length >= 3) break;
    }
  }

  // Industry alignment
  if (analysis.scores.spaceIndustryFit >= 60) {
    reasons.push("Space industry experience");
  }

  // Remote opportunity
  if (job.remote && reasons.length < 3) {
    reasons.push("Remote work available");
  }

  // If we don't have enough reasons, add generic ones
  if (reasons.length === 0) {
    if (job.category) reasons.push(`${job.category} position`);
    reasons.push("Skills alignment");
  }

  return reasons.slice(0, 3);
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { analysis } = body as { analysis?: ResumeAnalysis };

    if (!analysis) {
      return NextResponse.json(
        { error: "Resume analysis is required" },
        { status: 400 }
      );
    }

    // Extract keywords from the analysis
    const keywords = extractKeywords(analysis);

    // Search sample jobs using keyword matching
    const jobs = searchSampleJobs(keywords);

    // Score and rank each job
    const scoredJobs: MatchedJob[] = jobs.map((job) => ({
      job,
      matchScore: calculateMatchScore(job, analysis),
      matchReasons: getMatchReasons(job, analysis),
    }));

    // Sort by match score descending
    scoredJobs.sort((a, b) => b.matchScore - a.matchScore);

    // Return top 10 matches
    const matches = scoredJobs.slice(0, 10);

    return NextResponse.json({ matches });
  } catch (error) {
    console.error("Job matching error:", error);
    return NextResponse.json(
      { error: "Failed to find matching jobs. Please try again." },
      { status: 500 }
    );
  }
}
