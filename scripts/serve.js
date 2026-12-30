const fs = require('node:fs');
const types = {txt:'text/plain',html:'text/html',js:'text/javascript',css:'text/css',svg:'image/svg+xml',json:'application/json'};
const server = require('node:http').createServer((req,res)=>{
  const file = req.url === '/' ? 'index.html' : req.url.slice(1);
  if (!/^(geo\/(index|[is]\d+)\.json|credits\.txt|index\.html|home\.js|content\.js|data\/daily\.json|scenes\/(morning|lagoon|evening)\.svg|daily\.js|schema\.js|style\.css|sun\.svg|registry\.json|apps\/[a-z0-9-]+\/(index\.html|style\.css|app\.js))$/.test(file) ||
      !fs.existsSync('dist/'+file)) return res.writeHead(404).end();
  for (const line of fs.readFileSync('dist/_headers','utf8').trim().split('\n').slice(1)) {
    const [k,v] = line.trim().split(': ');
    res.setHeader(k,v);
  }
  res.writeHead(200,{'Content-Type':types[file.split('.').pop()]+'; charset=utf-8'}).end(fs.readFileSync('dist/'+file));
});
if(require.main===module) server.listen(8080,'127.0.0.1');
module.exports=server;
