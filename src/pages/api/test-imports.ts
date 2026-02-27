import type { NextApiRequest, NextApiResponse } from "next";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  const tests = [];

  // Test 1: Basic response
  try {
    tests.push({ test: "basic", status: "✓ OK" });
  } catch (error: any) {
    tests.push({ test: "basic", status: "✗ FAILED", error: error.message });
  }

  // Test 2: Import cheerio
  try {
    await import("cheerio");
    tests.push({ test: "cheerio import", status: "✓ OK" });
  } catch (error: any) {
    tests.push({ test: "cheerio import", status: "✗ FAILED", error: error.message });
  }

  // Test 3: Import OpenAI
  try {
    await import("openai");
    tests.push({ test: "openai import", status: "✓ OK" });
  } catch (error: any) {
    tests.push({ test: "openai import", status: "✗ FAILED", error: error.message });
  }

  // Test 4: Import Google AI
  try {
    await import("@google/generative-ai");
    tests.push({ test: "google-ai import", status: "✓ OK" });
  } catch (error: any) {
    tests.push({ test: "google-ai import", status: "✗ FAILED", error: error.message });
  }

  // Test 5: Import Supabase
  try {
    const { supabase } = await import("@/integrations/supabase/client");
    tests.push({ test: "supabase import", status: "✓ OK", connected: !!supabase });
  } catch (error: any) {
    tests.push({ test: "supabase import", status: "✗ FAILED", error: error.message });
  }

  // Test 6: Import WebsiteCrawler
  try {
    await import("@/lib/crawler");
    tests.push({ test: "crawler import", status: "✓ OK" });
  } catch (error: any) {
    tests.push({ test: "crawler import", status: "✗ FAILED", error: error.message });
  }

  // Test 7: Import GeminiAnalyzer
  try {
    await import("@/lib/geminiAnalyzer");
    tests.push({ test: "gemini analyzer import", status: "✓ OK" });
  } catch (error: any) {
    tests.push({ test: "gemini analyzer import", status: "✗ FAILED", error: error.message });
  }

  // Test 8: Import OpenAIAnalyzer
  try {
    await import("@/lib/openaiAnalyzer");
    tests.push({ test: "openai analyzer import", status: "✓ OK" });
  } catch (error: any) {
    tests.push({ test: "openai analyzer import", status: "✗ FAILED", error: error.message });
  }

  // Test 9: Check environment variables
  tests.push({
    test: "env vars",
    status: "INFO",
    gemini_key_exists: !!process.env.GEMINI_API_KEY,
    openai_key_exists: !!process.env.OPENAI_API_KEY,
    supabase_url_exists: !!process.env.NEXT_PUBLIC_SUPABASE_URL,
    supabase_key_exists: !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  });

  return res.status(200).json({
    message: "Import test complete",
    results: tests,
    summary: {
      total: tests.filter(t => t.status !== "INFO").length,
      passed: tests.filter(t => t.status === "✓ OK").length,
      failed: tests.filter(t => t.status === "✗ FAILED").length
    }
  });
}