import React, { useState } from 'react';
import { Clock, CheckCircle2, AlertTriangle, ChevronRight, ChevronDown, Terminal, ArrowRight, BrainCircuit, Activity } from 'lucide-react';
import { ExecutionSession, LogEntry } from '../types';

interface LogViewerProps {
    sessions: ExecutionSession[];
    activeSessionId?: string;
    onSelectSession: (id: string) => void;
    onClearLogs: () => void;
}

export const LogViewer: React.FC<LogViewerProps> = ({ sessions, activeSessionId, onSelectSession, onClearLogs }) => {
    const activeSession = sessions.find(s => s.id === activeSessionId) || sessions[0];

    return (
        <div className="flex h-full bg-slate-100 dark:bg-slate-950">
            {/* Sidebar: Session List */}
            <div className="w-64 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-700 flex flex-col">
                <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center">
                    <h2 className="font-bold text-slate-700 dark:text-slate-200">Execution History</h2>
                    <button
                        onClick={onClearLogs}
                        className="text-xs text-red-500 hover:underline"
                    >
                        Clear All
                    </button>
                </div>
                <div className="overflow-y-auto flex-1 p-2 space-y-2">
                    {sessions.length === 0 && (
                        <div className="text-center text-xs text-slate-400 mt-4">No execution logs yet.</div>
                    )}
                    {[...sessions].reverse().map(session => (
                        <div
                            key={session.id}
                            onClick={() => onSelectSession(session.id)}
                            className={`p-3 rounded-lg cursor-pointer border transition-all ${activeSession?.id === session.id
                                    ? 'bg-indigo-50 border-indigo-200 dark:bg-indigo-900/30 dark:border-indigo-800'
                                    : 'bg-white border-transparent hover:bg-slate-50 dark:bg-slate-900 dark:hover:bg-slate-800'
                                }`}
                        >
                            <div className="flex justify-between items-start mb-1">
                                <span className="font-semibold text-xs text-slate-600 dark:text-slate-300 truncate max-w-[120px]">{session.scriptName}</span>
                                <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${session.status === 'completed' ? 'bg-green-100 text-green-700 dark:bg-green-900/50 dark:text-green-300' :
                                        session.status === 'error' ? 'bg-red-100 text-red-700 dark:bg-red-900/50 dark:text-red-300' :
                                            'bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300'
                                    }`}>
                                    {session.status}
                                </span>
                            </div>
                            <div className="text-xs text-slate-500 dark:text-slate-400 truncate mb-1">"{session.userPrompt}"</div>
                            <div className="text-[10px] text-slate-400 flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                {new Date(session.startTime).toLocaleTimeString()}
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Main: Timeline Detail */}
            <div className="flex-1 overflow-hidden flex flex-col bg-slate-50 dark:bg-slate-950">
                {activeSession ? (
                    <>
                        <div className="p-4 bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 shadow-sm">
                            <div className="flex items-center gap-2 mb-1">
                                <BrainCircuit className="w-5 h-5 text-indigo-500" />
                                <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100">{activeSession.scriptName}</h2>
                            </div>
                            <div className="text-sm text-slate-600 dark:text-slate-300">
                                <span className="font-semibold">Prompt:</span> {activeSession.userPrompt}
                            </div>
                        </div>

                        <div className="flex-1 overflow-y-auto p-6">
                            <div className="relative space-y-8 before:absolute before:inset-0 before:ml-5 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-slate-300 before:to-transparent dark:before:via-slate-700">
                                {GroupLogsByNode(activeSession.logs).map((nodeLog, index) => (
                                    <LogNodeGroup key={index} data={nodeLog} />
                                ))}
                            </div>

                            {activeSession.status === 'running' && (
                                <div className="flex justify-center mt-4">
                                    <div className="flex items-center gap-2 text-indigo-500 text-sm animate-pulse">
                                        <Activity className="w-4 h-4" /> Processing...
                                    </div>
                                </div>
                            )}
                        </div>
                    </>
                ) : (
                    <div className="flex flex-col items-center justify-center h-full text-slate-400">
                        <Terminal className="w-16 h-16 mb-4 opacity-20" />
                        <p>Select a session to view details</p>
                    </div>
                )}
            </div>
        </div>
    );
};

// -- Helpers & Subcomponents --

interface NodeLogGroup {
    nodeId: string;
    nodeLabel: string;
    entries: LogEntry[];
    hasError: boolean;
}

const GroupLogsByNode = (logs: LogEntry[]): NodeLogGroup[] => {
    const groups: NodeLogGroup[] = [];
    let currentGroup: NodeLogGroup | null = null;

    logs.forEach(log => {
        if (!currentGroup || currentGroup.nodeId !== log.nodeId) {
            currentGroup = {
                nodeId: log.nodeId,
                nodeLabel: log.nodeLabel,
                entries: [],
                hasError: false
            };
            groups.push(currentGroup);
        }
        currentGroup.entries.push(log);
        if (log.step === 'error') currentGroup.hasError = true;
    });

    return groups;
};

const LogNodeGroup: React.FC<{ data: NodeLogGroup }> = ({ data }) => {
    const [isOpen, setIsOpen] = useState(true);

    return (
        <div className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
            {/* Icon */}
            <div className="flex items-center justify-center w-10 h-10 rounded-full border-2 border-white dark:border-slate-900 bg-slate-100 dark:bg-slate-800 shadow shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 z-10">
                {data.hasError ? (
                    <AlertTriangle className="w-5 h-5 text-red-500" />
                ) : (
                    <CheckCircle2 className="w-5 h-5 text-indigo-500" />
                )}
            </div>

            {/* Card */}
            <div className="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
                <div
                    className="flex justify-between items-center cursor-pointer mb-2"
                    onClick={() => setIsOpen(!isOpen)}
                >
                    <div className="font-bold text-slate-800 dark:text-slate-100 text-sm flex items-center gap-2">
                        {data.nodeLabel}
                        {data.hasError && <span className="text-red-500 text-[10px] uppercase font-bold bg-red-100 dark:bg-red-900/30 px-1.5 py-0.5 rounded">Failed</span>}
                    </div>
                    <div className="text-slate-400">
                        {isOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                    </div>
                </div>

                {isOpen && (
                    <div className="space-y-4">
                        {data.entries.map((entry) => (
                            <LogStep key={entry.id} entry={entry} />
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

const LogStep: React.FC<{ entry: LogEntry }> = ({ entry }) => {
    const isInput = entry.step === 'input';
    const isOutput = entry.step === 'output';
    const isError = entry.step === 'error';
    const date = new Date(entry.timestamp);

    return (
        <div className="text-xs">
            <div className="flex items-center gap-1.5 mb-1 text-slate-500 dark:text-slate-400 font-mono uppercase tracking-wider text-[10px]">
                {isInput && <ArrowRight className="w-3 h-3" />}
                {isOutput && <ArrowRight className="w-3 h-3 rotate-180" />}
                {isError && <AlertTriangle className="w-3 h-3" />}
                {entry.step}
                <span className="ml-auto opacity-50">
                    {date.toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' })}.
                    {date.getMilliseconds().toString().padStart(3, '0')}
                </span>
            </div>

            <div className={`p-2 rounded border font-mono whitespace-pre-wrap max-h-60 overflow-y-auto ${isInput ? 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400' :
                    isOutput ? 'bg-indigo-50 dark:bg-indigo-900/10 border-indigo-100 dark:border-indigo-900/30 text-indigo-800 dark:text-indigo-200' :
                        isError ? 'bg-red-50 dark:bg-red-900/10 border-red-100 dark:border-red-900/30 text-red-600 dark:text-red-300' :
                            ''
                }`}>
                {entry.content}
            </div>

            {entry.details && Object.keys(entry.details).length > 0 && (
                <div className="mt-1 pl-2 border-l-2 border-slate-300 dark:border-slate-700">
                    {entry.details.systemPrompt && (
                        <div className="mb-1">
                            <span className="font-bold text-[10px] text-slate-500">System Prompt:</span>
                            <p className="text-slate-600 dark:text-slate-400 italic truncate">{entry.details.systemPrompt}</p>
                        </div>
                    )}
                    {entry.details.model && (
                        <div className="text-[10px] text-slate-500">
                            Model: {entry.details.model} ({entry.details.provider})
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
