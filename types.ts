import { Edge, Node } from 'reactflow';

export type Provider = 'google' | 'openai' | 'anthropic';

export interface ModelConfig {
  id: string;
  name: string;
  provider: Provider;
  model: string;
  // Optional in type, but effectively handled by env for Google
  apiKey?: string;
  temperature?: number;
  maxTokens?: number;
  topP?: number;
  topK?: number;
  responseFormat?: 'text' | 'json';
  jsonSchema?: string; // Stringified JSON schema
}

export interface AINodeData {
  label: string;
  configId: string;
  systemPrompt: string;
  outputToChat: boolean;
}

// Specific data types for our node usage
export type AppNode = Node<AINodeData>;

export interface Script {
  id: string;
  name: string;
  nodes: AppNode[];
  edges: Edge[];
  lastModified: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: number;
  // If coming from a specific node
  nodeId?: string;
  nodeLabel?: string;
}

export interface ExecutionState {
  isRunning: boolean;
  activeNodeIds: string[];
  completedNodeIds: string[];
  errors: Record<string, string>;
  nodeOutputs: Record<string, string>;
}

// -- Logging Types --

export interface LogEntry {
  id: string;
  nodeId: string;
  nodeLabel: string;
  step: 'input' | 'process' | 'output' | 'error';
  content: string;
  timestamp: number;
  // For extra metadata like system prompt, config name, etc.
  details?: Record<string, any>;
}

export interface ExecutionSession {
  id: string;
  scriptId: string;
  scriptName: string;
  startTime: number;
  endTime?: number;
  userPrompt: string;
  status: 'running' | 'completed' | 'error';
  logs: LogEntry[];
}
