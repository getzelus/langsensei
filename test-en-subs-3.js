const youtubedl = require('youtube-dl-exec');

async function testHeaders() {
    const url = `https://www.youtube.com/watch?v=zMAgUP51HwU`;
    const ytInfo = await youtubedl(url, {
        dumpJson: true,
        skipDownload: true,
        subLang: 'all',
    });

    console.log("ytInfo HTTP Headers:", ytInfo.http_headers);

    if (ytInfo.requested_subtitles && ytInfo.requested_subtitles['en']) {
        const xmlUrl = ytInfo.requested_subtitles['en'].url;
        console.log("English XML URL:", xmlUrl);

        try {
            const xmlRes = await fetch(xmlUrl, {
                headers: ytInfo.http_headers || undefined
            });
            const xmlText = await xmlRes.text();
            console.log("English XML Snippet:");
            console.log(xmlText.substring(0, 300));
        } catch (e) {
            console.error("Fetch error:", e);
        }
    } else {
        console.log("No EN remote subs requested from yt-dlp.");
    }
}
testHeaders();
