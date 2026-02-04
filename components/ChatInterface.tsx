import React, { useState, useRef, useEffect } from 'react';
import { Send, Cpu, MessageSquare, AlertCircle, Plus, Trash2 } from 'lucide-react';
import { Button, Input } from './UI';
import { ChatMessage, Script } from '../types';

interface ChatInterfaceProps {
  activeScript: Script | null;
  scripts: Script[];
  messages: ChatMessage[];
  onSendMessage: (text: string) => void;
  isExecuting: boolean;
  onSelectScript: (scriptId: string) => void;
  validationErrors?: string[];
  onCreateScript?: () => void;
  onResetChat: () => void;
}

export const ChatInterface: React.FC<ChatInterfaceProps> = ({
  activeScript,
  scripts,
  messages,
  onSendMessage,
  isExecuting,
  onSelectScript,
  validationErrors = [],
  onCreateScript,
  onResetChat
}) => {
  const [input, setInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isExecuting || !activeScript || validationErrors.length > 0) return;
    onSendMessage(input);
    setInput('');
  };

  return (
    <div className="flex flex-col h-full bg-slate-50 dark:bg-slate-900 transition-colors duration-200">
      {/* Header */}
      <div className="flex items-center justify-between p-4 bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 shadow-sm">
        <div className="flex items-center gap-2">
          <div className="p-2 bg-indigo-100 dark:bg-indigo-900/50 rounded-lg">
             <MessageSquare className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
          </div>
          <div>
            <h2 className="font-semibold text-slate-800 dark:text-slate-100">Script Chat</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">Run your conversation scripts</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
            <div className="w-64">
                <select 
                    className="w-full text-sm border-slate-300 dark:border-slate-600 rounded-md shadow-sm p-2 bg-slate-50 dark:bg-slate-700 dark:text-slate-200 border focus:ring-indigo-500 focus:border-indigo-500"
                    value={activeScript?.id || ''}
                    onChange={(e) => onSelectScript(e.target.value)}
                >
                    <option value="" disabled>Select a Script...</option>
                    {scripts.map(s => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                </select>
            </div>
            {onCreateScript && (
                <Button variant="outline" className="px-2" onClick={onCreateScript} title="New Script">
                    <Plus className="w-4 h-4" />
                </Button>
            )}
            <Button variant="outline" className="px-2 text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 dark:border-slate-600" onClick={onResetChat} title="Reset Chat History">
              <Trash2 className="w-4 h-4" />
            </Button>
        </div>
      </div>

      {/* Validation Banner */}
      {validationErrors.length > 0 && (
          <div className="bg-red-50 dark:bg-red-900/30 border-b border-red-200 dark:border-red-800 p-4 text-sm text-red-700 dark:text-red-300">
             <div className="flex items-center gap-2 font-bold mb-1">
                <AlertCircle className="w-4 h-4" />
                Script Configuration Error
             </div>
             <p className="mb-2">This script uses assistants (models) that are not currently configured:</p>
             <ul className="list-disc list-inside text-xs opacity-80 pl-2">
                {validationErrors.map((err, i) => <li key={i}>{err}</li>)}
             </ul>
             <p className="mt-2 text-xs italic">Please update the script in the Editor or add the missing assistants in settings.</p>
          </div>
      )}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-slate-400 dark:text-slate-500">
            <Cpu className="w-12 h-12 mb-2 opacity-50" />
            <p>Select a script and start chatting.</p>
          </div>
        )}
        
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[80%] rounded-2xl px-4 py-3 shadow-sm ${
                msg.role === 'user'
                  ? 'bg-indigo-600 text-white rounded-br-none'
                  : (msg.role === 'system' 
                        ? 'bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-300 border border-red-100 dark:border-red-800' 
                        : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 rounded-bl-none')
              }`}
            >
              {msg.nodeLabel && msg.role !== 'user' && msg.role !== 'system' && (
                <div className="text-[10px] font-bold uppercase tracking-wider opacity-50 mb-1">
                  Node: {msg.nodeLabel}
                </div>
              )}
              <div className="whitespace-pre-wrap text-sm leading-relaxed">{msg.content}</div>
            </div>
          </div>
        ))}
        {isExecuting && (
          <div className="flex justify-start">
            <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl rounded-bl-none px-4 py-3 shadow-sm">
              <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400 text-sm">
                <div className="w-2 h-2 bg-indigo-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                <div className="w-2 h-2 bg-indigo-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                <div className="w-2 h-2 bg-indigo-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                <span className="ml-2">Processing Graph...</span>
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="p-4 bg-white dark:bg-slate-800 border-t border-slate-200 dark:border-slate-700">
        <form onSubmit={handleSubmit} className="flex gap-2">
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={activeScript ? (validationErrors.length > 0 ? "Fix script errors to chat..." : "Type a message...") : "Select a script to start"}
            disabled={!activeScript || isExecuting || validationErrors.length > 0}
            className="flex-1"
          />
          <Button type="submit" disabled={!activeScript || isExecuting || !input.trim() || validationErrors.length > 0}>
            <Send className="w-4 h-4 mr-2" />
            Send
          </Button>
        </form>
        {!activeScript && (
          <div className="mt-2 text-xs text-amber-600 dark:text-amber-500 flex items-center">
             <AlertCircle className="w-3 h-3 mr-1" />
             Please select a script from the dropdown above.
          </div>
        )}
      </div>
    </div>
  );
};