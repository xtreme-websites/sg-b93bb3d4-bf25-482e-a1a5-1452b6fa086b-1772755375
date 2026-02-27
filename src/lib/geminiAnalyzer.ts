import { GoogleGenerativeAI } from "@google/generative-ai";

interface PageContent {
  url: string;
  title: string;
  metaDescription: string;
  headings: string[];
  content: string;
}

interface Service {
  name: string;
  target_demographic?: string;
  client_problems?: string;
  solution?: string;
  key_point?: string;
  process?: string;
  faqs?: Array<{ question: string; answer: string }>;
}

interface BrandDNA {
  company_name: string;
  tagline?: string;
  core_services: string[];
  target_audience: string;
  tone_of_voice: string;
  key_differentiators: string[];
  color_palette?: string[];
  industry?: string;
  
  // Company Info
  short_description?: string;
  long_description?: string;
  about_us?: string;
  process_explanation?: string;
  years_experience?: number;
  projects_completed?: number;
  legal_name?: string;
  business_type?: string;
  satisfaction_guarantee?: string;
  awards_partnerships?: string[];
  
  // Contact Info
  business_email?: string;
  business_phone?: string;
  website_url?: string;
  business_category?: string;
  secondary_categories?: string[];
  hours_operation?: string;
  service_areas?: string[];
  social_links?: {
    facebook?: string;
    instagram?: string;
    twitter?: string;
    tiktok?: string;
    linkedin?: string;
    pinterest?: string;
  };
  payment_methods?: string[];
  
  // Services (detailed breakdown)
  services_detailed?: Service[];
  
  // Audience Info
  audience_questions?: Array<{ question: string; answer: string }>;
}

export class GeminiAnalyzer {
  private genAI: GoogleGenerativeAI;
  private model;

  constructor(apiKey: string) {
    this.genAI = new GoogleGenerativeAI(apiKey);
    this.model = this.genAI.getGenerativeModel({ model: "gemini-3.1-pro-preview" });
  }

  private buildPrompt(pages: PageContent[]): string {
    const pagesText = pages.map((page, idx) => `
=== PAGE ${idx + 1}: ${page.url} ===
TITLE: ${page.title}
META: ${page.metaDescription}
HEADINGS: ${page.headings.join(" | ")}
CONTENT: ${page.content.slice(0, 1000)}
`).join("\n");

    return `You are an expert brand strategist analyzing a company's website. Based on ${pages.length} pages of content below, extract their complete Brand DNA with maximum detail.

${pagesText}

Return a comprehensive JSON object with this EXACT structure (no markdown, just raw JSON):
{
  "company_name": "Official company name",
  "tagline": "Main tagline or value proposition",
  "legal_name": "Legal business name if different",
  "business_type": "LLC, Corporation, Sole Proprietorship, etc.",
  "industry": "Primary industry",
  "business_category": "Main business category (e.g., lawyer, plumber, consultant)",
  "secondary_categories": ["category1", "category2", "category3"],
  
  "short_description": "1-2 sentence elevator pitch",
  "long_description": "2-3 paragraph detailed description",
  "about_us": "Complete about us story",
  "process_explanation": "How they work with clients step-by-step",
  "satisfaction_guarantee": "Their guarantee or promise statement",
  
  "years_experience": 10,
  "projects_completed": 500,
  "awards_partnerships": ["Award 1", "Partnership 2"],
  
  "business_email": "contact@company.com",
  "business_phone": "(555) 123-4567",
  "website_url": "${pages[0]?.url || ''}",
  "hours_operation": "Mon-Fri: 9am-5pm, Sat-Sun: Closed",
  "service_areas": ["City 1", "City 2", "Region"],
  "payment_methods": ["Cash", "Credit Cards", "PayPal"],
  
  "social_links": {
    "facebook": "https://facebook.com/...",
    "instagram": "https://instagram.com/...",
    "twitter": "https://twitter.com/...",
    "linkedin": "https://linkedin.com/...",
    "pinterest": null,
    "tiktok": null
  },
  
  "core_services": ["Service 1", "Service 2", "Service 3"],
  "services_detailed": [
    {
      "name": "Service Name",
      "target_demographic": "Who this service is for",
      "client_problems": "Problems clients face before using this service",
      "solution": "How this service solves those problems",
      "key_point": "Most important thing to know",
      "process": "Step-by-step process",
      "faqs": [
        {"question": "Common question 1?", "answer": "Answer 1"},
        {"question": "Common question 2?", "answer": "Answer 2"}
      ]
    }
  ],
  
  "target_audience": "Detailed description of ideal customer",
  "tone_of_voice": "professional/casual/technical/friendly",
  "key_differentiators": ["Unique point 1", "Unique point 2"],
  "color_palette": ["#hexcode1", "#hexcode2"],
  
  "audience_questions": [
    {"question": "What makes you different?", "answer": "Our unique approach..."},
    {"question": "How long does it take?", "answer": "Typical timeline..."}
  ]
}

INSTRUCTIONS:
- Be thorough and extract as much detail as possible from the ${pages.length} pages
- If information isn't explicitly stated, make educated inferences based on context
- For services_detailed, create an entry for EACH service mentioned
- Extract actual contact info, hours, and social links if found
- Infer years of experience and project count from "since YYYY" or testimonial counts
- If a field truly has no data, use null or empty array, don't fabricate
- Ensure all JSON is valid (proper escaping, no trailing commas)`;
  }

