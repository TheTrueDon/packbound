const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const ctx = vm.createContext({console});
for (const file of ['game.js','v2.js','status.js']) {
  vm.runInContext(fs.readFileSync(path.join(__dirname,'../web/assets',file),'utf8'),ctx,{filename:file});
}
// quality, a star support, a pocket and a stashed support
const result = vm.runInContext(`
const weapon={id:1,key:'blade',x:1,y:0,rot:0,quality:'master'};
const support={id:2,key:'rune',x:0,y:0,rot:0};
const stash={id:3,key:'whet',x:null,y:null,rot:0};
const sample={cls:'guardian',items:[weapon,support,stash],pockets:[{kind:'weapon',cells:[[1,0]]}]};
({p:previewItem(weapon,sample),html:characterStatus(sample),raw:modifiers(weapon,sample.items,sample.pockets)})
`,ctx);
assert.equal(result.p.damage,16);
assert.equal(result.raw.damage,8);
assert.equal(result.p.sources.length,3);
assert.equal(result.p.crit,0.08);
assert.ok(result.html.includes('Charakterstatus'));
assert.ok(!result.html.includes('Wetzstein'));
assert.ok(result.html.includes('Waffentasche'));
assert.ok(Math.abs(result.p.cooldown-2.1)<1e-9);
console.log('Status tests passed');
