import { GoogleGenAI } from "@google/genai";
import { ModelConfig } from "../types";

// For Google Provider, strictly adhere to using process.env.API_KEY.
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
    // --- GOOGLE (GEMINI) ---
    if (config.provider === 'google') {
      if (!SYSTEM_API_KEY) {
        throw new Error("Google API Key is missing from environment variables.");
      }

      const ai = new GoogleGenAI({ apiKey: SYSTEM_API_KEY });

      try {
        let geminiConfig: any = {
          systemInstruction: systemInstruction,
          temperature: config.temperature,
          topP: config.topP,
          topK: config.topK,
          maxOutputTokens: config.maxTokens,
        };

        if (config.responseFormat === 'json') {
          geminiConfig.responseMimeType = 'application/json';
          if (config.jsonSchema) {
            try {
              geminiConfig.responseSchema = JSON.parse(config.jsonSchema);
            } catch (e) {
              console.warn("Invalid JSON schema provided for Gemini, proceeding without it.");
            }
          }
        }

        const response = await ai.models.generateContent({
          model: config.model || 'gemini-3-flash-preview',
          contents: prompt,
          config: geminiConfig,
        });

        return response.text || "";
      } catch (error: any) {
        console.error("Gemini API Error:", error);
        throw new Error(error.message || "Failed to generate content with Gemini");
      }
    }

    // --- OPENAI ---
    if (config.provider === 'openai') {
      const activeKey = config.apiKey || process.env.OPENAI_API_KEY;
      if (!activeKey) {
        throw new Error("OpenAI API Key is missing. Please add it in the Configuration tab or as an environment variable.");
      }

      try {
        let openaiPayload: any = {
          model: config.model || 'gpt-5-mini-2025-08-07',
          messages: [
            { role: "system", content: systemInstruction || "You are a helpful assistant." },
            { role: "user", content: prompt }
          ],
          temperature: config.temperature,
          top_p: config.topP,
          max_tokens: config.maxTokens,
        };

        if (config.responseFormat === 'json') {
          if (config.jsonSchema) {
            try {
              const schemaObj = JSON.parse(config.jsonSchema);
              openaiPayload.response_format = {
                type: 'json_schema',
                json_schema: {
                  name: "structured_output",
                  strict: true,
                  schema: schemaObj
                }
              };
            } catch (e) {
              console.warn("Invalid JSON schema provided for OpenAI, falling back to json_object.", e);
              openaiPayload.response_format = { type: 'json_object' };
            }
          } else {
            openaiPayload.response_format = { type: 'json_object' };
          }
        }

        const response = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${activeKey}`
          },
          body: JSON.stringify(openaiPayload)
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
      const activeKey = config.apiKey || process.env.ANTHROPIC_API_KEY;
      if (!activeKey) {
        throw new Error("Anthropic API Key is missing. Please add it in the Configuration tab or as an environment variable.");
      }

      try {
        if (config.responseFormat === 'json') {
          prompt += '\n\nPlease provide your response in raw JSON format.';
          if (config.jsonSchema) {
            prompt += ` Adhere exactly to this JSON schema:\n${config.jsonSchema}`;
          }
        }

        const response = await fetch('/api/anthropic/v1/messages', {
          method: 'POST',
          headers: {
            'x-api-key': activeKey,
            'anthropic-version': '2023-06-01',
            'content-type': 'application/json',
            'anthropic-dangerous-direct-browser-access': 'true',
          },
          body: JSON.stringify({
            model: config.model || 'claude-haiku-4-5-20251001',
            max_tokens: config.maxTokens || 4096, // Anthropic requires max_tokens
            temperature: config.temperature,
            top_p: config.topP,
            top_k: config.topK,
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
