import type { NextApiRequest, NextApiResponse } from "next";
import { WebsiteCrawler } from "@/lib/crawler";
import { GeminiAnalyzer } from "@/lib/geminiAnalyzer";
import { brandAnalysisService } from "@/services/brandAnalysisService";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { websiteUrl, userId } = req.body;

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
    const job = await brandAnalysisService.createAnalysisJob(websiteUrl, userId);

    // Start processing (async - don't wait)
    processAnalysis(job.id, websiteUrl, userId, geminiApiKey).catch(error => {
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
  userId: string | undefined,
  geminiApiKey: string
) {
  await brandAnalysisService.updateJobStatus(jobId, "processing");

  // Step 1: Crawl website
  const crawler = new WebsiteCrawler(websiteUrl, 25);
  const { pages } = await crawler.crawl();

  if (pages.length === 0) {
    throw new Error("Failed to crawl website - no pages found");
  }

  // Step 2: Analyze with Gemini
  const analyzer = new GeminiAnalyzer(geminiApiKey);
  const brandDNA = await analyzer.analyzeBrand(pages);

  // Step 3: Save to database
  const profile = await brandAnalysisService.createBrandProfile(jobId, brandDNA, userId);

  // Step 4: Generate share token
  await brandAnalysisService.generateShareToken(profile.id);

  await brandAnalysisService.updateJobStatus(jobId, "completed");
}