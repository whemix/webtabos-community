const fs = require('node:fs');
const {validId} = require('../platform/schema');
const id = process.argv[2];
if (!validId(id)) throw Error('Expected a lowercase kebab-case id');
const dir = 'apps/'+id;
if(!fs.lstatSync('apps').isDirectory()) throw Error('Invalid apps directory');
const title = process.argv[3] || id.split('-').map(w=>w[0].toUpperCase()+w.slice(1)).join(' ');
if (!/^[A-Za-z0-9 -]{1,36}$/.test(title) || !title.trim()) throw Error('Use a plain short title');
fs.mkdirSync(dir);
for (const name of fs.readdirSync('templates/starter-app')) {
  const body = fs.readFileSync('templates/starter-app/'+name,'utf8');
  fs.writeFileSync(dir+'/'+name,body.replaceAll('starter-app',id).replaceAll('Pocket palette',title));
}
