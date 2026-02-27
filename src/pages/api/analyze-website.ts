import type { NextApiRequest, NextApiResponse } from "next";
import { WebsiteCrawler } from "@/lib/crawler";
import { GeminiAnalyzer } from "@/lib/geminiAnalyzer";
import { OpenAIAnalyzer } from "@/lib/openaiAnalyzer";
import { supabase } from "@/integrations/supabase/client";

interface AnalysisRequest {
  website_url: string;
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { website_url }: AnalysisRequest = req.body;

  if (!website_url) {
    return res.status(400).json({ error: "Website URL is required" });
  }

  try {
    console.log("=== Starting analysis for:", website_url);
    
    // 1. Crawl website
    console.log("Step 1: Crawling website (3 pages for quick basic info)...");
    const crawler = new WebsiteCrawler(website_url, 3);
    const crawlResult = await crawler.crawl();
    const pages = crawlResult.pages;
    console.log(`✅ Crawled ${pages.length} pages`);

    if (pages.length === 0) {
      console.error("❌ No pages extracted");
      return res.status(400).json({ error: "Could not extract content from website" });
    }

    // Try Gemini first, fallback to OpenAI if it fails
    let analysis;
    const geminiKey = process.env.GEMINI_API_KEY;
    const openaiKey = process.env.OPENAI_API_KEY;

    console.log("Step 2: Running quick AI analysis...");
    if (geminiKey) {
      try {
        console.log("Attempting quick analysis with Gemini...");
        const geminiAnalyzer = new GeminiAnalyzer(geminiKey);
        analysis = await geminiAnalyzer.analyzeQuick(pages);
        console.log("✅ Gemini quick analysis successful");
      } catch (geminiError: any) {
        console.error("⚠️ Gemini failed:", geminiError.message);
        if (openaiKey) {
          console.log("Falling back to OpenAI...");
          const openaiAnalyzer = new OpenAIAnalyzer(openaiKey);
          analysis = await openaiAnalyzer.analyzeQuick(pages);
          console.log("✅ OpenAI fallback successful");
        } else {
          throw new Error("Gemini failed and no OpenAI key available");
        }
      }
    } else if (openaiKey) {
      console.log("No Gemini key found, using OpenAI...");
      const openaiAnalyzer = new OpenAIAnalyzer(openaiKey);
      analysis = await openaiAnalyzer.analyzeQuick(pages);
      console.log("✅ OpenAI quick analysis successful");
    } else {
      throw new Error("No AI API keys configured");
    }

    console.log("Step 3: Saving to database...");
    // 3. Save to database (brand_profiles table) with basic info only
    const { data: analysisData, error: dbError } = await supabase
      .from("brand_profiles")
      .insert({
        user_email: "test@example.com",
        website_url: website_url,
        company_name: analysis.company_name || "Unknown",
        tagline: analysis.tagline,
        core_services: analysis.core_services || [],
        industry: analysis.industry,
        status: "draft",
        raw_analysis_data: analysis as any
      })
      .select()
      .single();

    if (dbError) {
      console.error("❌ Database error:", dbError);
      return res.status(500).json({ error: "Failed to save analysis", details: dbError.message });
    }

    console.log("✅ Analysis complete! ID:", analysisData.id);
    return res.status(200).json({
      success: true,
      analysisId: analysisData.id,
      brandDNA: analysis
    });

  } catch (error: any) {
    console.error("❌ Analysis error:", error);
    console.error("Error stack:", error.stack);
    return res.status(500).json({ 
      error: error.message || "Analysis failed",
      details: error.toString()
    });
  }
}