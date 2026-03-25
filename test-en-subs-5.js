const youtubedl = require('youtube-dl-exec');
const fs = require('fs');

async function testRuntime() {
    const url = `https://www.youtube.com/watch?v=zMAgUP51HwU`;
    try {
        await youtubedl(url, {
            skipDownload: true,
            writeAutoSubs: true,
            subLang: 'en',
            subFormat: 'srv1',
            output: 'sub_test_en2.%(ext)s',
            jsRuntimes: 'node'
        });

        console.log("yt-dlp finished.");
        if (fs.existsSync('sub_test_en2.en.srv1')) {
            console.log("Success! File built.");
        }
    } catch (e) {
        console.error(e.message);
    }
}
testRuntime();
