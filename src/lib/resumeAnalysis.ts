/**
 * Resume Analysis using OpenRouter Vision Model
 *
 * Uses nvidia/nemotron-nano-12b-v2-vl for document intelligence
 * Analyzes resume images for ATS compatibility, formatting, and space industry fit
 */

// Model optimized for document intelligence and OCR
export const RESUME_ANALYSIS_MODEL = "nvidia/nemotron-nano-12b-v2-vl:free";

export interface ResumeAnalysis {
  overallScore: number; // 0-100 weighted average
  scores: {
    atsCompatibility: number; // 0-100 - parseable by ATS systems
    formatting: number; // 0-100 - visual layout quality
    keywords: number; // 0-100 - relevant industry terms
    spaceIndustryFit: number; // 0-100 - aerospace/space relevance
  };
  // Enhanced analysis sections
  sectionAnalysis: {
    hasContactInfo: boolean;
    hasSummary: boolean;
    hasExperience: boolean;
    hasEducation: boolean;
    hasSkills: boolean;
    hasCertifications: boolean;
  };
  metrics: {
    estimatedWordCount: string; // "appropriate" | "too short" | "too long"
    bulletPointQuality: string; // "strong" | "moderate" | "weak"
    actionVerbUsage: string; // "excellent" | "good" | "needs improvement"
    quantifiedAchievements: string; // "many" | "some" | "few"
  };
  strengths: string[]; // What the resume does well
  improvements: string[]; // Specific actionable suggestions
  missingKeywords: string[]; // Space industry terms to add
  formattingIssues: string[]; // Visual/layout problems detected
  // New: Quick wins that are easy to implement
  quickWins: string[];
  // Job-specific matching (only present when job description provided)
  jobMatch?: {
    score: number; // 0-100 match score
    matchedKeywords: string[]; // Keywords found in both resume and job
    missingFromJob: string[]; // Keywords in job but not in resume
    recommendations: string[]; // Job-specific suggestions
  };
  // Original job info (for display)
  jobTitle?: string;
}

const ANALYSIS_SYSTEM_PROMPT = `You are an expert resume analyst specializing in the space and aerospace industry. Analyze the provided resume image(s) thoroughly.

Evaluate these areas:

1. **ATS Compatibility** (0-100): How well will Applicant Tracking Systems parse this resume?
   - Clean, standard formatting (no complex tables, graphics, multi-columns)
   - Standard section headers (Experience, Education, Skills)
   - No images/icons hiding important text
   - Parseable contact information

2. **Formatting Quality** (0-100): Visual layout and readability
   - Consistent fonts, sizing, and spacing
   - Clear visual hierarchy
   - Good use of white space
   - Professional, clean appearance

3. **Keywords** (0-100): Presence of relevant technical and industry terms
   - Technical skills explicitly mentioned
   - Industry-specific terminology
   - Action verbs and quantified achievements

4. **Space Industry Fit** (0-100): Relevance to aerospace and space careers
   - Space/aerospace experience or education
   - Relevant certifications (clearances, AS9100, DO-178, etc.)
   - Space industry skills (propulsion, avionics, GNC, mission ops, thermal, structures)
   - Work at known space companies

5. **Section Analysis**: Check which sections exist
6. **Content Metrics**: Assess word count, bullet quality, action verbs, and quantification

Respond ONLY with valid JSON in this exact format:
{
  "overallScore": <number 0-100>,
  "scores": {
    "atsCompatibility": <number 0-100>,
    "formatting": <number 0-100>,
    "keywords": <number 0-100>,
    "spaceIndustryFit": <number 0-100>
  },
  "sectionAnalysis": {
    "hasContactInfo": <boolean>,
    "hasSummary": <boolean>,
    "hasExperience": <boolean>,
    "hasEducation": <boolean>,
    "hasSkills": <boolean>,
    "hasCertifications": <boolean>
  },
  "metrics": {
    "estimatedWordCount": "<appropriate|too short|too long>",
    "bulletPointQuality": "<strong|moderate|weak>",
    "actionVerbUsage": "<excellent|good|needs improvement>",
    "quantifiedAchievements": "<many|some|few>"
  },
  "strengths": ["<strength 1>", "<strength 2>", ...],
  "improvements": ["<actionable suggestion 1>", "<suggestion 2>", ...],
  "missingKeywords": ["<space/aerospace keyword 1>", "<keyword 2>", ...],
  "formattingIssues": ["<formatting issue 1>", "<issue 2>", ...],
  "quickWins": ["<easy fix 1>", "<quick improvement 2>", ...]
}

WRITING STYLE for your feedback text (strengths, improvements, quickWins, missingKeywords, formattingIssues arrays):
- Be specific and concrete. Say "Add 'propulsion systems' to your skills section" not "Consider leveraging industry-specific terminology."
- Use plain language. Avoid AI-sounding words: "utilize", "leverage", "spearheaded", "foster", "synergy", "holistic", "delve", "tapestry", "multifaceted".
- Vary your phrasing. Do not start every suggestion with the same word or pattern.
- Do not use em dashes excessively.
- Keep each item to one clear sentence.

Focus on improvements for companies like SpaceX, NASA, Blue Origin, Rocket Lab, Northrop Grumman.`;

