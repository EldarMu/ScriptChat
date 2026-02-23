import React, { useState, useEffect } from 'react';
import { Layout, MessageSquare, Settings, Workflow, FolderOpen, ScrollText } from 'lucide-react';
import { ChatInterface } from './components/ChatInterface';
import { ConfigManager } from './components/ConfigManager';
import { FlowEditor } from './components/FlowEditor';
import { ScriptManager } from './components/ScriptManager';
import { LogViewer } from './components/LogViewer';
import { Script, ModelConfig, ChatMessage, ExecutionSession, LogEntry } from './types';
import { executeScript } from './services/engine';
import { DEFAULT_MODEL_CONFIGS, INITIAL_SCRIPTS } from './constants';
import { v4 as uuidv4 } from 'uuid';

type View = 'chat' | 'config' | 'editor' | 'scripts' | 'logs';

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<View>('chat');
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    return localStorage.getItem('app_theme') === 'dark';
  });

  // -- State Persistence --
  const [scripts, setScripts] = useState<Script[]>(() => {
    const saved = localStorage.getItem('app_scripts');
    if (saved) {
      const parsed = JSON.parse(saved);
      const existingIds = new Set(parsed.map((s: Script) => s.id));
      const missing = INITIAL_SCRIPTS.filter(s => !existingIds.has(s.id));
      return [...parsed, ...missing];
    }
    return INITIAL_SCRIPTS;
  });

  const [modelConfigs, setModelConfigs] = useState<ModelConfig[]>(() => {
    const saved = localStorage.getItem('app_model_configs');
    if (saved) {
      const parsed = JSON.parse(saved);
      const existingIds = new Set(parsed.map((c: ModelConfig) => c.id));
      const missing = DEFAULT_MODEL_CONFIGS.filter(c => !existingIds.has(c.id));
      return [...parsed, ...missing];
    }
    return DEFAULT_MODEL_CONFIGS;
  });

  const [activeScriptId, setActiveScriptId] = useState<string>(scripts[0]?.id || '');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isExecuting, setIsExecuting] = useState(false);

  // -- Logging State --
  const [sessions, setSessions] = useState<ExecutionSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | undefined>();

  // -- Effects for Persistence --
  useEffect(() => {
    localStorage.setItem('app_scripts', JSON.stringify(scripts));
  }, [scripts]);

  useEffect(() => {
    localStorage.setItem('app_model_configs', JSON.stringify(modelConfigs));
  }, [modelConfigs]);

  useEffect(() => {
    localStorage.setItem('app_theme', isDarkMode ? 'dark' : 'light');
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkMode]);

  // -- Validation Logic --
  const validateScript = (script: Script): string[] => {
    const errors: string[] = [];
    const configIds = new Set(modelConfigs.map(c => c.id));
    script.nodes.forEach(node => {
      // AI Nodes
      if (node.type === 'default') {
        if (!node.data.configId || !configIds.has(node.data.configId)) {
          errors.push(`Node '${node.data.label}' references a missing or invalid model configuration.`);
        }
      }
    });
    return errors;
  };

  // -- Handlers --
  const activeScript = scripts.find((s) => s.id === activeScriptId) || null;

  const handleSendMessage = async (text: string) => {
    if (!activeScript) return;

    // Run Validation
    const validationErrors = validateScript(activeScript);
    if (validationErrors.length > 0) {
      setMessages(prev => [
        ...prev,
        {
          id: uuidv4(),
          role: 'system',
          content: `Cannot execute script. Errors:\n${validationErrors.join('\n')}`,
          timestamp: Date.now()
        }
      ]);
      return;
    }

    // Initialize Logging Session
    const sessionId = uuidv4();
    const newSession: ExecutionSession = {
      id: sessionId,
      scriptId: activeScript.id,
      scriptName: activeScript.name,
      startTime: Date.now(),
      userPrompt: text,
      status: 'running',
      logs: []
    };
    setSessions(prev => [...prev, newSession]);
    // Auto-select the new session
    setActiveSessionId(sessionId);

    // Add User Message
    const userMsg: ChatMessage = {
      id: uuidv4(),
      role: 'user',
      content: text,
      timestamp: Date.now(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setIsExecuting(true);

    try {
      await executeScript({
        nodes: activeScript.nodes,
        edges: activeScript.edges,
        modelConfigs,
        userInput: text,
        updateNodeStatus: (nodeId, status, output) => {
          // Visual indicators can be hooked here
        },
        appendMessage: (content, nodeId, label) => {
          setMessages((prev) => [
            ...prev,
            {
              id: uuidv4(),
              role: 'assistant',
              content,
              timestamp: Date.now(),
              nodeId,
              nodeLabel: label
            }
          ]);
        },
        logActivity: (nodeId, nodeLabel, step, content, details) => {
          setSessions(prev => prev.map(s => {
            if (s.id === sessionId) {
              const newLog: LogEntry = {
                id: uuidv4(),
                nodeId,
                nodeLabel,
                step,
                content,
                timestamp: Date.now(),
                details
              };
              const isError = step === 'error';
              return {
                ...s,
                status: isError ? 'error' : s.status,
                logs: [...s.logs, newLog]
              };
            }
            return s;
          }));
        }
      });

      // Mark session complete if no error
      setSessions(prev => prev.map(s => {
        if (s.id === sessionId && s.status !== 'error') {
          return { ...s, status: 'completed', endTime: Date.now() };
        }
        return s;
      }));

    } catch (e: any) {
      console.error(e);
      setMessages(prev => [...prev, { id: uuidv4(), role: 'system', content: `Execution Error: ${e.message}`, timestamp: Date.now() }]);

      setSessions(prev => prev.map(s => {
        if (s.id === sessionId) {
          return { ...s, status: 'error', endTime: Date.now() };
        }
        return s;
      }));
    } finally {
      setIsExecuting(false);
    }
  };

  const handleResetChat = () => {
    // window.confirm is not supported in some embedded environments
    setMessages([]);
  };

  const handleSaveScript = (updatedScript: Script) => {
    setScripts(prev => prev.map(s => s.id === updatedScript.id ? updatedScript : s));
  };

  const handleSaveConfigs = (newConfigs: ModelConfig[]) => {
    setModelConfigs(newConfigs);
  };

  // -- Script Manager Handlers --
  const handleCreateScript = () => {
    const newScript: Script = {
      id: `script_${uuidv4()}`,
      name: 'New Untitled Script',
      lastModified: Date.now(),
      nodes: [
        { id: 'source', type: 'input', data: { label: 'User Input', configId: '', systemPrompt: '', outputToChat: false }, position: { x: 250, y: 100 } },
        { id: 'sink', type: 'output', data: { label: 'Final Output', configId: '', systemPrompt: '', outputToChat: true }, position: { x: 250, y: 500 } }
      ],
      edges: []
    };
    setScripts([...scripts, newScript]);
    setActiveScriptId(newScript.id);
    setCurrentView('editor');
  };

  const handleImportScript = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const content = e.target?.result as string;
        const importedScript = JSON.parse(content) as Script;

        // Basic structure check
        if (!importedScript.nodes || !importedScript.edges) {
          throw new Error("Invalid script format");
        }

        // Give a new ID to avoid collisions, or allow user to overwrite?
        // For safety in this MVP, we generate a new ID and append.
        importedScript.id = `script_${uuidv4()}`;
        importedScript.name = `${importedScript.name} (Imported)`;
        importedScript.lastModified = Date.now();

        setScripts(prev => [...prev, importedScript]);
        setActiveScriptId(importedScript.id);

        // Check validation immediately to warn user
        const errors = validateScript(importedScript);
        if (errors.length > 0) {
          alert(`Script imported with warnings:\n${errors.join('\n')}\nPlease check the Script Manager.`);
          setCurrentView('scripts');
        } else {
          alert('Script imported successfully!');
          setCurrentView('chat');
        }

      } catch (err) {
        alert("Failed to import script. Invalid JSON.");
        console.error(err);
      }
    };
    reader.readAsText(file);
  };

  const handleDeleteScript = (id: string) => {
    const newScripts = scripts.filter(s => s.id !== id);
    setScripts(newScripts);
    if (activeScriptId === id) {
      setActiveScriptId(newScripts[0]?.id || '');
    }
  };

  return (
    <div className={`flex h-screen w-full bg-slate-100 dark:bg-slate-950 overflow-hidden font-sans text-slate-900 dark:text-slate-100 ${isDarkMode ? 'dark' : ''}`}>

      {/* Sidebar Navigation */}
      <aside className="w-16 bg-slate-900 dark:bg-slate-950 flex flex-col items-center py-6 gap-6 shadow-xl z-20 border-r border-slate-800">
        <div className="p-2 bg-indigo-600 rounded-lg shadow-lg shadow-indigo-500/30 mb-4">
          <Workflow className="w-6 h-6 text-white" />
        </div>

        <nav className="flex flex-col gap-4 w-full px-2">
          <button
            onClick={() => setCurrentView('chat')}
            className={`p-3 rounded-xl transition-all ${currentView === 'chat' ? 'bg-white/10 text-white' : 'text-slate-400 hover:bg-white/5 hover:text-slate-200'}`}
            title="Chat Interface"
          >
            <MessageSquare className="w-6 h-6" />
          </button>

          <button
            onClick={() => setCurrentView('scripts')}
            className={`p-3 rounded-xl transition-all ${currentView === 'scripts' ? 'bg-white/10 text-white' : 'text-slate-400 hover:bg-white/5 hover:text-slate-200'}`}
            title="Script Manager"
          >
            <FolderOpen className="w-6 h-6" />
          </button>

          <button
            onClick={() => setCurrentView('editor')}
            className={`p-3 rounded-xl transition-all ${currentView === 'editor' ? 'bg-white/10 text-white' : 'text-slate-400 hover:bg-white/5 hover:text-slate-200'}`}
            title="Script Editor"
          >
            <Layout className="w-6 h-6" />
          </button>

          <button
            onClick={() => setCurrentView('logs')}
            className={`p-3 rounded-xl transition-all ${currentView === 'logs' ? 'bg-white/10 text-white' : 'text-slate-400 hover:bg-white/5 hover:text-slate-200'}`}
            title="Execution Logs"
          >
            <ScrollText className="w-6 h-6" />
          </button>

          <button
            onClick={() => setCurrentView('config')}
            className={`p-3 rounded-xl transition-all ${currentView === 'config' ? 'bg-white/10 text-white' : 'text-slate-400 hover:bg-white/5 hover:text-slate-200'}`}
            title="Model Settings"
          >
            <Settings className="w-6 h-6" />
          </button>
        </nav>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 relative overflow-hidden">
        {currentView === 'chat' && (
          <ChatInterface
            activeScript={activeScript}
            scripts={scripts}
            messages={messages}
            onSendMessage={handleSendMessage}
            isExecuting={isExecuting}
            onSelectScript={setActiveScriptId}
            validationErrors={activeScript ? validateScript(activeScript) : []}
            onCreateScript={handleCreateScript}
            onResetChat={handleResetChat}
          />
        )}

        {currentView === 'scripts' && (
          <ScriptManager
            scripts={scripts}
            modelConfigs={modelConfigs}
            activeScriptId={activeScriptId}
            onSelectScript={setActiveScriptId}
            onCreateScript={handleCreateScript}
            onImportScript={handleImportScript}
            onDeleteScript={handleDeleteScript}
            onNavigate={setCurrentView}
          />
        )}

        {currentView === 'logs' && (
          <LogViewer
            sessions={sessions}
            activeSessionId={activeSessionId}
            onSelectSession={setActiveSessionId}
            onClearLogs={() => setSessions([])}
          />
        )}

        {currentView === 'config' && (
          <ConfigManager
            configs={modelConfigs}
            onSaveConfigs={handleSaveConfigs}
            isDarkMode={isDarkMode}
            onToggleTheme={() => setIsDarkMode(!isDarkMode)}
          />
        )}

        {currentView === 'editor' && (
          <div className="h-full flex flex-col">
            <div className="bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 p-2 px-4 flex justify-between items-center shadow-sm z-10">
              <div className="flex items-center gap-2">
                <span className="text-slate-500 dark:text-slate-400 text-sm font-medium">Editing:</span>
                <select
                  className="text-sm font-bold bg-transparent border-none focus:ring-0 cursor-pointer hover:text-indigo-600 dark:hover:text-indigo-400 dark:text-slate-200"
                  value={activeScriptId}
                  onChange={(e) => setActiveScriptId(e.target.value)}
                >
                  {scripts.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>
              <div className="text-xs text-slate-400">
                {activeScript ? `Nodes: ${activeScript.nodes.length} | Edges: ${activeScript.edges.length}` : 'No script selected'}
              </div>
            </div>
            {activeScript ? (
              <FlowEditor
                script={activeScript}
                modelConfigs={modelConfigs}
                onSave={handleSaveScript}
              />
            ) : (
              <div className="flex items-center justify-center h-full text-slate-400 dark:text-slate-500">
                <div className="text-center">
                  <p className="mb-2">No script selected</p>
                  <button onClick={() => setCurrentView('scripts')} className="text-indigo-600 dark:text-indigo-400 hover:underline">Go to Scripts</button>
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
};

export default App;