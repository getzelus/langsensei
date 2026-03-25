const Kuroshiro = require("kuroshiro").default || require("kuroshiro");
const KuromojiAnalyzer = require("kuroshiro-analyzer-kuromoji");

async function testKuro() {
    console.log("Initializing...", typeof Kuroshiro);
    const kuroshiro = new Kuroshiro();
    try {
        await kuroshiro.init(new KuromojiAnalyzer());
        const result = await kuroshiro.convert("感じ取れたら手を繋ごう、重なるのは人生のライン and レミリア最高！", { to: "romaji" });
        console.log(result);
    } catch (e) {
        console.error(e);
    }
}
testKuro();
