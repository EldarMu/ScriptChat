import { Script, ModelConfig } from './types';

// Defining models here makes it easy to extend.
// We have removed 'temperature' as it causes issues with certain models.
export const DEFAULT_MODEL_CONFIGS: ModelConfig[] = [
  {
    id: 'config_gemini_flash',
    name: 'Gemini 3 Flash (Preview)',
    provider: 'google',
    model: 'gemini-3-flash-preview',
    // User must input in ConfigManager
    apiKey: '',
    temperature: 1.0,
  },
  {
    id: 'config_gemini_pro',
    name: 'Gemini 3 Pro (Preview)',
    provider: 'google',
    model: 'gemini-3-pro-preview',
    apiKey: '',
    temperature: 1.0,
  },
  {
    id: 'config_gpt5',
    name: 'GPT-5 Mini (OpenAI)',
    provider: 'openai',
    // Restored per specification
    model: 'gpt-5-mini-2025-08-07',
    // User must input in ConfigManager
    apiKey: '',
    temperature: 1.0,
  },
  {
    id: 'config_claude_haiku',
    name: 'Claude Haiku 4.5 (Anthropic)',
    provider: 'anthropic',
    // Restored per specification
    model: 'claude-haiku-4-5-20251001',
    // User must input in ConfigManager
    apiKey: '',
    temperature: 1.0,
  },
];

const BASIC_CHAT_SCRIPT: Script = {
  id: 'script_basic_chat',
  name: 'Basic Chat',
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
        outputToChat: false
      },
      position: { x: 250, y: 250 },
    },
    {
      id: 'sink',
      type: 'output',
      data: { label: 'User Output', configId: '', systemPrompt: '', outputToChat: true },
      position: { x: 250, y: 500 },
    },
  ],
  edges: [
    { id: 'e1-2', source: 'source', target: 'ai_1' },
    { id: 'e2-3', source: 'ai_1', target: 'sink' },
  ],
};

const PANEL_OF_EXPERTS_SCRIPT: Script = {
  id: 'script_panel_experts',
  name: 'Panel of Experts & Judge',
  lastModified: Date.now(),
  nodes: [
    { id: 'source', type: 'input', data: { label: 'Question', configId: '', systemPrompt: '', outputToChat: false }, position: { x: 400, y: 0 } },
    // Experts
    { id: 'expert_a', type: 'default', data: { label: 'Expert A (Flash)', configId: 'config_gemini_flash', systemPrompt: 'You are Expert A. Provide a creative answer.', outputToChat: false }, position: { x: 0, y: 200 } },
    { id: 'expert_b', type: 'default', data: { label: 'Expert B (Flash)', configId: 'config_gemini_flash', systemPrompt: 'You are Expert B. Provide a technical answer.', outputToChat: false }, position: { x: 400, y: 200 } },
    { id: 'expert_c', type: 'default', data: { label: 'Expert C (Pro)', configId: 'config_gemini_pro', systemPrompt: 'You are Expert C. Provide a historical answer.', outputToChat: false }, position: { x: 800, y: 200 } },
    // Critiques
    { id: 'crit_a', type: 'default', data: { label: 'Critique of A', configId: 'config_gemini_pro', systemPrompt: 'Critique the previous answer for accuracy and completeness.', outputToChat: false }, position: { x: 0, y: 450 } },
    { id: 'crit_b', type: 'default', data: { label: 'Critique of B', configId: 'config_gemini_pro', systemPrompt: 'Critique the previous answer for technical correctness.', outputToChat: false }, position: { x: 400, y: 450 } },
    { id: 'crit_c', type: 'default', data: { label: 'Critique of C', configId: 'config_gemini_flash', systemPrompt: 'Critique the previous answer for historical accuracy.', outputToChat: false }, position: { x: 800, y: 450 } },
    // Judge
    { id: 'judge', type: 'default', data: { label: 'The Judge', configId: 'config_gemini_pro', systemPrompt: 'You are The Judge. Synthesize the experts\' answers and their critiques into a single, high-quality, deduplicated response of the same length as a typical answer.', outputToChat: true }, position: { x: 400, y: 700 } },
    { id: 'sink', type: 'output', data: { label: 'Final Verdict', configId: '', systemPrompt: '', outputToChat: false }, position: { x: 400, y: 950 } },
  ],
  edges: [
    // Source to Experts
    { id: 'e_s_a', source: 'source', target: 'expert_a' },
    { id: 'e_s_b', source: 'source', target: 'expert_b' },
    { id: 'e_s_c', source: 'source', target: 'expert_c' },
    // Experts to Critiques (and source to critiques for context)
    { id: 'e_a_ca', source: 'expert_a', target: 'crit_a' }, { id: 'e_s_ca', source: 'source', target: 'crit_a' },
    { id: 'e_b_cb', source: 'expert_b', target: 'crit_b' }, { id: 'e_s_cb', source: 'source', target: 'crit_b' },
    { id: 'e_c_cc', source: 'expert_c', target: 'crit_c' }, { id: 'e_s_cc', source: 'source', target: 'crit_c' },
    // Feed everything to Judge
    { id: 'e_a_j', source: 'expert_a', target: 'judge' },
    { id: 'e_ca_j', source: 'crit_a', target: 'judge' },
    { id: 'e_b_j', source: 'expert_b', target: 'judge' },
    { id: 'e_cb_j', source: 'crit_b', target: 'judge' },
    { id: 'e_c_j', source: 'expert_c', target: 'judge' },
    { id: 'e_cc_j', source: 'crit_c', target: 'judge' },
    // Judge to Output
    { id: 'e_j_out', source: 'judge', target: 'sink' },
  ]
};

