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
  // Immediate response check
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { website_url }: AnalysisRequest = req.body;

    if (!website_url) {
      return res.status(400).json({ error: "Website URL is required" });
    }

    console.log("=== Starting analysis for:", website_url);
    
    // Check API keys
    const geminiKey = process.env.GEMINI_API_KEY;
    const openaiKey = process.env.OPENAI_API_KEY;

    if (!geminiKey && !openaiKey) {
      return res.status(500).json({ 
        error: "No AI API keys configured. Please add GEMINI_API_KEY or OPENAI_API_KEY to your environment variables." 
      });
    }

    console.log("API Keys:", { gemini: !!geminiKey, openai: !!openaiKey });

    // Step 1: Crawl website
    console.log("Step 1: Crawling...");
    const crawler = new WebsiteCrawler(website_url, 3);
    const crawlResult = await crawler.crawl();
    const pages = crawlResult.pages;
    
    console.log(`Crawled ${pages.length} pages`);

    if (pages.length === 0) {
      return res.status(400).json({ error: "Could not extract content from website" });
    }

    // Step 2: AI Analysis
    console.log("Step 2: AI Analysis...");
    let analysis: any;
    
    try {
      if (geminiKey) {
        console.log("Using Gemini...");
        const geminiAnalyzer = new GeminiAnalyzer(geminiKey);
        analysis = await geminiAnalyzer.analyzeQuick(pages);
      } else if (openaiKey) {
        console.log("Using OpenAI...");
        const openaiAnalyzer = new OpenAIAnalyzer(openaiKey);
        analysis = await openaiAnalyzer.analyzeQuick(pages);
      }
    } catch (aiError: any) {
      console.error("AI Error:", aiError.message);
      return res.status(500).json({ 
        error: "AI analysis failed", 
        details: aiError.message 
      });
    }

    console.log("Analysis complete:", Object.keys(analysis || {}));

    // Step 3: Prepare database payload
    console.log("Step 3: Preparing database payload...");
    
    const dbPayload: any = {
      user_email: "test@example.com",
      website_url: website_url,
      company_name: analysis.company_name || "Unknown",
      tagline: analysis.tagline || null,
      short_description: analysis.short_description || null,
      long_description: analysis.long_description || null,
      about_us_text: analysis.about_us || null,
      process_description: analysis.process_explanation || null,
      years_experience: typeof analysis.years_experience === 'number' ? analysis.years_experience : null,
      projects_completed: typeof analysis.projects_completed === 'number' ? analysis.projects_completed : null,
      legal_business_name: analysis.legal_name || null,
      business_type: analysis.business_type || null,
      satisfaction_guarantee_text: analysis.satisfaction_guarantee || null,
      awards_partnerships: Array.isArray(analysis.awards_partnerships) ? analysis.awards_partnerships : [],
      business_email: analysis.business_email || null,
      business_phone: analysis.business_phone || null,
      business_category: analysis.business_category || null,
      business_secondary_categories: Array.isArray(analysis.secondary_categories) ? analysis.secondary_categories : [],
      hours_of_operation: analysis.hours_operation || null,
      service_areas: Array.isArray(analysis.service_areas) ? analysis.service_areas : [],
      services_detailed: Array.isArray(analysis.services_detailed) ? analysis.services_detailed : [],
      social_profiles: analysis.social_links || {},
      payment_methods: Array.isArray(analysis.payment_methods) ? analysis.payment_methods : [],
      core_services: Array.isArray(analysis.core_services) ? analysis.core_services : [],
      industry: analysis.industry || null,
      status: "draft",
      raw_analysis_data: analysis
    };

    console.log("Payload keys:", Object.keys(dbPayload));

    // Step 4: Save to database
    console.log("Step 4: Saving to database...");
    const { data: analysisData, error: dbError } = await supabase
      .from("brand_profiles")
      .insert(dbPayload)
      .select()
      .single();

    if (dbError) {
      console.error("Database error:", dbError);
      return res.status(500).json({ 
        error: "Failed to save analysis", 
        details: dbError.message,
        code: dbError.code
      });
    }

    console.log("✅ Success! ID:", analysisData.id);
    
    return res.status(200).json({
      success: true,
      analysisId: analysisData.id,
      brandDNA: analysis
    });

  } catch (error: any) {
    console.error("UNEXPECTED ERROR:", error);
    return res.status(500).json({ 
      error: "Unexpected error during analysis",
      details: error.message
    });
  }
}