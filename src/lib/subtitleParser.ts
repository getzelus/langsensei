import Parser from "srt-parser-2";

export interface SubtitleCue {
    id: string;
    startTime: number;
    endTime: number;
    text: string;
}

export async function loadSubtitles(url: string): Promise<SubtitleCue[]> {
    try {
        const response = await fetch(url);
        if (!response.ok) throw new Error("Network response was not ok");
        const srtText = await response.text();
        const parser = new Parser();
        const parsed = parser.fromSrt(srtText);

        return parsed.map(cue => ({
            id: cue.id,
            startTime: cue.startSeconds,
            endTime: cue.endSeconds,
            text: cue.text
        }));
    } catch (error) {
        console.error("Failed to load subtitles:", error);
        return [];
    }
}

export function getActiveCue(cues: SubtitleCue[], time: number): SubtitleCue | null {
    return cues.find(c => time >= c.startTime && time <= c.endTime) || null;
}