const JOB_MATCH_PROMPT_ADDITION = `

**IMPORTANT: JOB-SPECIFIC ANALYSIS**
A specific job description has been provided. You MUST also include a "jobMatch" section in your response:

JOB DESCRIPTION:
---
{{JOB_DESCRIPTION}}
---

Add this to your JSON response:
"jobMatch": {
  "score": <0-100 how well the resume matches THIS specific job>,
  "matchedKeywords": ["<keyword found in BOTH resume and job>", ...],
  "missingFromJob": ["<important keyword from job NOT in resume>", ...],
  "recommendations": ["<specific suggestion to better match THIS job>", ...]
}

For the jobMatch:
- Score should reflect how competitive this candidate would be for THIS specific role
- matchedKeywords: List skills/qualifications that appear in both resume and job (max 10)
- missingFromJob: Critical requirements from the job that are missing from resume (max 8)
- recommendations: Specific changes to make the resume more competitive for THIS role (max 5)

The "missingKeywords" field should now focus on keywords from THIS job description, not general space industry terms.`;

/**
 * Build the message content for vision API with multiple images
 * @param imageDataUrls - Array of base64 encoded image data URLs
 * @param jobDescription - Optional job description for job-specific analysis
 */
export function buildVisionMessage(
  imageDataUrls: string[],
  jobDescription?: string
): {
  role: "user";
  content: Array<
    { type: "text"; text: string } | { type: "image_url"; image_url: { url: string } }
  >;
} {
  // Build the prompt - add job-specific instructions if job description provided
  let prompt = ANALYSIS_SYSTEM_PROMPT;
  if (jobDescription && jobDescription.trim().length > 50) {
    prompt += JOB_MATCH_PROMPT_ADDITION.replace("{{JOB_DESCRIPTION}}", jobDescription.trim());
  }

  const content: Array<
    { type: "text"; text: string } | { type: "image_url"; image_url: { url: string } }
  > = [
    {
      type: "text",
      text: prompt,
    },
  ];

  // Add each page as an image
  for (const dataUrl of imageDataUrls) {
    content.push({
      type: "image_url",
      image_url: { url: dataUrl },
    });
  }

  return {
    role: "user",
    content,
  };
}

/**
 * Parse the AI response into structured analysis
 * @param response - Raw response string from the AI model
 * @param jobTitle - Optional job title to include in the analysis
 */
