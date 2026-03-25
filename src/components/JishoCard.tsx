"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";

interface JishoCardProps {
    word: string;
}

interface JishoData {
    japanese: { word?: string; reading?: string }[];
    senses: { english_definitions: string[]; parts_of_speech: string[] }[];
}

export default function JishoCard({ word }: JishoCardProps) {
    const [data, setData] = useState<JishoData | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState(false);

    useEffect(() => {
        if (!word) return;

        let isMounted = true;
        setIsLoading(true);
        setError(false);
        setData(null);

        fetch(`/api/jisho?keyword=${encodeURIComponent(word)}`)
            .then(res => res.json())
            .then(json => {
                if (isMounted) {
                    if (json && json.data && json.data.length > 0) {
                        setData(json.data[0]); // Take the top result
                    } else {
                        setData(null);
                    }
                    setIsLoading(false);
                }
            })
            .catch(() => {
                if (isMounted) {
                    setError(true);
                    setIsLoading(false);
                }
            });

        return () => { isMounted = false; };
    }, [word]);

    if (!word) return null;

    if (isLoading) {
        return (
            <div className="flex items-center gap-2 flex-1 text-white/40 text-[11px]">
                <Loader2 className="animate-spin w-3 h-3" /> Fetching dictionary...
            </div>
        );
    }

    if (error) {
        return (
            <div className="flex-1 text-red-400 text-[11px]">Failed to load API.</div>
        );
    }

    if (!data) {
        return (
            <div className="flex-1 text-white/40 text-[11px]">No direct definitions found.</div>
        );
    }

    const { japanese, senses } = data;
    const topJapanese = japanese?.[0];
    const topSense = senses?.[0];

    return (
        <div className="flex flex-col gap-0.5 w-full flex-1 min-w-0">
            <div className="flex items-baseline gap-1.5 flex-wrap">
                <span className="text-base font-bold text-white font-jp">{topJapanese?.word || word}</span>
                {topJapanese?.reading && <span className="text-[11px] text-secondary font-jp">[{topJapanese.reading}]</span>}
                {topSense?.parts_of_speech?.[0] && (
                    <span className="text-[9px] uppercase text-white/40 ml-1">
                        {topSense.parts_of_speech[0]}
                    </span>
                )}
            </div>

            <div className="text-[13px] text-white/90 leading-snug">
                {topSense?.english_definitions?.join(", ")}
            </div>
            
            {senses && senses.length > 1 && (
                <div className="text-xs text-white/50 mt-1 italic">
                    Also: {senses.slice(1, 3).map(s => s.english_definitions.join(", ")).join(" | ")}
                </div>
            )}
        </div>
    );
}