const ITERATIVE_REFINEMENT_SCRIPT: Script = {
  id: 'script_iterative_refine',
  name: 'Iterative Refinement (Loop)',
  lastModified: Date.now(),
  nodes: [
    { id: 'source', type: 'input', data: { label: 'User Prompt', configId: '', systemPrompt: '', outputToChat: false }, position: { x: 250, y: 0 } },

    // Cycle 1
    { id: 'draft_1', type: 'default', data: { label: 'Draft 1 (Flash)', configId: 'config_gemini_flash', systemPrompt: 'Write an initial draft answer.', outputToChat: false }, position: { x: 250, y: 150 } },
    { id: 'crit_1', type: 'default', data: { label: 'Critique 1 (Pro)', configId: 'config_gemini_pro', systemPrompt: 'Critique the previous draft harshly. Identify logic gaps.', outputToChat: false }, position: { x: 250, y: 300 } },

    // Cycle 2
    { id: 'draft_2', type: 'default', data: { label: 'Draft 2 (Flash)', configId: 'config_gemini_flash', systemPrompt: 'Rewrite the answer incorporating the critique and the original prompt.', outputToChat: false }, position: { x: 250, y: 450 } },
    { id: 'crit_2', type: 'default', data: { label: 'Critique 2 (Pro)', configId: 'config_gemini_pro', systemPrompt: 'Critique the second draft. Look for stylistic issues.', outputToChat: false }, position: { x: 250, y: 600 } },

    // Final
    { id: 'final_draft', type: 'default', data: { label: 'Final Polish (Pro)', configId: 'config_gemini_pro', systemPrompt: 'Produce the final version based on all previous drafts and critiques.', outputToChat: false }, position: { x: 250, y: 750 } },
    { id: 'sink', type: 'output', data: { label: 'Final Result', configId: '', systemPrompt: '', outputToChat: true }, position: { x: 250, y: 900 } },
  ],
  edges: [
    { id: 'e1', source: 'source', target: 'draft_1' },

    { id: 'e2', source: 'draft_1', target: 'crit_1' },
    { id: 'e2_ctx', source: 'source', target: 'crit_1' },

    { id: 'e3', source: 'draft_1', target: 'draft_2' },
    { id: 'e4', source: 'crit_1', target: 'draft_2' },
    { id: 'e4_ctx', source: 'source', target: 'draft_2' },

    { id: 'e5', source: 'draft_2', target: 'crit_2' },
    { id: 'e5_ctx', source: 'source', target: 'crit_2' },

    { id: 'e6', source: 'draft_2', target: 'final_draft' },
    { id: 'e7', source: 'crit_2', target: 'final_draft' },
    { id: 'e7_ctx', source: 'source', target: 'final_draft' },

    { id: 'e8', source: 'final_draft', target: 'sink' },
  ]
};

const MULTI_MODEL_TEST_SCRIPT: Script = {
  id: 'script_multi_model',
  name: 'Multi-Model Arena',
  lastModified: Date.now(),
  nodes: [
    { id: 'source', type: 'input', data: { label: 'User Prompt', configId: '', systemPrompt: '', outputToChat: false }, position: { x: 400, y: 50 } },
    { id: 'ai_gemini', type: 'default', data: { label: 'Gemini', configId: 'config_gemini_flash', systemPrompt: 'You are Google Gemini. Answer concisely.', outputToChat: false }, position: { x: 100, y: 250 } },
    { id: 'ai_chatgpt', type: 'default', data: { label: 'ChatGPT', configId: 'config_gpt5', systemPrompt: 'You are OpenAI ChatGPT. Answer concisely.', outputToChat: false }, position: { x: 400, y: 250 } },
    { id: 'ai_claude', type: 'default', data: { label: 'Claude', configId: 'config_claude_haiku', systemPrompt: 'You are Anthropic Claude. Answer concisely.', outputToChat: false }, position: { x: 700, y: 250 } },
    { id: 'sink', type: 'output', data: { label: 'Combined Output', configId: '', systemPrompt: '', outputToChat: true }, position: { x: 400, y: 500 } },
  ],
  edges: [
    { id: 'e_s_g', source: 'source', target: 'ai_gemini' },
    { id: 'e_s_gpt', source: 'source', target: 'ai_chatgpt' },
    { id: 'e_s_c', source: 'source', target: 'ai_claude' },
    { id: 'e_g_sink', source: 'ai_gemini', target: 'sink' },
    { id: 'e_gpt_sink', source: 'ai_chatgpt', target: 'sink' },
    { id: 'e_c_sink', source: 'ai_claude', target: 'sink' },
  ]
};


export const INITIAL_SCRIPTS: Script[] = [
  BASIC_CHAT_SCRIPT,
  PANEL_OF_EXPERTS_SCRIPT,
  ITERATIVE_REFINEMENT_SCRIPT,
  MULTI_MODEL_TEST_SCRIPT
];