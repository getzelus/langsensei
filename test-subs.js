const youtubedl = require('youtube-dl-exec');

async function testApi() {
    try {
        const url = `https://www.youtube.com/watch?v=zMAgUP51HwU`;
        const ytInfo = await youtubedl(url, {
            dumpJson: true,
            skipDownload: true,
            subLangs: 'all',
        });

        console.log("ytInfo loaded. Keys:", Object.keys(ytInfo).length);

        const parseXmlToCues = async (xmlUrl) => {
            if (!xmlUrl) return [];
            try {
                const xmlRes = await fetch(xmlUrl);
                const xmlText = await xmlRes.text();

                const regex = /<text\s+start="([\d.]+)"\s+(?:dur="([\d.]+)")?[^>]*>([^<]+)<\/text>/g;
                const cues = [];
                let m;
                let id = 1;

                while ((m = regex.exec(xmlText)) !== null) {
                    const start = parseFloat(m[1]);
                    const dur = parseFloat(m[2] || "2.0");
                    const text = m[3];
                    cues.push({ id: id++, startTime: start });
                }
                return cues;
            } catch (err) {
                console.error("Error parsing cue track:", err);
                return [];
            }
        };

        const fetchLangCues = async (lang) => {
            if (ytInfo.subtitles && ytInfo.subtitles[lang]) {
                const subFormats = ytInfo.subtitles[lang];
                const srv1 = subFormats.find((f) => f.ext === 'srv1' || f.url?.includes('fmt=srv1'));
                const url = srv1 ? srv1.url : subFormats[0].url;
                return await parseXmlToCues(url);
            }
            if (ytInfo.automatic_captions && ytInfo.automatic_captions[lang]) {
                const subFormats = ytInfo.automatic_captions[lang];
                const srv1 = subFormats.find((f) => f.ext === 'srv1' || f.url?.includes('fmt=srv1'));
                const url = srv1 ? srv1.url : subFormats[0].url;
                return await parseXmlToCues(url);
            }
            if (lang === 'ja' && ytInfo.automatic_captions && ytInfo.automatic_captions['ja-orig']) {
                const subFormats = ytInfo.automatic_captions['ja-orig'];
                const srv1 = subFormats.find((f) => f.ext === 'srv1' || f.url?.includes('fmt=srv1'));
                const url = srv1 ? srv1.url : subFormats[0].url;
                return await parseXmlToCues(url);
            }
            return [];
        };

        const jaCues = await fetchLangCues('ja');
        const enCues = await fetchLangCues('en');

        console.log({ ja: jaCues.length, en: enCues.length });

    } catch (error) {
        console.error('API Error:', error);
    }
}

testApi();
