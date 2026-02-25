import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

type BrandProfile = Tables<"brand_profiles">;
type AnalysisJob = Tables<"analysis_jobs">;

interface BrandDNAData {
  company_name: string;
  tagline?: string;
  core_services: string[];
  target_audience: string;
  tone_of_voice: string;
  key_differentiators: string[];
  color_palette?: string[];
  industry?: string;
}

export const brandAnalysisService = {
  // Create a new analysis job
  async createAnalysisJob(websiteUrl: string) {
    const { data, error } = await supabase
      .from("analysis_jobs")
      .insert({
        website_url: websiteUrl,
        status: "pending"
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  // Update job status
  async updateJobStatus(
    jobId: string,
    status: "pending" | "crawling" | "analyzing" | "completed" | "failed",
    errorMessage?: string,
    pagesCrawled?: number,
    totalPages?: number
  ) {
    const updates: any = { status };
    if (errorMessage) updates.error_message = errorMessage;
    if (status === "completed") updates.completed_at = new Date().toISOString();
    if (pagesCrawled !== undefined) updates.pages_crawled = pagesCrawled;
    if (totalPages !== undefined) updates.total_pages = totalPages;

    const { error } = await supabase
      .from("analysis_jobs")
      .update(updates)
      .eq("id", jobId);

    if (error) throw error;
  },

  // Create brand profile from analysis
  async createBrandProfile(jobId: string, data: BrandDNAData, userEmail: string, websiteUrl: string) {
    // Ensure we have a user email, fallback if needed for the constraint
    const email = userEmail || "anonymous@example.com";

    const { data: profile, error } = await supabase
      .from("brand_profiles")
      .insert({
        user_email: email,
        website_url: websiteUrl,
        company_name: data.company_name,
        tagline: data.tagline,
        core_services: data.core_services,
        target_audience: data.target_audience,
        tone_of_voice: data.tone_of_voice,
        key_differentiators: data.key_differentiators,
        brand_colors: data.color_palette,
        industry: data.industry,
        raw_analysis_data: data as any // Store full JSON
      })
      .select()
      .single();

    if (error) throw error;

    // Link profile to job
    await supabase
      .from("analysis_jobs")
      .update({ profile_id: profile.id })
      .eq("id", jobId);

    return profile;
  },

  // Get profile by ID
  async getProfile(profileId: string) {
    const { data, error } = await supabase
      .from("brand_profiles")
      .select("*")
      .eq("id", profileId)
      .single();

    if (error) throw error;
    return data;
  },

  // Update profile
  async updateProfile(profileId: string, updates: Partial<BrandDNAData>) {
    // Map partial updates to columns
    const dbUpdates: any = {
      raw_analysis_data: updates as any // Update JSON
    };
    
    if (updates.company_name) dbUpdates.company_name = updates.company_name;
    if (updates.tagline) dbUpdates.tagline = updates.tagline;
    if (updates.core_services) dbUpdates.core_services = updates.core_services;
    if (updates.target_audience) dbUpdates.target_audience = updates.target_audience;
    if (updates.tone_of_voice) dbUpdates.tone_of_voice = updates.tone_of_voice;
    if (updates.key_differentiators) dbUpdates.key_differentiators = updates.key_differentiators;
    if (updates.color_palette) dbUpdates.brand_colors = updates.color_palette;
    if (updates.industry) dbUpdates.industry = updates.industry;

    const { data, error } = await supabase
      .from("brand_profiles")
      .update(dbUpdates)
      .eq("id", profileId)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  // Generate share token
  async generateShareToken(profileId: string) {
    const token = crypto.randomUUID();
    const expiresAt = new Date();
    expiresAt.setMonth(expiresAt.getMonth() + 6); // 6 months expiry

    const { data, error } = await supabase
      .from("share_tokens")
      .insert({
        profile_id: profileId,
        token,
        expires_at: expiresAt.toISOString()
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  // Get profile by share token
  async getProfileByToken(token: string) {
    const { data: shareToken, error: tokenError } = await supabase
      .from("share_tokens")
      .select("profile_id, expires_at")
      .eq("token", token)
      .single();

    if (tokenError) throw tokenError;

    // Check expiry
    if (new Date(shareToken.expires_at) < new Date()) {
      throw new Error("Share link has expired");
    }

    return this.getProfile(shareToken.profile_id);
  },

  // List all profiles for a user
  async listUserProfiles(userEmail: string) {
    const { data, error } = await supabase
      .from("brand_profiles")
      .select("*")
      .eq("user_email", userEmail)
      .order("created_at", { ascending: false });

    if (error) throw error;
    return data || [];
  }
};