  async analyzeBrand(pages: PageContent[]): Promise<BrandDNA> {
    if (pages.length === 0) {
      throw new Error("No pages to analyze");
    }

    const prompt = this.buildPrompt(pages);
    const result = await this.model.generateContent(prompt);
    const responseText = result.response.text();

    try {
      const cleanedText = responseText
        .replace(/```json\n?/g, "")
        .replace(/```\n?/g, "")
        .trim();

      const brandDNA: BrandDNA = JSON.parse(cleanedText);

      if (!brandDNA.company_name || !brandDNA.core_services || !brandDNA.target_audience) {
        throw new Error("Missing required fields in Gemini response");
      }

      return brandDNA;
    } catch (error) {
      console.error("Failed to parse Gemini response:", responseText);
      throw new Error("Failed to extract structured brand data from analysis");
    }
  }

  // Quick analysis for initial dashboard load (Company + Contact Info)
  async analyzeQuick(pages: PageContent[]): Promise<Partial<BrandDNA>> {
    try {
      // Safely handle pages array
      if (!Array.isArray(pages) || pages.length === 0) {
        throw new Error("No pages provided for analysis");
      }

      // Combine page content with safety checks
      const combinedContent = pages
        .map((p) => {
          // Handle potential variation in property names (text vs content)
          const pAny = p as any;
          const text = p.content || pAny.text || "";
          const title = p.title || "";
          const desc = p.metaDescription || pAny.description || "";
          
          // Only slice if content exists
          return `
Page: ${title}
Description: ${desc}
Content: ${text ? text.slice(0, 5000) : "No content available"}
          `.trim();
        })
        .join("\n\n");

      const quickPrompt = `Extract brand information focusing on Company Info and Contact Info from this website. Return ONLY valid JSON (no markdown):

${combinedContent}

{
  "company_name": "Official company name",
  "tagline": "Main tagline or value proposition",
  "legal_name": "Legal business name if different",
  "business_type": "LLC, Corporation, etc.",
  "industry": "Primary industry",
  "business_category": "Main business category",
  "secondary_categories": ["category1", "category2"],
  "short_description": "1-2 sentence elevator pitch",
  "long_description": "2-3 paragraph description",
  "about_us": "About us section",
  "process_explanation": "How they work",
  "years_experience": 10,
  "projects_completed": 100,
  "satisfaction_guarantee": "Their guarantee",
  "awards_partnerships": ["Award 1", "Partnership 2"],
  "core_services": ["Service 1", "Service 2", "Service 3"],
  "business_email": "contact email",
  "business_phone": "phone number",
  "website_url": "${pages[0]?.url || ''}",
  "hours_operation": "business hours if found",
  "service_areas": ["City 1", "City 2"],
  "payment_methods": ["Cash", "Credit Card"],
  "social_links": {
    "facebook": "url or null",
    "instagram": "url or null",
    "twitter": "url or null",
    "linkedin": "url or null",
    "tiktok": null,
    "pinterest": null
  }
}`;

      const result = await this.model.generateContent(quickPrompt);
      const responseText = result.response.text();

      console.log("Gemini raw response:", responseText.substring(0, 500));

      // Clean up response - remove markdown code blocks
      const cleanedText = responseText
        .replace(/```json\n?/g, "")
        .replace(/```\n?/g, "")
        .trim();

      const parsed = JSON.parse(cleanedText);
      
      // Ensure required fields exist with fallbacks
      const result_data: Partial<BrandDNA> = {
        company_name: parsed.company_name || "Unknown Company",
        website_url: pages[0]?.url || "",
        industry: parsed.industry || "Unknown",
        core_services: Array.isArray(parsed.core_services) ? parsed.core_services : [],
        ...parsed
      };

      console.log("Gemini parsed result:", result_data);
      return result_data;

    } catch (error: any) {
      console.error("Failed to parse quick Gemini response:", error.message);
      
      // Return minimal valid data if parsing fails
      return {
        company_name: pages[0]?.title || "Unknown Company",
        website_url: pages[0]?.url || "",
        short_description: pages[0]?.metaDescription || "",
        core_services: [],
        industry: "Unknown"
      };
    }
  }

