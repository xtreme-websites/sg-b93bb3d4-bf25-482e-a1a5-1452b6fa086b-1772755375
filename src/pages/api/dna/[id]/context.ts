import type { NextApiRequest, NextApiResponse } from "next";
import { brandAnalysisService } from "@/services/brandAnalysisService";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { id } = req.query;

  if (!id || typeof id !== "string") {
    return res.status(400).json({ error: "Invalid profile ID" });
  }

  try {
    const profile = await brandAnalysisService.getProfile(id);
    
    // Construct the context string optimized for LLMs
    // Uses specific headers and clean formatting
    const context = `
# BRAND IDENTITY: ${profile.company_name}
SOURCE: Xtreme Brand DNA Engine
DATE: ${new Date().toISOString().split('T')[0]}

## CORE IDENTITY
- **Company Name**: ${profile.company_name}
- **Tagline**: ${profile.tagline || "N/A"}
- **Industry**: ${profile.industry || "N/A"}
- **Website**: ${profile.website_url}

## BRAND VOICE
**Tone**: ${profile.tone_of_voice}
**Audience**: ${profile.target_audience}

## CORE SERVICES
${(profile.core_services || []).map((s: string) => `- ${s}`).join("\n")}

## KEY DIFFERENTIATORS
${(profile.key_differentiators || []).map((d: string) => `- ${d}`).join("\n")}

## COLOR PALETTE
${(profile.brand_colors || []).join(", ")}

---
INSTRUCTION FOR AI AGENT:
Use the above brand identity to guide your responses. Maintain the specified tone of voice and focus on the core services and audience defined.
`.trim();

    // Return as plain text for easy copy-pasting or programmatic consumption
    res.setHeader("Content-Type", "text/plain");
    return res.status(200).send(context);

  } catch (error) {
    console.error("Failed to fetch brand context:", error);
    return res.status(404).json({ error: "Profile not found" });
  }
}