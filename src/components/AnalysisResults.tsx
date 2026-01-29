"use client";

import { useState } from "react";
import {
  FileSearch,
  Target,
  Sparkles,
  BarChart3,
  Rocket,
  FileText,
  Zap,
  ThumbsUp,
  TrendingUp,
  Search,
  AlertTriangle,
  Check,
  X,
  ArrowRight,
  Loader2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import type { ResumeAnalysis } from "@/lib/resumeAnalysis";
import type { MatchedJob } from "@/app/api/match-jobs/route";

interface AnalysisResultsProps {
  analysis: ResumeAnalysis;
  resumeImages: string[];
  sessionId: string;
  onReset: () => void;
  matchedJobs?: MatchedJob[];
  isLoadingJobs?: boolean;
}

function ScoreRing({ score, size = 120 }: { score: number; size?: number }) {
  const strokeWidth = 8;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;

  const getColor = (s: number) => {
    if (s >= 80) return "#22c55e";
    if (s >= 60) return "#eab308";
    if (s >= 40) return "#f97316";
    return "#ef4444";
  };

  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.1)"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={getColor(score)}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className="transition-all duration-1000 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-3xl font-bold text-white">{score}</span>
        <span className="text-xs text-white/60">/ 100</span>
      </div>
    </div>
  );
}