export function parseAnalysisResponse(response: string, jobTitle?: string): ResumeAnalysis {
  // Try to extract JSON from the response
  const jsonMatch = response.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    throw new Error("No valid JSON found in response");
  }

  const parsed = JSON.parse(jsonMatch[0]);

  // Validate and normalize the response
  const analysis: ResumeAnalysis = {
    overallScore: Math.min(100, Math.max(0, Number(parsed.overallScore) || 0)),
    scores: {
      atsCompatibility: Math.min(
        100,
        Math.max(0, Number(parsed.scores?.atsCompatibility) || 0)
      ),
      formatting: Math.min(100, Math.max(0, Number(parsed.scores?.formatting) || 0)),
      keywords: Math.min(100, Math.max(0, Number(parsed.scores?.keywords) || 0)),
      spaceIndustryFit: Math.min(
        100,
        Math.max(0, Number(parsed.scores?.spaceIndustryFit) || 0)
      ),
    },
    sectionAnalysis: {
      hasContactInfo: Boolean(parsed.sectionAnalysis?.hasContactInfo),
      hasSummary: Boolean(parsed.sectionAnalysis?.hasSummary),
      hasExperience: Boolean(parsed.sectionAnalysis?.hasExperience),
      hasEducation: Boolean(parsed.sectionAnalysis?.hasEducation),
      hasSkills: Boolean(parsed.sectionAnalysis?.hasSkills),
      hasCertifications: Boolean(parsed.sectionAnalysis?.hasCertifications),
    },
    metrics: {
      estimatedWordCount: parsed.metrics?.estimatedWordCount || "appropriate",
      bulletPointQuality: parsed.metrics?.bulletPointQuality || "moderate",
      actionVerbUsage: parsed.metrics?.actionVerbUsage || "good",
      quantifiedAchievements: parsed.metrics?.quantifiedAchievements || "some",
    },
    strengths: Array.isArray(parsed.strengths)
      ? parsed.strengths.filter((s: unknown) => typeof s === "string").slice(0, 6)
      : [],
    improvements: Array.isArray(parsed.improvements)
      ? parsed.improvements.filter((s: unknown) => typeof s === "string").slice(0, 6)
      : [],
    missingKeywords: Array.isArray(parsed.missingKeywords)
      ? parsed.missingKeywords.filter((s: unknown) => typeof s === "string").slice(0, 12)
      : [],
    formattingIssues: Array.isArray(parsed.formattingIssues)
      ? parsed.formattingIssues.filter((s: unknown) => typeof s === "string").slice(0, 5)
      : [],
    quickWins: Array.isArray(parsed.quickWins)
      ? parsed.quickWins.filter((s: unknown) => typeof s === "string").slice(0, 4)
      : [],
  };

  // Add job match data if present
  if (parsed.jobMatch) {
    analysis.jobMatch = {
      score: Math.min(100, Math.max(0, Number(parsed.jobMatch.score) || 0)),
      matchedKeywords: Array.isArray(parsed.jobMatch.matchedKeywords)
        ? parsed.jobMatch.matchedKeywords.filter((s: unknown) => typeof s === "string").slice(0, 10)
        : [],
      missingFromJob: Array.isArray(parsed.jobMatch.missingFromJob)
        ? parsed.jobMatch.missingFromJob.filter((s: unknown) => typeof s === "string").slice(0, 8)
        : [],
      recommendations: Array.isArray(parsed.jobMatch.recommendations)
        ? parsed.jobMatch.recommendations.filter((s: unknown) => typeof s === "string").slice(0, 5)
        : [],
    };
  }

  // Add job title if provided
  if (jobTitle) {
    analysis.jobTitle = jobTitle;
  }

  return analysis;
}

/**
 * Calculate overall score from individual scores (weighted average)
 */
export function calculateOverallScore(scores: ResumeAnalysis["scores"]): number {
  // Weights: ATS most important, then keywords, formatting, space fit as bonus
  const weights = {
    atsCompatibility: 0.35,
    formatting: 0.2,
    keywords: 0.3,
    spaceIndustryFit: 0.15,
  };

  const weighted =
    scores.atsCompatibility * weights.atsCompatibility +
    scores.formatting * weights.formatting +
    scores.keywords * weights.keywords +
    scores.spaceIndustryFit * weights.spaceIndustryFit;

  return Math.round(weighted);
}
