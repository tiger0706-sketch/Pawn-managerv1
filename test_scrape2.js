const axios = require('axios');
const cheerio = require('cheerio');

async function testScrape() {
    try {
        console.log("Fetching IBJA rates...");
        const ibjaRes = await axios.get('https://ibjarates.com/', { headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/110.0.0.0 Safari/537.36' }});
        const $i = cheerio.load(ibjaRes.data);
        
        // Find 24K and 22K rates from IBJA
        // Usually IBJA lists Fine Gold (999) and 22 Carat
        const firstRow = $i('table tbody tr').first().text();
        console.log("IBJA snippet: ", firstRow.substring(0, 200));

    } catch(e) {
        console.error("IBJA failed:", e.message);
    }
    
    try {
        console.log("\nFetching ET rates...");
        const etRes = await axios.get('https://economictimes.indiatimes.com/commoditysummary/symbol-GOLD.cms', { headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' }});
        const $e = cheerio.load(etRes.data);
        
        const etRate = $e('.commodityPrice').text().trim();
        console.log("ET rate (per 10g):", etRate);
    } catch(e) {
        console.error("ET failed:", e.message);
    }
}
testScrape();
