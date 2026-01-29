import { NextRequest, NextResponse } from "next/server";
import {
  RESUME_ANALYSIS_MODEL,
  buildVisionMessage,
  parseAnalysisResponse,
  type ResumeAnalysis,
} from "@/lib/resumeAnalysis";

// Rate limiting: simple in-memory store (reset on server restart)
const rateLimitStore = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT = 5; // 5 requests per window
const RATE_WINDOW_MS = 60 * 1000; // 1 minute window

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

export async function POST(req: NextRequest) {
  try {
    // Rate limiting
    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0] ||
      req.headers.get("x-real-ip") ||
      "unknown";

    if (!checkRateLimit(ip)) {
      return NextResponse.json(
        { error: "Rate limit exceeded. Please wait a minute before trying again." },
        { status: 429 }
      );
    }

    // Parse request body
    const body = await req.json();
    const { images, jobDescription, jobTitle } = body as {
      images?: string[];
      jobDescription?: string;
      jobTitle?: string;
    };

    if (!images || !Array.isArray(images) || images.length === 0) {
      return NextResponse.json(
        { error: "No resume images provided" },
        { status: 400 }
      );
    }

    // Validate images (should be base64 data URLs)
    for (const img of images) {
      if (!img.startsWith("data:image/")) {
        return NextResponse.json(
          { error: "Invalid image format. Expected base64 data URLs." },
          { status: 400 }
        );
      }
    }

    // Limit to first 3 pages to stay within token limits
    const limitedImages = images.slice(0, 3);

    // Check for OpenRouter API key
    const apiKey = process.env.OPENROUTER_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "OPENROUTER_API_KEY is not set. Add it to your .env file." },
        { status: 503 }
      );
    }

    // Build vision message (pass job description if provided for job-specific analysis)
    const message = buildVisionMessage(limitedImages, jobDescription);

    // Call OpenRouter API directly for vision model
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
        messages: [message],
        temperature: 0.3, // Lower temperature for consistent JSON output
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("OpenRouter API error:", response.status, errorText);
      return NextResponse.json(
        { error: "Failed to analyze resume. Please try again." },
        { status: 502 }
      );
    }

    const data = await response.json();
    const content = data?.choices?.[0]?.message?.content;

    if (!content) {
      return NextResponse.json(
        { error: "No analysis generated. Please try again." },
        { status: 502 }
      );
    }

    // Parse the AI response (pass jobTitle to include in analysis)
    let analysis: ResumeAnalysis;
    try {
      analysis = parseAnalysisResponse(content, jobTitle);
    } catch (parseError) {
      console.error("Failed to parse AI response:", content, parseError);
      return NextResponse.json(
        { error: "Failed to parse analysis results. Please try again." },
        { status: 502 }
      );
    }

    return NextResponse.json({ analysis });
  } catch (error) {
    console.error("Resume scanner error:", error);
    return NextResponse.json(
      { error: "An unexpected error occurred. Please try again." },
      { status: 500 }
    );
  }
}
