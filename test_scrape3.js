const axios = require('axios');
const cheerio = require('cheerio');

async function testScrape() {
    try {
        console.log("Fetching IBJA rates...");
        const ibjaRes = await axios.get('https://ibjarates.com/', { headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/110.0.0.0 Safari/537.36' }});
        const $ = cheerio.load(ibjaRes.data);
        
        let gold22k = null;
        let silver = null;

        // IBJA table has rows like: Gold (999), Gold (995), Gold (916) [which is 22K], Silver (999)
        $('table tbody tr').each((i, el) => {
            const rowText = $(el).text();
            if (rowText.includes('Gold (916)')) {
                // The AM rate is usually the 2nd td, PM is 3rd td. We'll take AM.
                gold22k = $(el).find('td').eq(1).text().trim();
            }
            if (rowText.includes('Silver (999)')) {
                silver = $(el).find('td').eq(1).text().trim(); // This is per kg
            }
        });

        console.log("Gold 22K (per 10g):", gold22k);
        console.log("Silver (per kg):", silver);

    } catch(e) {
        console.error("IBJA failed:", e.message);
    }
}
testScrape();
