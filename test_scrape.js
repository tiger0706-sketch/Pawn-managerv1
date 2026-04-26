const axios = require('axios');
const cheerio = require('cheerio');

async function testScrape() {
    try {
        console.log("Fetching GoodReturns gold rates...");
        const goldRes = await axios.get('https://www.goodreturns.in/gold-rates/', { headers: { 'User-Agent': 'Mozilla/5.0' }});
        const $g = cheerio.load(goldRes.data);
        
        // GoodReturns usually has a table with class "money_table".
        // Let's print out all texts with Rs. or ₹ to find the gold rate.
        let goldRateText = $g('.money_table tr:nth-child(2) td:nth-child(2)').text().trim();
        if(!goldRateText) {
            goldRateText = $g('.gold_silver_table .odd_row td:nth-child(2)').first().text();
        }
        console.log("Gold HTML snippet test:", $g('.gold_silver_table').html()?.substring(0, 300));
        console.log("Possible Gold Rate:", goldRateText);

    } catch(e) {
        console.error(e.message);
    }
}
testScrape();
