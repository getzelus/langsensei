"use client";

import { useEffect, useState, useMemo } from "react";
import { getActiveCue, SubtitleCue } from "@/lib/subtitleParser";

interface SubtitleDisplayProps {
    time: number;
    jpCues: SubtitleCue[];
    roCues: SubtitleCue[];
    enCues: SubtitleCue[];
    showRomaji: boolean;
    showEn: boolean;
    onWordClick: (word: string, timecode: number, clientX: number, clientY: number) => void;
}

export default function SubtitleDisplay({ time, jpCues, roCues, enCues, showRomaji, showEn, onWordClick }: SubtitleDisplayProps) {
    const [syncOffset, setSyncOffset] = useState(0.0);

    const adjustedTime = time + syncOffset;
    const activeJp = getActiveCue(jpCues, adjustedTime);
    const activeRo = getActiveCue(roCues, adjustedTime);
    const activeEn = getActiveCue(enCues, adjustedTime);

    const segmentedJpWords = useMemo(() => {
        if (!activeJp?.text) return [];
        try {
            const segmenter = new Intl.Segmenter('ja-JP', { granularity: 'word' });
            return Array.from(segmenter.segment(activeJp.text)).map(s => s.segment);
        } catch (e) {
            return [activeJp.text];
        }
    }, [activeJp?.text]);

    const handleJpClick = (e: React.MouseEvent) => {
        const selection = window.getSelection()?.toString().trim();
        if (selection && activeJp) {
            onWordClick(selection, activeJp.startTime, e.clientX, e.clientY);
        } else if (activeJp) {
            // fallback to whole line if nothing selected
            onWordClick(activeJp.text, activeJp.startTime, e.clientX, e.clientY);
        }
    };

    return (
        <div className="glass-panel p-6 flex flex-col items-center justify-center gap-4 min-h-[160px] text-center w-full mb-6 relative group">
            {/* Sync Controls (visible on hover) */}
            <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-2 bg-white/10 rounded-lg p-1">
                <button
                    onClick={() => setSyncOffset(s => s - 0.25)}
                    className="w-6 h-6 flex items-center justify-center bg-white/10 hover:bg-white/20 rounded text-xs text-white"
                    title="Delay subtitles (-0.25s)"
                >
                    -
                </button>
                <span className="text-xs text-white/80 w-12 text-center">
                    {syncOffset > 0 ? '+' : ''}{syncOffset.toFixed(2)}s
                </span>
                <button
                    onClick={() => setSyncOffset(s => s + 0.25)}
                    className="w-6 h-6 flex items-center justify-center bg-white/10 hover:bg-white/20 rounded text-xs text-white"
                    title="Advance subtitles (+0.25s)"
                >
                    +
                </button>
            </div>

            {activeJp && (
                <div
                    className="flex flex-wrap items-center justify-center gap-x-1 cursor-pointer"
                    onClick={handleJpClick}
                    title="Click here for whole phrase, or click a word"
                >
                    {segmentedJpWords.map((word, idx) => (
                        <span 
                            key={idx}
                            className="text-4xl font-jp font-bold text-white hover:text-primary transition-colors text-glow inline-block"
                            onClick={(e) => {
                                e.stopPropagation();
                                const selection = window.getSelection()?.toString().trim();
                                if (selection && activeJp) {
                                    onWordClick(selection, activeJp.startTime, e.clientX, e.clientY);
                                } else if (activeJp) {
                                    // single word
                                    onWordClick(word, activeJp.startTime, e.clientX, e.clientY);
                                }
                            }}
                        >
                            {word}
                        </span>
                    ))}
                </div>
            )}
            
            {activeJp && (
                <button
                    onClick={(e) => {
                        e.stopPropagation();
                        onWordClick(activeJp.text, activeJp.startTime, e.clientX, e.clientY);
                    }}
                    className="opacity-0 group-hover:opacity-100 transition-opacity absolute top-1/2 left-4 -translate-y-1/2 text-xs bg-white/10 hover:bg-white/20 text-white/80 px-2 py-1 rounded"
                    title="Select entire phrase"
                >
                    [Select Phrase]
                </button>
            )}

            {showRomaji && activeRo && (
                <div className="text-xl text-white/80 font-medium font-sans">
                    {activeRo.text}
                </div>
            )}
            {showEn && activeEn && (
                <div className="text-lg text-white/60 font-sans">
                    {activeEn.text}
                </div>
            )}
            {!activeJp && !activeRo && !activeEn && (
                <div className="text-lg text-white/30 italic">No subtitles active</div>
            )}
        </div>
    );
}
