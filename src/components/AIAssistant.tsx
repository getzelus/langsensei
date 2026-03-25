"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { Send, Loader2, BookOpen, BrainCircuit } from "lucide-react";

interface Message {
    role: "system" | "user" | "assistant";
    content: string;
}

interface AIAssistantProps {
    initialQuery?: string;
    onClearQuery: () => void;
}

// Global singleton to preserve Worker and VRAM across React strict mode double-mounts
// or unexpected Fast Refresh component unmounts.
let globalAiWorker: Worker | null = null;
let globalModelReady = false;

export default function AIAssistant({ initialQuery, onClearQuery }: AIAssistantProps) {
    const [messages, setMessages] = useState<Message[]>([]);
    const [input, setInput] = useState("");
    const [isLoading, setIsLoading] = useState(false);

    // Prefix Settings State
    const [useAutoPrefix, setUseAutoPrefix] = useState(true);
    const [prefixText, setPrefixText] = useState("Explique-moi en détail la grammaire et le sens de : ");

    const [isModelReady, setIsModelReady] = useState(globalModelReady);
    const [loadingMessage, setLoadingMessage] = useState("");

    const messagesEndRef = useRef<HTMLDivElement>(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages, loadingMessage]);

    // Initialize the Web Worker globally on mount
    useEffect(() => {
        if (!globalAiWorker) {
            globalAiWorker = new Worker(new URL("../lib/aiWorker.ts", import.meta.url), {
                type: "module"
            });
            setIsLoading(true);
            globalAiWorker.postMessage({ type: "init" });
        }

        const handleWorkerMessage = (e: MessageEvent) => {
            const { status, message, data, output, error } = e.data;

            switch (status) {
                case "loading":
                    setLoadingMessage(message || "Loading model...");
                    break;
                case "progress":
                    if (data && data.status === "progress") {
                        setLoadingMessage(`Downloading model: ${Math.round(data.progress)}%`);
                    }
                    break;
                case "ready":
                    globalModelReady = true;
                    setIsModelReady(true);
                    setLoadingMessage("");
                    setIsLoading(false);
                    break;
                case "generating":
                    setIsLoading(true);
                    break;
                case "complete":
                    setIsLoading(false);
                    if (output) {
                        setMessages(prev => [...prev, { role: "assistant", content: output }]);
                    }
                    break;
                case "error":
                    setIsLoading(false);
                    console.error("Worker Error:", error);
                    setMessages(prev => [...prev, { role: "assistant", content: `Error: ${error}` }]);
                    break;
            }
        };

        globalAiWorker.addEventListener("message", handleWorkerMessage);

        // If the worker is already ready from a previous mount, sync state immediately
        if (globalModelReady) {
            setIsModelReady(true);
            setIsLoading(false);
        }

        return () => {
            // Unbind listener on unmount, but NEVER terminate the worker itself!
            globalAiWorker?.removeEventListener("message", handleWorkerMessage);
        };
    }, []);

    // Load Prefix Preferences
    useEffect(() => {
        const savedUse = localStorage.getItem("ai_use_prefix");
        if (savedUse !== null) setUseAutoPrefix(savedUse === "true");
        
        const savedText = localStorage.getItem("ai_prefix_text");
        if (savedText !== null) setPrefixText(savedText);
    }, []);

    useEffect(() => {
        if (initialQuery) {
            if (useAutoPrefix) {
                setInput(`${prefixText}"${initialQuery}"`);
            } else {
                setInput(initialQuery);
            }
            onClearQuery();
        }
    }, [initialQuery, useAutoPrefix, prefixText, onClearQuery]);

    const handleSend = useCallback((text: string) => {
        if (!text.trim() || isLoading || !isModelReady) return;

        const newUserMessage: Message = { role: "user", content: text };

        // Include system prompt to guide behavior
        const systemPrompt: Message = {
            role: "system",
            content: "You are a helpful Japanese language teacher. Briefly explain the meaning, reading, and grammar of the Japanese words or phrases the user asks about."
        };

        const currentMessages = [...messages, newUserMessage];
        setMessages(currentMessages);
        setInput("");
        setIsLoading(true);

        // Send to Global Web Worker instead of API
        globalAiWorker?.postMessage({
            type: "generate",
            messages: [systemPrompt, ...currentMessages]
        });
    }, [messages, isLoading, isModelReady]);

    return (
        <div className="flex flex-col h-full glass-panel overflow-hidden border border-white/10 rounded-xl relative shadow-2xl">
            <div className="p-4 bg-white/5 border-b border-white/10 flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <BookOpen className="text-primary" />
                    <h2 className="text-lg font-semibold text-white">AI Sensei</h2>
                </div>
                {/* Model Status Indicator */}
                <div className="flex items-center gap-2 text-xs">
                    {isModelReady ? (
                        <span className="flex items-center gap-1 text-green-400">
                            <BrainCircuit size={14} /> Ready (Local)
                        </span>
                    ) : (
                        <span className="flex items-center gap-1 text-yellow-500 animate-pulse">
                            <Loader2 size={14} className="animate-spin" /> {loadingMessage || "Loading..."}
                        </span>
                    )}
                </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-4">
                {messages.length === 0 ? (
                    <div className="text-center text-white/50 my-auto p-6 space-y-4">
                        <p>Click a word in the subtitles or type a message below to ask about Japanese grammar and vocabulary.</p>
                        {!isModelReady && (
                            <p className="text-xs text-yellow-500/80">
                                The AI model is currently downloading into your browser. This may take a minute on the first run.
                            </p>
                        )}
                    </div>
                ) : (
                    messages.filter(m => m.role !== "system").map((msg, i) => (
                        <div key={i} className={`max-w-[85%] rounded-lg p-3 ${msg.role === "user"
                            ? "bg-primary/20 text-white self-end rounded-tr-none border border-primary/30"
                            : "bg-white/10 text-white/90 self-start rounded-tl-none border border-white/10"
                            }`}>
                            {msg.content}
                        </div>
                    ))
                )}
                {isLoading && isModelReady && (
                    <div className="bg-white/10 text-white/90 self-start rounded-lg rounded-tl-none p-3 border border-white/10 flex items-center gap-2">
                        <Loader2 className="w-4 h-4 animate-spin text-primary" />
                        Thinking...
                    </div>
                )}
                <div ref={messagesEndRef} />
            </div>

            <div className="bg-black/20 border-t border-white/10 flex flex-col">
                {/* Prefix Settings Bar */}
                <div className="p-3 border-b border-white/5 flex flex-col gap-2">
                    <div className="flex items-center gap-2">
                        <input 
                            type="checkbox" 
                            id="usePrefix"
                            checked={useAutoPrefix} 
                            onChange={(e) => {
                                setUseAutoPrefix(e.target.checked);
                                localStorage.setItem("ai_use_prefix", String(e.target.checked));
                            }} 
                            className="accent-primary w-3.5 h-3.5 cursor-pointer"
                        />
                        <label htmlFor="usePrefix" className="text-[10px] text-white/50 font-bold uppercase tracking-wider cursor-pointer hover:text-white transition-colors select-none">
                            Activer Phrase Prédéfinie
                        </label>
                    </div>
                    {useAutoPrefix && (
                        <input 
                            type="text" 
                            value={prefixText} 
                            onChange={(e) => {
                                setPrefixText(e.target.value);
                                localStorage.setItem("ai_prefix_text", e.target.value);
                            }} 
                            placeholder="Phrase à insérer avant le mot cliqué..."
                            className="bg-white/5 border border-white/10 rounded-md px-2.5 py-1.5 text-xs text-white placeholder:text-white/30 focus:outline-none focus:border-primary/50 transition-colors w-full"
                        />
                    )}
                </div>

                {/* Chat Form */}
                <form
                    onSubmit={(e) => { e.preventDefault(); handleSend(input); }}
                    className="flex gap-2 p-4"
                >
                    <input
                        type="text"
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        placeholder={isModelReady ? "Ask about grammar, meaning..." : "Waiting for model..."}
                        disabled={!isModelReady}
                        className="flex-1 bg-white/5 border border-white/10 rounded-lg px-4 py-2 text-white placeholder:text-white/30 focus:outline-none focus:border-primary/50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    />
                    <button
                        type="submit"
                        disabled={isLoading || !input.trim() || !isModelReady}
                        className="bg-primary hover:bg-primary/80 flex items-center justify-center text-white p-2 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed w-10 h-10"
                    >
                        <Send size={18} />
                    </button>
                </form>
            </div>
        </div>
    );
}
