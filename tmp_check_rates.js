const axios = require('axios');
const cheerio = require('cheerio');

async function checkRates() {
  try {
    const ibjaRes = await axios.get("https://ibjarates.com/", {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/110.0.0.0 Safari/537.36",
      },
    });
    const $ = cheerio.load(ibjaRes.data);

    $("table tbody tr").each((i, el) => {
      const rowText = $(el)
        .text()
        .replace(/\s+/g, " ")
        .trim();
        console.log("ROW:", rowText);
    });
  } catch(e) { console.error(e); }
}
checkRates();
