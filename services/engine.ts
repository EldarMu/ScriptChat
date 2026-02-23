import { Edge, Node, getOutgoers, getIncomers } from 'reactflow';
import { AppNode, ModelConfig, Script } from '../types';
import { generateCompletion } from './geminiService';

export interface ExecutionContext {
  nodes: AppNode[];
  edges: Edge[];
  modelConfigs: ModelConfig[];
  userInput: string;
  updateNodeStatus: (nodeId: string, status: 'running' | 'completed' | 'error', output?: string) => void;
  appendMessage: (content: string, nodeId?: string, label?: string) => void;
  logActivity: (nodeId: string, nodeLabel: string, step: 'input' | 'process' | 'output' | 'error', content: string, details?: any) => void;
}

export const executeScript = async (ctx: ExecutionContext) => {
  const { nodes, edges, userInput, updateNodeStatus, appendMessage, logActivity, modelConfigs } = ctx;

  // 1. Initialize execution state
  // We use a local map to track outputs during this run because React state updates are async
  const nodeOutputs: Record<string, string> = {};
  const completedNodes = new Set<string>();
  // Prevent infinite retry loops
  const failedNodes = new Set<string>();

  // Find Source Node
  const sourceNode = nodes.find((n) => n.type === 'input');
  if (!sourceNode) {
    console.error("No source node found");
    return;
  }

  // Initialize Source
  nodeOutputs[sourceNode.id] = userInput;
  completedNodes.add(sourceNode.id);
  updateNodeStatus(sourceNode.id, 'completed', userInput);
  logActivity(sourceNode.id, sourceNode.data.label || 'Input', 'output', userInput, { note: 'Initial User Input' });

  // Queue for Breadth-First-ish traversal or dependency resolution
  let somethingExecuted = true;

  while (somethingExecuted) {
    somethingExecuted = false;

    // Find nodes that are NOT completed/failed but have ALL inputs completed
    const readyNodes = nodes.filter((node) => {
      if (completedNodes.has(node.id) || failedNodes.has(node.id)) return false;

      const incomingNodes = getIncomers(node, nodes, edges);
      // Orphan nodes don't run (except source)
      if (incomingNodes.length === 0) return false;

      const allInputsReady = incomingNodes.every((inNode) => completedNodes.has(inNode.id));
      return allInputsReady;
    });

    // Execute ready nodes
    // Note: In a real complex engine, we'd run these in parallel. 
    // Here we await sequentially or parallel-block to keep state management simple.
    for (const node of readyNodes) {
      somethingExecuted = true;
      updateNodeStatus(node.id, 'running');

      try {
        const incomers = getIncomers(node, nodes, edges);

        // Combine inputs: Simple concatenation with newlines
        // In the future, edges could carry types or labels to determine how to merge
        const combinedInput = incomers
          .map((inNode) => nodeOutputs[inNode.id])
          .join('\n\n---\n\n');

        let output = "";

        if (node.type === 'output') {
          // Sink Node: Just pass through and display
          output = combinedInput;
          logActivity(node.id, node.data.label, 'input', combinedInput, { source: 'Previous Nodes' });
          appendMessage(output, node.id, "Final Output");
          logActivity(node.id, node.data.label, 'output', output, { note: 'Displayed to user' });
        } else {
          // AI Node (or default)
          const configId = node.data.configId;
          const config = modelConfigs.find((c) => c.id === configId);

          if (!config) {
            throw new Error(`Configuration '${configId}' not found for node ${node.id}`);
          }

          const systemPrompt = node.data.systemPrompt;

          // Log Input
          logActivity(node.id, node.data.label, 'input', combinedInput, {
            systemPrompt,
            model: config.name,
            provider: config.provider
          });

          // Call AI Service
          output = await generateCompletion(config, combinedInput, systemPrompt);

          // Log Output
          logActivity(node.id, node.data.label, 'output', output, {
            model: config.model
          });

          if (node.data.outputToChat) {
            appendMessage(output, node.id, node.data.label || "Intermediate");
          }
        }

        // Save output and mark complete
        nodeOutputs[node.id] = output;
        completedNodes.add(node.id);
        updateNodeStatus(node.id, 'completed', output);

      } catch (error: any) {
        console.error(`Error executing node ${node.id}:`, error);

        // Mark as failed so we don't try again in the next loop iteration
        failedNodes.add(node.id);

        updateNodeStatus(node.id, 'error', error.message);
        appendMessage(`Error in ${node.data.label}: ${error.message}`, node.id, "Error");
        logActivity(node.id, node.data.label, 'error', error.message);
      }
    }
  }
};