import { Script, ModelConfig } from './types';

// Defining models here makes it easy to extend.
// If I'm going to make the configs more complicated that'll go here.
export const DEFAULT_MODEL_CONFIGS: ModelConfig[] = [
  {
    id: 'config_gemini_flash',
    name: 'Gemini 3 Flash (Preview)',
    provider: 'google',
    model: 'gemini-3-flash-preview',
    apiKey: '', // Was System managed in AiStudio not sure it will be otherwise.
    parameters: {},
  },
  {
    id: 'config_gemini_pro',
    name: 'Gemini 3 Pro (Preview)',
    provider: 'google',
    model: 'gemini-3-pro-preview',
    apiKey: '',
    parameters: {},
  },
  {
    id: 'config_gpt5',
    name: 'GPT-5 Mini',
    provider: 'openai',
    model: 'gpt-5-mini-2025-08-07',
    apiKey: '',
    parameters: {},
  },
  {
    id: 'config_claude_haiku',
    name: 'Claude Haiku 4.5',
    provider: 'anthropic',
    model: 'claude-haiku-4-5-20251001',
    apiKey: '',
    parameters: {},
  },
];

export const INITIAL_SCRIPT: Script = {
  id: 'script_basic_chat',
  name: 'Basic Chat Script',
  lastModified: Date.now(),
  nodes: [
    {
      id: 'source',
      type: 'input',
      data: { label: 'User Input', configId: '', systemPrompt: '', outputToChat: false },
      position: { x: 250, y: 50 },
    },
    {
      id: 'ai_1',
      type: 'default',
      data: {
        label: 'Assistant',
        configId: 'config_gemini_flash',
        systemPrompt: 'You are a helpful and concise assistant.',
        outputToChat: true
      },
      position: { x: 250, y: 250 },
    },
    {
      id: 'sink',
      type: 'output',
      data: { label: 'User Output', configId: '', systemPrompt: '', outputToChat: false },
      position: { x: 250, y: 500 },
    },
  ],
  edges: [
    { id: 'e1-2', source: 'source', target: 'ai_1' },
    { id: 'e2-3', source: 'ai_1', target: 'sink' },
  ],
};