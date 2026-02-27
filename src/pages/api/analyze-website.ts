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
    
    // Ensure arrays are arrays
    const ensureArray = (arr: any) => Array.isArray(arr) ? arr : [];
    const ensureString = (str: any) => typeof str === 'string' ? str : "";
    const ensureNumber = (num: any) => typeof num === 'number' ? num : null;

    const dbPayload = {
        user_email: "test@example.com", // This should eventually come from auth session
        website_url: website_url,
        company_name: ensureString(analysis.company_name) || "Unknown",
        tagline: ensureString(analysis.tagline),
        short_description: ensureString(analysis.short_description),
        long_description: ensureString(analysis.long_description),
        about_us_text: ensureString(analysis.about_us), // Map analysis.about_us -> about_us_text
        process_description: ensureString(analysis.process_explanation), // Map analysis.process_explanation -> process_description
        years_experience: ensureNumber(analysis.years_experience),
        projects_completed: ensureNumber(analysis.projects_completed),
        legal_business_name: ensureString(analysis.legal_name), // Map analysis.legal_name -> legal_business_name
        business_type: ensureString(analysis.business_type),
        satisfaction_guarantee_text: ensureString(analysis.satisfaction_guarantee), // Map -> satisfaction_guarantee_text
        awards_partnerships: ensureArray(analysis.awards_partnerships),
        business_email: ensureString(analysis.business_email),
        business_phone: ensureString(analysis.business_phone),
        business_category: ensureString(analysis.business_category),
        business_secondary_categories: ensureArray(analysis.secondary_categories), // Map -> business_secondary_categories
        hours_of_operation: ensureString(analysis.hours_operation), // Map -> hours_of_operation
        service_areas: ensureArray(analysis.service_areas),
        services_detailed: [],
        social_profiles: analysis.social_links || {}, // Map -> social_profiles (JSONB)
        payment_methods: ensureArray(analysis.payment_methods),
        core_services: ensureArray(analysis.core_services),
        industry: ensureString(analysis.industry),
        status: "draft",
        raw_analysis_data: analysis as any
    };

    console.log("Mapped payload for DB:", JSON.stringify(dbPayload, null, 2));

    // 3. Save to database (brand_profiles table) with Company + Contact Info
    const { data: analysisData, error: dbError } = await supabase
      .from("brand_profiles")
      .insert(dbPayload)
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