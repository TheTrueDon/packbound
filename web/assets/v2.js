'use strict';
// Packbound 2: extended rules and content.
const MODES={
 classic:['Klassisch','10 Siege vor 5 Niederlagen'],
 endless:['Endlos','Spiele bis zur fünften Niederlage'],
 boss:['Bossjagd','Alle drei Runden wartet ein verstärkter Boss'],
 challenge:['Enge Kammer','Kleiner Rucksack, begrenzte Erweiterungen'],
 tournament:['Turnier','Zwei K.-o.-Kämpfe gegen verschiedene Builds']
};
Object.assign(ITEMS,{
 // Weapon and status builds
 frostblade:{n:'Frostklinge',w:1,h:3,c:9,t:'weapon',ico:'sword',cd:2,d:7,sta:2,frost:2,desc:'Verlangsamt gegnerische Items.'},
 blindwand:{n:'Nebelrute',w:1,h:3,c:8,t:'weapon',ico:'wand',cd:2.2,d:5,sta:1,blind:2,desc:'Blendet den Gegner.'},
 mace:{n:'Runenstreitkolben',w:2,h:2,c:8,t:'weapon',ico:'axe',cd:2.6,d:12,sta:2,desc:'Kräftiger Runenhieb.'},
 frostbow:{n:'Eisbogen',w:2,h:3,c:13,t:'weapon',ico:'sword',cd:2.4,d:9,sta:2,frost:3,desc:'Verlangsamt gegnerische Items.'},
 sunblade:{n:'Sonnenklinge',w:1,h:4,c:17,t:'weapon',ico:'sword',cd:2.3,d:13,sta:2,burn:3,desc:'Hieb und Brennen.'},
 needle:{n:'Giftstachel',w:1,h:1,c:5,t:'weapon',ico:'fang',cd:1.4,d:2,sta:1,poison:1,desc:'Kleiner, schneller Giftangriff.'},
 reaver:{n:'Schattenhauer',w:2,h:3,c:15,t:'weapon',ico:'axe',cd:2.8,d:15,sta:3,leech:5,desc:'Heilt bei Treffern.'},
 thornwhip:{n:'Dornenrute',w:1,h:3,c:9,t:'weapon',ico:'herb',cd:2,d:6,sta:2,poison:1,desc:'Treffer verursachen Gift.'},
 storm:{n:'Sturmspeer',w:1,h:4,c:14,t:'weapon',ico:'sword',cd:1.9,d:8,sta:2,blind:1,desc:'Schneller Speer mit Blendung.'},
 emberknife:{n:'Glutdolch',w:1,h:2,c:7,t:'weapon',ico:'dagger',cd:1.3,d:4,sta:1,burn:1,desc:'Schneller Feuerangriff.'},
 crusher:{n:'Bergbrecher',w:2,h:3,c:18,t:'weapon',ico:'axe',cd:3.2,d:22,sta:4,desc:'Sehr schwerer Hieb.'},
 bloodfang:{n:'Blutzahn',w:1,h:2,c:10,t:'weapon',ico:'fang',cd:1.7,d:5,sta:2,leech:3,desc:'Heilt bei Treffern.'},
 // Defense and recovery
 iceguard:{n:'Frostschild',w:2,h:2,c:9,t:'guard',ico:'shield',cd:3,block:7,frost:1,desc:'Rüstung und Frost auf den Gegner.'},
 mirror:{n:'Spiegelpanzer',w:2,h:3,c:14,t:'guard',ico:'armor',cd:3.5,block:10,thorns:5,desc:'Rüstung und 5 reflektierter Schaden.'},
 ward:{n:'Runenwache',w:1,h:2,c:6,t:'guard',ico:'shield',cd:2.5,block:4,desc:'Rasche kleine Rüstungsboni.'},
 briar:{n:'Dornenring',w:1,h:1,c:7,t:'guard',ico:'gem',cd:4,block:2,thorns:4,desc:'Reflektiert Schaden und gibt Rüstung.'},
 tea:{n:'Heiltee',w:1,h:1,c:4,t:'heal',ico:'potion',cd:4,heal:5,desc:'Heilt regelmäßig.'},
 bread:{n:'Reisebrot',w:2,h:1,c:5,t:'heal',ico:'wood',cd:3,heal:4,desc:'Heilt regelmäßig.'},
 spring:{n:'Quellstein',w:2,h:2,c:12,t:'heal',ico:'gem',cd:3,heal:9,desc:'Starke Heilung.'},
 bloodpotion:{n:'Notfalltrank',w:1,h:2,c:7,t:'potion',ico:'potion',heal:35,desc:'Heilt einmalig unter 40 % Leben.'},
 // directional supports
 rune:{n:'Schadensrune',w:1,h:1,c:6,t:'support',ico:'gem',buff:'weapon',bonus:4,stars:[[-1,0],[1,0]],desc:'Waffen an den Sternen erhalten +4 Schaden.'},
 leaf:{n:'Heilblatt',w:1,h:1,c:4,t:'support',ico:'herb',buff:'heal',bonus:4,stars:[[0,-1],[0,1]],desc:'Heilitems an den Sternen heilen +4.'},
 hourglass:{n:'Sandglas',w:1,h:2,c:8,t:'support',ico:'gem',buff:'all',bonus:.25,stars:[[1,0],[1,1]],desc:'Aktive Items rechts laden 25 % schneller.'},
 lens:{n:'Kritiklinse',w:1,h:1,c:7,t:'support',ico:'gem',buff:'crit',bonus:.22,stars:[[-1,0],[1,0]],desc:'Waffen an den Sternen erhalten +22 % Krit-Chance.'},
 hammer:{n:'Schmiedesiegel',w:2,h:1,c:9,t:'support',ico:'stone',buff:'weapon',bonus:5,stars:[[0,1],[1,1]],desc:'Waffen unter dem Siegel erhalten +5 Schaden.'},
 embercore:{n:'Glutkern',w:1,h:1,c:8,t:'support',ico:'wand',buff:'all',bonus:.2,stars:[[0,-1],[1,0],[0,1],[-1,0]],desc:'Aktive Items an den Sternen laden 20 % schneller.'},
 // Materials and class-exclusive relics
 ironwood:{n:'Eisenholz',w:2,h:1,c:4,t:'material',ico:'wood',desc:'Material für seltene Rezepte.'},
 crystal:{n:'Frostsplitter',w:1,h:1,c:4,t:'material',ico:'gem',desc:'Material für Frostrezepte.'},
 sap:{n:'Giftessenz',w:1,h:1,c:4,t:'material',ico:'potion',desc:'Material für Giftrezepte.'},
 relicguard:{n:'Wächterkern',w:1,h:2,c:11,t:'guard',ico:'shield',cd:2.6,block:8,cls:'guardian',rarity:'epic',desc:'Klassenrelikt mit starker Rüstung.'},
 relichunt:{n:'Jägersiegel',w:1,h:2,c:10,t:'weapon',ico:'fang',cd:1.5,d:5,sta:1,poison:3,cls:'hunter',rarity:'epic',desc:'Exklusive Giftwaffe.'},
 relicmage:{n:'Phönixstab',w:1,h:4,c:14,t:'weapon',ico:'wand',cd:2.1,d:8,sta:2,burn:4,cls:'mage',rarity:'epic',desc:'Exklusiver Feuerstab.'},
 relicwar:{n:'Berserkeraxt',w:2,h:3,c:15,t:'weapon',ico:'axe',cd:2.7,d:17,sta:3,cls:'warrior',rarity:'epic',desc:'Exklusive schwere Axt.'},
 relicalc:{n:'Alchemistenkelch',w:2,h:2,c:11,t:'heal',ico:'potion',cd:3,heal:10,cls:'alchemist',rarity:'epic',desc:'Exklusives Heilrelikt.'},
 relicduel:{n:'Duellantenklinge',w:1,h:3,c:12,t:'weapon',ico:'sword',cd:1.5,d:7,sta:1,crit:.25,cls:'duelist',rarity:'epic',desc:'Exklusive Krit-Waffe.'},
 crown:{n:'Krone der Glut',w:2,h:2,c:18,t:'support',ico:'gem',buff:'weapon',bonus:6,stars:[[-1,0],[2,1],[0,2],[1,2]],rarity:'legendary',desc:'Waffen an den Sternen erhalten +6 Schaden.'}
});
CLASSES.frostmage={n:'Frostmagier',ico:'wand',hp:95,sta:11,start:['frostblade','gem','apple'],desc:'95 Leben · verlangsamt Gegner'};
CLASSES.thornknight={n:'Dornenritter',ico:'shield',hp:110,sta:10,start:['blade','thorn','apple'],desc:'110 Leben · reflektiert Treffer'};
Object.assign(ITEMS,{
 froststaff:{n:'Eiszepter',w:1,h:4,c:14,t:'weapon',ico:'wand',cd:2.2,d:7,sta:2,frost:3,cls:'frostmage',desc:'Klassenwaffe mit starkem Frost.'},
 thornmail:{n:'Rankenpanzer',w:2,h:3,c:14,t:'guard',ico:'armor',cd:3,block:9,thorns:6,cls:'thornknight',desc:'Reflektiert 6 Schaden und gibt Rüstung.'},
 sunherb:{n:'Sonnenkraut',w:1,h:2,c:8,t:'heal',ico:'herb',cd:3,heal:7,rarity:'epic',desc:'Heilt regelmäßig.'}
});
RECIPES.push({a:['herb','coal'],out:'sunherb'},{a:['frostblade','crystal'],out:'froststaff'},{a:['thorn','plate'],out:'thornmail'});
SHAPES.frostbow=['11','01','11'];SHAPES.crusher=['11','11','01'];SHAPES.reaver=['11','10','11'];SHAPES.relicwar=['11','11','10'];
RECIPES.push(
 {a:['blade','crystal'],out:'frostblade'},{a:['wand','crystal'],out:'blindwand'},
 {a:['shield','crystal'],out:'iceguard'},{a:['dagger','sap'],out:'needle'},
 {a:['fang','sap'],out:'relichunt'},{a:['blade','coal'],out:'emberknife'},
 {a:['axe','ironwood'],out:'crusher'},{a:['whet','gem'],out:'rune'},
 {a:['herb','gem'],out:'leaf'},{a:['clock','stone'],out:'hourglass'},
 {a:['lucky','gem'],out:'lens'},{a:['flame','coal'],out:'sunblade'},
 {a:['thorn','plate'],out:'mirror'},{a:['vamp','sap'],out:'reaver'},
 {a:['apple','flask'],out:'bloodpotion'},{a:['rune','embercore'],out:'crown'}
);
// Rotated star coordinates may lie outside the item rectangle.
function rotateOffset(x,y,w,h,rot){for(let i=0;i<rot%4;i++){[x,y]=[h-1-y,x];[w,h]=[h,w]}return [x,y]}
function stars(it){if(it.x==null)return [];let d=ITEMS[it.key];if(!d.buff)return [];
 let offsets=d.stars||[[-1,0],[d.w,0],[0,-1],[0,d.h]];
 return offsets.map(([x,y])=>{let [a,b]=rotateOffset(x,y,d.w,d.h,it.rot);return [it.x+a,it.y+b]})
}
function starTargets(source,target){let cells=new Set(points(target).map(p=>p.join(',')));return stars(source).some(p=>cells.has(p.join(',')))}
const POCKETS={
 weapon:{n:'Waffentasche',desc:'Waffen in den neuen Feldern erhalten +2 Schaden.'},
 heal:{n:'Kräutertasche',desc:'Heilitems in den neuen Feldern heilen +2.'},
 speed:{n:'Runentasche',desc:'Aktive Items in den neuen Feldern laden 10 % schneller.'}
};
modifiers=function(it,items,pockets=[]){let d=ITEMS[it.key],damage=0,heal=0,speed=0,crit=0,links=0;
 if(it.x==null)return {damage,heal,speed,crit,links};
 for(let other of items){if(other.id===it.id||other.x==null||!starTargets(other,it))continue;
 let b=ITEMS[other.key];
 if(b.buff==='weapon'&&d.t==='weapon'){damage+=b.bonus;links++}
 if(b.buff==='heal'&&(d.t==='heal'||d.heal)){heal+=b.bonus;links++}
 if(b.buff==='crit'&&d.t==='weapon'){crit+=b.bonus;links++}
 if(b.buff==='all'&&d.cd){speed+=b.bonus;links++}}
 for(let p of pockets){let keys=new Set(p.cells.map(c=>c.join(',')));
 if(!points(it).some(c=>keys.has(c.join(','))))continue;
 if(p.kind==='weapon'&&d.t==='weapon'){damage+=2;links++}
 if(p.kind==='heal'&&(d.t==='heal'||d.heal)){heal+=2;links++}
 if(p.kind==='speed'&&d.cd){speed+=.1;links++}}
 if(it.quality==='fine'){if(d.t==='weapon')damage+=1;else if(d.t==='heal')heal+=1;else if(d.cd)speed+=.05}
 if(it.quality==='master'){if(d.t==='weapon')damage+=2;else if(d.t==='heal')heal+=2;else if(d.cd)speed+=.1}
 return {damage,heal,speed,crit,links}
};
const baseNewRun=newRun;
newRun=function(cls,seed=Date.now()>>>0,gameMode='classic'){let s=baseNewRun(cls,seed);s.version=2;s.gameMode=Object.hasOwn(MODES,gameMode)?gameMode:'classic';s.pockets=[];s.discovered=[];s.shopLevel=1;s.tour=0;s.tournamentSeed=seed;s.round=1;
 if(s.gameMode==='challenge'){s.bw=4;s.bh=5;s.items=[];for(let k of CLASSES[cls].start)addItem(s,k,findSpot(s,k))}
 rollShop(s);return s};
