const youtubedl = require('youtube-dl-exec');

async function testEnYtDlp() {
    const url = `https://www.youtube.com/watch?v=zMAgUP51HwU`;

    console.log("Downloading metadata and subs...");
    try {
        const ytInfo = await youtubedl(url, {
            skipDownload: true,
            writeAutoSubs: true,
            subLang: 'en,ja',
            subFormat: 'srv1', // xml format
            dumpJson: true
        });

        console.log("Info returned!");
        // If writeAutoSubs is true, does dumpJson include the subtitle content?
        // yt-dlp usually writes them to disk. Let's see if the JSON has them embedded or if we should just write them locally and parse it.

        let foundEn = false;

        // Wait, yt-dlp also has a `--dump-json` which just dumps metadata.
        // If we want to capture the actual subtitle content without writing to disk, yt-dlp can output it to stdout... wait, no, yt-dlp doesn't easily output subs to stdout along with json.

        console.log("Keys:", Object.keys(ytInfo).length);
        if (ytInfo.requested_subtitles) {
            console.log("Requested subs keys:", Object.keys(ytInfo.requested_subtitles));
            // Let's print the actual text if it's there
            // Usually yt-dlp writes to a filepath in requested_subtitles.filepath
            console.log(ytInfo.requested_subtitles['en']);
        }
    } catch (e) {
        console.error(e);
    }
}
testEnYtDlp();
