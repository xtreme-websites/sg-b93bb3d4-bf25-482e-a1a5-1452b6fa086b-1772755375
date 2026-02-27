import type { NextApiRequest, NextApiResponse } from "next";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  try {
    console.log("=== TEST API CALLED ===");
    
    // Test 1: Basic response
    return res.status(200).json({
      test: "basic",
      message: "API route works"
    });
    
  } catch (error: any) {
    console.error("Test API error:", error);
    return res.status(500).json({
      error: "Test failed",
      details: error.message
    });
  }
}