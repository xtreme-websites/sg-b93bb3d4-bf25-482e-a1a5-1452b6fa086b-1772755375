import type { NextApiRequest, NextApiResponse } from "next";
import { WebCrawler } from "@/lib/crawler";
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
    const crawler = new WebCrawler();
    const pages = await crawler.crawl(websiteUrl, 5);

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

    // 3. Get user profile by email
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("id")
      .eq("email", userEmail)
      .single();

    if (profileError || !profile) {
      console.error("Profile lookup error:", profileError);
      return res.status(404).json({ error: "User profile not found" });
    }

    // 4. Save to database
    const { data: analysis, error: dbError } = await supabase
      .from("brand_analyses")
      .insert({
        user_id: profile.id,
        website_url: websiteUrl,
        company_name: brandDNA.company_name,
        tagline: brandDNA.tagline,
        core_services: brandDNA.core_services,
        target_audience: brandDNA.target_audience,
        tone_of_voice: brandDNA.tone_of_voice,
        key_differentiators: brandDNA.key_differentiators,
        color_palette: brandDNA.color_palette,
        industry: brandDNA.industry,
        status: "draft"
      })
      .select()
      .single();

    if (dbError) {
      console.error("Database error:", dbError);
      return res.status(500).json({ error: "Failed to save analysis" });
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