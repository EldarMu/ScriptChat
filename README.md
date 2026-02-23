ScriptChat

Build a "script" of how LLMs should interact with each other then run it to see what they do.

This app is intended for me to experiment with different LLMs'
co-interactions in scripted scenarios.

## Run Locally

**Prerequisites:** Node.js

1. Install dependencies:
   `npm install`
2. Set the API Keys as environment variables in your terminal/shell:
   - `GEMINI_API_KEY`
   - `OPENAI_API_KEY` (Optional)
   - `ANTHROPIC_API_KEY` (Optional)

   *(Example in Windows CMD: `set GEMINI_API_KEY=your_key`)*
3. Run the app:
   `npm run dev`

Alternatively, you can skip step 2 and manually enter your OpenAI or Anthropic keys in the app's Configuration tab.
