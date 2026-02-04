import React, { useRef } from 'react';
import { FileJson, Plus, Trash2, Edit, MessageSquare, Download, Upload, AlertTriangle, FileText, CheckCircle2 } from 'lucide-react';
import { Button } from './UI';
import { Script, ModelConfig } from '../types';
import { v4 as uuidv4 } from 'uuid';

interface ScriptManagerProps {
  scripts: Script[];
  modelConfigs: ModelConfig[];
  activeScriptId: string;
  onSelectScript: (id: string) => void;
  onCreateScript: () => void;
  onImportScript: (file: File) => void;
  onDeleteScript: (id: string) => void;
  onNavigate: (view: 'chat' | 'editor') => void;
}

export const ScriptManager: React.FC<ScriptManagerProps> = ({
  scripts,
  modelConfigs,
  activeScriptId,
  onSelectScript,
  onCreateScript,
  onImportScript,
  onDeleteScript,
  onNavigate,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleExport = (script: Script) => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(script, null, 2));
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute("href", dataStr);
    downloadAnchorNode.setAttribute("download", `${script.name.replace(/\s+/g, '_')}.json`);
    document.body.appendChild(downloadAnchorNode);
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onImportScript(file);
    }
    // Reset value so same file can be selected again if needed
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const getValidationErrors = (script: Script): string[] => {
    const errors: string[] = [];
    const configIds = new Set(modelConfigs.map(c => c.id));
    
    script.nodes.forEach(node => {
      if (node.type === 'default') {
        const cfgId = node.data.configId;
        if (!cfgId) {
          errors.push(`Node "${node.data.label}" has no model assigned.`);
        } else if (!configIds.has(cfgId)) {
          errors.push(`Node "${node.data.label}" uses missing assistant (ID: ${cfgId}).`);
        }
      }
    });
    return errors;
  };

  return (
    <div className="flex flex-col h-full bg-slate-50 dark:bg-slate-900 p-6 overflow-y-auto transition-colors duration-200">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Script Manager</h2>
          <p className="text-slate-500 dark:text-slate-400">Create, load, and manage your conversation scripts.</p>
        </div>
        <div className="flex gap-3">
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleFileChange} 
            accept=".json" 
            className="hidden" 
          />
          <Button variant="outline" onClick={() => fileInputRef.current?.click()}>
            <Upload className="w-4 h-4 mr-2" />
            Import JSON
          </Button>
          <Button onClick={onCreateScript}>
            <Plus className="w-4 h-4 mr-2" />
            New Script
          </Button>
        </div>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {scripts.map((script) => {
          const errors = getValidationErrors(script);
          const isValid = errors.length === 0;
          const isActive = script.id === activeScriptId;

          return (
            <div 
              key={script.id} 
              className={`bg-white dark:bg-slate-800 rounded-xl border shadow-sm transition-all hover:shadow-md flex flex-col ${isActive ? 'border-indigo-500 ring-1 ring-indigo-500 dark:border-indigo-400 dark:ring-indigo-400' : 'border-slate-200 dark:border-slate-700'}`}
            >
              <div className="p-5 flex-1">
                <div className="flex justify-between items-start mb-3">
                  <div className="flex items-center gap-2">
                     <div className={`p-2 rounded-lg ${isValid ? 'bg-indigo-50 text-indigo-600 dark:bg-indigo-900/50 dark:text-indigo-400' : 'bg-red-50 text-red-600 dark:bg-red-900/50 dark:text-red-400'}`}>
                        <FileText className="w-5 h-5" />
                     </div>
                     <div>
                       <h3 className="font-semibold text-slate-800 dark:text-slate-100 truncate max-w-[150px]" title={script.name}>{script.name}</h3>
                       <p className="text-xs text-slate-500 dark:text-slate-400">{script.nodes.length} Nodes • {script.edges.length} Edges</p>
                     </div>
                  </div>
                  {isActive && <span className="text-[10px] bg-indigo-100 text-indigo-700 dark:bg-indigo-900 dark:text-indigo-300 px-2 py-1 rounded-full font-medium">Active</span>}
                </div>

                {!isValid && (
                  <div className="mb-4 bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-800 rounded-md p-3">
                    <div className="flex items-center gap-2 text-red-700 dark:text-red-300 text-xs font-bold mb-1">
                      <AlertTriangle className="w-3 h-3" />
                      Issues Found
                    </div>
                    <ul className="list-disc list-inside text-[10px] text-red-600 dark:text-red-400 space-y-0.5">
                      {errors.slice(0, 3).map((err, i) => <li key={i} className="truncate">{err}</li>)}
                      {errors.length > 3 && <li>+ {errors.length - 3} more issues</li>}
                    </ul>
                  </div>
                )}
                
                {isValid && (
                   <div className="mb-4 text-xs text-green-600 dark:text-green-400 flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" /> Ready to run
                   </div>
                )}
              </div>

              <div className="bg-slate-50 dark:bg-slate-900/50 p-3 border-t border-slate-100 dark:border-slate-700 rounded-b-xl flex justify-between items-center gap-2">
                <div className="flex gap-1">
                  <Button 
                    variant="ghost" 
                    className="h-8 w-8 p-0" 
                    title="Export to JSON"
                    onClick={() => handleExport(script)}
                  >
                    <Download className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                  </Button>
                  <Button 
                    variant="ghost" 
                    className="h-8 w-8 p-0 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20" 
                    title="Delete Script"
                    onClick={() => {
                        // Removed confirmation due to environment restrictions
                        onDeleteScript(script.id);
                    }}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
                
                <div className="flex gap-2">
                   <Button 
                     variant="outline" 
                     className="h-8 text-xs px-3"
                     onClick={() => {
                        onSelectScript(script.id);
                        onNavigate('editor');
                     }}
                   >
                     <Edit className="w-3 h-3 mr-1.5" /> Edit
                   </Button>
                   <Button 
                     variant="primary" 
                     className="h-8 text-xs px-3"
                     disabled={!isValid}
                     onClick={() => {
                        onSelectScript(script.id);
                        onNavigate('chat');
                     }}
                   >
                     <MessageSquare className="w-3 h-3 mr-1.5" /> Chat
                   </Button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {scripts.length === 0 && (
          <div className="flex flex-col items-center justify-center mt-12 text-slate-400 dark:text-slate-500">
             <FileJson className="w-16 h-16 mb-4 opacity-20" />
             <p className="mb-4">No scripts found.</p>
             <Button onClick={onCreateScript}>Create your first script</Button>
          </div>
      )}
    </div>
  );
};