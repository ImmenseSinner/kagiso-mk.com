/**
 * Dev utility: render real pages from the running app and inline the CSS so
 * the result can be previewed standalone (e.g. in the workspace file preview).
 * Run: node scripts/preview.js   (writes previews/*.html)
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const app = require('../server');

const css = fs.readFileSync(path.join(__dirname, '../public/css/style.css'), 'utf8');

const server = http.createServer(app);

function fetch(port, p) {
  return new Promise((resolve, reject) => {
    http.get(`http://127.0.0.1:${port}${p}`, (res) => {
      let b = '';
      res.on('data', (c) => (b += c));
      res.on('end', () => resolve(b));
    }).on('error', reject);
  });
}

function inline(html) {
  // replace the external stylesheet link with an inline <style>
  return html.replace(
    /<link rel="stylesheet" href="\/css\/style\.css" \/>/,
    `<style>\n${css}\n</style>`
  ).replace(/<script src="\/js\/[^"]+"><\/script>/g, ''); // drop client JS for static preview
}

async function main() {
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;

  const outDir = path.join(__dirname, '..', 'previews');
  fs.mkdirSync(outDir, { recursive: true });

  const pages = ['/', '/services', '/prices', '/register', '/login', '/appointment', '/enquiry', '/about', '/contact'];
  for (const p of pages) {
    const html = await fetch(port, p);
    const name = (p === '/' ? 'home' : p.slice(1)) + '.html';
    fs.writeFileSync(path.join(outDir, name), inline(html));
    console.log('wrote previews/' + name);
  }

  await new Promise((r) => server.close(r));
  process.exit(0);
}
main().catch((e) => { console.error(e); process.exit(1); });
