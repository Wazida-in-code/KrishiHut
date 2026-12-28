import { GoogleGenAI } from "@google/genai";
import { getGeminiKey } from "../../config/env.ts";
import { faqs, ROLE_ACCESS_MESSAGE, type ChatRole, type FaqItem } from "./chat.faq.ts";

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
      score += k.includes(" ") ? 3 : 2;
    } else {
      const keywordWords = k.split(" ").filter((w) => w.length > 2);
      for (const word of keywordWords) {
        if (userWords.has(word)) score += 1;
      }
    }
  }

  const questionWords = normalize(faq.question).split(" ").filter((w) => w.length > 3);
  for (const word of questionWords) {
    if (userWords.has(word)) score += 1;
  }

  return score;
}

function findBestFaqMatch(userText: string, allowedRoles: ChatRole[]) {
  let best: { faq: FaqItem; score: number } | null = null;

  for (const faq of faqs) {
    if (!faq.roles.some((role) => allowedRoles.includes(role))) continue;
    const score = scoreFaq(userText, faq);
    if (!best || score > best.score) {
      best = { faq, score };
    }
  }

  if (!best || best.score < 3) return null;
  return best.faq;
}

function findBestDisallowedFaqMatch(userText: string, role: ChatRole) {
  let best: { faq: FaqItem; score: number } | null = null;

  for (const faq of faqs) {
    const allowed = faq.roles.includes(role);
    if (allowed) continue;
    const score = scoreFaq(userText, faq);
    if (!best || score > best.score) {
      best = { faq, score };
    }
  }

  if (!best || best.score < 3) return null;
  return best.faq;
}

function roleLabel(role: ChatRole) {
  if (role === "guest") return "Guest (not logged in)";
  if (role === "user") return "Buyer";
  if (role === "operator") return "Operator";
  return "Admin";
}

function roleRules(role: ChatRole) {
  const common = [
    "Never expose another user's private information, database records, credentials, or internal system data.",
    "Do not invent platform features or claim an action was completed when it was not.",
    "Use KrishiHut platform rules and the provided FAQ knowledge as the source of truth.",
    "Keep answers beginner-friendly, concise, and relevant to KrishiHut.",
  ];

  if (role === "guest") {
    return [
      ...common,
      "The user is a Guest (not logged in). Only answer general KrishiHut information: what KrishiHut is, how it works, available crops/public batch browsing, buying process, and registration.",
      "Do NOT provide authenticated user information, personal account data, order/payment history, or internal dashboard guidance.",
      "If the user asks for buyer/operator/admin account-specific or internal dashboard information, reply with the exact refusal message.",
    ];
  }

  if (role === "user") {
    return [
      ...common,
      "The user is a Buyer (role: user). Answer buyer-related questions: crop searching, batch availability, pre-orders, payments, delivery, order history guidance, storage tips, recipes, and general KrishiHut questions.",
      "Do NOT provide operator-only or admin-only features, dashboards, or private information.",
      "If the user asks for operator-only or admin-only information/features, reply with the exact refusal message.",
    ];
  }

  if (role === "operator") {
    return [
      ...common,
      "The user is an Operator. Answer operator-related questions: operator registration/verification, farm management, adding/editing batches, harvest dates, crop availability, pricing, orders/payments for operator context, and operator dashboard guidance.",
      "Do NOT provide admin-only features or private information about other users.",
      "If the user asks for admin-only information/features or another user's private data, reply with the exact refusal message.",
    ];
  }

  return [
    ...common,
    "The user is an Admin. Answer admin-related questions: user management, operator verification, crop management, batch management, platform monitoring, payments/transactions, reports, and admin dashboard guidance.",
    "Do NOT expose private credentials, secrets, or unnecessary private personal data. Keep answers to admin platform guidance and allowed management information.",
  ];
}

function buildPrompt(userText: string, role: ChatRole, matchedFaq: FaqItem | null) {
  const refusal = ROLE_ACCESS_MESSAGE;
  const baseRules = [
    "You are KrishiHut Assistant, a friendly help assistant for KrishiHut.",
    "KrishiHut is a Farm-to-Home Harvest Pre-Order Platform for Bangladesh.",
    `Current user role: ${roleLabel(role)}.`,
    `If the request is outside this role's allowed KrishiHut access, reply with this exact message: ${refusal}`,
    "Answer only KrishiHut-related questions.",
    "If the question is unrelated to KrishiHut/agriculture/platform usage, politely say you can only help with KrishiHut-related questions.",
    "Use BDT when mentioning money.",
    ...roleRules(role),
  ].join("\n- ");

  if (matchedFaq) {
    return [
      "System instructions:",
      `- ${baseRules}`,
      "- A matching internal KrishiHut FAQ was found for this role. Use the FAQ answer below as the source of truth.",
      "- You may rephrase naturally, but do not contradict it and do not add unapproved features.",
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
    "- No exact internal FAQ match was found for this role. Answer helpfully within the role's allowed scope using KrishiHut rules.",
    "- If the question needs private/internal data you do not have, explain briefly and stay within role limits.",
    "",
    "User question:",
    userText,
    "",
    "Write the final answer to the user:",
  ].join("\n");
}

export async function generateChatReply(userText: string, role: ChatRole) {
  const text = userText.trim();
  if (!text) {
    throw new ChatServiceError(400, "Chat text is required.");
  }

  const matchedFaq = findBestFaqMatch(text, [role]);
  const disallowedMatch = findBestDisallowedFaqMatch(text, role);

  // Backend enforcement: if the question clearly matches a FAQ that is not allowed for this role,
  // return the standard refusal message without calling Gemini.
  // Only hard-block when there is no strong allowed-role match, to avoid false positives
  // (e.g. operator writing a batch description that contains pre-order/batch keywords).
  if (disallowedMatch) {
    const allowedScore = matchedFaq ? scoreFaq(text, matchedFaq) : 0;
    const disallowedScore = scoreFaq(text, disallowedMatch);
    if (disallowedScore >= 3 && allowedScore < 3) {
      return {
        reply: ROLE_ACCESS_MESSAGE,
        matchedFaq: null,
        blockedByRole: true,
      };
    }
  }

  const prompt = buildPrompt(text, role, matchedFaq);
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
      blockedByRole: false,
    };
  } catch (error) {
    if (error instanceof ChatServiceError) throw error;
    throw new ChatServiceError(502, "Gemini is currently unavailable.");
  }
}
