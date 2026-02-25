import OpenAI from "openai";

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
    
    const completion = await this.openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: "You are a brand strategist. Always respond with valid JSON only, no markdown formatting."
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

      // Validate required fields
      if (!brandDNA.company_name || !brandDNA.core_services || !brandDNA.target_audience) {
        throw new Error("Missing required fields in OpenAI response");
      }

      return brandDNA;
    } catch (error) {
      console.error("Failed to parse OpenAI response:", responseText);
      throw new Error("Failed to extract structured brand data from analysis");
    }
  }
}