  // Enhancement methods
  async analyzeServices(pages: PageContent[]): Promise<Service[]> {
    try {
      // Safely handle pages array
      if (!Array.isArray(pages) || pages.length === 0) {
        throw new Error("No pages provided for analysis");
      }

      // Combine page content with safety checks
      const combinedContent = pages
        .map((p) => {
          // Handle potential variation in property names (text vs content)
          const pAny = p as any;
          const text = p.content || pAny.text || "";
          const title = p.title || "";
          const desc = p.metaDescription || pAny.description || "";
          
          // Only slice if content exists
          return `
Page: ${title}
Description: ${desc}
Content: ${text ? text.slice(0, 5000) : "No content available"}
          `.trim();
        })
        .join("\n\n");

      const prompt = `Extract detailed service information from this website. Return ONLY valid JSON (no markdown):

${combinedContent}

{
  "services_detailed": [
    {
      "name": "Service Name",
      "target_demographic": "Who this service is for",
      "client_problems": "Problems clients face before using this service",
      "solution": "How this service solves those problems",
      "key_point": "Most important thing to know",
      "process": "Step-by-step process",
      "faqs": [
        {"question": "Common question 1?", "answer": "Answer 1"},
        {"question": "Common question 2?", "answer": "Answer 2"}
      ]
    }
  ]
}`;

      const result = await this.model.generateContent(prompt);
      const responseText = result.response.text();

      console.log("Gemini raw response:", responseText.substring(0, 500));

      // Clean up response - remove markdown code blocks
      const cleanedText = responseText
        .replace(/```json\n?/g, "")
        .replace(/```\n?/g, "")
        .trim();

      const parsed = JSON.parse(cleanedText);
      
      // Ensure required fields exist with fallbacks
      const services: Service[] = Array.isArray(parsed.services_detailed) ? parsed.services_detailed : [];
      return services;

    } catch (error: any) {
      console.error("Failed to parse services Gemini response:", error.message);
      
      // Return minimal valid data if parsing fails
      return [];
    }
  }

  async analyzeAudience(pages: PageContent[]): Promise<Array<{ question: string; answer: string }>> {
    try {
      // Safely handle pages array
      if (!Array.isArray(pages) || pages.length === 0) {
        throw new Error("No pages provided for analysis");
      }

      // Combine page content with safety checks
      const combinedContent = pages
        .map((p) => {
          // Handle potential variation in property names (text vs content)
          const pAny = p as any;
          const text = p.content || pAny.text || "";
          const title = p.title || "";
          const desc = p.metaDescription || pAny.description || "";
          
          // Only slice if content exists
          return `
Page: ${title}
Description: ${desc}
Content: ${text ? text.slice(0, 5000) : "No content available"}
          `.trim();
        })
        .join("\n\n");

      const prompt = `Extract audience questions and answers from this website. Return ONLY valid JSON (no markdown):

${combinedContent}

{
  "audience_questions": [
    {"question": "What makes you different?", "answer": "Our unique approach..."},
    {"question": "How long does it take?", "answer": "Typical timeline..."}
  ]
}`;

      const result = await this.model.generateContent(prompt);
      const responseText = result.response.text();

      console.log("Gemini raw response:", responseText.substring(0, 500));

      // Clean up response - remove markdown code blocks
      const cleanedText = responseText
        .replace(/```json\n?/g, "")
        .replace(/```\n?/g, "")
        .trim();

      const parsed = JSON.parse(cleanedText);
      
      // Ensure required fields exist with fallbacks
      const questions: Array<{ question: string; answer: string }> = Array.isArray(parsed.audience_questions) ? parsed.audience_questions : [];
      return questions;

    } catch (error: any) {
      console.error("Failed to parse audience Gemini response:", error.message);
      
      // Return minimal valid data if parsing fails
      return [];
    }
  }

