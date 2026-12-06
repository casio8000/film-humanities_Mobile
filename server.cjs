'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname);
const port = 63325;
const mime = {'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.png':'image/png','.ico':'image/x-icon','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp'};
const server = http.createServer((req,res) => {
  if (!['GET','HEAD'].includes(req.method)) { res.writeHead(405).end(); return; }
  let pathname;
  try { pathname = decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname); } catch { res.writeHead(400).end(); return; }
  const relative = pathname === '/' ? 'index.html' : pathname.replace(/^\//,'');
  if (relative.split('/').some(part => !part || part.startsWith('.') || part.includes('\\'))) { res.writeHead(404).end(); return; }
  const file = path.resolve(root,relative);
  if (!file.startsWith(root + path.sep)) { res.writeHead(404).end(); return; }
  fs.readFile(file,(error,body) => {
    if (error) { res.writeHead(404).end(); return; }
    res.writeHead(200,{'Content-Type':mime[path.extname(file).toLowerCase()] || 'application/octet-stream','X-Content-Type-Options':'nosniff','Cache-Control':'no-cache'});
    res.end(req.method==='HEAD' ? undefined : body);
  });
});
server.on('error',error => { console.error(error.code==='EADDRINUSE'?'Port 63325 is already in use. Close the other local server first.':error.message); process.exitCode=1; });
server.listen(port,'127.0.0.1',() => console.log('FRAME ATLAS is available at http://127.0.0.1:63325/ (Ctrl+C to stop).'));
