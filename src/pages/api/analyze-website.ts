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
    console.log("Step 1: Crawling website (5 pages for quick analysis)...");
    const crawler = new WebsiteCrawler(website_url, 5);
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

    console.log("Step 2: Running AI analysis...");
    if (geminiKey) {
      try {
        console.log("Attempting analysis with Gemini (gemini-3.1-pro-preview)...");
        const geminiAnalyzer = new GeminiAnalyzer(geminiKey);
        analysis = await geminiAnalyzer.analyzeBrand(pages);
        console.log("✅ Gemini analysis successful");
      } catch (geminiError: any) {
        console.error("⚠️ Gemini failed:", geminiError.message);
        if (openaiKey) {
          console.log("Falling back to OpenAI...");
          const openaiAnalyzer = new OpenAIAnalyzer(openaiKey);
          analysis = await openaiAnalyzer.analyzeBrand(pages);
          console.log("✅ OpenAI fallback successful");
        } else {
          throw new Error("Gemini failed and no OpenAI key available");
        }
      }
    } else if (openaiKey) {
      console.log("No Gemini key found, using OpenAI...");
      const openaiAnalyzer = new OpenAIAnalyzer(openaiKey);
      analysis = await openaiAnalyzer.analyzeBrand(pages);
      console.log("✅ OpenAI analysis successful");
    } else {
      throw new Error("No AI API keys configured");
    }

    console.log("Step 3: Saving to database...");
    // 3. Save to database (brand_profiles table)
    const { data: analysisData, error: dbError } = await supabase
      .from("brand_profiles")
      .insert({
        user_email: "test@example.com",
        website_url: website_url,
        company_name: analysis.company_name,
        tagline: analysis.tagline,
        core_services: analysis.core_services,
        target_audience: analysis.target_audience,
        tone_of_voice: analysis.tone_of_voice,
        key_differentiators: analysis.key_differentiators,
        brand_colors: analysis.color_palette,
        industry: analysis.industry,
        
        // Company Info
        short_description: analysis.short_description,
        long_description: analysis.long_description,
        about_us: analysis.about_us,
        process_explanation: analysis.process_explanation,
        years_experience: analysis.years_experience,
        projects_completed: analysis.projects_completed,
        legal_name: analysis.legal_name,
        business_type: analysis.business_type,
        satisfaction_guarantee: analysis.satisfaction_guarantee,
        awards_partnerships: analysis.awards_partnerships,
        
        // Contact Info
        business_email: analysis.business_email,
        business_phone: analysis.business_phone,
        business_category: analysis.business_category,
        secondary_categories: analysis.secondary_categories,
        hours_operation: analysis.hours_operation,
        service_areas: analysis.service_areas,
        social_links: analysis.social_links,
        payment_methods: analysis.payment_methods,
        
        // Services & Audience
        services_detailed: analysis.services_detailed,
        audience_questions: analysis.audience_questions,
        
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