  async analyzeContactInfo(pages: PageContent[]): Promise<Partial<BrandDNA>> {
    try {
      // Safely handle pages array
      if (!Array.isArray(pages) || pages.length === 0) {
        throw new Error("No pages provided for analysis");
      }

      // Combine page content with safety checks
      const combinedContent = pages
        .map((p) => {
          // Handle potential variation in property names (text vs content)
          const pAny = p as any;
          const text = p.content || pAny.text || "";
          const title = p.title || "";
          const desc = p.metaDescription || pAny.description || "";
          
          // Only slice if content exists
          return `
Page: ${title}
Description: ${desc}
Content: ${text ? text.slice(0, 5000) : "No content available"}
          `.trim();
        })
        .join("\n\n");

      const prompt = `Extract contact information from this website. Return ONLY valid JSON (no markdown):

${combinedContent}

{
  "business_email": "contact email",
  "business_phone": "phone number",
  "website_url": "${pages[0]?.url || ''}",
  "hours_operation": "business hours if found",
  "service_areas": ["City 1", "City 2"],
  "payment_methods": ["Cash", "Credit Card"],
  "social_links": {
    "facebook": "url or null",
    "instagram": "url or null",
    "twitter": "url or null",
    "linkedin": "url or null",
    "tiktok": null,
    "pinterest": null
  }
}`;

      const result = await this.model.generateContent(prompt);
      const responseText = result.response.text();

      console.log("Gemini raw response:", responseText.substring(0, 500));

      // Clean up response - remove markdown code blocks
      const cleanedText = responseText
        .replace(/```json\n?/g, "")
        .replace(/```\n?/g, "")
        .trim();

      const parsed = JSON.parse(cleanedText);
      
      // Ensure required fields exist with fallbacks
      const result_data: Partial<BrandDNA> = {
        company_name: pages[0]?.title || "Unknown Company",
        website_url: pages[0]?.url || "",
        industry: "Unknown",
        core_services: [],
        ...parsed
      };

      console.log("Gemini parsed result:", result_data);
      return result_data;

    } catch (error: any) {
      console.error("Failed to parse contact info Gemini response:", error.message);
      
      // Return minimal valid data if parsing fails
      return {
        company_name: pages[0]?.title || "Unknown Company",
        website_url: pages[0]?.url || "",
        short_description: pages[0]?.metaDescription || "",
        core_services: [],
        industry: "Unknown"
      };
    }
  }

  async analyzeCompanyInfo(pages: PageContent[]): Promise<Partial<BrandDNA>> {
    try {
      // Safely handle pages array
      if (!Array.isArray(pages) || pages.length === 0) {
        throw new Error("No pages provided for analysis");
      }

      // Combine page content with safety checks
      const combinedContent = pages
        .map((p) => {
          // Handle potential variation in property names (text vs content)
          const pAny = p as any;
          const text = p.content || pAny.text || "";
          const title = p.title || "";
          const desc = p.metaDescription || pAny.description || "";
          
          // Only slice if content exists
          return `
Page: ${title}
Description: ${desc}
Content: ${text ? text.slice(0, 5000) : "No content available"}
          `.trim();
        })
        .join("\n\n");

      const prompt = `Extract company information from this website. Return ONLY valid JSON (no markdown):

${combinedContent}

{
  "company_name": "Official company name",
  "tagline": "Main tagline or value proposition",
  "legal_name": "Legal business name if different",
  "business_type": "LLC, Corporation, etc.",
  "industry": "Primary industry",
  "business_category": "Main business category",
  "secondary_categories": ["category1", "category2"],
  "short_description": "1-2 sentence elevator pitch",
  "long_description": "2-3 paragraph description",
  "about_us": "About us section",
  "process_explanation": "How they work",
  "years_experience": 10,
  "projects_completed": 100,
  "satisfaction_guarantee": "Their guarantee",
  "awards_partnerships": ["Award 1", "Partnership 2"],
  "core_services": ["Service 1", "Service 2", "Service 3"]
}`;

      const result = await this.model.generateContent(prompt);
      const responseText = result.response.text();

      console.log("Gemini raw response:", responseText.substring(0, 500));

      // Clean up response - remove markdown code blocks
      const cleanedText = responseText
        .replace(/```json\n?/g, "")
        .replace(/```\n?/g, "")
        .trim();

      const parsed = JSON.parse(cleanedText);
      
      // Ensure required fields exist with fallbacks
      const result_data: Partial<BrandDNA> = {
        company_name: parsed.company_name || "Unknown Company",
        website_url: pages[0]?.url || "",
        industry: parsed.industry || "Unknown",
        core_services: Array.isArray(parsed.core_services) ? parsed.core_services : [],
        ...parsed
      };

      console.log("Gemini parsed result:", result_data);
      return result_data;

    } catch (error: any) {
      console.error("Failed to parse company info Gemini response:", error.message);
      
      // Return minimal valid data if parsing fails
      return {
        company_name: pages[0]?.title || "Unknown Company",
        website_url: pages[0]?.url || "",
        short_description: pages[0]?.metaDescription || "",
        core_services: [],
        industry: "Unknown"
      };
    }
  }

