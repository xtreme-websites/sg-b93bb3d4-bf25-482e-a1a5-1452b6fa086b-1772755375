import type { NextApiRequest, NextApiResponse } from "next";
import { WebsiteCrawler } from "@/lib/crawler";
import { OpenAIAnalyzer } from "@/lib/openaiAnalyzer";
import { supabase } from "@/integrations/supabase/client";

interface AnalysisRequest {
  websiteUrl: string;
  userEmail: string;
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { websiteUrl, userEmail }: AnalysisRequest = req.body;

  if (!websiteUrl || !userEmail) {
    return res.status(400).json({ error: "Missing required fields" });
  }

  try {
    // 1. Crawl website
    const crawler = new WebsiteCrawler(websiteUrl, 5);
    const crawlResult = await crawler.crawl();
    const pages = crawlResult.pages;

    if (pages.length === 0) {
      return res.status(400).json({ error: "Could not extract content from website" });
    }

    // 2. Analyze with OpenAI
    const openaiKey = process.env.OPENAI_API_KEY;
    if (!openaiKey) {
      return res.status(500).json({ error: "OpenAI API key not configured" });
    }

    const analyzer = new OpenAIAnalyzer(openaiKey);
    const brandDNA = await analyzer.analyzeBrand(pages);

    // 3. Save to database (brand_profiles table)
    // Note: We use userEmail directly as per schema, and map color_palette to brand_colors
    const { data: analysis, error: dbError } = await supabase
      .from("brand_profiles")
      .insert({
        user_email: userEmail,
        website_url: websiteUrl,
        company_name: brandDNA.company_name,
        tagline: brandDNA.tagline,
        core_services: brandDNA.core_services,
        target_audience: brandDNA.target_audience,
        tone_of_voice: brandDNA.tone_of_voice,
        key_differentiators: brandDNA.key_differentiators,
        brand_colors: brandDNA.color_palette, // Mapped from color_palette
        industry: brandDNA.industry,
        status: "draft",
        raw_analysis_data: brandDNA as any // Store full raw JSON
      })
      .select()
      .single();

    if (dbError) {
      console.error("Database error:", dbError);
      return res.status(500).json({ error: "Failed to save analysis", details: dbError.message });
    }

    return res.status(200).json({
      success: true,
      analysisId: analysis.id,
      brandDNA
    });

  } catch (error: any) {
    console.error("Analysis error:", error);
    return res.status(500).json({ 
      error: error.message || "Analysis failed",
      details: error.toString()
    });
  }
}