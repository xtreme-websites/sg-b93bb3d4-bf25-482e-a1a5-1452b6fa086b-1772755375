import type { NextApiRequest, NextApiResponse } from "next";

// Lazy imports to avoid module-level initialization issues
let WebsiteCrawler: any;
let GeminiAnalyzer: any;
let OpenAIAnalyzer: any;
let supabase: any;

async function loadDependencies() {
  if (!WebsiteCrawler) {
    const crawlerModule = await import("@/lib/crawler");
    WebsiteCrawler = crawlerModule.WebsiteCrawler;
  }
  if (!GeminiAnalyzer) {
    const geminiModule = await import("@/lib/geminiAnalyzer");
    GeminiAnalyzer = geminiModule.GeminiAnalyzer;
  }
  if (!OpenAIAnalyzer) {
    const openaiModule = await import("@/lib/openaiAnalyzer");
    OpenAIAnalyzer = openaiModule.OpenAIAnalyzer;
  }
  if (!supabase) {
    const supabaseModule = await import("@/integrations/supabase/client");
    supabase = supabaseModule.supabase;
  }
}

interface AnalysisRequest {
  website_url: string;
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  console.log("=== ANALYZE API CALLED ===");
  console.log("Method:", req.method);
  console.log("URL:", req.url);

  // Method check
  if (req.method !== "POST") {
    console.log("❌ Method not allowed:", req.method);
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    console.log("Step 0: Loading dependencies...");
    await loadDependencies();
    console.log("✓ Dependencies loaded");

    const { website_url }: AnalysisRequest = req.body;
    console.log("Request body:", { website_url });

    if (!website_url) {
      console.log("❌ Missing website_url");
      return res.status(400).json({ error: "Website URL is required" });
    }

    console.log("Step 1: Checking API keys...");
    const geminiKey = process.env.GEMINI_API_KEY;
    const openaiKey = process.env.OPENAI_API_KEY;
    console.log("API Keys:", { 
      gemini: !!geminiKey, 
      openai: !!openaiKey 
    });

    if (!geminiKey && !openaiKey) {
      console.log("❌ No AI API keys configured");
      return res.status(500).json({ 
        error: "No AI API keys configured. Please add GEMINI_API_KEY or OPENAI_API_KEY to your environment variables." 
      });
    }

    console.log("Step 2: Starting website crawl...");
    const crawler = new WebsiteCrawler(website_url, 3);
    const crawlResult = await crawler.crawl();
    const pages = crawlResult.pages;
    console.log(`✓ Crawled ${pages.length} pages`);

    if (crawlResult.socialLinks) {
      console.log("🔗 Extracted social links:", crawlResult.socialLinks);
    }

    if (pages.length === 0) {
      console.log("❌ No pages crawled");
      return res.status(400).json({ error: "Could not extract content from website" });
    }

    console.log("Step 3: Running AI analysis...");
    let analysis: any;
    
    try {
      if (geminiKey) {
        console.log("→ Using Gemini...");
        const geminiAnalyzer = new GeminiAnalyzer(geminiKey);
        analysis = await geminiAnalyzer.analyzeQuick(pages);
        console.log("✓ Gemini analysis complete");
      } else if (openaiKey) {
        console.log("→ Using OpenAI...");
        const openaiAnalyzer = new OpenAIAnalyzer(openaiKey);
        analysis = await openaiAnalyzer.analyzeQuick(pages);
        console.log("✓ OpenAI analysis complete");
      }
    } catch (aiError: any) {
      console.error("❌ AI analysis failed:", aiError.message);
      console.error("AI Error stack:", aiError.stack);
      return res.status(500).json({ 
        error: "AI analysis failed", 
        details: aiError.message 
      });
    }

    console.log("Step 4: Preparing database payload...");
    
    // Merge crawler social links with AI analysis (prioritize AI, fallback to crawler)
    const finalSocialLinks = crawlResult.socialLinks ? {
      facebook: analysis.social_links?.facebook || crawlResult.socialLinks.facebook || null,
      instagram: analysis.social_links?.instagram || crawlResult.socialLinks.instagram || null,
      twitter: analysis.social_links?.twitter || crawlResult.socialLinks.twitter || null,
      linkedin: analysis.social_links?.linkedin || crawlResult.socialLinks.linkedin || null,
      tiktok: analysis.social_links?.tiktok || crawlResult.socialLinks.tiktok || null,
      pinterest: analysis.social_links?.pinterest || crawlResult.socialLinks.pinterest || null
    } : (analysis.social_links || {});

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
      social_profiles: finalSocialLinks,
      payment_methods: Array.isArray(analysis.payment_methods) ? analysis.payment_methods : [],
      core_services: Array.isArray(analysis.core_services) ? analysis.core_services : [],
      industry: analysis.industry || null,
      status: "draft",
      raw_analysis_data: analysis
    };
    console.log("✓ Payload prepared");

    console.log("Step 5: Saving to database...");
    const { data: analysisData, error: dbError } = await supabase
      .from("brand_profiles")
      .insert(dbPayload)
      .select()
      .single();

    if (dbError) {
      console.error("❌ Database error:", dbError);
      return res.status(500).json({ 
        error: "Failed to save analysis", 
        details: dbError.message,
        code: dbError.code
      });
    }

    console.log("✅ SUCCESS! Analysis ID:", analysisData.id);
    
    return res.status(200).json({
      success: true,
      analysisId: analysisData.id,
      brandDNA: analysis
    });

  } catch (error: any) {
    console.error("❌ UNEXPECTED ERROR:", error);
    console.error("Error stack:", error.stack);
    return res.status(500).json({ 
      error: "Unexpected error during analysis",
      details: error.message,
      stack: error.stack
    });
  }
}