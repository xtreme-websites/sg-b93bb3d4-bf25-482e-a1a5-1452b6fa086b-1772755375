import OpenAI from "openai";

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

export class OpenAIAnalyzer {
  private openai: OpenAI;

  constructor(apiKey: string) {
    this.openai = new OpenAI({ apiKey });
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
    
    const completion = await this.openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: "You are an expert brand strategist. Always respond with valid JSON only, no markdown formatting. Extract maximum detail from the provided website content."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      temperature: 0.7,
      response_format: { type: "json_object" }
    });

    const responseText = completion.choices[0].message.content;

    if (!responseText) {
      throw new Error("No response from OpenAI");
    }

    try {
      const brandDNA: BrandDNA = JSON.parse(responseText);

      if (!brandDNA.company_name || !brandDNA.core_services || !brandDNA.target_audience) {
        throw new Error("Missing required fields in OpenAI response");
      }

      return brandDNA;
    } catch (error) {
      console.error("Failed to parse OpenAI response:", responseText);
      throw new Error("Failed to extract structured brand data from analysis");
    }
  }

  // Quick analysis for initial dashboard load (Company + Contact Info)
  async analyzeQuick(pages: PageContent[]): Promise<Partial<BrandDNA>> {
    if (pages.length === 0) {
      throw new Error("No pages to analyze");
    }

    const pagesText = pages.map((page, idx) => `
=== PAGE ${idx + 1}: ${page.url} ===
TITLE: ${page.title}
META: ${page.metaDescription}
HEADINGS: ${page.headings.join(" | ")}
CONTENT: ${page.content.slice(0, 800)}
`).join("\n");

    const quickPrompt = `Extract brand information focusing on Company Info and Contact Info from this website:

${pagesText}

Return JSON with: company_name, tagline, legal_name, business_type, industry, business_category, secondary_categories (array), short_description, long_description, about_us, process_explanation, years_experience, projects_completed, satisfaction_guarantee, awards_partnerships (array), core_services (array), business_email, business_phone, website_url, hours_operation, service_areas (array), payment_methods (array), social_links (object with facebook, instagram, twitter, linkedin, tiktok, pinterest)`;

    try {
      const completion = await this.openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content: "Extract Company and Contact info. Respond with valid JSON. Use null for missing fields."
          },
          {
            role: "user",
            content: quickPrompt
          }
        ],
        temperature: 0.5,
        response_format: { type: "json_object" }
      });

      const responseText = completion.choices[0].message.content;

      if (!responseText) {
        throw new Error("No response from OpenAI");
      }

      console.log("OpenAI raw response:", responseText.substring(0, 500));

      const parsed = JSON.parse(responseText);
      
      // Ensure required fields exist with fallbacks
      const result_data: Partial<BrandDNA> = {
        company_name: parsed.company_name || "Unknown Company",
        website_url: pages[0]?.url || "",
        industry: parsed.industry || "Unknown",
        core_services: Array.isArray(parsed.core_services) ? parsed.core_services : [],
        ...parsed
      };

      console.log("OpenAI parsed result:", result_data);
      return result_data;

    } catch (error: any) {
      console.error("Failed to parse quick OpenAI response:", error.message);
      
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
}