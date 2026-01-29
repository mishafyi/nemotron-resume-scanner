import sampleJobsData from "@/data/sample-jobs.json";

export interface SampleJob {
  id: string;
  title: string;
  slug: string;
  company: { name: string; slug: string };
  location: string;
  remote: boolean;
  category: string;
  department: string;
  description: string;
}

const jobs: SampleJob[] = sampleJobsData as SampleJob[];

/**
 * Simple keyword-based search over the sample jobs dataset.
 * Replaces the PostgreSQL-backed searchJobs() from zerogtalent.
 */
export function searchSampleJobs(keywords: string[]): SampleJob[] {
  if (keywords.length === 0) return jobs;

  const lowerKeywords = keywords.map((k) => k.toLowerCase());

  // Score each job by how many keywords it matches
  const scored = jobs.map((job) => {
    const text =
      `${job.title} ${job.category} ${job.department} ${job.description}`.toLowerCase();

    let score = 0;
    for (const kw of lowerKeywords) {
      if (text.includes(kw)) {
        score++;
      }
    }
    return { job, score };
  });

  // Return jobs that match at least one keyword, sorted by score
  return scored
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((s) => s.job);
}
