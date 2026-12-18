import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { draftGroundedAnswer } from "./assistant.server";

const input = z.object({
  question: z.string().min(1).max(300),
  articles: z
    .array(
      z.object({
        id: z.string().max(40),
        title: z.string().max(300),
        version: z.string().max(20),
        description: z.string().max(3000),
        procedure: z.array(z.string().max(1000)).max(30),
        escalation: z.string().max(2000),
      }),
    )
    .min(1)
    .max(3),
});

/** Returns Gemini's wording of a grounded answer, or null so the caller keeps the built-in answer. */
export const draftAssistantAnswer = createServerFn({ method: "POST" })
  .inputValidator((d) => input.parse(d))
  .handler(async ({ data }) => {
    const apiKey = process.env["GEMINI_API_KEY"];
    if (!apiKey) return { draft: null };
    try {
      return { draft: await draftGroundedAnswer(data.question, data.articles, apiKey) };
    } catch (err) {
      console.error("Gemini request error", err instanceof Error ? err.message : err);
      return { draft: null };
    }
  });
