import type { NextApiRequest, NextApiResponse } from "next";
import { WebsiteCrawler } from "@/lib/crawler";
import { GeminiAnalyzer } from "@/lib/geminiAnalyzer";
import { brandAnalysisService } from "@/services/brandAnalysisService";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  // Expect userEmail instead of userId to match schema
  const { websiteUrl, userEmail } = req.body;

  if (!websiteUrl) {
    return res.status(400).json({ error: "websiteUrl is required" });
  }

  // Validate URL format
  try {
    new URL(websiteUrl);
  } catch {
    return res.status(400).json({ error: "Invalid URL format" });
  }

  const geminiApiKey = process.env.GEMINI_API_KEY;
  if (!geminiApiKey) {
    return res.status(500).json({ error: "GEMINI_API_KEY not configured" });
  }

  try {
    // Create analysis job
    const job = await brandAnalysisService.createAnalysisJob(websiteUrl);

    // Start processing (async - don't wait)
    // Pass userEmail to process function
    processAnalysis(job.id, websiteUrl, userEmail, geminiApiKey).catch(error => {
      console.error("Analysis failed:", error);
      brandAnalysisService.updateJobStatus(job.id, "failed", error.message);
    });

    // Return job ID immediately
    return res.status(202).json({
      success: true,
      jobId: job.id,
      message: "Analysis started. Check status at /api/job-status"
    });
  } catch (error) {
    console.error("Failed to create analysis job:", error);
    return res.status(500).json({ error: "Failed to start analysis" });
  }
}

async function processAnalysis(
  jobId: string,
  websiteUrl: string,
  userEmail: string | undefined,
  geminiApiKey: string
) {
  await brandAnalysisService.updateJobStatus(jobId, "crawling");

  // Step 1: Crawl website
  const crawler = new WebsiteCrawler(websiteUrl, 25);
  const { pages, totalPages } = await crawler.crawl();

  if (pages.length === 0) {
    throw new Error("Failed to crawl website - no pages found");
  }

  // Update status with crawl stats
  await brandAnalysisService.updateJobStatus(jobId, "analyzing", undefined, pages.length, totalPages);

  // Step 2: Analyze with Gemini
  const analyzer = new GeminiAnalyzer(geminiApiKey);
  const brandDNA = await analyzer.analyzeBrand(pages);

  // Step 3: Save to database
  // Pass userEmail (fallback to anonymous if undefined inside service)
  const profile = await brandAnalysisService.createBrandProfile(jobId, brandDNA, userEmail || "", websiteUrl);

  // Step 4: Generate share token
  await brandAnalysisService.generateShareToken(profile.id);

  await brandAnalysisService.updateJobStatus(jobId, "completed");
}