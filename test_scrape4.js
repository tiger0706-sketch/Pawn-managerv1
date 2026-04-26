const axios = require('axios');
const cheerio = require('cheerio');

async function testScrape() {
    try {
        console.log("Fetching IBJA rates...");
        const ibjaRes = await axios.get('https://ibjarates.com/', { headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/110.0.0.0 Safari/537.36' }});
        const $ = cheerio.load(ibjaRes.data);
        
        $('table tbody tr').each((i, el) => {
            const rowText = $(el).text().replace(/\s+/g, ' ').trim();
            console.log(i, ":", rowText);
        });

    } catch(e) {
        console.error("IBJA failed:", e.message);
    }
}
testScrape();