  // Enhancement methods for deep-dive analysis
  async enhanceCompanyInfo(pages: PageContent[]): Promise<Partial<BrandDNA>> {
    const combinedContent = pages.map(p => `${p.title}\n${p.content?.slice(0, 3000) || ""}`).join("\n\n");
    
    const prompt = `Analyze this company's website deeply and extract comprehensive company information. Return ONLY valid JSON:

${combinedContent}

{
  "short_description": "Compelling 1-2 sentence pitch",
  "long_description": "Detailed 2-3 paragraph description",
  "about_us": "Complete about us story with personality",
  "process_explanation": "Step-by-step how they work",
  "years_experience": 10,
  "projects_completed": 100,
  "legal_name": "Legal business name",
  "business_type": "LLC/Corporation/etc",
  "satisfaction_guarantee": "Their guarantee statement",
  "awards_partnerships": ["Award 1", "Partnership 2"]
}`;

    const result = await this.model.generateContent(prompt);
    const cleanedText = result.response.text().replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
    return JSON.parse(cleanedText);
  }

  async enhanceContactInfo(pages: PageContent[]): Promise<Partial<BrandDNA>> {
    const combinedContent = pages.map(p => `${p.title}\n${p.content?.slice(0, 3000) || ""}`).join("\n\n");
    
    const prompt = `Extract all contact and business information from this website. Return ONLY valid JSON:

${combinedContent}

{
  "business_email": "contact@company.com",
  "business_phone": "(555) 123-4567",
  "business_category": "Primary category",
  "secondary_categories": ["category1", "category2"],
  "hours_operation": "Mon-Fri: 9am-5pm",
  "service_areas": ["City 1", "City 2"],
  "payment_methods": ["Cash", "Credit Card"],
  "social_links": {
    "facebook": "url",
    "instagram": "url",
    "twitter": "url",
    "linkedin": "url",
    "tiktok": null,
    "pinterest": null
  }
}`;

    const result = await this.model.generateContent(prompt);
    const cleanedText = result.response.text().replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
    return JSON.parse(cleanedText);
  }

  async enhanceServices(pages: PageContent[]): Promise<Partial<BrandDNA>> {
    const combinedContent = pages.map(p => `${p.title}\n${p.content?.slice(0, 3000) || ""}`).join("\n\n");
    
    const prompt = `Extract detailed service information from this website. Return ONLY valid JSON:

${combinedContent}

{
  "core_services": ["Service 1", "Service 2", "Service 3"],
  "services_detailed": [
    {
      "name": "Service Name",
      "target_demographic": "Who this is for",
      "client_problems": "Problems solved",
      "solution": "How it solves them",
      "key_point": "Most important benefit",
      "process": "Step-by-step process",
      "faqs": [
        {"question": "Common Q?", "answer": "Answer"}
      ]
    }
  ]
}`;

    const result = await this.model.generateContent(prompt);
    const cleanedText = result.response.text().replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
    return JSON.parse(cleanedText);
  }

  async enhanceAudience(pages: PageContent[]): Promise<Partial<BrandDNA>> {
    const combinedContent = pages.map(p => `${p.title}\n${p.content?.slice(0, 3000) || ""}`).join("\n\n");
    
    const prompt = `Analyze the target audience and brand positioning from this website. Return ONLY valid JSON:

${combinedContent}

{
  "target_audience": "Detailed ideal customer description",
  "tone_of_voice": "professional/casual/technical/friendly",
  "key_differentiators": ["Unique point 1", "Unique point 2"],
  "color_palette": ["#hexcode1", "#hexcode2"],
  "audience_questions": [
    {"question": "What makes you different?", "answer": "Our approach..."},
    {"question": "Common concern?", "answer": "How we address it..."}
  ]
}`;

    const result = await this.model.generateContent(prompt);
    const cleanedText = result.response.text().replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
    return JSON.parse(cleanedText);
  }
}