import { GoogleGenAI } from "@google/genai";
import { getGeminiKey } from "../../config/env.ts";
import { faqs, type FaqItem } from "./chat.faq.ts";

export class ChatServiceError extends Error {
  statusCode: number;

  constructor(statusCode: number, message: string) {
    super(message);
    this.statusCode = statusCode;
  }
}

type GeminiConfig = {
  gemini_api_key?: string;
  gemini_model?: string;
};

function getGeminiClient() {
  const env = getGeminiKey() as GeminiConfig;
  const apiKey = env.gemini_api_key;
  const model = env.gemini_model;

  if (!apiKey || !model) {
    throw new ChatServiceError(500, "Gemini is not configured on the server.");
  }

  return {
    ai: new GoogleGenAI({ apiKey }),
    model,
  };
}

function normalize(text: string) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function scoreFaq(userText: string, faq: FaqItem) {
  const normalizedUser = normalize(userText);
  const userWords = new Set(normalizedUser.split(" ").filter((w) => w.length > 2));
  let score = 0;

  for (const keyword of faq.keywords) {
    const k = normalize(keyword);
    if (!k) continue;

    if (normalizedUser.includes(k)) {
      // Longer keyword phrases are stronger signals.
      score += k.includes(" ") ? 3 : 2;
    } else {
      const keywordWords = k.split(" ").filter((w) => w.length > 2);
      for (const word of keywordWords) {
        if (userWords.has(word)) score += 1;
      }
    }
  }

  // Small bonus for direct overlap with the FAQ question words.
  const questionWords = normalize(faq.question).split(" ").filter((w) => w.length > 3);
  for (const word of questionWords) {
    if (userWords.has(word)) score += 1;
  }

  return score;
}

export function findBestFaqMatch(userText: string) {
  let best: { faq: FaqItem; score: number } | null = null;

  for (const faq of faqs) {
    const score = scoreFaq(userText, faq);
    if (!best || score > best.score) {
      best = { faq, score };
    }
  }

  // Threshold keeps weak/accidental matches from being treated as FAQ answers.
  if (!best || best.score < 3) return null;
  return best.faq;
}

function buildPrompt(userText: string, matchedFaq: FaqItem | null) {
  const baseRules = [
    "You are KrishiHut Assistant, a friendly help assistant for KrishiHut.",
    "KrishiHut is a Farm-to-Home Harvest Pre-Order Platform for Bangladesh.",
    "Answer only questions related to KrishiHut, farming, crops, harvest batches, pre-orders, payments, delivery, and platform usage.",
    "If the user asks something unrelated, politely say you can only help with KrishiHut and agriculture-related questions.",
    "Keep the answer clear, short, and practical.",
    "Use BDT when mentioning money.",
  ].join("\n- ");

  if (matchedFaq) {
    return [
      "System instructions:",
      `- ${baseRules}`,
      "- A matching internal KrishiHut FAQ was found. You MUST answer using the FAQ answer below as the source of truth.",
      "- You may rephrase the FAQ answer to be natural and helpful, but do not contradict it and do not invent platform features.",
      "",
      "Matched FAQ question:",
      matchedFaq.question,
      "",
      "Matched FAQ answer (source of truth):",
      matchedFaq.answer,
      "",
      "User question:",
      userText,
      "",
      "Write the final answer to the user:",
    ].join("\n");
  }

  return [
    "System instructions:",
    `- ${baseRules}`,
    "- No exact internal FAQ match was found. Answer helpfully using general KrishiHut platform rules.",
    "- Do not invent features. If you are not sure, give the safest KrishiHut-related guidance.",
    "",
    "User question:",
    userText,
    "",
    "Write the final answer to the user:",
  ].join("\n");
}

export async function generateChatReply(userText: string) {
  const text = userText.trim();
  if (!text) {
    throw new ChatServiceError(400, "Chat text is required.");
  }

  const matchedFaq = findBestFaqMatch(text);
  const prompt = buildPrompt(text, matchedFaq);
  const { ai, model } = getGeminiClient();

  try {
    const interaction = await ai.interactions.create({
      model,
      input: prompt,
    });

    const reply = (interaction as { output_text?: unknown }).output_text;
    if (typeof reply !== "string" || !reply.trim()) {
      throw new ChatServiceError(502, "Gemini returned an empty reply.");
    }

    return {
      reply,
      matchedFaq: matchedFaq ? { id: matchedFaq.id, question: matchedFaq.question } : null,
    };
  } catch (error) {
    if (error instanceof ChatServiceError) throw error;
    throw new ChatServiceError(502, "Gemini is currently unavailable.");
  }
}
