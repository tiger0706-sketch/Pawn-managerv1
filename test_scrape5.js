const axios = require('axios');
const cheerio = require('cheerio');

async function testScrape() {
    try {
        const ibjaRes = await axios.get("https://ibjarates.com/", {
            headers: {
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/110.0.0.0 Safari/537.36",
            },
        });
        const $ = cheerio.load(ibjaRes.data);

        let gold22k = null;
        let silver = null;

        $("table tbody tr").each((i, el) => {
            const rowText = $(el).text().replace(/\s+/g, " ").trim();
            if (rowText.includes("Gold 916")) {
                const parts = rowText.split(" ");
                gold22k = parseFloat(parts[2]) / 10;
                console.log("Gold Match:", parts);
            }
            if (rowText.includes("Silver 999")) {
                const parts = rowText.split(" ");
                console.log("Silver Match:", parts);
                silver = parseFloat(parts[2]) / 1000;
            }
        });

        console.log("gold22k:", gold22k);
        console.log("silver:", silver);

    } catch(e) {
        console.error("IBJA failed:", e.message);
    }
}
testScrape();
