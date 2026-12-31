const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const ctx=vm.createContext({});
for(const file of ['game.js','v2.js','icons-data.js','art.js'])
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../web/assets',file),'utf8'),ctx,{filename:file});
vm.runInContext(`
for(const k of Object.keys(ITEMS)){
 if(!PACK_ICON_PATHS[ITEM_ART[k]])throw Error('Missing item art '+k);
 if(!itemArt(k).includes('<svg'))throw Error('Invalid item art '+k);
}
for(const k of Object.keys(CLASSES)){
 if(!PACK_ICON_PATHS[ART_CLASSES[k]])throw Error('Missing class art '+k);
}
if(!artCredits().includes('CC BY 3.0'))throw Error('Missing credits');
`,ctx);
assert.ok(fs.existsSync(path.join(__dirname,'../web/assets/ART-LICENSES.txt')));
console.log('Art tests passed');
