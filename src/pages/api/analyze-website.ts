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
    let pages;
    try {
      const crawler = new WebsiteCrawler(website_url, 3);
      const crawlResult = await crawler.crawl();
      pages = crawlResult.pages;
      console.log(`✅ Crawled ${pages.length} pages`);
      console.log("Page titles:", pages.map(p => p.title));
    } catch (crawlError: any) {
      console.error("❌ Crawl failed:", crawlError.message);
      console.error("Crawl error stack:", crawlError.stack);
      return res.status(400).json({ 
        error: "Failed to crawl website", 
        details: crawlError.message 
      });
    }

    if (pages.length === 0) {
      console.error("❌ No pages extracted");
      return res.status(400).json({ error: "Could not extract content from website" });
    }

    // Try Gemini first, fallback to OpenAI if it fails
    let analysis;
    const geminiKey = process.env.GEMINI_API_KEY;
    const openaiKey = process.env.OPENAI_API_KEY;

    console.log("Step 2: Running quick AI analysis...");
    console.log("API Keys available:", { gemini: !!geminiKey, openai: !!openaiKey });
    
    if (geminiKey) {
      try {
        console.log("Attempting quick analysis with Gemini...");
        const geminiAnalyzer = new GeminiAnalyzer(geminiKey);
        analysis = await geminiAnalyzer.analyzeQuick(pages);
        console.log("✅ Gemini quick analysis successful");
        console.log("Analysis result keys:", Object.keys(analysis));
      } catch (geminiError: any) {
        console.error("⚠️ Gemini failed:", geminiError.message);
        console.error("Gemini error stack:", geminiError.stack);
        if (openaiKey) {
          console.log("Falling back to OpenAI...");
          try {
            const openaiAnalyzer = new OpenAIAnalyzer(openaiKey);
            analysis = await openaiAnalyzer.analyzeQuick(pages);
            console.log("✅ OpenAI fallback successful");
            console.log("Analysis result keys:", Object.keys(analysis));
          } catch (openaiError: any) {
            console.error("❌ OpenAI also failed:", openaiError.message);
            console.error("OpenAI error stack:", openaiError.stack);
            return res.status(500).json({ 
              error: "Both AI services failed", 
              details: `Gemini: ${geminiError.message}, OpenAI: ${openaiError.message}` 
            });
          }
        } else {
          return res.status(500).json({ 
            error: "Gemini failed and no OpenAI key available",
            details: geminiError.message
          });
        }
      }
    } else if (openaiKey) {
      console.log("No Gemini key found, using OpenAI...");
      try {
        const openaiAnalyzer = new OpenAIAnalyzer(openaiKey);
        analysis = await openaiAnalyzer.analyzeQuick(pages);
        console.log("✅ OpenAI quick analysis successful");
        console.log("Analysis result keys:", Object.keys(analysis));
      } catch (openaiError: any) {
        console.error("❌ OpenAI failed:", openaiError.message);
        console.error("OpenAI error stack:", openaiError.stack);
        return res.status(500).json({ 
          error: "OpenAI analysis failed",
          details: openaiError.message
        });
      }
    } else {
      console.error("❌ No AI API keys configured");
      return res.status(500).json({ error: "No AI API keys configured" });
    }

    console.log("Step 3: Saving to database...");
    console.log("Analysis data to save:", JSON.stringify(analysis, null, 2));
    // 3. Save to database (brand_profiles table) with Company + Contact Info
    const { data: analysisData, error: dbError } = await supabase
      .from("brand_profiles")
      .insert({
        user_email: "test@example.com",
        website_url: website_url,
        company_name: analysis.company_name || "Unknown",
        tagline: analysis.tagline,
        short_description: analysis.short_description,
        long_description: analysis.long_description,
        about_us_text: analysis.about_us,
        process_description: analysis.process_explanation,
        years_experience: analysis.years_experience,
        projects_completed: analysis.projects_completed,
        legal_business_name: analysis.legal_name,
        business_type: analysis.business_type,
        satisfaction_guarantee_text: analysis.satisfaction_guarantee,
        awards_partnerships: analysis.awards_partnerships || [],
        business_email: analysis.business_email,
        business_phone: analysis.business_phone,
        business_category: analysis.business_category,
        business_secondary_categories: analysis.secondary_categories || [],
        hours_of_operation: analysis.hours_operation,
        service_areas: analysis.service_areas || [],
        social_profiles: analysis.social_links,
        payment_methods: analysis.payment_methods || [],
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