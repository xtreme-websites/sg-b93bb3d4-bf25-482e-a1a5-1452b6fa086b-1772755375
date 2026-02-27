import type { NextApiRequest, NextApiResponse } from "next";
import { WebsiteCrawler } from "@/lib/crawler";
import { GeminiAnalyzer } from "@/lib/geminiAnalyzer";
import { OpenAIAnalyzer } from "@/lib/openaiAnalyzer";
import { supabase } from "@/integrations/supabase/client";

interface EnhanceRequest {
  profile_id: string;
  section: "company" | "contact" | "services" | "audience";
  website_url: string;
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { profile_id, section, website_url }: EnhanceRequest = req.body;

  if (!profile_id || !section || !website_url) {
    return res.status(400).json({ error: "Missing required fields" });
  }

  try {
    console.log(`=== Enhancing ${section} section for profile ${profile_id}`);
    
    // 1. Deep crawl for this section (25 pages)
    console.log(`Step 1: Deep crawling website (25 pages for ${section})...`);
    const crawler = new WebsiteCrawler(website_url, 25);
    const crawlResult = await crawler.crawl();
    const pages = crawlResult.pages;
    console.log(`✅ Crawled ${pages.length} pages`);

    if (pages.length === 0) {
      console.error("❌ No pages extracted");
      return res.status(400).json({ error: "Could not extract content from website" });
    }

    // 2. Run focused AI analysis for this section only
    let sectionData;
    const geminiKey = process.env.GEMINI_API_KEY;
    const openaiKey = process.env.OPENAI_API_KEY;

    console.log(`Step 2: Running focused AI analysis for ${section}...`);
    
    // Section-specific prompts
    const sectionPrompts = {
      company: `Extract ONLY company information: business descriptions (short, long, about us), process explanation, years of experience, projects completed, legal name, business type, satisfaction guarantee, awards/partnerships.`,
      contact: `Extract ONLY contact information: business email, phone, hours of operation, service areas, social media links, payment methods accepted.`,
      services: `Extract ONLY services information: detailed breakdown of each service including target demographic, client problems, solutions, key points, process steps, and FAQs for each service.`,
      audience: `Extract ONLY audience information: target audience description, tone of voice, key differentiators, and common questions from potential customers with detailed answers.`
    };

    const focusedPrompt = `${sectionPrompts[section]}

Analyze the following website pages and extract the relevant information in JSON format.

Pages:
${pages.map(p => `URL: ${p.url}\nTitle: ${p.title}\nContent: ${p.content.substring(0, 2000)}`).join("\n\n")}

Return ONLY a valid JSON object with the fields relevant to the ${section} section.`;

    if (geminiKey) {
      try {
        console.log("Attempting focused analysis with Gemini...");
        const geminiAnalyzer = new GeminiAnalyzer(geminiKey);
        sectionData = await geminiAnalyzer.analyzeBrand(pages);
        console.log("✅ Gemini analysis successful");
      } catch (geminiError: any) {
        console.error("⚠️ Gemini failed:", geminiError.message);
        if (openaiKey) {
          console.log("Falling back to OpenAI...");
          const openaiAnalyzer = new OpenAIAnalyzer(openaiKey);
          sectionData = await openaiAnalyzer.analyzeBrand(pages);
          console.log("✅ OpenAI fallback successful");
        } else {
          throw new Error("Gemini failed and no OpenAI key available");
        }
      }
    } else if (openaiKey) {
      console.log("No Gemini key found, using OpenAI...");
      const openaiAnalyzer = new OpenAIAnalyzer(openaiKey);
      sectionData = await openaiAnalyzer.analyzeBrand(pages);
      console.log("✅ OpenAI analysis successful");
    } else {
      throw new Error("No AI API keys configured");
    }

    // 3. Update only the relevant section fields in the database
    console.log(`Step 3: Updating ${section} section in database...`);
    
    const updateData: any = {};
    
    if (section === "company") {
      updateData.short_description = sectionData.short_description;
      updateData.long_description = sectionData.long_description;
      updateData.about_us = sectionData.about_us;
      updateData.process_explanation = sectionData.process_explanation;
      updateData.years_experience = sectionData.years_experience;
      updateData.projects_completed = sectionData.projects_completed;
      updateData.legal_name = sectionData.legal_name;
      updateData.business_type = sectionData.business_type;
      updateData.satisfaction_guarantee = sectionData.satisfaction_guarantee;
      updateData.awards_partnerships = sectionData.awards_partnerships;
    } else if (section === "contact") {
      updateData.business_email = sectionData.business_email;
      updateData.business_phone = sectionData.business_phone;
      updateData.hours_operation = sectionData.hours_operation;
      updateData.service_areas = sectionData.service_areas;
      updateData.social_links = sectionData.social_links;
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

    const { data: updatedProfile, error: dbError } = await supabase
      .from("brand_profiles")
      .update(updateData)
      .eq("id", profile_id)
      .select()
      .single();

    if (dbError) {
      console.error("❌ Database error:", dbError);
      return res.status(500).json({ error: "Failed to update profile", details: dbError.message });
    }

    console.log(`✅ ${section} section enhanced successfully!`);
    return res.status(200).json({
      success: true,
      section,
      data: updatedProfile
    });

  } catch (error: any) {
    console.error(`❌ Enhancement error for ${section}:`, error);
    console.error("Error stack:", error.stack);
    return res.status(500).json({ 
      error: error.message || "Enhancement failed",
      details: error.toString()
    });
  }
}