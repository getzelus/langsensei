const youtubedl = require('youtube-dl-exec');

async function testEn() {
    const url = `https://www.youtube.com/watch?v=zMAgUP51HwU`;
    const ytInfo = await youtubedl(url, {
        dumpJson: true,
        skipDownload: true,
        subLang: 'all',
    });

    if (ytInfo.automatic_captions && ytInfo.automatic_captions['en']) {
        const subFormats = ytInfo.automatic_captions['en'];
        const srv1 = subFormats.find((f) => f.ext === 'srv1' || f.url?.includes('fmt=srv1'));
        const xmlUrl = srv1 ? srv1.url : subFormats[0].url;
        console.log("English XML URL:", xmlUrl);

        try {
            const xmlRes = await fetch(xmlUrl, {
                headers: {
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko)',
                    'Accept-Language': 'en-US,en;q=0.9',
                }
            });
            const xmlText = await xmlRes.text();
            console.log("English XML Snippet:");
            console.log(xmlText.substring(0, 300));
        } catch (e) {
            console.error("Fetch error:", e);
        }
    } else {
        console.log("No EN automatic captions found.");
    }
}

testEn();
