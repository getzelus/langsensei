const youtubedl = require('youtube-dl-exec');
const fs = require('fs');

async function testDownloadSub() {
    const url = `https://www.youtube.com/watch?v=zMAgUP51HwU`;
    console.log("Downloading EN sub...");
    try {
        await youtubedl(url, {
            skipDownload: true,
            writeAutoSubs: true,
            subLang: 'en',
            subFormat: 'srv1', // Ensure XML format
            output: 'sub_test.%(ext)s'
        });

        console.log("yt-dlp finished.");
        // Check if file exists
        if (fs.existsSync('sub_test.en.srv1') || fs.existsSync('sub_test.en.vtt') || fs.existsSync('sub_test.en.xml')) {
            console.log("Subtitle file downloaded!");
            const files = fs.readdirSync('.').filter(f => f.startsWith('sub_test'));
            console.log("Files:", files);
            const content = fs.readFileSync(files[0], 'utf-8');
            console.log("Snippet:", content.substring(0, 300));
        } else {
            console.log("No files generated.");
        }
    } catch (e) {
        console.error(e);
    }
}

testDownloadSub();
