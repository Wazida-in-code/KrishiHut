import { GoogleGenAI } from "@google/genai";
import { Router } from "express";
import { getGeminiKey } from "../../config/env.ts";


export const chatRouter = Router();

const env = getGeminiKey();

const ai = new GoogleGenAI({apiKey : env.gemini_api_key})

chatRouter.get('/general', async(req, res) => {
    const interactions = await ai.interactions.create({
        model: env.gemini_model,
        input: 'explain in one line: how tomato become red'
    });

    res.send({
        msg: interactions.output_text
    })
})


chatRouter.get("/stream", async (req, res) => {
  res.setHeader("Content-Type", "text/plain");

  const stream = await ai.interactions.create({
    model: env.gemini_model,
    input: "explain in one line: potato fries good for health or not",
    stream: true
  });

  for await (const event of stream) {
    console.log(event);
  }

  console.log("Streaming ");

  res.end();
});