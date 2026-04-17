import { ChatOpenAI } from "@langchain/openai";
import { PromptTemplate } from "@langchain/core/prompts";
import { StructuredOutputParser } from "langchain/output_parsers";
import { z } from "zod";
import { analyzeContent, VerdictSchema } from "../services/llm";
import { findSimilarHoaxes } from "../services/embeddings";

// ============================================================
// Hoax Detection Chain
// Flow: embeddings → similarity search → LLM analysis
// ============================================================

export type HoaxResult = z.infer<typeof VerdictSchema> & {
  similar_hoaxes_found: number;
  model_used: string;
};

export async function runHoaxChain(content: string): Promise<HoaxResult> {
  const startTime = Date.now();

  // Step 1: Find semantically similar known hoaxes
  let similarHoaxes: string[] = [];
  try {
    similarHoaxes = await findSimilarHoaxes(content);
    console.log(
      `[HoaxChain] Found ${similarHoaxes.length} similar hoax patterns`
    );
  } catch (err) {
    console.warn("[HoaxChain] Similarity search skipped:", err);
  }

  // Step 2: Run LLM analysis with context
  const verdict = await analyzeContent(content, similarHoaxes);

  const duration = Date.now() - startTime;
  console.log(
    `[HoaxChain] Analysis complete in ${duration}ms — Verdict: ${verdict.verdict} (${verdict.confidence}%)`
  );

  return {
    ...verdict,
    similar_hoaxes_found: similarHoaxes.length,
    model_used:
      process.env.OPENROUTER_MODEL || "google/gemma-4-31b-it:free",
  };
}
