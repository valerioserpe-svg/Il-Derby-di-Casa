'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname,'..');
const teams = {
  'Atalanta':499,'Bologna':500,'Cagliari':490,'Como 1907':895,'Fiorentina':502,
  'Frosinone':512,'Genoa':495,'Inter Milan':505,'Juventus':496,'Lazio':487,
  'Lecce':867,'AC Milan':489,'Monza':1579,'Napoli':492,'Parma':523,'AS Roma':497,
  'Sassuolo':488,'Torino':503,'Udinese':494,'Venezia FC':517,
};
function fake(tag,text='') { return {tag,text,children:[],append(...kids){this.children.push(...kids);},addEventListener(name,fn){this[name]=fn;}}; }
for (const build of ['.','test']) test(`Stemmi ${build}: tutti i 20 club G17 e alias esatti, fallback offline`,()=>{
  const app=fs.readFileSync(path.join(root,build,'app.js'),'utf8');
  const start=app.indexOf('    const teamLogoIds = {');
  const end=app.indexOf('    for (const m of matches) {',start);
  assert.ok(start>=0&&end>start);
  const make=vm.runInNewContext(app.slice(start,end)+'\ncreateTeamCrest;',{node:fake,document:{createElement:fake}});
  for(const [name,id] of Object.entries(teams)){
    const crest=make(name),[img,fallback]=crest.children;
    assert.equal(img.tag,'img',`${name}: manca l'immagine`);
    assert.equal(img.src,`https://media.api-sports.io/football/teams/${id}.png`);
    assert.equal(img.alt,'Stemma '+name);
    assert.equal(fallback.hidden,true);
    img.error();assert.equal(img.hidden,true);assert.equal(fallback.hidden,false);
  }
  assert.equal(make('AC Monza').children[0].src,'https://media.api-sports.io/football/teams/1579.png');
  assert.equal(make('Frosinone Calcio').children[0].src,'https://media.api-sports.io/football/teams/512.png');
  assert.equal(make('Venezia').children[0].src,'https://media.api-sports.io/football/teams/517.png');
  const unknown=make('Squadra Sconosciuta');assert.equal(unknown.children.length,1);assert.equal(unknown.children[0].tag,'span');
});
test('regole e badge sono identici tra root e TEST, ambienti isolati restano configurati',()=>{
  assert.equal(fs.readFileSync(path.join(root,'rules.js'),'utf8'),fs.readFileSync(path.join(root,'test','rules.js'),'utf8'));
  assert.notEqual(fs.readFileSync(path.join(root,'config.js'),'utf8'),fs.readFileSync(path.join(root,'test','config.js'),'utf8'));
});
