import React, { useState, useCallback, useEffect } from 'react';
import ReactFlow, {
  Controls,
  Background,
  useNodesState,
  useEdgesState,
  addEdge,
  Connection,
  Edge,
  Node,
  Panel,
  ReactFlowProvider,
  Handle,
  Position,
  NodeProps
} from 'reactflow';
import { Save, Plus, AlertTriangle } from 'lucide-react';
import { Button, Input, Textarea, Select } from './UI';
import { Script, ModelConfig, AppNode, AINodeData } from '../types';
import { v4 as uuidv4 } from 'uuid';

// -- Custom Nodes --

// Style helpers
const handleStyle = { width: '12px', height: '12px' };

const InputNode = ({ data }: NodeProps<AINodeData>) => (
  <div className="h-full min-w-[150px] px-4 py-3 shadow-md rounded-md bg-white dark:bg-slate-800 border-l-4 border-indigo-500 flex flex-col justify-center relative">
    <div className="font-bold text-slate-800 dark:text-slate-100 text-sm">User Input</div>
    <div className="text-xs text-slate-500 dark:text-slate-400">Source</div>
    {/* Source on Bottom */}
    <Handle
      type="source"
      position={Position.Bottom}
      className="bg-indigo-500 !w-4 !h-4 border-2 border-white dark:border-slate-800"
    />
  </div>
);

const OutputNode = ({ data }: NodeProps<AINodeData>) => (
  <div className="h-full min-w-[150px] px-4 py-3 shadow-md rounded-md bg-white dark:bg-slate-800 border-r-4 border-green-500 flex flex-col justify-center relative">
    {/* Target on Top */}
    <Handle
      type="target"
      position={Position.Top}
      className="bg-green-500 !w-4 !h-4 border-2 border-white dark:border-slate-800"
    />
    <div className="font-bold text-slate-800 dark:text-slate-100 text-sm text-right">User Output</div>
    <div className="text-xs text-slate-500 dark:text-slate-400 text-right">Sink</div>
  </div>
);

const DefaultAINode = ({ data }: NodeProps<AINodeData>) => {
  const isError = (data as any).isConfigInvalid;

  return (
    <div className={`relative h-auto min-w-[200px] max-w-[300px] px-4 py-4 shadow-md rounded-md bg-white dark:bg-slate-800 border-t-4 ${isError ? 'border-red-500 ring-2 ring-red-200 dark:ring-red-900' : 'border-blue-500'}`}>
      {/* Target on Top */}
      <Handle
        type="target"
        position={Position.Top}
        className="bg-slate-400 dark:bg-slate-500 !w-4 !h-4 border-2 border-white dark:border-slate-800"
      />

      <div className="flex justify-between items-start mb-2">
        <div className="font-bold text-slate-800 dark:text-slate-100 text-sm">{data.label}</div>
        {isError && <AlertTriangle className="w-4 h-4 text-red-500" />}
      </div>

      <div className={`text-xs mb-2 break-words ${isError ? 'text-red-600 dark:text-red-400 font-semibold' : 'text-slate-500 dark:text-slate-400'}`}>
        {isError ? 'Config Missing/Invalid' : (data.configId ? 'Config Set' : 'Config Missing')}
      </div>

      {data.outputToChat && (
        <div className="text-[10px] bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300 px-2 py-0.5 rounded inline-block">Visible in Chat</div>
      )}

      {/* Source on Bottom */}
      <Handle
        type="source"
        position={Position.Bottom}
        className="bg-slate-400 dark:bg-slate-500 !w-4 !h-4 border-2 border-white dark:border-slate-800"
      />
    </div>
  );
};

const nodeTypes = {
  input: InputNode,
  output: OutputNode,
  default: DefaultAINode,
};

// -- Editor Component --

interface FlowEditorProps {
  script: Script;
  modelConfigs: ModelConfig[];
  onSave: (script: Script) => void;
}