function rarityOf(k){let d=ITEMS[k];return d.rarity|| (d.c>=13?'epic':d.c>=9?'rare':d.c>=5?'uncommon':'common')}
const RARITY_NAMES={common:'Gewöhnlich',uncommon:'Ungewöhnlich',rare:'Selten',epic:'Episch',legendary:'Legendär'};
rollShop=function(s){let r=rng(s.seed++),pool=Object.keys(ITEMS).filter(k=>!ITEMS[k].cls||ITEMS[k].cls===s.cls);
 let weights={common:50,uncommon:30,rare:15,epic:5+(s.shopLevel||1)*2,legendary:(s.shopLevel||1)};
 let weighted=pool.map(k=>[k,weights[rarityOf(k)]]),sum=weighted.reduce((a,v)=>a+v[1],0);
 function pick(){let n=r()*sum;for(let [k,w] of weighted){n-=w;if(n<0)return k}return pool[0]}
 s.shop=s.shop.map(old=>{if(old&&old.lock)return old;
 let key=pick(),q=r(),level=s.shopLevel||1,quality=q<.035*level?'master':q<.18*level?'fine':'normal';
 return {key,lock:false,quality,discount:r()<.12?2:0}})};
buy=function(s,slot){let o=s.shop[slot];if(!o||s.gold<offerCost(o))return false;s.gold-=offerCost(o);let it=addItem(s,o.key,findSpot(s,o.key));it.quality=o.quality||'normal';s.shop[slot]=null;return true};
function offerCost(o){return Math.max(1,ITEMS[o.key].c+(o.quality==='fine'?2:o.quality==='master'?4:0)-(o.discount||0))}
function limits(s){return s.gameMode==='challenge'?[5,6]:[8,8]}
expansionCost=function(s){return 5+Math.floor((s.bw+s.bh-11)*2.5)};
expand=function(s,kind='speed'){let [mw,mh]=limits(s);if(s.bw>=mw&&s.bh>=mh||!Object.hasOwn(POCKETS,kind))return false;
 let cost=expansionCost(s);if(s.gold<cost)return false;s.gold-=cost;let cells=[];
 if(s.bw<mw&&(s.bw<=s.bh-1||s.bh===mh)){for(let y=0;y<s.bh;y++)cells.push([s.bw,y]);s.bw++}
 else{for(let x=0;x<s.bw;x++)cells.push([x,s.bh]);s.bh++}
 s.pockets??=[];s.pockets.push({kind,cells});return true};
