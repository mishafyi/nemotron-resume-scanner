"use client";

import { useState, useCallback, useEffect } from "react";
import Image from "next/image";
import {
  FileSearch,
  Target,
  Sparkles,
  Shield,
  X,
  Check,
  AlertTriangle,
  Briefcase,
  ChevronDown,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import ResumeUploader from "@/components/ResumeUploader";
import AnalysisResults from "@/components/AnalysisResults";
import type { ResumeAnalysis } from "@/lib/resumeAnalysis";
import type { MatchedJob } from "@/app/api/match-jobs/route";

// Generate a unique session ID
function generateSessionId(): string {
  return `rs_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
}

const COMPANY_LOGOS = [
  { name: "SpaceX", src: "/logos/spacex.jpeg" },
  { name: "NASA", src: "/logos/nasa.png" },
  { name: "Blue Origin", src: "/logos/blue-origin.png" },
  { name: "Rocket Lab", src: "/logos/rocket-lab.jpeg" },
  { name: "Relativity Space", src: "/logos/relativity-space.png" },
  { name: "Axiom Space", src: "/logos/axiom-space.png" },
] as const;

export default function ResumeScannerPage() {
  const [analysis, setAnalysis] = useState<ResumeAnalysis | null>(null);
  const [resumeImages, setResumeImages] = useState<string[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [isHydrated, setIsHydrated] = useState(false);
  const [jobDescription, setJobDescription] = useState<string>("");
  const [jobTitle, setJobTitle] = useState<string>("");
  const [matchedJobs, setMatchedJobs] = useState<MatchedJob[]>([]);
  const [isLoadingJobs, setIsLoadingJobs] = useState(false);

  // Mark as hydrated after mount (client-side only)
  useEffect(() => {
    setIsHydrated(true);
  }, []);

  // Initialize session ID on client
  useEffect(() => {
    if (!isHydrated) return;

    if (!sessionId) {
      const newSessionId = generateSessionId();
      setSessionId(newSessionId);
    }
  }, [isHydrated, sessionId]);

  // Fetch matched jobs when analysis is available
  useEffect(() => {
    if (!analysis || !isHydrated) return;

    const fetchMatchedJobs = async () => {
      setIsLoadingJobs(true);
      try {
        const response = await fetch("/api/match-jobs", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ analysis }),
        });

        if (response.ok) {
          const data = await response.json();
          setMatchedJobs(data.matches || []);
        }
      } catch (err) {
        console.error("Failed to fetch matched jobs:", err);
      } finally {
        setIsLoadingJobs(false);
      }
    };

    fetchMatchedJobs();
  }, [analysis, isHydrated]);

  const handleImagesReady = useCallback(
    async (images: string[]) => {
      if (!sessionId) return;

      setIsProcessing(true);
      setError(null);
      setResumeImages(images);

      try {
        const response = await fetch("/api/analyze", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            images,
            jobDescription: jobDescription || undefined,
            jobTitle: jobTitle || undefined,
          }),
        });

        if (!response.ok) {
          let errorMessage = `Server error (${response.status})`;
          try {
            const errorData = await response.json();
            errorMessage = errorData.error || errorMessage;
          } catch {
            // Response wasn't JSON
          }
          throw new Error(errorMessage);
        }

        const data = await response.json();
        setAnalysis(data.analysis);

        // Store in localStorage for session restoration
        localStorage.setItem(
          `resume_scan_${sessionId}`,
          JSON.stringify({ analysis: data.analysis, images, jobDescription, jobTitle })
        );
      } catch (err) {
        const message = err instanceof Error ? err.message : "An error occurred";
        setError(message);
        setResumeImages([]);
      } finally {
        setIsProcessing(false);
      }
    },
    [sessionId, jobDescription, jobTitle]
  );

  const handleError = useCallback((errorMessage: string) => {
    setError(errorMessage);
  }, []);

  const handleReset = useCallback(() => {
    setAnalysis(null);
    setResumeImages([]);
    setError(null);
    setIsProcessing(false);
    setMatchedJobs([]);
    setIsLoadingJobs(false);
    const newSessionId = generateSessionId();
    setSessionId(newSessionId);
  }, []);

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      {/* Hero Section */}
      <div className="text-center mb-10">
        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white mb-4">
          Space Industry <span className="brand-gradient">Resume Scanner</span>
        </h1>
        <p className="text-lg sm:text-xl text-white/80 max-w-xl mx-auto">
          Upload your resume and get an ATS score, missing keywords, and a rewritten PDF — built for aerospace job seekers.
        </p>
      </div>

      {/* Feature badges */}
      <div className="flex flex-wrap justify-center gap-2 mb-4">
        <Badge variant="outline" className="border-emerald-500/30 bg-emerald-500/10 text-emerald-300 gap-1.5">
          Free
        </Badge>
        <Badge variant="outline" className="border-white/15 bg-white/[.06] text-white/80 gap-1.5">
          <FileSearch className="size-3" />
          ATS Score
        </Badge>
        <Badge variant="outline" className="border-white/15 bg-white/[.06] text-white/80 gap-1.5">
          <Target className="size-3" />
          Keyword Gaps
        </Badge>
        <Badge variant="outline" className="border-white/15 bg-white/[.06] text-white/80 gap-1.5">
          <Sparkles className="size-3" />
          AI Rewrite
        </Badge>
      </div>

      {/* Powered by NVIDIA badge */}
      <div className="flex justify-center mb-8">
        <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full bg-white/5 border border-white/10">
          <span className="text-xs text-white/50 uppercase tracking-wider">Powered by</span>
          <Image
            src="/nvidia-logo.png"
            alt="NVIDIA"
            width={100}
            height={20}
            className="h-5 w-auto"
          />
          <span className="text-sm font-semibold text-[#76b900]">Nemotron</span>
        </div>
      </div>

      {/* Main Content */}
      {!analysis ? (
        <div className="space-y-6">
          {/* Upload Section */}
          <ResumeUploader
            onImagesReady={handleImagesReady}
            onError={handleError}
            isProcessing={isProcessing}
          />

          {/* Job Description Input (Optional) */}
          <div className={`card p-6 sm:p-8 ${jobTitle ? 'border-purple-500/30 bg-gradient-to-br from-purple-600/10 to-cyan-600/5' : 'border-dashed border-cyan-500/30'}`}>
            <div className="flex items-start gap-4">
              <div className="mt-0.5 text-white/50">
                {jobTitle ? <Briefcase className="size-6" /> : <Target className="size-6" />}
              </div>
              <div className="flex-1">
                {jobTitle ? (
                  <>
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-lg font-semibold text-white">
                        Optimizing for This Job
                      </h3>
                      <Button
                        variant="ghost"
                        size="xs"
                        className="text-white/50 hover:text-white/80 hover:bg-white/5"
                        onClick={() => {
                          setJobTitle("");
                          setJobDescription("");
                        }}
                      >
                        <X className="size-3" />
                        Clear
                      </Button>
                    </div>
                    <div className="mb-4 p-3 bg-white/5 border border-white/10 rounded-lg">
                      <p className="font-medium text-white">{jobTitle}</p>
                    </div>
                    <details className="group">
                      <summary className="text-sm text-cyan-400 cursor-pointer hover:text-cyan-300 mb-2 flex items-center gap-1">
                        <ChevronDown className="size-3.5 transition-transform group-open:rotate-180" />
                        View/Edit job description ({jobDescription.length.toLocaleString()} chars)
                      </summary>
                      <textarea
                        value={jobDescription}
                        onChange={(e) => setJobDescription(e.target.value)}
                        className="w-full h-32 px-4 py-3 bg-white/5 border border-white/10 rounded-lg
                          text-white text-sm placeholder-white/30 resize-none
                          focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/30
                          transition-colors mt-2"
                      />
                    </details>
                    <p className="text-xs text-emerald-400 mt-2 flex items-center gap-1">
                      <Check className="size-3" />
                      AI will analyze your resume against this specific job
                    </p>
                  </>
                ) : (
                  <>
                    <h3 className="text-lg font-semibold text-white mb-1">
                      Paste a Job Listing{" "}
                      <span className="text-sm font-normal text-white/50">(Optional)</span>
                    </h3>
                    <p className="text-sm text-white/60 mb-4">
                      Add a specific job posting and we&#39;ll show you which keywords you&#39;re missing and how well you match
                    </p>
                    <textarea
                      value={jobDescription}
                      onChange={(e) => setJobDescription(e.target.value)}
                      placeholder="Paste the job description here... (e.g., requirements, qualifications, responsibilities)"
                      className="w-full h-32 px-4 py-3 bg-white/5 border border-white/10 rounded-lg
                        text-white text-sm placeholder-white/30 resize-none
                        focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/30
                        transition-colors"
                    />
                    {jobDescription && (
                      <p className="text-xs text-emerald-400 mt-2 flex items-center gap-1">
                        <Check className="size-3" />
                        Job description loaded — AI will provide job-specific analysis
                      </p>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Error Display */}
          {error && (
            <div className="card p-4 border-red-500/30 bg-red-500/10">
              <p className="text-red-300 text-sm flex items-center gap-2">
                <AlertTriangle className="size-4 shrink-0" />
                {error}
              </p>
              <div className="mt-2">
                <Button
                  variant="ghost"
                  size="xs"
                  className="text-red-400 hover:text-red-300 hover:bg-red-500/10"
                  onClick={() => setError(null)}
                >
                  Dismiss
                </Button>
              </div>
            </div>
          )}

          {/* Companies section — logos */}
          <div className="py-6">
            <p className="text-xs text-white/50 uppercase tracking-wider text-center mb-6">
              Built for companies like
            </p>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5 max-w-xs sm:max-w-sm mx-auto">
              {COMPANY_LOGOS.map((company) => (
                <div
                  key={company.name}
                  className="aspect-square rounded-xl border border-white/10 bg-white/[.03] p-3 flex items-center justify-center hover:border-white/20 hover:bg-white/[.06] transition-colors"
                >
                  <Image
                    src={company.src}
                    alt={company.name}
                    width={80}
                    height={80}
                    className="w-full h-full object-contain rounded-lg"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : sessionId ? (
        <AnalysisResults
          analysis={analysis}
          resumeImages={resumeImages}
          sessionId={sessionId}
          onReset={handleReset}
          matchedJobs={matchedJobs}
          isLoadingJobs={isLoadingJobs}
        />
      ) : null}

      {/* Privacy note */}
      <div className="mt-10 flex items-center justify-center gap-2 text-xs text-white/40">
        <Shield className="size-3.5 shrink-0" />
        <p>Your resume is processed securely and never stored.</p>
      </div>
    </div>
  );
}
