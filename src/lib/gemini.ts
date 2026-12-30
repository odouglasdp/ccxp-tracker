import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || "",
});

/**
 * Chama o Gemini com Google Search Grounding e extrai JSON estruturado da resposta.
 */
export async function generateGroundedJSON<T>(prompt: string): Promise<T> {
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: prompt,
    config: {
      tools: [{ googleSearch: {} }],
      temperature: 0.2,
    },
  });

  const rawText = response.text || "";
  return extractJSON<T>(rawText);
}

function extractJSON<T>(text: string): T {
  const fencedMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fencedMatch ? fencedMatch[1].trim() : text.trim();

  const firstBrace = candidate.indexOf("{");
  const lastBrace = candidate.lastIndexOf("}");

  if (firstBrace === -1 || lastBrace === -1) {
    throw new Error("Não foi possível extrair JSON válido da resposta da IA.");
  }

  const jsonString = candidate.slice(firstBrace, lastBrace + 1);
  return JSON.parse(jsonString) as T;
}