function adjacentRecipes(s){let out=[];for(let [index,r] of RECIPES.entries()){let candidates=s.items.filter(i=>i.x!=null&&i.key===r.a[0]);
 for(let a of candidates){let b=s.items.find(i=>i.id!==a.id&&i.x!=null&&i.key===r.a[1]&&adjacent(a,i));if(b)out.push({index,ids:[a.id,b.id]})}}return out}
function craftPair(s,index,ids){let r=RECIPES[index];if(!r||ids.length!==2)return false;let pair=ids.map(id=>s.items.find(i=>i.id===id));if(pair.some(i=>!i)||pair[0].id===pair[1].id||!r.a.every((k,j)=>pair[j].key===k)||!adjacent(...pair))return false;
 s.items=s.items.filter(i=>!ids.includes(i.id));let spot=findSpot(s,r.out);addItem(s,r.out,spot);s.discovered??=[];if(!s.discovered.includes(index))s.discovered.push(index);return true}
const baseOpponent=opponent;
opponent=function(s){let e=baseOpponent(s);e.pockets=[];e.boss=s.gameMode==='boss'&&s.round%3===0;
 if(s.gameMode==='endless'||s.gameMode==='boss'){let extra=Math.min(100,Math.max(0,s.round-10)*3);e.hp+=extra}
 if(e.boss){e.name='Boss · '+e.name;e.hp=Math.round(e.hp*1.35);e.bossPower=1.3}
 let r=rng(s.seed+s.round*19);let pool=['frostblade','rune','leaf','hourglass','needle','mirror','iceguard','emberknife','reaver','lucky'];
 for(let j=0;j<Math.min(5,Math.floor(s.round/3));j++){let k=pool[Math.floor(r()*pool.length)],spot=findSpot(e,k);if(spot)addItem(e,k,spot)}
 return e};
