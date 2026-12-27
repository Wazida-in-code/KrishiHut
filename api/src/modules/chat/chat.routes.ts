import { Router } from "express";
import { requireAuth } from "../../middleware/auth.ts";
import { ChatServiceError, generateChatReply } from "./chat.service.ts";

export const chatRouter = Router();

chatRouter.post("/", requireAuth, async (req, res) => {
  try {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const rawText = typeof body.message === "string" ? body.message : body.text;
    const text = typeof rawText === "string" ? rawText.trim() : "";

    if (!text) {
      return res.status(400).json({
        success: false,
        message: "Chat message is required.",
        errors: [{ field: "message", message: "message is required" }],
      });
    }

    const result = await generateChatReply(text);

    return res.status(200).json({
      success: true,
      message: "Reply generated.",
      data: { reply: result.reply },
    });
  } catch (error) {
    if (error instanceof ChatServiceError) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
        errors: [],
      });
    }

    return res.status(500).json({
      success: false,
      message: "Could not generate chat reply.",
      errors: [],
    });
  }
});
