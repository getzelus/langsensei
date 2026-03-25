"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Layers, Trash2 } from "lucide-react";
import JishoCard from "@/components/JishoCard";
import { getDeck, removeCard, DeckCard } from "@/lib/deckStore";

export default function DeckPage() {
    const [deck, setDeck] = useState<DeckCard[]>([]);

    useEffect(() => {
        setDeck(getDeck().sort((a, b) => b.addedAt - a.addedAt));
    }, []);

    const handleRemove = (word: string) => {
        removeCard(word);
        setDeck(getDeck().sort((a, b) => b.addedAt - a.addedAt));
    };

    return (
        <main className="min-h-screen p-4 md:p-8 max-w-5xl mx-auto flex flex-col gap-6">
            <header className="flex items-center justify-between glass shadow-xl p-4 rounded-2xl border border-white/10">
                <div className="flex items-center gap-4">
                    <Link href="/" className="p-2 bg-white/5 hover:bg-white/10 rounded-lg text-white/60 hover:text-white transition-colors border border-white/10">
                        <ArrowLeft size={20} />
                    </Link>
                    <div className="flex items-center gap-3">
                        <div className="bg-amber-500/20 p-2.5 rounded-xl text-amber-400 shadow-inner">
                            <Layers size={24} />
                        </div>
                        <h1 className="text-2xl font-bold text-white tracking-wide">My Flashcards</h1>
                    </div>
                </div>
                <div className="text-white/50 text-sm font-medium bg-black/40 px-3 py-1.5 rounded-lg border border-white/5">
                    {deck.length} words saved
                </div>
            </header>

            {deck.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20 glass-panel rounded-2xl border border-white/5 text-white/40">
                    <Layers size={64} className="mb-6 opacity-20" />
                    <p className="text-lg font-medium">Your deck is empty.</p>
                    <p className="text-sm mt-2 opacity-60">Return to the video and save some words to study later!</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {deck.map((card) => (
                        <div key={card.word} className="glass border border-white/5 hover:border-white/20 transition-colors p-4 rounded-xl relative group shadow-lg">
                            <button 
                                onClick={() => handleRemove(card.word)}
                                className="absolute top-3 right-3 p-1.5 text-white/20 hover:text-red-400 hover:bg-red-400/10 rounded-md transition-colors opacity-0 group-hover:opacity-100 z-10"
                                title="Remove from deck"
                            >
                                <Trash2 size={16} />
                            </button>
                            <JishoCard word={card.word} />
                        </div>
                    ))}
                </div>
            )}
        </main>
    );
}
