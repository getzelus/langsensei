import { NextResponse } from 'next/server';
import youtubedl from 'youtube-dl-exec';
import path from 'path';
import translate from 'google-translate-api-x';
// @ts-ignore
import Kuroshiro from 'kuroshiro';
// @ts-ignore
import KuromojiAnalyzer from 'kuroshiro-analyzer-kuromoji';

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const videoId = searchParams.get('videoId');

    if (!videoId) {
        return NextResponse.json({ error: 'Video ID is required' }, { status: 400 });
    }

    try {
        const url = `https://www.youtube.com/watch?v=${videoId}`;

        let ytInfo: any;
        try {
            ytInfo = await youtubedl(url, {
                dumpJson: true,
                skipDownload: true,
                subLang: 'all',  // Fixed from subLangs to subLang based on TS lint
            });
        } catch (ytError: any) {
            console.error("YTDL Error:", ytError);
            return NextResponse.json({ error: `YT-DLP Error: ${ytError.message || ytError}` }, { status: 500 });
        }

        const parseXmlToCues = async (xmlUrl: string) => {
            if (!xmlUrl) return [];
            try {
                const xmlRes = await fetch(xmlUrl, {
                    headers: {
                        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                        'Accept-Language': 'en-US,en;q=0.9',
                    }
                });
                const xmlText = await xmlRes.text();

                // Extremely simple and fast Regex XML parsing for <text start="1.5" dur="2.1">hello</text>
                const regex = /<text\s+start="([\d.]+)"\s+(?:dur="([\d.]+)")?[^>]*>([^<]+)<\/text>/g;
                const cues = [];
                let m;
                let id = 1;

                while ((m = regex.exec(xmlText)) !== null) {
                    const start = parseFloat(m[1]);
                    const dur = parseFloat(m[2] || "2.0");

                    const text = m[3]
                        .replace(/&amp;/g, '&')
                        .replace(/&lt;/g, '<')
                        .replace(/&gt;/g, '>')
                        .replace(/&quot;/g, '"')
                        .replace(/&#39;/g, "'")
                        .replace(/<[^>]+>/g, '') // remove inner formatting tags
                        .replace(/\n/g, ' ')
                        .trim();

                    if (text.length > 0) {
                        cues.push({
                            id: id++,
                            startTime: start,
                            endTime: start + dur,
                            text: text
                        });
                    }
                }
                return cues;
            } catch (err) {
                console.error("Error parsing cue track:", err);
                return [];
            }
        };

        const fetchLangCues = async (lang: string) => {
            // Check manual subs first
            if (ytInfo.subtitles && ytInfo.subtitles[lang]) {
                const subFormats = ytInfo.subtitles[lang];
                // srv1 is standard XML timedtext
                const srv1 = subFormats.find((f: any) => f.ext === 'srv1' || f.url?.includes('fmt=srv1'));
                const url = srv1 ? srv1.url : subFormats[0].url;
                return await parseXmlToCues(url);
            }
            // Check auto subs
            if (ytInfo.automatic_captions && ytInfo.automatic_captions[lang]) {
                const subFormats = ytInfo.automatic_captions[lang];
                const srv1 = subFormats.find((f: any) => f.ext === 'srv1' || f.url?.includes('fmt=srv1'));
                const url = srv1 ? srv1.url : subFormats[0].url;
                return await parseXmlToCues(url);
            }
            // Check fallback for 'ja' (like 'ja-orig')
            if (lang === 'ja' && ytInfo.automatic_captions && ytInfo.automatic_captions['ja-orig']) {
                const subFormats = ytInfo.automatic_captions['ja-orig'];
                const srv1 = subFormats.find((f: any) => f.ext === 'srv1' || f.url?.includes('fmt=srv1'));
                const url = srv1 ? srv1.url : subFormats[0].url;
                return await parseXmlToCues(url);
            }

            return [];
        };

        const jaCues = await fetchLangCues('ja');
        let enCues = await fetchLangCues('en');

        // Fallback: If YouTube blocks the EN auto-translation track (429 Too Many Requests),
        // we can generate it ourselves using the jaCues using a free Google Translate API wrapper.
        if (enCues.length === 0 && jaCues.length > 0) {
            console.log("EN track missing or blocked. Translating JA to EN natively...");
            try {
                // Batch translate to avoid URL length limits
                const BATCH_SIZE = 100;
                let newEnCues: any[] = [];
                for (let i = 0; i < jaCues.length; i += BATCH_SIZE) {
                    const batch = jaCues.slice(i, i + BATCH_SIZE);
                    const textsToTranslate = batch.map((c: any) => c.text);

                    const res: any = await translate(textsToTranslate, { to: 'en', from: 'ja' });

                    // res is an array of objects if textsToTranslate is an array
                    const translatedTexts = Array.isArray(res) ? res.map((r: any) => r.text) : [res.text];

                    batch.forEach((c: any, index: number) => {
                        newEnCues.push({
                            id: c.id,
                            startTime: c.startTime,
                            endTime: c.endTime,
                            text: translatedTexts[index] || c.text
                        });
                    });
                }
                enCues = newEnCues;
                console.log(`Successfully translated ${enCues.length} cues to English.`);
            } catch (tlError) {
                console.error("Auto-translation fallback failed:", tlError);
                // We just return the empty enCues if it fails completely
            }
        }

        // Generate Romaji internally
        let roCues: any[] = [];
        if (jaCues.length > 0) {
            console.log("Generating Romaji for JA cues...");
            try {
                const kuroshiro = new Kuroshiro();
                await kuroshiro.init(new KuromojiAnalyzer({
                    // NextJS sometimes loses track of the kuromoji dict during compilation.
                    // Providing a direct path relative to process.cwd() usually fixes the ENOENT error.
                    dictPath: path.join(process.cwd(), 'node_modules', 'kuromoji', 'dict')
                }));
                
                // Batch processing isn't strictly necessary for local kuroshiro, but mapping async takes a sec.
                for (const cue of jaCues) {
                    const roText = await kuroshiro.convert(cue.text, { mode: "spaced", to: "romaji" });
                    roCues.push({
                        id: cue.id,
                        startTime: cue.startTime,
                        endTime: cue.endTime,
                        text: roText
                    });
                }
                console.log(`Successfully generated ${roCues.length} Romaji cues.`);
            } catch (kuroError) {
                console.error("Kuroshiro Romaji generation failed:", kuroError);
            }
        }

        return NextResponse.json({
            title: ytInfo?.title || `YouTube Video (${videoId})`,
            ja: jaCues,
            en: enCues,
            ro: roCues
        });

    } catch (error: any) {
        console.error('YouTube Caption API error:', error.message || error);
        return NextResponse.json({ error: 'Failed to fetch YouTube captions' }, { status: 500 });
    }
}
