import type { NextApiRequest, NextApiResponse } from "next";
import { supabase } from "@/integrations/supabase/client";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { jobId } = req.query;

  if (!jobId || typeof jobId !== "string") {
    return res.status(400).json({ error: "Invalid job ID" });
  }

  try {
    const { data: job, error } = await supabase
      .from("analysis_jobs")
      .select("id, status, error_message, profile_id, completed_at")
      .eq("id", jobId)
      .single();

    if (error) throw error;

    return res.status(200).json(job);
  } catch (error) {
    console.error("Failed to fetch job status:", error);
    return res.status(404).json({ error: "Job not found" });
  }
}