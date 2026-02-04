import { GoogleGenAI } from "@google/genai";
import { ModelConfig } from "../types";

// If in env with this included, use process.env.API_KEY.
const SYSTEM_API_KEY = process.env.API_KEY;

/**
 * Retries an async operation up to `maxRetries` times.
 * Stops retrying if the error seems permanent (e.g. 401, 400).
 */
async function withRetry<T>(operation: () => Promise<T>, maxRetries: number = 3): Promise<T> {
  let attempt = 0;
  while (true) {
    try {
      return await operation();
    } catch (error: any) {
      attempt++;

      // Check for permanent errors where retry is futile
      const status = error?.status || error?.response?.status;
      const isPermanent = status === 400 || status === 401 || status === 403 || status === 404;

      if (attempt >= maxRetries || isPermanent) {
        throw error;
      }

      // Exponential backoff: 1s, 2s, 4s
      const delay = 1000 * Math.pow(2, attempt - 1);
      console.warn(`Attempt ${attempt} failed. Retrying in ${delay}ms...`, error);
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
}

export const generateCompletion = async (
  config: ModelConfig,
  prompt: string,
  systemInstruction?: string
): Promise<string> => {

  return withRetry(async () => {
    // --- GOOGLE ---
    if (config.provider === 'google' && !config.apiKey) {
      if (!SYSTEM_API_KEY) {
        throw new Error("Google API Key is missing from environment variables.");
      }
      const keyToUse = SYSTEM_API_KEY ? SYSTEM_API_KEY : config.apiKey;
      const ai = new GoogleGenAI({ apiKey: keyToUse });

      try {
        const response = await ai.models.generateContent({
          model: config.model || 'gemini-3-flash-preview',
          contents: prompt,
          config: {
            systemInstruction: systemInstruction,
          },
        });

        return response.text || "";
      } catch (error: any) {
        console.error("Gemini API Error:", error);
        throw new Error(error.message || "Failed to generate content with Gemini");
      }
    }

    // --- OPENAI ---
    if (config.provider === 'openai') {
      if (!config.apiKey) {
        throw new Error("OpenAI API Key is missing. Please add it in the Configuration tab.");
      }

      try {
        const response = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${config.apiKey}`
          },
          body: JSON.stringify({
            model: config.model || 'gpt-5-mini-2025-08-07',
            messages: [
              { role: "system", content: systemInstruction || "You are a helpful assistant." },
              { role: "user", content: prompt }
            ],
            // Config here is minimalistic lots of room to make more specific per model.
          })
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          const errorMsg = errorData?.error?.message || `OpenAI API Error: ${response.statusText}`;
          const err = new Error(errorMsg);
          (err as any).status = response.status;
          throw err;
        }

        const data = await response.json();
        return data.choices?.[0]?.message?.content || "";

      } catch (error: any) {
        console.error("OpenAI API Error:", error);
        // Re-throw for retry handler
        throw error;
      }
    }

    // --- ANTHROPIC ---
    if (config.provider === 'anthropic') {
      if (!config.apiKey) {
        throw new Error("Anthropic API Key is missing. Please add it in the Configuration tab.");
      }

      try {
        // I can't tell if this is broken or just erroring out in AI Studio.
        const response = await fetch('https://api.anthropic.com/v1/messages', {
          method: 'POST',
          headers: {
            'x-api-key': config.apiKey,
            'anthropic-version': '2023-06-01',
            'content-type': 'application/json',
          },
          body: JSON.stringify({
            model: config.model || 'claude-haiku-4-5-20251001',
            max_tokens: 1024,
            system: systemInstruction,
            messages: [
              { role: "user", content: prompt }
            ],
          })
        });

        if (!response.ok) {
          if (response.status === 0) {
            throw new Error("Network Error: This is likely a CORS issue. Anthropic API blocks direct browser requests.");
          }
          const errorData = await response.json().catch(() => ({}));
          const errorMsg = errorData?.error?.message || `Anthropic API Error: ${response.statusText}`;
          const err = new Error(errorMsg);
          (err as any).status = response.status;
          throw err;
        }

        const data = await response.json();
        const textBlock = data.content?.find((c: any) => c.type === 'text');
        return textBlock?.text || "";

      } catch (error: any) {
        console.error("Anthropic API Error:", error);
        // Re-throw for retry handler
        throw error;
      }
    }

    return `[System] Provider '${config.provider}' is not supported yet.`;
  }, 3);
};