import { NextRequest, NextResponse } from "next/server";
import { RESUME_ANALYSIS_MODEL, type ResumeAnalysis } from "@/lib/resumeAnalysis";

// Rate limiting
const rateLimitStore = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT = 3; // 3 requests per window (more expensive operation)
const RATE_WINDOW_MS = 5 * 60 * 1000; // 5 minute window

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const record = rateLimitStore.get(ip);

  if (!record || now > record.resetAt) {
    rateLimitStore.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return true;
  }

  if (record.count >= RATE_LIMIT) {
    return false;
  }

  record.count++;
  return true;
}

const IMPROVE_PROMPT = `You are an expert resume writer specializing in space and aerospace industry careers.

Based on the resume image(s) provided and the analysis feedback, create an IMPROVED version of this resume that:

1. Is fully ATS-compatible (simple formatting, standard sections)
2. Incorporates the suggested improvements from the analysis
3. Adds relevant space/aerospace keywords naturally
4. Uses strong action verbs and quantified achievements
5. Is optimized for roles at companies like SpaceX, NASA, Blue Origin, Rocket Lab

Extract all the information from the original resume and rewrite it in an improved format.

WRITING STYLE RULES — the rewritten resume must read as if written by a human professional, not by AI:
- Use direct, specific language. Replace vague words like "utilized", "leveraged", "spearheaded", "fostered", "synergy", "holistic" with plain alternatives ("used", "led", "built", "ran").
- Vary sentence structure. Do not use the same pattern for every bullet point.
- Avoid the rule-of-three pattern (listing exactly 3 items repeatedly).
- Do not add filler adjectives like "dynamic", "innovative", "cutting-edge", "state-of-the-art" unless they appear in the original resume.
- Keep the professional summary factual and grounded — no superlatives like "visionary" or "passionate".
- Preserve the candidate's actual voice and terminology where possible.
- Do not invent achievements or metrics that are not in the original resume.

IMPORTANT: Respond ONLY with valid JSON in this exact structure:
{
  "contactInfo": "Full Name\\nEmail | Phone | Location | LinkedIn (if present)",
  "summary": "2-3 sentence professional summary highlighting space industry relevance",
  "experience": [
    {
      "title": "Job Title",
      "company": "Company Name",
      "duration": "Start Date - End Date",
      "bullets": [
        "Achievement-focused bullet with metrics where possible",
        "Another bullet highlighting relevant skills"
      ]
    }
  ],
  "skills": ["Skill 1", "Skill 2", "Relevant Technical Skill", "Space Industry Skill"],
  "education": [
    {
      "degree": "Degree Name",
      "school": "University Name",
      "year": "Graduation Year"
    }
  ],
  "certifications": ["Certification 1", "Certification 2"]
}

Make the improvements substantive but preserve all factual information from the original resume.
Add space/aerospace keywords only where they fit naturally with the person's actual experience.`;

export async function POST(req: NextRequest) {
  try {
    // Rate limiting
    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0] ||
      req.headers.get("x-real-ip") ||
      "unknown";

    if (!checkRateLimit(ip)) {
      return NextResponse.json(
        { error: "Rate limit exceeded. Please wait 5 minutes before trying again." },
        { status: 429 }
      );
    }

    // Parse request
    const body = await req.json();
    const { images, analysis, sessionId } = body as {
      images?: string[];
      analysis?: ResumeAnalysis;
      sessionId?: string;
    };

    if (!sessionId) {
      return NextResponse.json(
        { error: "Session ID required" },
        { status: 400 }
      );
    }

    if (!images || !Array.isArray(images) || images.length === 0) {
      return NextResponse.json(
        { error: "No resume images provided" },
        { status: 400 }
      );
    }

    if (!analysis) {
      return NextResponse.json(
        { error: "Analysis data required" },
        { status: 400 }
      );
    }

    // Check for API key
    const apiKey = process.env.OPENROUTER_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "OPENROUTER_API_KEY is not set. Add it to your .env file." },
        { status: 503 }
      );
    }

    // Build the prompt with analysis context
    const contextPrompt = `
${IMPROVE_PROMPT}

ANALYSIS FEEDBACK TO ADDRESS:
- Improvements needed: ${analysis.improvements.join("; ")}
- Missing keywords to incorporate: ${analysis.missingKeywords.join(", ")}
- Formatting issues to fix: ${analysis.formattingIssues.join("; ")}
- Current strengths to maintain: ${analysis.strengths.join("; ")}
`;

    // Build vision message
    const content: Array<
      { type: "text"; text: string } | { type: "image_url"; image_url: { url: string } }
    > = [
      { type: "text", text: contextPrompt },
    ];

    // Add images (limit to 3 pages)
    const limitedImages = images.slice(0, 3);
    for (const img of limitedImages) {
      content.push({
        type: "image_url",
        image_url: { url: img },
      });
    }

    // Call OpenRouter
    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
        "HTTP-Referer": "https://github.com/misha-obrezanu/nemotron-resume-scanner",
        "X-Title": "Nemotron Resume Scanner",
      },
      body: JSON.stringify({
        model: RESUME_ANALYSIS_MODEL,
        messages: [{ role: "user", content }],
        temperature: 0.4,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("OpenRouter API error:", response.status, errorText);
      return NextResponse.json(
        { error: "Failed to generate improved resume. Please try again." },
        { status: 502 }
      );
    }

    const data = await response.json();
    const responseContent = data?.choices?.[0]?.message?.content;

    if (!responseContent) {
      return NextResponse.json(
        { error: "No response generated. Please try again." },
        { status: 502 }
      );
    }

    // Parse the JSON response
    let improvedResume;
    try {
      // Extract JSON from response (handle markdown code blocks)
      const jsonMatch = responseContent.match(/```(?:json)?\s*([\s\S]*?)```/) ||
        responseContent.match(/\{[\s\S]*\}/);

      const jsonStr = jsonMatch
        ? (jsonMatch[1] || jsonMatch[0]).trim()
        : responseContent;

      improvedResume = JSON.parse(jsonStr);

      // Validate required fields
      if (!improvedResume.contactInfo || !improvedResume.experience) {
        throw new Error("Missing required fields");
      }
    } catch (parseError) {
      console.error("Failed to parse improved resume:", responseContent, parseError);
      return NextResponse.json(
        { error: "Failed to parse improved resume. Please try again." },
        { status: 502 }
      );
    }

    return NextResponse.json({ improvedResume });
  } catch (error) {
    console.error("Resume improve error:", error);
    return NextResponse.json(
      { error: "An unexpected error occurred. Please try again." },
      { status: 500 }
    );
  }
}
