'use strict';
// Packbound – game data and rules. No network or external assets required.
const ITEMS = {
 blade:{n:'Eisenklinge',w:1,h:3,c:5,t:'weapon',ico:'sword',cd:2.1,d:8,sta:2,desc:'Schlägt regelmäßig zu.'},
 dagger:{n:'Flinker Dolch',w:1,h:2,c:3,t:'weapon',ico:'dagger',cd:1.15,d:4,sta:1,desc:'Schneller Angriff.'},
 axe:{n:'Streitaxt',w:2,h:3,c:8,t:'weapon',ico:'axe',cd:2.8,d:14,sta:3,desc:'Langsamer, kräftiger Hieb.'},
 wand:{n:'Glutstab',w:1,h:3,c:7,t:'weapon',ico:'wand',cd:2.4,d:5,sta:2,burn:2,desc:'Verursacht zusätzlich Brennen.'},
 fang:{n:'Giftzahn',w:1,h:2,c:5,t:'weapon',ico:'fang',cd:1.8,d:3,sta:1,poison:2,desc:'Verstärkt Gift bei jedem Treffer.'},
 shield:{n:'Holzschild',w:2,h:2,c:5,t:'guard',ico:'shield',cd:3,block:6,desc:'Erzeugt regelmäßig Rüstung.'},
 plate:{n:'Eisenpanzer',w:2,h:3,c:9,t:'guard',ico:'armor',cd:3.5,block:12,desc:'Erzeugt viel Rüstung.'},
 apple:{n:'Apfel',w:1,h:1,c:2,t:'heal',ico:'apple',cd:3,heal:3,desc:'Heilt regelmäßig.'},
 herb:{n:'Heilkraut',w:1,h:2,c:3,t:'heal',ico:'herb',cd:4,heal:6,desc:'Heilt regelmäßig.'},
 flask:{n:'Heiltrank',w:1,h:2,c:5,t:'potion',ico:'potion',heal:24,desc:'Einmalig bei weniger als 40 % Leben.'},
 whet:{n:'Wetzstein',w:1,h:1,c:4,t:'support',ico:'stone',buff:'weapon',bonus:3,desc:'Angrenzende Waffen verursachen +3 Schaden.'},
 gem:{n:'Fokuskristall',w:1,h:1,c:5,t:'support',ico:'gem',buff:'all',bonus:0.15,desc:'Angrenzende aktive Items laden 15 % schneller.'},
 belt:{n:'Kräuterband',w:1,h:2,c:4,t:'support',ico:'herb',buff:'heal',bonus:3,desc:'Angrenzende Heilitems heilen +3.'},
 tonic:{n:'Ausdauertrank',w:1,h:2,c:4,t:'potion',ico:'potion',energy:20,desc:'Einmalig bei niedriger Ausdauer.'},
 wood:{n:'Holzstück',w:2,h:1,c:2,t:'material',ico:'wood',desc:'Material für Rezepte.'},
 stone:{n:'Eisenbrocken',w:1,h:1,c:2,t:'material',ico:'stone',desc:'Material für Rezepte.'},
 spear:{n:'Eisenlanze',w:1,h:4,c:11,t:'weapon',ico:'sword',cd:2.5,d:12,sta:2,desc:'Reichhaltiger Schaden pro Angriff.'},
 flame:{n:'Flammenklinge',w:2,h:3,c:14,t:'weapon',ico:'wand',cd:2.3,d:11,sta:2,burn:3,desc:'Hieb mit zusätzlichem Brennen.'},
 venom:{n:'Alchemieklinge',w:1,h:3,c:10,t:'weapon',ico:'fang',cd:1.7,d:6,sta:1,poison:3,desc:'Schnelle Waffe mit Gift.'},
 tower:{n:'Turmschild',w:2,h:3,c:12,t:'guard',ico:'shield',cd:2.8,block:12,desc:'Starke regelmäßige Rüstung.'},
 elixir:{n:'Lebenselixier',w:2,h:2,c:9,t:'heal',ico:'potion',cd:3.5,heal:10,desc:'Heilt große Mengen regelmäßig.'}
};
Object.assign(ITEMS,{
 club:{n:'Eichenkeule',w:2,h:2,c:5,t:'weapon',ico:'wood',cd:2.5,d:9,sta:2,desc:'Solider Nahkampftreffer.'},
 rapier:{n:'Duellklinge',w:1,h:3,c:8,t:'weapon',ico:'sword',cd:1.6,d:5,sta:1,crit:.18,desc:'Erhöhte Krit-Chance.'},
 ember:{n:'Glutkugel',w:1,h:1,c:5,t:'support',ico:'wand',buff:'weapon',bonus:2,desc:'Angrenzende Waffen erhalten +2 Schaden.'},
 thorn:{n:'Dornenpanzer',w:2,h:2,c:8,t:'guard',ico:'armor',cd:4,block:5,thorns:3,desc:'Gibt Rüstung und reflektiert 3 Schaden pro Treffer.'},
 ring:{n:'Lebensring',w:1,h:1,c:6,t:'heal',ico:'gem',cd:2.5,heal:2,desc:'Heilt in kurzen Abständen.'},
 vamp:{n:'Vampirklinge',w:1,h:3,c:10,t:'weapon',ico:'fang',cd:2,d:6,sta:2,leech:3,desc:'Heilt bei einem Treffer 3 Leben.'},
 clock:{n:'Runenuhr',w:2,h:1,c:7,t:'support',ico:'gem',buff:'all',bonus:.22,desc:'Angrenzende aktive Items laden 22 % schneller.'},
 tonic2:{n:'Rüsttrank',w:1,h:2,c:4,t:'potion',ico:'potion',block:15,desc:'Einmalig bei weniger als 60 % Leben: +15 Rüstung.'},
 antidote:{n:'Gegengift',w:1,h:1,c:4,t:'potion',ico:'potion',cleanse:true,desc:'Entfernt einmalig Gift und Brennen.'},
 salad:{n:'Kräutermahl',w:2,h:1,c:5,t:'heal',ico:'herb',cd:3.3,heal:5,desc:'Heilt regelmäßig.'},
 buckler:{n:'Rundschild',w:1,h:2,c:4,t:'guard',ico:'shield',cd:2.8,block:4,desc:'Erzeugt kleine Mengen Rüstung.'},
 axe2:{n:'Kriegsaxt',w:2,h:3,c:15,t:'weapon',ico:'axe',cd:3,d:19,sta:3,desc:'Schwerer Treffer mit hoher Ausdauerlast.'},
 lucky:{n:'Glücksstein',w:1,h:1,c:5,t:'support',ico:'gem',buff:'crit',bonus:.12,desc:'Angrenzende Waffen erhalten +12 % Krit-Chance.'},
 coal:{n:'Kohlestück',w:1,h:1,c:2,t:'material',ico:'stone',desc:'Material für Feuerrezepte.'},
 frost:{n:'Frostamulett',w:1,h:2,c:6,t:'support',ico:'gem',buff:'all',bonus:.18,desc:'Angrenzende aktive Items laden 18 % schneller.'},
});
const RECIPES=[
 {a:['wood','stone'],out:'axe'}, {a:['blade','stone'],out:'spear'},
 {a:['blade','wand'],out:'flame'}, {a:['dagger','fang'],out:'venom'},
 {a:['shield','stone'],out:'tower'}, {a:['herb','flask'],out:'elixir'}, {a:['club','stone'],out:'axe2'}, {a:['blade','fang'],out:'vamp'}, {a:['shield','thorn'],out:'plate'}, {a:['wand','coal'],out:'flame'}, {a:['apple','herb'],out:'salad'}
];
const CLASSES={
 guardian:{n:'Wächter',ico:'shield',hp:115,sta:10,start:['blade','shield','apple'],desc:'115 Leben · Rüstung und Ausdauer'},
 hunter:{n:'Jäger',ico:'dagger',hp:95,sta:12,start:['dagger','fang','apple'],desc:'95 Leben · schnelle Angriffe und Gift'},
 mage:{n:'Glutmagier',ico:'wand',hp:95,sta:10,start:['wand','gem','herb'],desc:'95 Leben · Brennen und Synergien'},
 warrior:{n:'Kämpfer',ico:'axe',hp:105,sta:11,start:['axe','whet','apple'],desc:'105 Leben · kräftige Treffer'}
};
CLASSES.alchemist={n:'Alchemist',ico:'potion',hp:100,sta:11,start:['fang','herb','flask'],desc:'100 Leben · Gift und Heilung'};
CLASSES.duelist={n:'Duellant',ico:'sword',hp:100,sta:12,start:['rapier','lucky','buckler'],desc:'100 Leben · schnelle kritische Treffer'};
const TYPECOL={weapon:'#df9369',guard:'#81a9d8',heal:'#7dc5a1',support:'#c4a0ed',potion:'#d6a5e8',material:'#a2acba'};
function rng(seed){let s=seed>>>0;return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}}
// Shapes are occupied cells in the unrotated bounding box.
const SHAPES={axe:['11','11','10'],plate:['11','11','01'],tower:['11','11','10'],flame:['11','10','10']};
function shape(key,rot=0){let d=ITEMS[key],rows=SHAPES[key],w=d.w,h=d.h,cells=[];
for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(!rows||rows[y][x]==='1')cells.push([x,y]);
for(let n=0;n<rot%4;n++){cells=cells.map(([x,y])=>[h-1-y,x]);[w,h]=[h,w]}return {w,h,cells}}
function dims(key,rot=0){let {w,h}=shape(key,rot);return [w,h]}
function rect(it){let [w,h]=dims(it.key,it.rot);return {x:it.x,y:it.y,w,h}}
function points(it){return shape(it.key,it.rot).cells.map(([x,y])=>[x+it.x,y+it.y])}
function adjacent(a,b){if(a.x==null||b.x==null)return false;let A=points(a),B=points(b);return A.some(([x,y])=>B.some(([u,v])=>Math.abs(x-u)+Math.abs(y-v)===1))}
function fits(s,key,rot,x,y,ignore=null){let {w,h,cells}=shape(key,rot);if(!Number.isInteger(x)||!Number.isInteger(y)||x<0||y<0||x+w>s.bw||y+h>s.bh)return false;
let occupied=new Set(s.items.filter(i=>i.id!==ignore&&i.x!=null).flatMap(points).map(([a,b])=>a+','+b));return cells.every(([a,b])=>!occupied.has((a+x)+','+(b+y)))}
function shapeClip(key,rot){let {w,h,cells}=shape(key,rot);let set=new Set(cells.map(([x,y])=>x+','+y)),edges=new Map();
function edge(x,y,u,v){edges.set(x+','+y,[u,v])}
for(let [x,y] of cells){if(!set.has(x+','+(y-1)))edge(x,y,x+1,y);if(!set.has((x+1)+','+y))edge(x+1,y,x+1,y+1);if(!set.has(x+','+(y+1)))edge(x+1,y+1,x,y+1);if(!set.has((x-1)+','+y))edge(x,y+1,x,y)}
let first=edges.keys().next().value,cur=first,pts=[];do{let [x,y]=cur.split(',').map(Number);pts.push((100*x/w)+'% '+(100*y/h)+'%');let n=edges.get(cur);if(!n)break;cur=n.join(',')}while(cur!==first&&pts.length<100);return 'polygon('+pts.join(',')+')'}
function findSpot(s,key,ignore=null){for(let rot=0;rot<4;rot++)for(let y=0;y<s.bh;y++)for(let x=0;x<s.bw;x++)if(fits(s,key,rot,x,y,ignore))return {x,y,rot};return null}
function addItem(s,key,spot=null){let it={id:s.next++,key,x:null,y:null,rot:0,...(spot||{})};s.items.push(it);return it}
function rollShop(s){let r=rng(s.seed++);let pool=Object.keys(ITEMS).filter(k=>!['spear','flame','venom','tower','elixir'].includes(k));s.shop=s.shop.map(old=>old&&old.lock?old:{key:pool[Math.floor(r()*pool.length)],lock:false})}
function newRun(cls,seed=Date.now()>>>0){let s={version:1,cls,seed,round:1,wins:0,losses:0,gold:12,bw:5,bh:6,next:1,items:[],shop:Array(6).fill(null),phase:'prep',history:[]};for(let k of CLASSES[cls].start)addItem(s,k,findSpot(s,k));rollShop(s);return s}
function expansionCost(s){return 5+Math.floor((s.bw-5+s.bh-6)*2.5)}
function expand(s){if(s.bw===8&&s.bh===8)return false;let cost=expansionCost(s);if(s.gold<cost)return false;s.gold-=cost;if(s.bw<8&&(s.bw<=s.bh-1||s.bh===8))s.bw++;else s.bh++;return true}
function buy(s,slot){let offer=s.shop[slot];if(!offer||s.gold<ITEMS[offer.key].c)return false;s.gold-=ITEMS[offer.key].c;let k=offer.key;addItem(s,k,findSpot(s,k));s.shop[slot]=null;return true}
function craftable(s,recipe){let used=[];for(let key of recipe.a){let it=s.items.find(i=>i.key===key&&!used.includes(i.id));if(!it)return null;used.push(it.id)}return used}
function craft(s,recipe){let ids=craftable(s,recipe);if(!ids)return false;s.items=s.items.filter(i=>!ids.includes(i.id));addItem(s,recipe.out,findSpot(s,recipe.out));return true}
function modifiers(it,items){let d=ITEMS[it.key],damage=0,heal=0,speed=0,crit=0,links=0;for(let other of items){if(other.id===it.id||!adjacent(it,other))continue;let b=ITEMS[other.key];if(b.buff==='weapon'&&d.t==='weapon'){damage+=b.bonus;links++}if(b.buff==='heal'&&(d.t==='heal'||d.heal)){heal+=b.bonus;links++}if(b.buff==='crit'&&d.t==='weapon'){crit+=b.bonus;links++}if(b.buff==='all'&&(d.cd)){speed+=b.bonus;links++}}return {damage,heal,speed,crit,links}}
const ENEMIES=[
 ['blade','shield','apple'],['dagger','fang','herb'],['wand','gem','apple'],['axe','whet','apple'],['blade','whet','shield'],['fang','dagger','flask']
];
function opponent(s){let r=rng((s.seed^Math.imul(s.round,19273))>>>0);let e={bw:8,bh:8,items:[],next:1,cls:Object.keys(CLASSES)[Math.floor(r()*Object.keys(CLASSES).length)]};let keys=[...ENEMIES[Math.floor(r()*ENEMIES.length)]];let extra=['apple','shield','whet','herb','gem','dagger','flask','stone','belt','blade'];for(let j=0;j<Math.min(7,Math.floor((s.round-1)*.65));j++)keys.push(extra[Math.floor(r()*extra.length)]);for(let key of keys){let spot=findSpot(e,key);if(spot)addItem(e,key,spot)}e.name=['Aschenwache','Nebeljäger','Runenritter','Schattenhändler','Glutwächter'][Math.floor(r()*5)];e.hp=CLASSES[e.cls].hp+Math.min(35,(s.round-1)*2);return e}
function fighter(name,hp,sta,items){let active=items.filter(i=>i.x!=null).map(i=>({it:i,d:ITEMS[i.key],mod:modifiers(i,items),next:ITEMS[i.key].cd||0,used:false}));return {name,max:hp,hp,sta,maxSta:sta,armor:0,poison:0,burn:0,active}}
function simulate(s,e,seed=s.seed){let random=rng(seed),a=fighter(CLASSES[s.cls].n,CLASSES[s.cls].hp,CLASSES[s.cls].sta,s.items),b=fighter(e.name,e.hp,CLASSES[e.cls].sta,e.items);let events=[],time=0,won=false;
function emit(msg){events.push({t:+time.toFixed(1),msg,a:{hp:a.hp,armor:a.armor,sta:+a.sta.toFixed(1),poison:a.poison,burn:a.burn},b:{hp:b.hp,armor:b.armor,sta:+b.sta.toFixed(1),poison:b.poison,burn:b.burn}})}
function hit(target,d){let blocked=Math.min(target.armor,d);target.armor-=blocked;target.hp=Math.max(0,target.hp-(d-blocked));return blocked}
emit('Der Kampf beginnt.');
for(let tick=1;tick<=900&&a.hp>0&&b.hp>0;tick++){time=tick/10;for(let f of [a,b])f.sta=Math.min(f.maxSta,f.sta+.085);
if(tick%10===0){for(let f of [a,b]){let dmg=f.poison+f.burn;if(dmg){f.hp=Math.max(0,f.hp-dmg);f.burn=Math.max(0,f.burn-1);emit(f.name+' erleidet '+dmg+' Zustandsschaden.')}}}
if(a.hp<=0||b.hp<=0)break;
let order=random()<.5?[[a,b],[b,a]]:[[b,a],[a,b]];
for(let [f,target] of order){for(let v of f.active){if(f.hp<=0||target.hp<=0)break;let {d,mod}=v;
if(d.t==='potion'&&!v.used&&((d.heal&&f.hp<=f.max*.4)||(d.energy&&f.sta<3)||(d.block&&f.hp<=f.max*.6)||(d.cleanse&&(f.poison||f.burn)))){v.used=true;if(d.heal)f.hp=Math.min(f.max,f.hp+d.heal+mod.heal);if(d.energy)f.sta=Math.min(f.maxSta,f.sta+d.energy);if(d.block)f.armor+=d.block;if(d.cleanse){f.poison=0;f.burn=0}emit(f.name+' nutzt '+d.n+'.');continue}
if(!d.cd||time+1e-8<v.next)continue;
if(d.t==='weapon'){if(f.sta<d.sta){v.next=time+.2;continue}f.sta-=d.sta;let damage=d.d+mod.damage;let crit=random()<(.08+(d.crit||0)+mod.crit);if(crit)damage=Math.round(damage*1.5);let block=hit(target,damage);target.poison+=d.poison||0;target.burn+=d.burn||0;if(d.leech)f.hp=Math.min(f.max,f.hp+d.leech);let thorns=target.active.reduce((n,z)=>n+(z.d.thorns||0),0);f.hp=Math.max(0,f.hp-thorns);emit(f.name+' · '+d.n+': '+damage+' Schaden'+(crit?' (Kritisch)':'')+(block?' · '+block+' geblockt':'')+'.')}
else if(d.t==='guard'){f.armor+=d.block;emit(f.name+' · '+d.n+': +'+d.block+' Rüstung.')}
else if(d.t==='heal'){let h=Math.min(f.max-f.hp,d.heal+mod.heal);f.hp+=h;emit(f.name+' · '+d.n+': +'+h+' Leben.')}
v.next=time+d.cd/(1+mod.speed);
}}
}
won=a.hp>b.hp; if(a.hp===b.hp)won=false;
emit(won?'Sieg!':'Niederlage.');return {events,won,duration:time,amax:a.max,bmax:b.max,enemy:e};
}
function finishRound(s,won){if(won)s.wins++;else s.losses++;s.history.push(won);s.gold+=4+Math.floor(s.round/3)+(won?2:0);s.round++;s.phase=s.losses>=5?'lost':s.wins>=10?'won':'prep';if(s.phase==='prep')rollShop(s)}
