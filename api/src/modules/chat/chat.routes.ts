import { GoogleGenAI } from "@google/genai";
import { Router } from "express";
import { getGeminiKey } from "../../config/env.ts";
import { requireAuth } from "../../middleware/auth.ts";

export const chatRouter = Router();

const env = getGeminiKey();
const ai = new GoogleGenAI({ apiKey: env.gemini_api_key });

chatRouter.post("/", requireAuth, async (req, res) => {
  try {
    const text = String(req.body?.text ?? "").trim();

    if (!text) {
      return res.status(400).json({
        success: false,
        message: "Chat text is required.",
        errors: [{ field: "text", message: "text is required" }],
      });
    }

    const interactions = await ai.interactions.create({
      model: env.gemini_model as string,
      input: text,
    });

    return res.status(200).json({
      success: true,
      message: "Reply generated.",
      data: { reply: interactions.output_text },
    });
  } catch {
    return res.status(500).json({
      success: false,
      message: "Could not generate chat reply.",
      errors: [],
    });
  }
});

chatRouter.get("/general", async (req, res) => {
  const interactions = await ai.interactions.create({
    model: env.gemini_model as string,
    input: "explain in one line: how tomato become red",
  });

  res.send({
    msg: interactions.output_text,
  });
});

chatRouter.get("/stream", async (req, res) => {
  res.setHeader("Content-Type", "text/plain");

  const stream = await ai.interactions.create({
    model: env.gemini_model as string,
    input: "explain in one line: potato fries good for health or not",
    stream: true,
  });

  for await (const event of stream) {
    console.log(event);
  }

  console.log("Streaming ");

  res.end();
});
