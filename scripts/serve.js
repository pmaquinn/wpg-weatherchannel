const fs = require('fs');
const http = require('http');
const path = require('path');

const root = path.join(__dirname, '..', 'site');
const types = { '.html': 'text/html; charset=utf-8', '.json': 'application/json', '.ttf': 'font/ttf' };

// Serves site/ under a sub-path like GitHub project pages do, so relative URLs are tested honestly
const base = '/wpg-weatherchannel/';
http.createServer((req, res) => {
  const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  if (!pathname.startsWith(base)) { res.writeHead(302, { Location: base }); return res.end(); }
  const file = path.resolve(root, pathname.slice(base.length) || 'index.html');
  if (!file.startsWith(root + path.sep)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end('not found'); }
    res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' });
    res.end(data);
  });
}).listen(Number(process.env.PORT) || 8080, '127.0.0.1', () => console.log(`http://127.0.0.1:${process.env.PORT || 8080}${base}`));
