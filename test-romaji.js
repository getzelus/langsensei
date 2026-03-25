const t = require('google-translate-api-x');

async function testRomaji() {
    try {
        const res = await t('こんにちは世界', { to: 'en', from: 'ja' });
        console.log("Text:", res.text);
        console.log("Pronunciation:", res.pronunciation);
        console.log("Raw:", JSON.stringify(res.raw, null, 2).substring(0, 300));
        
        // test batch
        const batch = await t(['こんにちは', '世界'], { to: 'en', from: 'ja' });
        console.log("Batch Pronunciation:", batch.map(r => r.pronunciation));
    } catch (e) {
        console.error(e);
    }
}
testRomaji();