function ScoreCard({ label, score, icon }: { label: string; score: number; icon: React.ReactNode }) {
  const getColorClass = (s: number) => {
    if (s >= 80) return "text-green-400 bg-green-400/10 border-green-400/30";
    if (s >= 60) return "text-yellow-400 bg-yellow-400/10 border-yellow-400/30";
    if (s >= 40) return "text-orange-400 bg-orange-400/10 border-orange-400/30";
    return "text-red-400 bg-red-400/10 border-red-400/30";
  };

  return (
    <div className="card p-4">
      <div className="flex items-center gap-3">
        <span className="text-white/50">{icon}</span>
        <div className="flex-1 min-w-0">
          <p className="text-sm text-white/70 truncate">{label}</p>
          <div className="mt-1 flex items-center gap-2">
            <div className="flex-1 h-2 bg-white/10 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-1000 ease-out ${
                  score >= 80 ? "bg-green-400" : score >= 60 ? "bg-yellow-400" : score >= 40 ? "bg-orange-400" : "bg-red-400"
                }`}
                style={{ width: `${score}%` }}
              />
            </div>
            <span className={`text-sm font-semibold px-2 py-0.5 rounded-full border ${getColorClass(score)}`}>
              {score}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

function SectionCheckItem({ label, exists }: { label: string; exists: boolean }) {
  return (
    <div className="flex items-center gap-2 text-sm">
      {exists ? (
        <Check className="size-3.5 text-green-400" />
      ) : (
        <X className="size-3.5 text-red-400" />
      )}
      <span className={exists ? "text-white/80" : "text-white/50"}>{label}</span>
    </div>
  );
}

function MetricBadge({ label, value, goodValues }: { label: string; value: string; goodValues: string[] }) {
  const isGood = goodValues.includes(value);
  return (
    <div className="flex items-center justify-between py-2 border-b border-white/5 last:border-0">
      <span className="text-sm text-white/70">{label}</span>
      <span className={`text-sm font-medium px-2 py-0.5 rounded ${isGood ? "bg-green-500/20 text-green-300" : "bg-orange-500/20 text-orange-300"}`}>
        {value}
      </span>
    </div>
  );
}

function ListSection({
  title, items, icon, emptyMessage, variant = "default",
}: {
  title: string; items: string[]; icon: React.ReactNode; emptyMessage: string;
  variant?: "default" | "success" | "warning" | "keywords" | "quickwin";
}) {
  const variantStyles = {
    default: "border-white/10 bg-white/[.02]",
    success: "border-green-500/20 bg-green-500/5",
    warning: "border-orange-500/20 bg-orange-500/5",
    keywords: "border-cyan-500/20 bg-cyan-500/5",
    quickwin: "border-emerald-500/20 bg-emerald-500/5",
  };
  const itemStyles = {
    default: "text-white/80",
    success: "text-green-300",
    warning: "text-orange-300",
    keywords: "text-cyan-300",
    quickwin: "text-emerald-300",
  };
  const bulletIcon = {
    default: <span className="mt-1 size-1 rounded-full bg-white/40 shrink-0" />,
    success: <Check className="size-3 mt-0.5 shrink-0 opacity-60" />,
    warning: <ArrowRight className="size-3 mt-0.5 shrink-0 opacity-60" />,
    keywords: <span className="mt-1 size-1 rounded-full bg-cyan-400/60 shrink-0" />,
    quickwin: <Zap className="size-3 mt-0.5 shrink-0 opacity-60" />,
  };

  return (
    <div className={`card p-4 ${variantStyles[variant]}`}>
      <h3 className="flex items-center gap-2 text-lg font-semibold text-white mb-3">
        <span className="text-white/50">{icon}</span>
        {title}
        <span className="text-sm font-normal text-white/40">({items.length})</span>
      </h3>
      {items.length > 0 ? (
        <ul className="space-y-2">
          {items.map((item, idx) => (
            <li key={idx} className={`text-sm flex items-start gap-2 ${itemStyles[variant]}`}>
              {bulletIcon[variant]}
              <span>{item}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-white/50 italic">{emptyMessage}</p>
      )}
    </div>
  );
}

interface ImprovedResume {
  contactInfo: string;
  summary: string;
  experience: Array<{ title: string; company: string; duration: string; bullets: string[] }>;
  skills: string[];
  education: Array<{ degree: string; school: string; year: string }>;
  certifications?: string[];
}

async function generatePDF(resume: ImprovedResume): Promise<void> {
  // Dynamically import jsPDF only when PDF generation is needed
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 20;
  const contentWidth = pageWidth - 2 * margin;
  let y = 20;

  // Contact Info
  const contactLines = resume.contactInfo.split("\n");
  contactLines.forEach((line, idx) => {
    doc.setFontSize(idx === 0 ? 18 : 10);
    doc.setFont("helvetica", idx === 0 ? "bold" : "normal");
    doc.text(line, pageWidth / 2, y, { align: "center" });
    y += idx === 0 ? 8 : 5;
  });
  y += 5;

  // Summary
  doc.setFontSize(12);
  doc.setFont("helvetica", "bold");
  doc.text("PROFESSIONAL SUMMARY", margin, y);
  y += 6;
  doc.setDrawColor(100, 100, 100);
  doc.line(margin, y, pageWidth - margin, y);
  y += 4;
  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  const summaryLines = doc.splitTextToSize(resume.summary, contentWidth);
  doc.text(summaryLines, margin, y);
  y += summaryLines.length * 4 + 6;

  // Experience
  doc.setFontSize(12);
  doc.setFont("helvetica", "bold");
  doc.text("EXPERIENCE", margin, y);
  y += 6;
  doc.line(margin, y, pageWidth - margin, y);
  y += 4;

  resume.experience.forEach((exp) => {
    if (y > doc.internal.pageSize.getHeight() - 40) { doc.addPage(); y = 20; }
    doc.setFontSize(11);
    doc.setFont("helvetica", "bold");
    doc.text(exp.title, margin, y);
    y += 5;
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.text(`${exp.company} | ${exp.duration}`, margin, y);
    y += 5;
    exp.bullets.forEach((bullet) => {
      const bulletLines = doc.splitTextToSize(`\u2022 ${bullet}`, contentWidth - 5);
      if (y + bulletLines.length * 4 > doc.internal.pageSize.getHeight() - 20) { doc.addPage(); y = 20; }
      doc.text(bulletLines, margin + 3, y);
      y += bulletLines.length * 4 + 1;
    });
    y += 3;
  });

  // Skills
  if (y > doc.internal.pageSize.getHeight() - 30) { doc.addPage(); y = 20; }
  doc.setFontSize(12);
  doc.setFont("helvetica", "bold");
  doc.text("SKILLS", margin, y);
  y += 6;
  doc.line(margin, y, pageWidth - margin, y);
  y += 4;
  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  const skillsText = resume.skills.join(" \u2022 ");
  const skillLines = doc.splitTextToSize(skillsText, contentWidth);
  doc.text(skillLines, margin, y);
  y += skillLines.length * 4 + 4;

  // Education
  if (y > doc.internal.pageSize.getHeight() - 30) { doc.addPage(); y = 20; }
  doc.setFontSize(12);
  doc.setFont("helvetica", "bold");
  doc.text("EDUCATION", margin, y);
  y += 6;
  doc.line(margin, y, pageWidth - margin, y);
  y += 4;
  resume.education.forEach((edu) => {
    doc.setFontSize(10);
    doc.setFont("helvetica", "bold");
    doc.text(edu.degree, margin, y);
    y += 4;
    doc.setFont("helvetica", "normal");
    doc.text(`${edu.school} | ${edu.year}`, margin, y);
    y += 6;
  });

  // Certifications
  if (resume.certifications && resume.certifications.length > 0) {
    if (y > doc.internal.pageSize.getHeight() - 30) { doc.addPage(); y = 20; }
    doc.setFontSize(12);
    doc.setFont("helvetica", "bold");
    doc.text("CERTIFICATIONS", margin, y);
    y += 6;
    doc.line(margin, y, pageWidth - margin, y);
    y += 4;
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    resume.certifications.forEach((cert) => {
      doc.text(`\u2022 ${cert}`, margin, y);
      y += 5;
    });
  }

  doc.save("improved-resume.pdf");
}

function MatchedJobCard({ match, rank }: { match: MatchedJob; rank: number }) {
  const job = match.job;
  const jobUrl = `https://zerogtalent.com/space-jobs/${job.company?.slug}/${job.slug}`;

  return (
    <div className="card p-4 hover:border-cyan-500/30 transition-colors">
      <div className="flex items-start gap-3">
        {/* Rank badge */}
        <div className="flex-shrink-0 w-8 h-8 rounded-full bg-cyan-500/20 text-cyan-400 flex items-center justify-center text-sm font-bold">
          {rank}
        </div>

        <div className="flex-1 min-w-0">
          {/* Match score */}
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="outline" className={`text-xs ${
              match.matchScore >= 80 ? 'border-green-500/30 bg-green-500/20 text-green-300' :
              match.matchScore >= 60 ? 'border-yellow-500/30 bg-yellow-500/20 text-yellow-300' :
              'border-orange-500/30 bg-orange-500/20 text-orange-300'
            }`}>
              {match.matchScore}% Match
            </Badge>
            {job.remote && (
              <Badge variant="outline" className="text-xs border-blue-500/20 bg-blue-500/10 text-blue-300">
                Remote
              </Badge>
            )}
          </div>

          {/* Job title */}
          <a href={jobUrl} target="_blank" rel="noopener noreferrer" className="block group">
            <h4 className="font-semibold text-white group-hover:text-cyan-400 transition-colors truncate">
              {job.title}
            </h4>
          </a>

          {/* Company & location */}
          <p className="text-sm text-white/60 truncate">
            {job.company?.name}
            {job.location && ` \u2022 ${job.location}`}
          </p>

          {/* Match reasons */}
          {match.matchReasons.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {match.matchReasons.map((reason, i) => (
                <span key={i} className="text-xs px-2 py-0.5 bg-white/5 text-white/70 rounded inline-flex items-center gap-1">
                  <Check className="size-2.5" />
                  {reason}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* View button */}
        <Button variant="ghost" size="sm" className="text-cyan-400 hover:text-cyan-300 hover:bg-white/5 shrink-0" asChild>
          <a href={jobUrl} target="_blank" rel="noopener noreferrer">
            View
            <ArrowRight className="size-3" />
          </a>
        </Button>
      </div>
    </div>
  );
}

export default function AnalysisResults({
  analysis, resumeImages, sessionId, onReset,
  matchedJobs = [], isLoadingJobs = false,
}: AnalysisResultsProps) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [generateError, setGenerateError] = useState<string | null>(null);

  const handleGenerateImproved = async () => {
    setIsGenerating(true);
    setGenerateError(null);
    try {
      const response = await fetch("/api/improve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ images: resumeImages, analysis, sessionId }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Failed to generate improved resume");
      void generatePDF(data.improvedResume);
    } catch (err) {
      setGenerateError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setIsGenerating(false);
    }
  };

  // Safely access new fields with defaults for backward compatibility
  const sectionAnalysis = analysis.sectionAnalysis || {
    hasContactInfo: true, hasSummary: true, hasExperience: true,
    hasEducation: true, hasSkills: true, hasCertifications: false,
  };
  const metrics = analysis.metrics || {
    estimatedWordCount: "appropriate", bulletPointQuality: "moderate",
    actionVerbUsage: "good", quantifiedAchievements: "some",
  };
  const quickWins = analysis.quickWins || [];

  // Job match data (if job description was provided)
  const jobMatch = analysis.jobMatch;
  const jobTitle = analysis.jobTitle;

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Job Match Score — shows when job description was provided */}
      {jobMatch && (
        <div className="card p-6 sm:p-8 bg-gradient-to-br from-purple-600/20 to-cyan-600/10 border-purple-500/30">
          <div className="flex flex-col lg:flex-row items-center gap-6">
            <div className="text-center lg:text-left flex-1">
              <div className="flex items-center gap-2 justify-center lg:justify-start mb-2">
                <Target className="size-5 text-purple-400" />
                <h2 className="text-xl font-semibold text-white">Job Match Score</h2>
              </div>
              {jobTitle && (
                <p className="text-sm text-cyan-300 mb-3">
                  Matched against: <span className="font-medium">{jobTitle}</span>
                </p>
              )}
              <p className="text-white/70 text-sm">
                {jobMatch.score >= 80
                  ? "Strong match. Your resume already covers most of what this role asks for."
                  : jobMatch.score >= 60
                    ? "Decent match. Adding the missing keywords below would close the gap."
                    : jobMatch.score >= 40
                      ? "Partial match. Your resume is missing several keywords from the listing — see below."
                      : "Weak match. This listing asks for skills or experience your resume doesn't mention yet."}
              </p>
            </div>
            <div className="flex-shrink-0">
              <ScoreRing score={jobMatch.score} size={120} />
            </div>
          </div>

          {/* Keywords comparison — clear side-by-side */}
          <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {jobMatch.matchedKeywords.length > 0 && (
              <div>
                <h4 className="text-sm font-medium text-green-400 mb-2 flex items-center gap-1.5">
                  <Check className="size-3.5" />
                  Keywords You Have ({jobMatch.matchedKeywords.length})
                </h4>
                <div className="flex flex-wrap gap-1.5">
                  {jobMatch.matchedKeywords.map((kw, i) => (
                    <Badge key={i} variant="outline" className="text-xs border-green-500/20 bg-green-500/10 text-green-300">
                      {kw}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
            {jobMatch.missingFromJob.length > 0 && (
              <div>
                <h4 className="text-sm font-medium text-orange-400 mb-2 flex items-center gap-1.5">
                  <AlertTriangle className="size-3.5" />
                  Missing from Resume ({jobMatch.missingFromJob.length})
                </h4>
                <div className="flex flex-wrap gap-1.5">
                  {jobMatch.missingFromJob.map((kw, i) => (
                    <Badge key={i} variant="outline" className="text-xs border-orange-500/20 bg-orange-500/10 text-orange-300">
                      {kw}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Overall Score */}
      <div className="card p-6 sm:p-8 text-center bg-gradient-to-br from-white/[.04] to-white/[.01]">
        <h2 className="text-xl font-semibold text-white mb-4">
          {jobMatch ? "Overall ATS Score" : "Your ATS Score"}
        </h2>
        <div className="flex justify-center mb-4">
          <ScoreRing score={analysis.overallScore} size={140} />
        </div>
        <p className="text-white/70 max-w-md mx-auto">
          {analysis.overallScore >= 80
            ? "Your resume should pass most ATS filters. Check the breakdown below for anything you missed."
            : analysis.overallScore >= 60
              ? "Solid foundation. The fixes below would push this into the green."
              : analysis.overallScore >= 40
                ? "Most ATS systems will flag issues with this resume. See the specific fixes below."
                : "This resume will likely get filtered out by ATS software. Focus on the quick wins first."}
        </p>
      </div>

      {/* Score Breakdown */}
      <div>
        <h3 className="text-lg font-semibold text-white mb-3">Score Breakdown</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <ScoreCard label="ATS Compatibility" score={analysis.scores.atsCompatibility} icon={<FileSearch className="size-5" />} />
          <ScoreCard label="Formatting" score={analysis.scores.formatting} icon={<BarChart3 className="size-5" />} />
          <ScoreCard label="Keywords" score={analysis.scores.keywords} icon={<Target className="size-5" />} />
          <ScoreCard label="Space Industry Fit" score={analysis.scores.spaceIndustryFit} icon={<Rocket className="size-5" />} />
        </div>
      </div>

      {/* Section Analysis & Content Quality */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="card p-4">
          <h3 className="flex items-center gap-2 text-lg font-semibold text-white mb-3">
            <FileText className="size-4 text-white/50" />
            Resume Sections
          </h3>
          <div className="grid grid-cols-2 gap-2">
            <SectionCheckItem label="Contact Info" exists={sectionAnalysis.hasContactInfo} />
            <SectionCheckItem label="Summary" exists={sectionAnalysis.hasSummary} />
            <SectionCheckItem label="Experience" exists={sectionAnalysis.hasExperience} />
            <SectionCheckItem label="Education" exists={sectionAnalysis.hasEducation} />
            <SectionCheckItem label="Skills" exists={sectionAnalysis.hasSkills} />
            <SectionCheckItem label="Certifications" exists={sectionAnalysis.hasCertifications} />
          </div>
        </div>

        <div className="card p-4">
          <h3 className="flex items-center gap-2 text-lg font-semibold text-white mb-3">
            <BarChart3 className="size-4 text-white/50" />
            Content Quality
          </h3>
          <div>
            <MetricBadge label="Length" value={metrics.estimatedWordCount} goodValues={["appropriate"]} />
            <MetricBadge label="Bullet Points" value={metrics.bulletPointQuality} goodValues={["strong", "moderate"]} />
            <MetricBadge label="Action Verbs" value={metrics.actionVerbUsage} goodValues={["excellent", "good"]} />
            <MetricBadge label="Quantified Results" value={metrics.quantifiedAchievements} goodValues={["many", "some"]} />
          </div>
        </div>
      </div>

      {/* Quick Wins */}
      {quickWins.length > 0 && (
        <ListSection
          title="Quick Wins"
          items={quickWins}
          icon={<Zap className="size-4" />}
          emptyMessage="No quick wins identified"
          variant="quickwin"
        />
      )}

      {/* Strengths */}
      <ListSection
        title="Strengths"
        items={analysis.strengths}
        icon={<ThumbsUp className="size-4" />}
        emptyMessage="No specific strengths detected"
        variant="success"
      />

      {/* Improvements & Missing Keywords — side by side */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <ListSection
          title="Improvements"
          items={analysis.improvements}
          icon={<TrendingUp className="size-4" />}
          emptyMessage="Nothing flagged"
          variant="warning"
        />
        <ListSection
          title="Missing Keywords"
          items={analysis.missingKeywords}
          icon={<Search className="size-4" />}
          emptyMessage="No gaps found"
          variant="keywords"
        />
      </div>

      {/* Job-Specific Recommendations */}
      {jobMatch && jobMatch.recommendations.length > 0 && (
        <ListSection
          title={jobTitle ? `Recommendations for ${jobTitle}` : "Job-Specific Recommendations"}
          items={jobMatch.recommendations}
          icon={<Target className="size-4" />}
          emptyMessage="No job-specific recommendations"
          variant="warning"
        />
      )}

      {/* Formatting Issues */}
      {analysis.formattingIssues.length > 0 && (
        <ListSection
          title="Formatting Issues"
          items={analysis.formattingIssues}
          icon={<AlertTriangle className="size-4" />}
          emptyMessage="No formatting issues detected"
          variant="default"
        />
      )}

      {/* Generate Improved Resume */}
      <div className="card p-6 sm:p-8 bg-gradient-to-r from-emerald-600/10 to-cyan-600/10 border-emerald-500/20">
        <div className="text-center">
          <Sparkles className="size-8 text-emerald-400 mx-auto mb-3" />
          <h3 className="text-xl font-semibold text-white mb-2">
            Download Rewritten Resume
          </h3>
          <p className="text-white/70 mb-6 max-w-lg mx-auto">
            We&#39;ll rewrite your resume with the missing keywords added, formatting issues fixed, and sections reorganized for ATS.
          </p>
          {generateError && (
            <div className="mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-300 text-sm flex items-center gap-2 justify-center">
              <AlertTriangle className="size-3.5 shrink-0" />
              {generateError}
            </div>
          )}
          <Button
            onClick={handleGenerateImproved}
            disabled={isGenerating}
            className="bg-emerald-600 hover:bg-emerald-500 text-white text-base px-6 py-2.5"
          >
            {isGenerating ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Generating...
              </>
            ) : (
              <>
                <FileText className="size-4" />
                Generate PDF
              </>
            )}
          </Button>
          <p className="mt-4 text-xs text-white/50">Same content, better structure — downloads as a PDF</p>
        </div>
      </div>

      <Separator className="bg-white/10" />

      {/* Matched Jobs */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Target className="size-5 text-cyan-400" />
            <h3 className="text-xl font-semibold text-white">Open Roles That Fit Your Background</h3>
          </div>
          {matchedJobs.length > 0 && (
            <span className="text-sm text-white/50">
              {matchedJobs.length} matches
            </span>
          )}
        </div>

        {isLoadingJobs ? (
          <div className="card p-8 text-center">
            <Loader2 className="size-6 text-cyan-400 animate-spin mx-auto mb-3" />
            <p className="text-white/60">Searching open roles...</p>
          </div>
        ) : matchedJobs.length > 0 ? (
          <div className="space-y-3">
            {matchedJobs.map((match, idx) => (
              <MatchedJobCard key={match.job.id} match={match} rank={idx + 1} />
            ))}
          </div>
        ) : (
          <div className="card p-6 text-center">
            <p className="text-white/60 mb-4">No open roles matched your profile right now.</p>
            <Button variant="ghost" className="text-cyan-400 hover:text-cyan-300 hover:bg-white/5" asChild>
              <a href="https://zerogtalent.com" target="_blank" rel="noopener noreferrer">
                Browse All Jobs on Zero G Talent
                <ArrowRight className="size-3.5" />
              </a>
            </Button>
          </div>
        )}
      </div>

      {/* Action Buttons */}
      <div className="flex flex-col sm:flex-row gap-3 justify-center pt-4">
        <Button variant="ghost" onClick={onReset} className="text-white/70 hover:text-white hover:bg-white/5 border border-white/10">
          Scan Another Resume
        </Button>
        <Button className="bg-cyan-600 hover:bg-cyan-500 text-white" asChild>
          <a href="https://zerogtalent.com" target="_blank" rel="noopener noreferrer">
            Browse All Jobs
            <ArrowRight className="size-3.5" />
          </a>
        </Button>
      </div>
    </div>
  );
}
