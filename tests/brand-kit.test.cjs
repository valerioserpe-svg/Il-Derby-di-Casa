'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const names = ['icon.svg','icon-192.png','icon-512.png','icon-32.png','apple-touch-icon.png','marchio-B-light.svg','marchio-B-background.svg'];
function pngSize(file) {
  const b = fs.readFileSync(file);
  assert.equal(b.subarray(0,8).toString('hex'), '89504e470d0a1a0a');
  return [b.readUInt32BE(16), b.readUInt32BE(20)];
}
for (const scope of ['.', 'test']) test(`Brand B e icona D: ${scope}`, () => {
  const dir = path.join(root,scope);
  const html = fs.readFileSync(path.join(dir,'index.html'),'utf8');
  const manifest = JSON.parse(fs.readFileSync(path.join(dir,'manifest.json'),'utf8'));
  const worker = fs.readFileSync(path.join(dir,'service-worker.js'),'utf8');
  assert.match(html, /<form id="login-form"[\s\S]*?<img src="\.\/marchio-B-light\.svg"/);
  assert.match(html, /<header[\s\S]*?<img src="\.\/marchio-B-background\.svg"/);
  assert.match(html, /rel="apple-touch-icon" href="\.\/apple-touch-icon\.png"/);
  assert.match(html, /rel="icon" type="image\/svg\+xml" href="\.\/icon\.svg"/);
  for (const [file,size] of [['icon-192.png',192],['icon-512.png',512],['icon-32.png',32],['apple-touch-icon.png',180]]) assert.deepEqual(pngSize(path.join(dir,file)),[size,size]);
  for (const size of [192,512]) {
    const icon = manifest.icons.find(i=>i.src===`./icon-${size}.png`);
    assert.ok(icon && icon.sizes===`${size}x${size}` && icon.purpose.split(' ').includes('maskable') && icon.purpose.split(' ').includes('any'));
  }
  for (const name of names) {
    assert.ok(worker.includes(`'${name}'`),`${scope}: ${name} deve essere nella cache`);
    assert.deepEqual(fs.readFileSync(path.join(dir,name)),fs.readFileSync(path.join(root,name)),`${scope}: asset B/D divergente`);
  }
  assert.match(fs.readFileSync(path.join(dir,'icon.svg'),'utf8'), /icona PWA D/);
  assert.match(fs.readFileSync(path.join(dir,'marchio-B-light.svg'),'utf8'), /Marchio B/);
});
test('la PWA mantiene nome e scope TEST separati dalla build principale',()=>{
  const web=JSON.parse(fs.readFileSync(path.join(root,'manifest.json'),'utf8'));
  const isolated=JSON.parse(fs.readFileSync(path.join(root,'test','manifest.json'),'utf8'));
  assert.notEqual(web.short_name,isolated.short_name);
  assert.match(isolated.name,/TEST/);
  assert.equal(web.scope,'./'); assert.equal(isolated.scope,'./');
});