finishRound=function(s,won){if(won)s.wins++;else s.losses++;s.history.push(won);s.gold+=4+Math.floor(s.round/3)+(won?2:0);s.round++;
 if(s.gameMode==='tournament'){s.tour=won?s.tour+1:0;s.phase=!won?'lost':s.tour>=2?'won':'prep'}
 else s.phase=s.losses>=5?'lost':s.gameMode!=='endless'&&s.wins>=10?'won':'prep';
 if(s.phase==='prep')rollShop(s)};
const ABILITIES={
 guardian:{n:'Eiserner Stand',cd:9,armor:12},
 hunter:{n:'Jagdfieber',cd:10,poison:3},
 mage:{n:'Flammenstoß',cd:9,burn:4},
 warrior:{n:'Kampfrausch',cd:10,power:4},
 alchemist:{n:'Lebensessenz',cd:8,heal:12},
 duelist:{n:'Nebeltritt',cd:9,blind:2}
};
ABILITIES.frostmage={n:'Frostnova',cd:8,frost:4};
ABILITIES.thornknight={n:'Dornenwall',cd:9,armor:8,thorns:2};
const baseV2Opponent=opponent;
opponent=function(s){
 if(s.gameMode==='tournament'&&s.tour===1){
  let seed=s.tournamentSeed||s.seed;
  let a=baseV2Opponent({...s,gameMode:'classic',seed,round:4});
  let b=baseV2Opponent({...s,gameMode:'classic',seed:seed^0x761ac,round:5});
  let result=simulate({...s,cls:a.cls,items:a.items,pockets:[]},b,seed);
  let winner=result.won?a:b;winner.name='Turnierfinale · '+winner.name;return winner;
 }
 let e=baseV2Opponent(s);if(s.gameMode==='tournament')e.name='Halbfinale · '+e.name;return e
};
simulate=function(s,e,seed=s.seed){
 let random=rng(seed),events=[],time=0;
 function build(name,cls,hp,items,pockets=[],power=1){
  return {name,cls,max:hp,hp,sta:CLASSES[cls].sta,maxSta:CLASSES[cls].sta,
   armor:0,poison:0,burn:0,frost:0,blind:0,power:0,thorns:0,rage:false,bossEnraged:false,bossNext:7,scale:power,
   abilityNext:ABILITIES[cls].cd,
   active:items.filter(i=>i.x!=null).map(i=>({it:i,d:ITEMS[i.key],mod:modifiers(i,items,pockets),next:ITEMS[i.key].cd||0,used:false})),
   stats:{damage:0,healing:0,armor:0,blocked:0,misses:0,crits:0,items:{}}}
 }
 let a=build(CLASSES[s.cls].n,s.cls,CLASSES[s.cls].hp,s.items,s.pockets),
 b=build(e.name,e.cls,e.hp,e.items,e.pockets,e.bossPower||1);
 function snap(f){return {hp:f.hp,armor:f.armor,sta:+f.sta.toFixed(1),poison:f.poison,burn:f.burn,frost:f.frost,blind:f.blind,power:f.power}}
 function emit(msg,fx=null,side=null){events.push({t:+time.toFixed(1),msg,fx,side,a:snap(a),b:snap(b)})}
 function side(f){return f===a?'a':'b'}
 function record(f,key,type,n){let row=f.stats.items[key]??={damage:0,healing:0,armor:0};row[type]+=n;f.stats[type]+=n}
 function damage(target,n){let block=Math.min(target.armor,n);target.armor-=block;target.hp=Math.max(0,target.hp-(n-block));target.stats.blocked+=block;return block}
 function heal(f,n,key){let h=Math.min(f.max-f.hp,n);f.hp+=h;record(f,key,'healing',h);return h}
 function ability(f,target){
  let d=ABILITIES[f.cls];if(time+1e-8<f.abilityNext)return;
  f.abilityNext=time+d.cd;
  if(d.armor){f.armor+=d.armor;record(f,d.n,'armor',d.armor)}
  if(d.poison)target.poison+=d.poison;if(d.burn)target.burn+=d.burn;
  if(d.frost)target.frost+=d.frost;if(d.thorns)f.thorns+=d.thorns;if(d.power)f.power+=d.power;if(d.heal)heal(f,d.heal,d.n);if(d.blind)target.blind+=d.blind;
  emit(f.name+' nutzt '+d.n+'.','ability',side(f))
 }
 emit('Der Kampf beginnt.');
 for(let tick=1;tick<=900&&a.hp>0&&b.hp>0;tick++){
  time=tick/10;for(let f of [a,b])f.sta=Math.min(f.maxSta,f.sta+.085);
  if(tick%10===0){
   for(let f of [a,b]){let n=f.poison+f.burn;if(n){f.hp=Math.max(0,f.hp-n);f.burn=Math.max(0,f.burn-1);emit(f.name+' erleidet '+n+' Zustandsschaden.','status',side(f))}
    f.frost=Math.max(0,f.frost-1)}
  }
  if(a.hp<=0||b.hp<=0)break;
  let order=random()<.5?[[a,b],[b,a]]:[[b,a],[a,b]];
  for(let [f,target] of order){
   if(f.hp<=0||target.hp<=0)break;
   if(f.scale>1&&time>=f.bossNext){f.bossNext=time+7;f.armor+=10;emit(f.name+' aktiviert Bossbarriere.','armor',side(f))}
   if(f.scale>1&&!f.bossEnraged&&f.hp<=f.max*.5){f.bossEnraged=true;f.power+=5;emit(f.name+' gerät in Zorn.','ability',side(f))}
   if(f.cls==='warrior'&&!f.rage&&f.hp<=f.max*.35){f.rage=true;f.power+=5;emit(f.name+' entfesselt Berserkerwut.','ability',side(f))}
   ability(f,target);
   for(let v of f.active){
    if(f.hp<=0||target.hp<=0)break;
    let {d,mod,it}=v;
    if(d.t==='potion'&&!v.used&&((d.heal&&f.hp<=f.max*.4)||(d.energy&&f.sta<3)||(d.block&&f.hp<=f.max*.6)||(d.cleanse&&(f.poison||f.burn||f.frost||f.blind)))){
     v.used=true;if(d.heal)heal(f,d.heal+mod.heal,d.n);if(d.energy)f.sta=Math.min(f.maxSta,f.sta+d.energy);
     if(d.block){f.armor+=d.block;record(f,d.n,'armor',d.block)}
     if(d.cleanse)f.poison=f.burn=f.frost=f.blind=0;
     emit(f.name+' nutzt '+d.n+'.','potion',side(f));continue
    }
    if(!d.cd||time+1e-8<v.next)continue;
    let fx='heal',msg='';
    if(d.t==='weapon'){
     if(f.sta<d.sta){v.next=time+.2;continue}f.sta-=d.sta;
     if(f.blind>0&&random()<Math.min(.7,f.blind*.15)){
      f.blind--;f.stats.misses++;emit(f.name+' verfehlt mit '+d.n+'.','miss',side(f));
     }else{
      let n=Math.round((d.d+mod.damage+f.power)*f.scale),crit=random()<(.08+(d.crit||0)+mod.crit);
      if(crit){n=Math.round(n*1.5);f.stats.crits++}
      let block=damage(target,n);record(f,d.n,'damage',n-block);
      target.poison+=d.poison||0;target.burn+=d.burn||0;target.frost+=d.frost||0;target.blind+=d.blind||0;
      if(d.leech)heal(f,d.leech,d.n);
      let thorn=target.thorns+target.active.reduce((n,z)=>n+(z.d.thorns||0),0);f.hp=Math.max(0,f.hp-thorn);
      emit(f.name+' · '+d.n+': '+n+' Schaden'+(crit?' (Kritisch)':'')+(block?' · '+block+' geblockt':'')+(thorn?' · '+thorn+' reflektiert':'')+'.',crit?'crit':'attack',side(f))
     }
    }else if(d.t==='guard'){
     f.armor+=d.block;record(f,d.n,'armor',d.block);
     if(d.frost)target.frost+=d.frost;
     emit(f.name+' · '+d.n+': +'+d.block+' Rüstung.','armor',side(f))
    }else if(d.t==='heal'){
     let h=heal(f,d.heal+mod.heal,d.n);emit(f.name+' · '+d.n+': +'+h+' Leben.','heal',side(f))
    }
    v.next=time+d.cd*(1+Math.min(1.5,f.frost*.12))/(1+mod.speed)
   }
  }
 }
 let won=a.hp>b.hp;emit(won?'Sieg!':'Niederlage.','end');
 return {events,won,duration:time,amax:a.max,bmax:b.max,enemy:e,stats:{a:a.stats,b:b.stats}}
};
