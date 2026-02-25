import { GoogleGenerativeAI } from "@google/generative-ai";

interface PageContent {
  url: string;
  title: string;
  metaDescription: string;
  headings: string[];
  content: string;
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
}

export class GeminiAnalyzer {
  private genAI: GoogleGenerativeAI;
  private model;

  constructor(apiKey: string) {
    this.genAI = new GoogleGenerativeAI(apiKey);
    this.model = this.genAI.getGenerativeModel({ model: "gemini-1.5-flash-latest" });
  }

  private buildPrompt(pages: PageContent[]): string {
    const pagesText = pages.map((page, idx) => `
=== PAGE ${idx + 1}: ${page.url} ===
TITLE: ${page.title}
META: ${page.metaDescription}
HEADINGS: ${page.headings.join(" | ")}
CONTENT EXCERPT: ${page.content.slice(0, 500)}
`).join("\n");

    return `You are a brand strategist analyzing a company's website. Based on the content from ${pages.length} pages below, extract their complete Brand DNA.

${pagesText}

Return a JSON object with this EXACT structure (no markdown, just raw JSON):
{
  "company_name": "Official company name",
  "tagline": "Their main tagline or value proposition",
  "core_services": ["Service 1", "Service 2", "Service 3"],
  "target_audience": "Who they serve (be specific)",
  "tone_of_voice": "professional/casual/technical/friendly/authoritative/etc",
  "key_differentiators": ["What makes them unique 1", "Differentiator 2", "Differentiator 3"],
  "industry": "Their primary industry",
  "color_palette": ["#hexcode1", "#hexcode2"] (if mentioned in content)
}

Be concise but specific. If information is unclear, make educated guesses based on context.`;
  }

  async analyzeBrand(pages: PageContent[]): Promise<BrandDNA> {
    if (pages.length === 0) {
      throw new Error("No pages to analyze");
    }

    const prompt = this.buildPrompt(pages);
    const result = await this.model.generateContent(prompt);
    const responseText = result.response.text();

    try {
      // Clean response (remove markdown code blocks if present)
      const cleanedText = responseText
        .replace(/```json\n?/g, "")
        .replace(/```\n?/g, "")
        .trim();

      const brandDNA: BrandDNA = JSON.parse(cleanedText);

      // Validate required fields
      if (!brandDNA.company_name || !brandDNA.core_services || !brandDNA.target_audience) {
        throw new Error("Missing required fields in Gemini response");
      }

      return brandDNA;
    } catch (error) {
      console.error("Failed to parse Gemini response:", responseText);
      throw new Error("Failed to extract structured brand data from analysis");
    }
  }
}