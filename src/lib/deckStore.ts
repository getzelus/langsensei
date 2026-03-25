export interface DeckCard {
  word: string;
  addedAt: number;
}

export function getDeck(): DeckCard[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem("langsensei_deck");
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    return [];
  }
}

export function addCard(word: string) {
  const deck = getDeck();
  if (!deck.find(c => c.word === word)) {
    deck.push({ word, addedAt: Date.now() });
    localStorage.setItem("langsensei_deck", JSON.stringify(deck));
  }
}

export function removeCard(word: string) {
  const deck = getDeck();
  const filtered = deck.filter(c => c.word !== word);
  localStorage.setItem("langsensei_deck", JSON.stringify(filtered));
}

export function isCardSaved(word: string): boolean {
  const deck = getDeck();
  return !!deck.find(c => c.word === word);
}
