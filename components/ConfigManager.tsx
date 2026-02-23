import React, { useState } from 'react';
import { Plus, Trash2, Save, Key, Moon, Sun } from 'lucide-react';
import { Button, Input, Select } from './UI';
import { ModelConfig } from '../types';
import { v4 as uuidv4 } from 'uuid';

interface ConfigManagerProps {
  configs: ModelConfig[];
  onSaveConfigs: (configs: ModelConfig[]) => void;
  isDarkMode: boolean;
  onToggleTheme: () => void;
}

export const ConfigManager: React.FC<ConfigManagerProps> = ({ configs, onSaveConfigs, isDarkMode, onToggleTheme }) => {
  const [localConfigs, setLocalConfigs] = useState<ModelConfig[]>(configs);

  const handleAdd = () => {
    const newConfig: ModelConfig = {
      id: `config_${uuidv4().slice(0, 8)}`,
      name: 'New Model Config',
      provider: '' as any,
      model: '',
      apiKey: '',
      temperature: 1.0,
    };
    setLocalConfigs([...localConfigs, newConfig]);
  };

  const handleUpdate = (id: string, field: keyof ModelConfig, value: any) => {
    setLocalConfigs(
      localConfigs.map((c) => (c.id === id ? { ...c, [field]: value } : c))
    );
  };

  const handleDelete = (id: string) => {
    setLocalConfigs(localConfigs.filter((c) => c.id !== id));
  };

  const handleSave = () => {
    onSaveConfigs(localConfigs);
    alert('Configurations Saved!');
  };

  return (
    <div className="flex flex-col h-full bg-slate-50 dark:bg-slate-900 p-6 overflow-y-auto transition-colors duration-200">

      {/* Settings Header */}
      <div className="flex items-center justify-between mb-8 bg-white dark:bg-slate-800 p-4 rounded-lg border border-slate-200 dark:border-slate-700 shadow-sm">
        <div>
          <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100">Application Settings</h2>
          <p className="text-slate-500 dark:text-slate-400 text-sm">Appearance and global preferences</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-slate-600 dark:text-slate-300">Theme:</span>
          <Button variant="outline" onClick={onToggleTheme} className="w-10 h-10 p-0 rounded-full">
            {isDarkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
          </Button>
        </div>
      </div>

      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100">Model Manager</h2>
          <p className="text-slate-500 dark:text-slate-400 text-sm">Configure available AI models and presets</p>
        </div>
        <div className="flex gap-2">
          <Button onClick={handleAdd} variant="outline">
            <Plus className="w-4 h-4 mr-2" />
            Add Preset
          </Button>
          <Button onClick={handleSave}>
            <Save className="w-4 h-4 mr-2" />
            Save Changes
          </Button>
        </div>
      </div>

      <div className="grid gap-4">
        {localConfigs.map((config) => (
          <div key={config.id} className="bg-white dark:bg-slate-800 p-4 rounded-lg border border-slate-200 dark:border-slate-700 shadow-sm">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-4 items-end">

              <div className="lg:col-span-3">
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Preset Name</label>
                <Input
                  value={config.name}
                  onChange={(e) => handleUpdate(config.id, 'name', e.target.value)}
                />
              </div>

              <div className="lg:col-span-2">
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Provider</label>
                <Select
                  value={config.provider}
                  onChange={(e) => handleUpdate(config.id, 'provider', e.target.value)}
                >
                  <option value="" disabled>Select Provider</option>
                  <option value="google">Google</option>
                  <option value="openai">OpenAI</option>
                  <option value="anthropic">Anthropic</option>
                </Select>
              </div>

              <div className="lg:col-span-4">
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Model ID</label>
                <Input
                  value={config.model}
                  onChange={(e) => handleUpdate(config.id, 'model', e.target.value)}
                  placeholder="e.g. gemini-2.5-flash-preview"
                />
              </div>

              <div className="lg:col-span-3">
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1 flex items-center">
                  <Key className="w-3 h-3 mr-1" /> API Key
                </label>
                <Input
                  disabled={
                    (config.provider === 'google' && !!process.env.GEMINI_API_KEY) ||
                    (config.provider === 'openai' && !!process.env.OPENAI_API_KEY) ||
                    (config.provider === 'anthropic' && !!process.env.ANTHROPIC_API_KEY)
                  }
                  value={
                    (config.provider === 'google' && !!process.env.GEMINI_API_KEY) ||
                      (config.provider === 'openai' && !!process.env.OPENAI_API_KEY) ||
                      (config.provider === 'anthropic' && !!process.env.ANTHROPIC_API_KEY)
                      ? "Managed by Environment"
                      : config.apiKey || ''
                  }
                  onChange={(e) => handleUpdate(config.id, 'apiKey', e.target.value)}
                  type={
                    (config.provider === 'google' && !!process.env.GEMINI_API_KEY) ||
                      (config.provider === 'openai' && !!process.env.OPENAI_API_KEY) ||
                      (config.provider === 'anthropic' && !!process.env.ANTHROPIC_API_KEY)
                      ? "text"
                      : "password"
                  }
                  className={
                    (config.provider === 'google' && !!process.env.GEMINI_API_KEY) ||
                      (config.provider === 'openai' && !!process.env.OPENAI_API_KEY) ||
                      (config.provider === 'anthropic' && !!process.env.ANTHROPIC_API_KEY)
                      ? "bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400 italic"
                      : ""
                  }
                  placeholder={config.provider === 'openai' ? "sk-..." : "sk-ant-..."}
                />
              </div>

              {/* Common API Parameters */}
              <div className="lg:col-span-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mt-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Temperature</label>
                  <Input
                    type="number" step="0.1" min="0" max="2"
                    value={config.temperature ?? 1.0}
                    onChange={(e) => handleUpdate(config.id, 'temperature', parseFloat(e.target.value))}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Top P</label>
                  <Input
                    type="number" step="0.05" min="0" max="1"
                    value={config.topP ?? ''} placeholder="Default"
                    onChange={(e) => handleUpdate(config.id, 'topP', e.target.value ? parseFloat(e.target.value) : undefined)}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Top K</label>
                  <Input
                    type="number" step="1" min="1"
                    value={config.topK ?? ''} placeholder="Default"
                    onChange={(e) => handleUpdate(config.id, 'topK', e.target.value ? parseInt(e.target.value, 10) : undefined)}
                    disabled={config.provider === 'openai'}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Max Tokens</label>
                  <Input
                    type="number" step="1" min="1"
                    value={config.maxTokens ?? ''} placeholder="Default"
                    onChange={(e) => handleUpdate(config.id, 'maxTokens', e.target.value ? parseInt(e.target.value, 10) : undefined)}
                  />
                </div>
              </div>

              <div className="lg:col-span-12 mt-2">
                <div className="flex items-center gap-2 mb-2">
                  <input
                    type="checkbox"
                    id={`jsonMode-${config.id}`}
                    checked={config.responseFormat === 'json'}
                    onChange={(e) => handleUpdate(config.id, 'responseFormat', e.target.checked ? 'json' : 'text')}
                    className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 dark:bg-slate-700 dark:border-slate-600"
                  />
                  <label htmlFor={`jsonMode-${config.id}`} className="text-sm font-semibold text-slate-700 dark:text-slate-300">Enable JSON Mode</label>
                </div>
                {config.responseFormat === 'json' && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">JSON Schema (Optional)</label>
                    <textarea
                      value={config.jsonSchema || ''}
                      onChange={(e) => handleUpdate(config.id, 'jsonSchema', e.target.value)}
                      placeholder='{"type": "object", "properties": {...}}'
                      className="w-full min-h-[100px] text-xs font-mono p-2 rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100"
                    />
                  </div>
                )}
              </div>

              <div className="lg:col-span-12 flex justify-end">
                <Button variant="danger" onClick={() => handleDelete(config.id)} className="px-3">
                  <Trash2 className="w-4 h-4 mr-2" /> Delete
                </Button>
              </div>

            </div>
          </div>
        ))}

        {localConfigs.length === 0 && (
          <div className="text-center py-12 border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-lg">
            <p className="text-slate-400 dark:text-slate-500">No model configurations. Add one to get started.</p>
          </div>
        )}
      </div>
    </div>
  );
};