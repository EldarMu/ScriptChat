import { Edge, Node } from 'reactflow';

export type Provider = 'google' | 'openai' | 'anthropic';

export interface ModelConfig {
  id: string;
  name: string;
  provider: Provider;
  model: string;
  apiKey?: string; // Optional in type, but effectively handled by env for Google
  parameters?: Record<string, any>;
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
  nodeId?: string; // If coming from a specific node
  nodeLabel?: string;
}

export interface ExecutionState {
  isRunning: boolean;
  activeNodeIds: string[];
  completedNodeIds: string[];
  errors: Record<string, string>;
  nodeOutputs: Record<string, string>;
}
