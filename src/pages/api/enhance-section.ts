import type { NextApiRequest, NextApiResponse } from "next";

interface EnhanceRequest {
  profileId: string;
  section: "company" | "contact" | "services" | "audience";
  websiteUrl: string;
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { profileId, section, websiteUrl }: EnhanceRequest = req.body;

  if (!profileId || !section || !websiteUrl) {
    return res.status(400).json({ error: "Missing required fields" });
  }

  try {
    console.log(`=== Enhancing ${section} section for profile ${profileId}`);
    
    // Lazy load dependencies to avoid initialization errors
    const { WebsiteCrawler } = await import("@/lib/crawler");
    const { GeminiAnalyzer } = await import("@/lib/geminiAnalyzer");
    const { OpenAIAnalyzer } = await import("@/lib/openaiAnalyzer");
    const { supabase } = await import("@/integrations/supabase/client");
    
    // 1. Crawl website (10 pages for focused enhancement)
    console.log(`Step 1: Crawling website for ${section}...`);
    const crawler = new WebsiteCrawler(websiteUrl, 10);
    const crawlResult = await crawler.crawl();
    
    if (!crawlResult.pages || crawlResult.pages.length === 0) {
      console.error("❌ No pages extracted");
      return res.status(400).json({ error: "Could not extract content from website" });
    }
    
    console.log(`✅ Crawled ${crawlResult.pages.length} pages`);
    if (crawlResult.socialLinks) {
      console.log("🔗 Found social links via crawler:", crawlResult.socialLinks);
    }

    // 2. Map crawler output to Analyzer expected format
    // Crawler returns: { description, text, ... }
    // Analyzer expects: { metaDescription, content, ... }
    const pagesForAnalysis = crawlResult.pages.map(page => ({
      url: page.url,
      title: page.title,
      metaDescription: page.description,
      content: page.text
    }));

    // 3. Initialize AI Analyzer
    let analyzer: any;
    if (process.env.GEMINI_API_KEY) {
      analyzer = new GeminiAnalyzer(process.env.GEMINI_API_KEY);
      console.log("Using Gemini Analyzer");
      console.log("Available methods:", Object.getOwnPropertyNames(Object.getPrototypeOf(analyzer)));
    } else if (process.env.OPENAI_API_KEY) {
      analyzer = new OpenAIAnalyzer(process.env.OPENAI_API_KEY);
      console.log("Using OpenAI Analyzer");
    } else {
      throw new Error("No AI API keys configured");
    }

    // 4. Enhance specific section
    console.log(`Step 2: Enhancing ${section} info...`);
    let sectionData: any;
    
    try {
      if (section === "company") {
        console.log("→ Calling enhanceCompanyInfo...");
        sectionData = await analyzer.enhanceCompanyInfo(pagesForAnalysis);
      } else if (section === "contact") {
        console.log("→ Calling enhanceContactInfo...");
        sectionData = await analyzer.enhanceContactInfo(pagesForAnalysis);
        
        // Merge crawled social links if AI missed them
        if (crawlResult.socialLinks) {
          sectionData.social_links = {
            facebook: sectionData.social_links?.facebook || crawlResult.socialLinks.facebook || null,
            instagram: sectionData.social_links?.instagram || crawlResult.socialLinks.instagram || null,
            twitter: sectionData.social_links?.twitter || crawlResult.socialLinks.twitter || null,
            linkedin: sectionData.social_links?.linkedin || crawlResult.socialLinks.linkedin || null,
            tiktok: sectionData.social_links?.tiktok || crawlResult.socialLinks.tiktok || null,
            pinterest: sectionData.social_links?.pinterest || crawlResult.socialLinks.pinterest || null
          };
        }
      } else if (section === "services") {
        console.log("→ Calling enhanceServices...");
        sectionData = await analyzer.enhanceServices(pagesForAnalysis);
      } else if (section === "audience") {
        console.log("→ Calling enhanceAudience...");
        sectionData = await analyzer.enhanceAudience(pagesForAnalysis);
      } else {
        throw new Error(`Unknown section: ${section}`);
      }
      console.log(`✅ Enhancement complete for ${section}`);
    } catch (enhanceError: any) {
      console.error(`❌ Enhancement method failed for ${section}:`, enhanceError);
      throw new Error(`Enhancement failed: ${enhanceError.message}`);
    }

    // 5. Update Database
    console.log(`Step 3: Updating database for ${section}...`);
    const updateData: any = {};
    
    if (section === "company") {
      updateData.short_description = sectionData.short_description;
      updateData.long_description = sectionData.long_description;
      updateData.about_us_text = sectionData.about_us;
      updateData.process_description = sectionData.process_explanation;
      updateData.years_experience = sectionData.years_experience;
      updateData.projects_completed = sectionData.projects_completed;
      updateData.legal_business_name = sectionData.legal_name;
      updateData.business_type = sectionData.business_type;
      updateData.satisfaction_guarantee_text = sectionData.satisfaction_guarantee;
      updateData.awards_partnerships = sectionData.awards_partnerships;
    } else if (section === "contact") {
      updateData.business_email = sectionData.business_email;
      updateData.business_phone = sectionData.business_phone;
      updateData.hours_of_operation = sectionData.hours_operation;
      updateData.service_areas = sectionData.service_areas;
      updateData.social_profiles = sectionData.social_links;
      updateData.payment_methods = sectionData.payment_methods;
    } else if (section === "services") {
      updateData.core_services = sectionData.core_services;
      updateData.services_detailed = sectionData.services_detailed;
    } else if (section === "audience") {
      updateData.target_audience = sectionData.target_audience;
      updateData.tone_of_voice = sectionData.tone_of_voice;
      updateData.key_differentiators = sectionData.key_differentiators;
      updateData.audience_questions = sectionData.audience_questions;
    }

    // Add raw data for debugging/reference
    // We merge it with existing raw data to not lose other sections
    const { data: currentProfile } = await supabase
      .from("brand_profiles")
      .select("raw_analysis_data")
      .eq("id", profileId)
      .single();
      
    const currentRawData = (currentProfile?.raw_analysis_data as object) || {};
    updateData.raw_analysis_data = {
      ...currentRawData,
      [`enhanced_${section}`]: sectionData,
      last_updated: new Date().toISOString()
    };

    const { data: updatedProfile, error: dbError } = await supabase
      .from("brand_profiles")
      .update(updateData)
      .eq("id", profileId)
      .select()
      .single();

    if (dbError) {
      console.error("❌ Database error:", dbError);
      throw new Error(`Database update failed: ${dbError.message}`);
    }

    console.log(`✅ ${section} section enhanced successfully!`);
    return res.status(200).json({
      success: true,
      section,
      data: updatedProfile
    });

  } catch (error: any) {
    console.error(`❌ Enhancement error for ${section}:`, error);
    return res.status(500).json({ 
      error: error.message || "Enhancement failed",
      details: error.toString()
    });
  }
}