const EditorInner: React.FC<FlowEditorProps> = ({ script, modelConfigs, onSave }) => {
  // Inject validation status into nodes for display
  const configIds = new Set(modelConfigs.map(c => c.id));
  const nodesWithValidation = script.nodes.map(node => {
    if (node.type === 'default') {
      const isInvalid = !node.data.configId || !configIds.has(node.data.configId);
      return {
        ...node,
        data: { ...node.data, isConfigInvalid: isInvalid }
      };
    }
    return node;
  });

  const [nodes, setNodes, onNodesChange] = useNodesState(nodesWithValidation);
  const [edges, setEdges, onEdgesChange] = useEdgesState(script.edges);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);

  // Update internal state when script prop changes
  useEffect(() => {
    // Re-run validation mapping
    const reMappedNodes = script.nodes.map(node => {
      if (node.type === 'default') {
        const isInvalid = !node.data.configId || !configIds.has(node.data.configId);
        return {
          ...node,
          data: { ...node.data, isConfigInvalid: isInvalid }
        };
      }
      return node;
    });
    setNodes(reMappedNodes);
    setEdges(script.edges);
    setSelectedNodeId(null);
  }, [script.id, script.nodes, script.edges, modelConfigs]);

  const onConnect = useCallback((params: Connection) => setEdges((eds) => addEdge(params, eds)), [setEdges]);

  const handleAddNode = () => {
    const id = `node_${uuidv4().slice(0, 8)}`;
    const newNode: AppNode = {
      id,
      type: 'default',
      position: { x: 300, y: 300 },
      data: {
        label: 'New AI Node',
        // Default to first available or empty
        configId: modelConfigs[0]?.id || '',
        systemPrompt: 'You are a helpful assistant.',
        outputToChat: false,
      },
    };
    setNodes((nds) => [...nds, newNode]);
    setSelectedNodeId(id);
  };

  const handleSave = () => {
    // Strip validation flags before saving
    const cleanNodes = nodes.map(n => {
      const { isConfigInvalid, ...restData } = (n.data as any);
      return { ...n, data: restData };
    });

    const updatedScript: Script = {
      ...script,
      nodes: cleanNodes as AppNode[],
      edges,
      lastModified: Date.now(),
    };
    onSave(updatedScript);
    alert('Script Saved!');
  };

  const handleNodeClick = (_: React.MouseEvent, node: Node) => {
    setSelectedNodeId(node.id);
  };

  const handlePaneClick = () => {
    setSelectedNodeId(null);
  };

  // Node Property Editing
  const updateSelectedNode = (field: keyof AINodeData, value: any) => {
    setNodes((nds) =>
      nds.map((node) => {
        if (node.id === selectedNodeId) {
          return {
            ...node,
            data: { ...node.data, [field]: value },
          };
        }
        return node;
      })
    );
  };

  const selectedNode = nodes.find((n) => n.id === selectedNodeId);

  return (
    <div className="flex h-full w-full bg-slate-200 dark:bg-slate-900">
      <div className="flex-1 h-full relative">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          nodeTypes={nodeTypes}
          onNodeClick={handleNodeClick}
          onPaneClick={handlePaneClick}
          fitView
        >
          <Background color="#94a3b8" gap={16} className="dark:opacity-20" />
          <Controls className="dark:bg-slate-800 dark:border-slate-700 dark:fill-white [&>button]:dark:bg-slate-800 [&>button]:dark:border-slate-700 [&>button]:dark:fill-slate-200" />
          <Panel position="top-right" className="flex gap-2">
            <Button onClick={handleAddNode} variant="secondary" className="shadow-lg">
              <Plus className="w-4 h-4 mr-2" /> Add AI Node
            </Button>
            <Button onClick={handleSave} className="shadow-lg">
              <Save className="w-4 h-4 mr-2" /> Save Script
            </Button>
          </Panel>
        </ReactFlow>
      </div>

      {/* Property Sidebar */}
      {selectedNode && (
        <div className="w-80 bg-white dark:bg-slate-800 border-l border-slate-200 dark:border-slate-700 p-6 flex flex-col gap-4 overflow-y-auto z-10 shadow-xl">
          <h3 className="font-bold text-lg border-b dark:border-slate-700 pb-2 mb-2 text-slate-800 dark:text-slate-100">Node Properties</h3>
          <div className="text-xs text-slate-400 font-mono mb-2">ID: {selectedNode.id}</div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Label</label>
            <Input
              value={selectedNode.data.label}
              onChange={(e) => updateSelectedNode('label', e.target.value)}
            />
          </div>

          {selectedNode.type === 'default' && (
            <>
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Model Config</label>
                <Select
                  value={selectedNode.data.configId}
                  onChange={(e) => updateSelectedNode('configId', e.target.value)}
                  className={(selectedNode.data as any).isConfigInvalid ? 'border-red-500 bg-red-50 dark:bg-red-900/20' : ''}
                >
                  <option value="" disabled>Select a config...</option>
                  {modelConfigs.map((c) => (
                    <option key={c.id} value={c.id}>{c.name} ({c.model})</option>
                  ))}
                  {(selectedNode.data as any).isConfigInvalid && selectedNode.data.configId && (
                    <option value={selectedNode.data.configId} disabled>Missing: {selectedNode.data.configId}</option>
                  )}
                </Select>
                {(selectedNode.data as any).isConfigInvalid && (
                  <p className="text-xs text-red-500 dark:text-red-400 mt-1">Selected model configuration was not found.</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">System Prompt</label>
                <Textarea
                  className="min-h-[150px] font-mono text-xs"
                  value={selectedNode.data.systemPrompt}
                  onChange={(e) => updateSelectedNode('systemPrompt', e.target.value)}
                />
              </div>

              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="outputToChat"
                  checked={selectedNode.data.outputToChat}
                  onChange={(e) => updateSelectedNode('outputToChat', e.target.checked)}
                  className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 dark:bg-slate-700 dark:border-slate-600"
                />
                <label htmlFor="outputToChat" className="text-sm text-slate-700 dark:text-slate-300">Show output in chat</label>
              </div>
            </>
          )}

          {selectedNode.type === 'input' && (
            <p className="text-sm text-slate-500 dark:text-slate-400 italic mt-4">
              This is the starting point. It receives the user's message from the chat window.
            </p>
          )}
          {selectedNode.type === 'output' && (
            <p className="text-sm text-slate-500 dark:text-slate-400 italic mt-4">
              This is the endpoint. Text reaching here is displayed as the final response.
            </p>
          )}

          <div className="mt-auto pt-4">
            <Button
              variant="danger"
              className="w-full"
              onClick={() => {
                setNodes((nds) => nds.filter((n) => n.id !== selectedNodeId));
                setSelectedNodeId(null);
              }}
              disabled={selectedNode.type === 'input' || selectedNode.type === 'output'}
            >
              Delete Node
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};

export const FlowEditor = (props: FlowEditorProps) => (
  <ReactFlowProvider>
    <EditorInner {...props} />
  </ReactFlowProvider>
);