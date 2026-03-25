"use client";

import { useEffect, useRef, useMemo, useState } from "react";
import { SubtitleCue } from "@/lib/subtitleParser";
import JishoCard from "@/components/JishoCard";
import { ExternalLink, Bookmark, MessageCircle } from "lucide-react";
import { getDeck, addCard, removeCard } from "@/lib/deckStore";

interface SubtitleListProps {
    jpCues: SubtitleCue[];
    roCues: SubtitleCue[];
    enCues: SubtitleCue[];
    currentTime: number;
    isAutoScroll: boolean;
    showRomaji: boolean;
    showEn: boolean;
    selectedWord: string | null;
    selectedTimecode: number | null;
    onWordClick: (word: string, timecode: number, clientX: number, clientY: number) => void;
    onAskAI: (word: string) => void;
    onSeek: (time: number) => void;
}

export default function SubtitleList({ 
    jpCues, roCues, enCues, currentTime, isAutoScroll, 
    showRomaji, showEn, selectedWord, selectedTimecode, 
    onWordClick, onAskAI, onSeek 
}: SubtitleListProps) {
    const listRef = useRef<HTMLDivElement>(null);
    const [savedSet, setSavedSet] = useState<Set<string>>(new Set());

    // Initialize saved set
    useEffect(() => {
        setSavedSet(new Set(getDeck().map(c => c.word)));
    }, []);

    const toggleSave = (word: string) => {
        if (savedSet.has(word)) {
            removeCard(word);
            setSavedSet(prev => { const n = new Set(prev); n.delete(word); return n; });
        } else {
            addCard(word);
            setSavedSet(prev => { const n = new Set(prev); n.add(word); return n; });
        }
    };

    // Combine cues by overlapping timecodes instead of strict IDs
    const baseCues = useMemo(() => {
        return jpCues.map((jpCue) => {
            const midTime = jpCue.startTime + (jpCue.endTime - jpCue.startTime) / 2;
            
            const roCue = roCues.find(r => midTime >= r.startTime && midTime <= r.endTime)
                       || roCues.find(r => r.id === jpCue.id);
                       
            const enCue = enCues.find(e => midTime >= e.startTime && midTime <= e.endTime)
                       || enCues.find(e => e.id === jpCue.id);
                       
            return {
                id: jpCue.id,
                startTime: jpCue.startTime,
                endTime: jpCue.endTime,
                jpText: jpCue.text,
                roText: roCue?.text || "",
                enText: enCue?.text || "",
            };
        });
    }, [jpCues, roCues, enCues]);



    // Auto-scroll to active cue
    useEffect(() => {
        if (!isAutoScroll || !listRef.current) return;
        
        const container = listRef.current;
        const activeElement = container.querySelector('[data-active="true"]') as HTMLElement;
        
        if (activeElement) {
            const topPos = activeElement.offsetTop - (container.offsetHeight / 2) + (activeElement.offsetHeight / 2);
            container.scrollTo({ top: topPos, behavior: 'smooth' });
        }
    }, [currentTime, isAutoScroll]);

    const segmentJpText = (text: string) => {
        try {
            const segmenter = new Intl.Segmenter('ja-JP', { granularity: 'word' });
            return Array.from(segmenter.segment(text)).filter(s => s.isWordLike).map(s => s.segment);
        } catch (e) {
            return [text];
        }
    };

    return (
        <div className="flex flex-col h-full glass-panel overflow-hidden border border-white/10 rounded-xl relative shadow-2xl">
            <div ref={listRef} className="flex-1 overflow-y-auto p-4 flex flex-col gap-2">
                {baseCues.map((cue) => {
                    const isActive = currentTime >= cue.startTime && currentTime <= cue.endTime;
                    const isExpanded = selectedWord && selectedTimecode === cue.startTime;
                    return (
                    <div
                        key={cue.id}
                        data-active={isActive}
                        className={`p-3 rounded-lg border transition-all ${isActive
                            ? "bg-primary/20 border-primary shadow-lg shadow-primary/20"
                            : isExpanded
                            ? "bg-white/10 border-white/20 shadow-md"
                            : "bg-white/5 border-white/5"
                            }`}
                    >
                        {/* Timestamp button to seek */}
                        <div
                            className="text-xs text-primary/80 mb-2 hover:text-white hover:bg-primary/50 transition-colors inline-block cursor-pointer bg-white/5 px-2 py-1 rounded-md shadow-sm border border-white/5 relative group"
                            onClick={(e) => {
                                e.stopPropagation();
                                onSeek(cue.startTime);
                            }}
                            title="Play from this time"
                        >
                            <span className="opacity-0 group-hover:opacity-100 absolute -left-3 transition-opacity">▶</span>
                            {new Date(cue.startTime * 1000).toISOString().substring(14, 19)}
                        </div>

                        <div className="flex flex-wrap gap-x-1 mb-1 items-center">
                            {segmentJpText(cue.jpText).length > 0 ? segmentJpText(cue.jpText).map((word, idx) => (
                                <span
                                    key={idx}
                                    className="text-lg font-jp font-semibold text-white hover:text-primary transition-colors cursor-pointer"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        const selection = window.getSelection()?.toString().trim();
                                        if (selection) {
                                            onWordClick(selection, cue.startTime, e.clientX, e.clientY);
                                        } else {
                                            onWordClick(word, cue.startTime, e.clientX, e.clientY);
                                        }
                                    }}
                                >
                                    {word}
                                </span>
                            )) : (
                                <span
                                    className="text-lg font-jp font-semibold text-white cursor-pointer"
                                    onClick={(e) => onWordClick(cue.jpText, cue.startTime, e.clientX, e.clientY)}
                                >
                                    {cue.jpText}
                                </span>
                            )}
                        </div>

                        {showRomaji && <div className="text-sm text-white/70 mb-0.5">{cue.roText}</div>}
                        {showEn && <div className="text-xs text-white/50">{cue.enText}</div>}

                        {/* Translation Accordion Block */}
                        {isExpanded && (
                            <div className="mt-2 p-2 bg-black/50 border border-white/5 rounded-md animate-in fade-in slide-in-from-top-1 flex flex-col gap-2 w-full">
                                <JishoCard word={selectedWord!} />
                                
                                <div className="flex flex-wrap items-center gap-2 w-full">
                                    <button
                                        onClick={() => selectedWord && toggleSave(selectedWord)}
                                        className={`flex-1 min-w-[70px] flex items-center justify-center gap-1 text-[11px] font-bold px-2 py-1.5 rounded transition-all border ${
                                            selectedWord && savedSet.has(selectedWord)
                                            ? 'bg-amber-500/20 text-amber-200 border-amber-500/30 hover:bg-amber-500/30' 
                                            : 'bg-white/5 text-white/60 border-white/10 hover:bg-white/10 hover:text-white'
                                        }`}
                                    >
                                        <Bookmark size={12} fill={selectedWord && savedSet.has(selectedWord) ? "currentColor" : "none"} /> 
                                        {selectedWord && savedSet.has(selectedWord) ? "Saved" : "Save"}
                                    </button>
                                    <a
                                        href={`https://jisho.org/search/${encodeURIComponent(selectedWord)}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="flex-1 min-w-[90px] flex items-center justify-center gap-1 text-[11px] font-bold bg-secondary/20 hover:bg-secondary/30 text-secondary-foreground border border-secondary/30 px-2 py-1.5 rounded transition-colors"
                                    >
                                        <ExternalLink size={12} /> Jisho Pop-up
                                    </a>
                                </div>
                            </div>
                        )}
                    </div>
                )})}
            </div>
        </div>
    );
}
