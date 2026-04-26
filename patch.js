const fs = require('fs');
const files = fs.readdirSync('public').filter(f => f.endsWith('.html'));
files.forEach(f => {
  let content = fs.readFileSync('public/' + f, 'utf8');
  content = content.replace(/\bbg-dark\b/g, 'bg-light');
  content = content.replace(/\btext-white\b/g, 'text-dark');
  content = content.replace(/\btext-light\b/g, 'text-dark');
  content = content.replace(/\bnavbar-dark\b/g, 'navbar-light');
  content = content.replace(/\bbtn-close-white\b/g, '');
  content = content.replace(/body class="bg-light"/g, 'body');
  fs.writeFileSync('public/' + f, content);
});
console.log('HTML files patched successfully.');
