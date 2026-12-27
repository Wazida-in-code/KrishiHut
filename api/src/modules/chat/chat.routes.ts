import { Router } from "express";
import { fromNodeHeaders } from "better-auth/node";
import auth from "../auth/auth.ts";
import { ChatServiceError, generateChatReply } from "./chat.service.ts";
import type { ChatRole } from "./chat.faq.ts";

export const chatRouter = Router();

async function getRequestRole(req: import("express").Request): Promise<ChatRole> {
  try {
    const session = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    });

    const role = (session?.user as { role?: unknown } | undefined)?.role;
    if (role === "user" || role === "operator" || role === "admin") {
      return role;
    }
    return "guest";
  } catch {
    // If session lookup fails, treat as guest (public chat is allowed).
    return "guest";
  }
}

chatRouter.post("/", async (req, res) => {
  try {
    const role = await getRequestRole(req);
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

    const result = await generateChatReply(text, role);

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
