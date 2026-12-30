'use strict';
const $=id=>document.getElementById(id);
let state=null,selected=null,rotation=0,mode='',timer=null,toastTimer=null,battle=null,rival=null,soundOn=false,audioCtx=null;
const iconPaths={
 sword:'<path d="M29 4 22 8 9 25 14 29 30 12Z" fill="#b9c9d6"/><path d="M27 8 12 27" stroke="#71889b"/><path d="m6 22 13 10-3 3L3 25Z" fill="#c29450"/><path d="m9 29-6 7 3 2 7-7Z" fill="#996342"/>',
 dagger:'<path d="M28 5 18 10 10 25 15 28 27 15Z" fill="#b5d2de"/><path d="m6 23 14 8-2 4-14-8Z" fill="#c99d5c"/><path d="m10 29-7 7 4 3 7-8Z" fill="#986344"/>',
 axe:'<path d="m8 36 15-30 4 2-15 30Z" fill="#95643e"/><path d="M20 9 30 4Q40 13 32 23L23 19 25 13 18 15Z" fill="#aebec9"/>',
 wand:'<path d="m5 36 19-25 4 3L9 39Z" fill="#a4764c"/><path d="M26 2 30 9 38 11 31 16 31 23 24 18 17 20 20 12 18 6Z" fill="#e58a51"/><circle cx="27" cy="12" r="4" fill="#ffe59a"/>',
 fang:'<path d="M9 33Q26 26 31 5 37 21 20 34Z" fill="#a8d7a1"/><path d="m5 28 15 7-3 4-14-7Z" fill="#cba360"/>',
 shield:'<path d="M20 3 35 9 33 23Q29 33 20 38 9 32 6 22L5 9Z" fill="#9c7248"/><path d="M20 7 30 12 28 23 20 33 12 23 10 12Z" fill="#748da5"/><path d="M20 10v19M13 18h14" stroke="#c7d6df" stroke-width="2"/>',
 armor:'<path d="m12 4 8 5 8-5 9 10-6 8-4-3 2 15H11l2-15-5 3-5-8Z" fill="#9eb3c5"/><path d="m13 14 7 4 7-4M13 23l7 4 7-4" fill="none"/>',
 apple:'<path d="M20 12C2 4 2 26 12 34Q18 38 20 34 29 40 35 24 42 5 20 12Z" fill="#d85e53"/><path d="m20 13 1-9" stroke="#a88652" stroke-width="3"/><path d="M22 8Q27 0 34 4 30 12 22 8" fill="#81b779"/>',
 herb:'<path d="M9 37 29 4" stroke="#83b985" stroke-width="3"/><path d="M17 25Q3 24 5 13 18 13 19 21M23 15Q19 3 28 2 34 10 23 15M17 27Q25 16 36 18 33 29 17 27" fill="#7ebc83"/>',
 potion:'<path d="M15 4h10v10Q37 21 33 32 30 38 10 35 2 29 9 20l6-6Z" fill="#9e8aca"/><path d="M9 23Q20 18 32 23l1 7Q28 37 12 33Z" fill="#c66d9c"/><path d="M14 3h12v5H14Z" fill="#c69a62"/>',
 stone:'<path d="m4 24 8-16 15-3 10 15-6 14-18 2Z" fill="#8d9ba9"/><path d="m12 8 8 14 17-2M20 22l-7 14" fill="none"/>',
 gem:'<path d="m12 4 17 1 8 11-17 22L3 16Z" fill="#a38de4"/><path d="m3 16 34 0M12 4l8 34 9-33" fill="none"/>',
 wood:'<path d="m4 15 23-10 10 9-2 13-25 9-8-9Z" fill="#a9784b"/><path d="m4 15 9 8 24-9M13 23l-3 13" fill="none"/>'
};
function numbers(d){return [d.d?'Schaden '+d.d:'',d.sta?'Ausdauer '+d.sta:'',d.block?'Rüstung +'+d.block:'',d.heal?'Heilung '+d.heal:'',d.poison?'Gift +'+d.poison:'',d.burn?'Brennen +'+d.burn:'',d.cd?d.cd+' s':''].filter(Boolean).join(' · ')}
function icon(k){return '<svg viewBox="0 0 40 40" aria-hidden="true" stroke="#26303b" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round">'+(iconPaths[k]||iconPaths.gem)+'</svg>'}
function toast(msg){$('toast').textContent=msg;$('toast').style.display='block';clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').style.display='none',2600)}
function modal(html,m){mode=m;$('overlay').innerHTML='<section class="modal" role="dialog" aria-modal="true">'+html+'</section>';$('overlay').classList.remove('hidden')}
function closeModal(){if(mode==='battle'||mode==='loot')return;$('overlay').classList.add('hidden');mode=''}
function choose(){modal('<div class="eyebrow">Neuer Durchlauf</div><h2>Wähle deine Klasse</h2><p>Spielmodus wählen und anschließend eine Klasse auswählen.</p><div class="actions"><select id="gamemode" aria-label="Spielmodus">'+Object.entries(MODES).map(([k,v])=>'<option value="'+k+'">'+v[0]+' · '+v[1]+'</option>').join('')+'</select></div><div class="classes">'+Object.entries(CLASSES).map(([k,c])=>'<button class="classcard" data-class="'+k+'">'+icon(c.ico)+'<strong>'+c.n+'</strong><span class="sub">'+c.desc+'</span><span class="tag">Fähigkeit: '+ABILITIES[k].n+'</span><span class="tag">Start: '+c.start.map(i=>ITEMS[i].n).join(', ')+'</span></button>').join('')+'</div>'+(state?'<button data-close>Abbrechen</button>':''),'choose')}
function help(){modal('<div class="eyebrow">Spielanleitung</div><h2>So funktioniert Packbound</h2><ul><li>Kaufe Items im Laden. Sie landen im Rucksack oder im Vorrat, falls kein Platz frei ist.</li><li>Klicke ein Item an und danach auf eine freie Rasterzelle. Mit R oder „Drehen“ änderst du seine Ausrichtung. Ziehen mit der Maus geht ebenfalls.</li><li>Items im Vorrat kämpfen nicht mit. Sternfelder von Runen und Kristallen verstärken passende Items.</li><li>Mit „Crafting“ kombinierst du Zutaten aus Rucksack und Vorrat. Das Ergebnis wird nach Möglichkeit platziert.</li><li>Erweitere den Rucksack gegen Gold. Ein Shop-Angebot mit Schloss bleibt beim Neuwürfeln erhalten.</li><li>Im Kampf laufen alle Aktionen automatisch. Waffen verbrauchen Ausdauer, die sich langsam erholt. Rüstung blockt Schaden. Gift wirkt jede Sekunde, Brennen klingt ab.</li><li>Gegner sind lokal generierte Builds. Klassisch gewinnt man mit 10 Siegen. Endlos läuft bis zur fünften Niederlage. Bossjagd bringt alle drei Runden einen Boss, Enge Kammer begrenzt den Platz, Turnier hat Halbfinale und Finale.</li></ul><button class="primary" data-close>Verstanden</button>','help')}
function render(){if(!state)return;let s=state;
$('stats').innerHTML='<span class="pill">'+MODES[s.gameMode||'classic'][0]+'</span><span class="pill">Runde <b>'+s.round+'</b></span><span class="pill">Gold <b>'+s.gold+'</b></span><span class="pill">Siege <b>'+s.wins+(s.gameMode==='endless'?'':'/10')+'</b></span><span class="pill">Niederlagen <b>'+s.losses+'/5</b></span>';
let sel=s.items.find(i=>i.id===selected);
let board='';for(let y=0;y<8;y++)for(let x=0;x<8;x++){let pocket=(s.pockets||[]).find(p=>p.cells.some(c=>c[0]===x&&c[1]===y));board+='<div title="'+(pocket?POCKETS[pocket.kind].n:'')+'" class="cell '+(pocket?'pocket-'+pocket.kind:x>=s.bw||y>=s.bh?'locked':'')+'" data-cell="'+x+','+y+'"></div>';}
for(let it of s.items.filter(i=>i.x!=null)){let d=ITEMS[it.key],[w,h]=dims(it.key,it.rot),m=modifiers(it,s.items,s.pockets);board+='<div draggable="true" tabindex="0" role="button" aria-label="'+d.n+'" data-item="'+it.id+'" class="item rarity-'+rarityOf(it.key)+' q-'+(it.quality||'normal')+' '+(selected===it.id?'selected ':'')+(m.links?'linked':'')+'" style="--turn:'+(it.rot*90)+'deg;clip-path:'+shapeClip(it.key,it.rot)+';--rarity:'+TYPECOL[d.t]+';left:calc(var(--cell) * '+it.x+' + 1px);top:calc(var(--cell) * '+it.y+' + 1px);width:calc(var(--cell) * '+w+' - 2px);height:calc(var(--cell) * '+h+' - 2px)">'+icon(d.ico)+'<span class="iname">'+d.n+'</span></div>'}
board+=starOverlay(s,sel);
let stash=s.items.filter(i=>i.x==null).map(i=>'<button data-select="'+i.id+'" class="'+(selected===i.id?'active':'')+'">'+icon(ITEMS[i.key].ico)+ITEMS[i.key].n+'</button>').join('');
let details='<p class="sub">Wähle ein Item aus, um es zu bewegen oder zu verkaufen.</p>';
if(sel){let d=ITEMS[sel.key],m=modifiers(sel,s.items,s.pockets),[w,h]=dims(sel.key,rotation);details='<h3>'+d.n+' <span class="tag">'+w+' × '+h+'</span></h3><p class="sub">'+d.desc+' '+numbers(d)+(m.links?' · '+m.links+' aktive Nachbarschaftsboni':'')+'</p><div class="actions"><button data-act="rotate">↻ Drehen (R)</button><button data-act="stash">In Vorrat</button><button data-act="sell">Verkaufen +'+Math.max(1,Math.floor(d.c/2))+'</button><button data-act="deselect">Abwählen</button></div>'}
let shop=s.shop.map((o,i)=>{if(!o)return '<div class="card"><span class="sub">Verkauft</span></div>';let d=ITEMS[o.key];return '<div class="card rarity-'+rarityOf(o.key)+' q-'+(o.quality||'normal')+'" title="'+numbers(d)+'" style="--rarity:'+TYPECOL[d.t]+'"><div class="cardhead"><span class="icon">'+icon(d.ico)+'</span><strong>'+d.n+'</strong></div><div class="desc">'+d.desc+'<br><span class="numbers">'+numbers(d)+'</span>'+compare(d,s)+'</div><div class="cardfoot"><span class="price">'+offerCost(o)+' G '+(o.discount?'· Rabatt':'')+' · '+RARITY_NAMES[rarityOf(o.key)]+' · '+qualityLabel(o.quality)+'</span><button data-buy="'+i+'" '+(s.gold<offerCost(o)?'disabled':'')+'>Kaufen</button><button title="Angebot sperren" aria-label="Angebot sperren" data-lock="'+i+'" class="'+(o.lock?'active':'')+'">'+(o.lock?'🔒':'🔓')+'</button></div></div>'}).join('');
$('main').innerHTML='<div class="layout"><div class="stack"><section class="panel"><div class="eyebrow">Ausrüstung · '+CLASSES[s.cls].n+'</div><h2>Dein Rucksack</h2><p class="sub">Item auswählen und auf eine freie Zelle setzen. ✦ markiert aktive Boni.</p><div class="boardwrap"><div class="board" id="board">'+board+'</div></div><div class="actions"><button data-act="expand" '+((s.bw>=limits(s)[0]&&s.bh>=limits(s)[1])||s.gold<expansionCost(s)?'disabled':'')+'>Rucksack erweitern '+(s.bw>=limits(s)[0]&&s.bh>=limits(s)[1]?'· maximal':'· '+expansionCost(s)+' G')+'</button><span class="tag">'+s.bw+' × '+s.bh+' Felder</span></div><div class="sep"></div><div class="detail">'+details+'</div><div class="sep"></div><h3>Vorrat</h3><div class="stash">'+(stash||'<span class="sub">Leer</span>')+'</div></section><section class="panel"><div class="eyebrow">Vorbereitung</div><div class="battlebar"><button class="primary" data-act="fight">⚔ Kampf starten</button><button data-act="craft">Crafting</button></div><p class="sub" style="margin-top:8px">'+(rival?'Nächster Gegner: importierter Build · '+CLASSES[rival.cls].n:s.gameMode==='boss'&&s.round%3===0?'Bosskampf steht bevor.':s.gameMode==='tournament'?(s.tour?'Turnierfinale':'Halbfinale'):'Nächster Kampf gegen einen generierten Gegner.') +'</p><div class="actions"><button id="sharebuild">Build exportieren</button><button id="rivalimport">Gegner importieren</button><button id="publish">Build an Server senden</button><button id="fetchrival">Online-Gegner laden</button>' + (rival?'<button id="rivalclear">Gegner entfernen</button>':'') + '</div><div class="sep"></div><h3>Verlauf</h3><div class="row">'+(s.history.map((v,i)=>'<span class="tag" style="color:'+(v?'var(--mint)':'var(--red)')+'">'+(i+1)+' · '+(v?'S':'N')+'</span>').join('')||'<span class="sub">Noch keine Kämpfe</span>')+'</div></section></div><div class="stack"><section class="panel"><div class="eyebrow">Händler</div><div class="row" style="justify-content:space-between"><h2>Shop</h2><button data-act="reroll" '+(s.gold<1?'disabled':'')+'>Neu würfeln · 1 G</button></div><div class="shop">'+shop+'</div><div class="actions"><button data-act="shopupgrade" '+(s.shopLevel>=3||s.gold<shopUpgradeCost(s)?'disabled':'')+'>Shop-Stufe '+s.shopLevel+' · Upgrade '+shopUpgradeCost(s)+' G</button></div></section><section class="panel"><h3>Synergien</h3><p class="sub">Wähle ein Unterstützungsitem aus, um seine Sternfelder zu sehen. Passende Items auf diesen Feldern erhalten Boni. Taschen wirken bei Berührung.</p></section></div></div>';
}
function selectItem(id){let it=state.items.find(i=>i.id===id);if(!it)return;selected=id;rotation=it.rot;render()}
// Prefer the current top-left corner, then the nearest free position.
function rotationPosition(it,rot){
 if(it.x==null)return {x:null,y:null};
 let best=null,dist=Infinity;
 for(let y=0;y<state.bh;y++)for(let x=0;x<state.bw;x++){
   let d=Math.abs(x-it.x)+Math.abs(y-it.y);
   if(d<dist&&fits(state,it.key,rot,x,y,it.id)){best={x,y};dist=d}
 }
 return best;
}
function commitRotation(it,rot,pos){it.rot=rot;it.x=pos.x;it.y=pos.y;rotation=rot;render()}
function rotateSelected(it){
 let rot=(it.rot+1)%4,pos=rotationPosition(it,rot);
 if(!pos){toast('Kein Platz zum Drehen. Verschiebe das Item zuerst.');return}
 commitRotation(it,rot,pos);
}
function place(x,y){let it=state.items.find(i=>i.id===selected);if(!it)return false;if(!fits(state,it.key,rotation,x,y,it.id)){toast('Hier ist kein Platz.');return false}it.x=x;it.y=y;it.rot=rotation;selected=null;render();offerNearbyCraft(it.id);return true}
function compare(d,s){let field=d.t==='weapon'?'d':d.t==='heal'?'heal':d.t==='guard'?'block':null;if(!field)return '';let own=s.items.filter(i=>i.x!=null&&ITEMS[i.key].t===d.t).map(i=>ITEMS[i.key][field]||0);if(!own.length)return '';let delta=(d[field]||0)-Math.max(...own);return '<br><span class="compare">Basiswert '+(delta>0?'+':'')+delta+' ggü. bestem ausgerüsteten Item</span>'}
function qualityLabel(q){return q==='master'?'Meisterhaft':q==='fine'?'Verfeinert':'Gewöhnlich'}
function shopUpgradeCost(s){return 6+s.shopLevel*4}
function starOverlay(s,sel){if(!sel||sel.x==null||!ITEMS[sel.key].buff)return '';
 let coords=stars(sel).filter(([x,y])=>x>=0&&y>=0&&x<8&&y<8);
 let marks=coords.map(([x,y])=>'<span class="starMark" style="left:calc(var(--cell) * '+x+');top:calc(var(--cell) * '+y+')">★</span>').join('');
 let [w,h]=dims(sel.key,sel.rot),cx=sel.x+w/2,cy=sel.y+h/2;
 let lines=coords.map(([x,y])=>'<line x1="'+cx+'" y1="'+cy+'" x2="'+(x+.5)+'" y2="'+(y+.5)+'"/>').join('');
 return '<svg class="starLines" viewBox="0 0 8 8" preserveAspectRatio="none">'+lines+'</svg>'+marks
}
function offerNearbyCraft(id){let matches=adjacentRecipes(state).filter(m=>m.ids.includes(id));if(!matches.length)return;
 modal('<div class="eyebrow">Rezept entdeckt</div><h2>Items verbinden?</h2><p>Die angrenzenden Zutaten können kombiniert werden.</p>'+matches.map(m=>'<div class="recipe"><button data-pair="'+m.index+':'+m.ids.join(',')+'">'+RECIPES[m.index].a.map(k=>ITEMS[k].n).join(' + ')+' → '+ITEMS[RECIPES[m.index].out].n+'</button></div>').join('')+'<div class="actions"><button data-close>Behalten</button></div>','pair')
}
function rollLocalLoot(won,enemy,boss){
 if(!won||Math.random()>(boss?1:.2))return null;
 let pool=(enemy.items||[]).filter(i=>i.x!=null&&ITEMS[i.key]&&ITEMS[i.key].t!=='material').map(i=>({key:i.key,quality:['normal','fine','master'].includes(i.quality)?i.quality:'normal'}));
 for(let n=pool.length-1;n>0;n--){let j=Math.floor(Math.random()*(n+1));[pool[n],pool[j]]=[pool[j],pool[n]]}
 return pool.length?{items:pool.slice(0,boss?3:1),choice:!!boss}:null;
}
function showLoot(){
 let loot=state?.pendingLoot;if(!loot)return;
 modal('<div class="eyebrow">Kampfbeute</div><h2>Beute gefunden</h2><p>Wähle ein Item für deinen Rucksack oder Vorrat.</p>'+
 (['arena','live','challenge'].includes(loot.source)?'<p class="notice">Du erhältst eine Kopie. Dieser Durchlauf ist danach von der Rangliste ausgeschlossen.</p>':'')+'<div class="menuGrid">'+
 loot.items.map((i,n)=>'<button data-loot="'+n+'">'+icon(ITEMS[i.key].ico)+'<strong>'+ITEMS[i.key].n+'</strong><small>'+qualityLabel(i.quality)+'</small></button>').join('')+
 '</div><div class="actions"><button data-loot="-1">Beute zurücklassen</button></div>','loot');
}
function afterLoot(){
 mode='';$('overlay').classList.add('hidden');render();
 if(state.phase!=='prep')modal('<div class="eyebrow">Durchlauf beendet</div><h2>'+(state.phase==='won'?'Arena gemeistert!':'Der Durchlauf ist vorbei')+'</h2><p>'+state.wins+' Siege · '+state.losses+' Niederlagen</p><button class="primary" data-act="new">Neuer Durchlauf</button>','end');
}
function claimLocalLoot(choice){
 let loot=state?.pendingLoot;if(!loot||!Number.isInteger(choice)||choice< -1||choice>=loot.items.length)return;
 if(choice>=0){
   if(state.items.length>=120){toast('Vorrat voll. Bitte Beute zurücklassen.');return}
   let i=loot.items[choice];let item=addItem(state,i.key,findSpot(state,i.key));item.quality=i.quality;
 }
 delete state.pendingLoot;afterLoot();
}
function craftModal(){let matches=adjacentRecipes(state);let rows=RECIPES.map((r,i)=>{
 let known=i<3||(state.discovered||[]).includes(i),pair=matches.find(m=>m.index===i);
 if(!known&&!pair)return '<div class="recipe muted">Unbekanntes Rezept · Zutaten im Rucksack verbinden</div>';
 return '<div class="recipe"><div class="row"><strong>'+r.a.map(k=>ITEMS[k].n).join(' + ')+' → '+ITEMS[r.out].n+'</strong>'+(pair?'<button data-pair="'+i+':'+pair.ids.join(',')+'">Herstellen</button>':'<span class="tag">Zutaten aneinanderlegen</span>')+'</div></div>'}).join('');
 modal('<div class="eyebrow">Werkstatt</div><h2>Rezeptbuch</h2><p>Lege passende Zutaten im Rucksack aneinander, um Rezepte zu entdecken.</p>'+rows+'<div class="actions"><button data-close>Schließen</button></div>','craft')}
function pocketModal(){modal('<div class="eyebrow">Rucksack</div><h2>Tasche hinzufügen</h2><p>Die neuen Felder erhalten den gewählten Bonus. Kosten '+expansionCost(state)+' G.</p><div class="classes">'+Object.entries(POCKETS).map(([k,p])=>'<button class="classcard" data-pocket="'+k+'"><strong>'+p.n+'</strong><span class="sub">'+p.desc+'</span></button>').join('')+'</div><button data-close>Abbrechen</button>','pocket')}
function tone(freq=440){if(!soundOn)return;try{audioCtx??=new AudioContext();if(audioCtx.state==='suspended')audioCtx.resume();let o=audioCtx.createOscillator(),g=audioCtx.createGain(),t=audioCtx.currentTime;o.type='sine';o.frequency.value=freq;g.gain.setValueAtTime(.035,t);g.gain.exponentialRampToValueAtTime(.001,t+.09);o.connect(g);g.connect(audioCtx.destination);o.start(t);o.stop(t+.1)}catch{}}
function startBattle(){if(!state||state.phase!=='prep'||state.pendingLoot)return;selected=null;let enemy=rival?{...rival,name:"Fremder "+CLASSES[rival.cls].n,hp:CLASSES[rival.cls].hp}:opponent(state);rival=null;let res=simulate(state,enemy,(state.seed+state.round*7919)>>>0);battle={res,enemy,pos:0,clock:0,rate:1,paused:false,done:false};modal('<div class="arenaTheme theme'+(state.round%3)+'"><div class="eyebrow">Arena · Runde '+state.round+'</div><h2>Kampfprotokoll</h2><div class="fight" id="arenaFight"><div class="fighter" id="fa"></div><div class="fighter enemy" id="fb"></div></div><div class="row"><button id="pause">Pause</button><button id="speed">Tempo 1×</button><button id="skip">Vorspulen</button><span class="sub" id="clock"></span></div><div class="log" id="log" style="margin-top:8px"></div></div><div id="fightstats"></div><div class="actions"><button id="continue" class="primary hidden">Weiter</button></div>','battle');paintFight();timer=setInterval(()=>{if(!battle||battle.paused||battle.done)return;battle.clock+=.1*battle.rate;advanceFight(battle.clock)},100)}
function avatar(cls){let palette={guardian:'#83a4bf',hunter:'#80b090',mage:'#d48657',warrior:'#bd9361',alchemist:'#a493d2',duelist:'#bf8298'},col=palette[cls]||'#83a4bf';
return '<svg class="avatar" viewBox="0 0 160 110" aria-hidden="true"><ellipse cx="80" cy="99" rx="48" ry="6" fill="#101722" opacity=".65"/><g stroke="#17212e" stroke-width="2.5" stroke-linejoin="round"><path d="M56 77 48 98 68 98 79 78 91 98 111 98 103 76Z" fill="#637489"/><path d="M48 53Q80 37 112 53L119 79 99 84 80 74 61 84 41 79Z" fill="'+col+'"/><path d="M51 53 37 59 29 78 40 85 57 66M109 53 123 59 131 78 120 85 103 66" fill="'+col+'"/><path d="M61 27 80 15 99 27 100 44 91 55 69 55 60 43Z" fill="'+col+'"/><path d="M63 34 80 38 97 34 94 44 80 48 66 44Z" fill="#273446"/><path d="M70 39 76 41M85 41 91 39" stroke="#f8d68e" stroke-width="3"/><path d="M79 16 84 4 91 18 80 25Z" fill="#dfb471"/><path d="M72 57 80 66 88 57" fill="none" stroke="#e1c190"/></g></svg>'}
function paintFight(){let {res,pos}=battle,e=res.events[Math.max(0,pos-1)];for(let [id,name,f,max] of [['fa',res.player?.name||CLASSES[state.cls].n,e.a,res.amax],['fb',res.enemy.name,e.b,res.bmax]]){$(id).innerHTML='<div class="face">'+avatar(id==='fa'?(res.player?.cls||state.cls):res.enemy.cls)+'</div><h3>'+name+'</h3><div class="progress"><i style="width:'+100*f.hp/max+'%"></i></div><strong>'+f.hp+' / '+max+' LP</strong><p class="sub">Rüstung '+f.armor+' · Ausdauer '+f.sta+'</p><p class="sub">Gift '+f.poison+' · Brennen '+f.burn+' · Frost '+f.frost+' · Blind '+f.blind+' · Kraft '+f.power+'</p>'}
$('clock').textContent=e.t.toFixed(1)+' s';}
function advanceFight(t){let b=battle;if(!b||b.done)return;let log=$('log');while(b.pos<b.res.events.length&&b.res.events[b.pos].t<=t+1e-8){let e=b.res.events[b.pos++];if(e.fx){projectile(e.fx,e.side);tone(({attack:220,crit:130,heal:700,armor:360,ability:520,miss:160})[e.fx]||300);let actor=e.side==='a'?$('fa'):$('fb');actor.classList.remove('casting');void actor.offsetWidth;actor.classList.add('casting')}if(e.fx==='attack'||e.fx==='crit'){let target=e.side==='a'?$('fb'):$('fa');target.classList.remove('impact');void target.offsetWidth;target.classList.add('impact')}let line=document.createElement('div');line.textContent=e.t.toFixed(1)+'s  '+e.msg;log.appendChild(line)}if(b.pos)paintFight();log.scrollTop=log.scrollHeight;if(b.pos===b.res.events.length){b.done=true;clearInterval(timer);$('continue').classList.remove('hidden');$('continue').textContent=b.res.won?'Sieg · Weiter':'Niederlage · Weiter';$('pause').disabled=$('speed').disabled=$('skip').disabled=true;showStats(b.res)}}
function projectile(fx,side){if(!['attack','crit','ability','heal'].includes(fx))return;
 let el=document.createElement('span');el.className='projectile '+(side==='a'?'fromA':'fromB')+' fx-'+fx;el.textContent=fx==='crit'?'✹':fx==='heal'?'✚':'✦';$('arenaFight').appendChild(el);setTimeout(()=>el.remove(),400)}
function showStats(res){let a=res.stats.a;
 $('fightstats').innerHTML='<div class="sep"></div><h3>Kampfstatistik</h3><div class="row">'+[['Schaden',a.damage],['Heilung',a.healing],['Rüstung',a.armor],['Geblockt',a.blocked],['Kritisch',a.crits],['Fehltritte',a.misses]].map(([k,v])=>'<span class="tag">'+k+' '+v+'</span>').join('')+'</div><details><summary>Beiträge pro Item</summary>'+Object.entries(a.items).map(([k,v])=>'<p class="sub">'+k+' · Schaden '+v.damage+' · Heilung '+v.healing+' · Rüstung '+v.armor+'</p>').join('')+'</details>'}
function finishBattle(){if(!battle||!battle.done)return;finishRound(state,battle.res.won);battle=null;mode='';$('overlay').classList.add('hidden');render();if(state.phase!=='prep'){modal('<div class="eyebrow">Durchlauf beendet</div><h2>'+(state.phase==='won'?'Arena gemeistert!':'Der Durchlauf ist vorbei')+'</h2><p>'+state.wins+' Siege · '+state.losses+' Niederlagen</p><div class="actions"><button class="primary" data-act="new">Neuer Durchlauf</button></div>','end')}else toast('Nächste Runde bereit.')}
function buildData(){return {version:2,gameMode:'classic',pockets:state.pockets||[],discovered:[],shopLevel:1,tour:0,tournamentSeed:state.seed,cls:state.cls,items:state.items.filter(i=>i.x!=null),bw:state.bw,bh:state.bh,next:state.next,seed:state.seed,round:1,wins:0,losses:0,gold:0,phase:'prep',history:[],shop:Array(6).fill(null)}}
async function publishBuild(){if(location.protocol==='file:'){toast('Online-Funktion benötigt den mitgelieferten Server.');return}
 try{let r=await fetch('/api/builds',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(buildData())});if(!r.ok)throw Error();toast('Build an diesen Server gesendet.')}catch{toast('Build konnte nicht gesendet werden.')}}
async function fetchRival(){if(location.protocol==='file:'){toast('Online-Funktion benötigt den mitgelieferten Server.');return}
 try{let r=await fetch('/api/builds',{cache:'no-store'});if(!r.ok)throw Error();let v=await r.json();if(!valid(v))throw Error();rival={cls:v.cls,pockets:v.pockets||[],items:v.items.filter(i=>i.x!=null)};render();toast('Online-Gegner bereit.')}catch{toast('Kein gültiger Gegner auf dem Server verfügbar.')}}
function save(){if(!state||mode==='battle')return;try{localStorage.setItem('packbound-v2',JSON.stringify(state));toast('Spielstand gespeichert.')}catch{toast('Speichern im Browser nicht möglich.')}}
function valid(s){if(!s||![1,2].includes(s.version)||!Object.hasOwn(CLASSES,s.cls)||!['prep','won','lost'].includes(s.phase))return false;
if(s.pendingLoot&&(!Array.isArray(s.pendingLoot.items)||s.pendingLoot.items.length<1||s.pendingLoot.items.length>3||!s.pendingLoot.items.every(i=>i&&Object.hasOwn(ITEMS,i.key)&&['normal','fine','master'].includes(i.quality))))return false;
if(!Number.isInteger(s.bw)||s.bw<4||s.bw>8||!Number.isInteger(s.bh)||s.bh<5||s.bh>8)return false;
if(s.version===2&&(!Object.hasOwn(MODES,s.gameMode)||!Number.isInteger(s.shopLevel)||s.shopLevel<1||s.shopLevel>3||!Array.isArray(s.pockets)||s.pockets.length>5||!Array.isArray(s.discovered)||!s.discovered.every(i=>Number.isInteger(i)&&i>=0&&i<RECIPES.length)))return false;
if(s.version===2&&!s.pockets.every(p=>p&&Object.hasOwn(POCKETS,p.kind)&&Array.isArray(p.cells)&&p.cells.length<=8&&p.cells.every(c=>Array.isArray(c)&&c.length===2&&Number.isInteger(c[0])&&Number.isInteger(c[1])&&c[0]>=0&&c[0]<s.bw&&c[1]>=0&&c[1]<s.bh)))return false;
if(!['seed','round','wins','losses','gold','next'].every(k=>Number.isSafeInteger(s[k])&&s[k]>=0)||s.round<1||s.next<1||(s.wins>100000||s.losses>5))return false;
if(!Array.isArray(s.history)||s.history.length>100000||!s.history.every(v=>typeof v==='boolean')||!Array.isArray(s.shop)||s.shop.length!==6||!s.shop.every(o=>o===null||(o&&Object.hasOwn(ITEMS,o.key)&&typeof o.lock==='boolean'&&(o.quality===undefined||['normal','fine','master'].includes(o.quality))&&(o.discount===undefined||[0,2].includes(o.discount)))))return false;
if(!Array.isArray(s.items)||s.items.length>120)return false;let ids=new Set(),placed=[];for(let i of s.items){if(!i||(i.quality!==undefined&&!['normal','fine','master'].includes(i.quality))||!Object.hasOwn(ITEMS,i.key)||!Number.isSafeInteger(i.id)||i.id<1||i.id>=s.next||ids.has(i.id)||![0,1,2,3].includes(i.rot))return false;ids.add(i.id);if(i.x===null&&i.y===null)continue;if(!Number.isInteger(i.x)||!Number.isInteger(i.y)||!fits({bw:s.bw,bh:s.bh,items:placed},i.key,i.rot,i.x,i.y))return false;placed.push(i)}return true}
function acceptSave(raw){try{let s=JSON.parse(raw);if(!valid(s))throw Error();if(s.version===1){s.version=2;s.gameMode='classic';s.pockets=[];s.discovered=[];s.shopLevel=1;s.tour=0;s.tournamentSeed=s.seed}state=s;selected=null;closeModal();render();if(s.phase!=='prep')modal('<h2>Durchlauf beendet</h2><p>'+s.wins+' Siege · '+s.losses+' Niederlagen</p><button data-act="new">Neuer Durchlauf</button>','end');toast('Spielstand geladen.')}catch{toast('Ungültiger Spielstand.')}}
function action(a){if(a==='new'){clearInterval(timer);battle=null;mode='';choose();return}if(!state||state.phase!=='prep'||mode==='battle')return;
let it=state.items.find(i=>i.id===selected);
if(a==='fight'){startBattle();return}
if(a==='craft'){craftModal();return}
if(a==='rotate'&&it){rotateSelected(it);return}
if(a==='stash'&&it){it.x=null;it.y=null;it.rot=rotation;selected=null;render();return}
if(a==='sell'&&it){state.gold+=Math.max(1,Math.floor(ITEMS[it.key].c/2));state.items=state.items.filter(i=>i.id!==it.id);selected=null;render();return}
if(a==='deselect'){selected=null;render();return}
if(a==='expand'){pocketModal();return}
if(a==='shopupgrade'&&state.shopLevel<3&&state.gold>=shopUpgradeCost(state)){state.gold-=shopUpgradeCost(state);state.shopLevel++;render();toast('Shop verbessert.');return}
if(a==='reroll'&&state.gold>=1){state.gold--;rollShop(state);render()}
}
document.addEventListener('click',ev=>{let b=ev.target.closest('button,[data-item],[data-cell]');if(!b)return;
if(b.dataset.loot!==undefined&&mode==='loot'){claimLocalLoot(Number(b.dataset.loot));return}
if(b.id==='sound'){soundOn=!soundOn;b.textContent=soundOn?'Ton an':'Ton aus';tone();return}
if(b.dataset.pocket&&mode==='pocket'){if(expand(state,b.dataset.pocket)){closeModal();render();toast('Tasche hinzugefügt.')}return}
if(b.dataset.pair&&['pair','craft'].includes(mode)){let [idx,raw]=b.dataset.pair.split(':');if(craftPair(state,+idx,raw.split(',').map(Number))){closeModal();render();toast('Neues Item hergestellt.');tone(660)}return}
if(b.id==='help'){if(mode!=='battle')help();return}
if(b.id==='reset'){if(mode!=='battle')choose();return}
if(b.id==='save'){save();return}
if(b.id==='load'){if(mode==='battle')return;try{let v=localStorage.getItem('packbound-v2')||localStorage.getItem('packbound-v1');if(v)acceptSave(v);else toast('Kein gespeicherter Spielstand.')}catch{toast('Browser-Speicher nicht verfügbar.')}return}
if(b.id==='export'){if(!state||mode==='battle')return;let url=URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:'application/json'}));let a=document.createElement('a');a.href=url;a.download='packbound-save.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);return}
if(b.id==='import'){if(mode!=='battle')$('file').click();return}
if(b.id==='publish'){if(!state||mode==='battle')return;publishBuild();return}
if(b.id==='fetchrival'){if(mode==='battle')return;fetchRival();return}
if(b.id==='sharebuild'){if(!state||mode==='battle')return;let data={version:2,gameMode:'classic',pockets:state.pockets||[],discovered:[],shopLevel:1,tour:0,tournamentSeed:state.seed,cls:state.cls,items:state.items.filter(i=>i.x!=null),bw:state.bw,bh:state.bh,next:state.next,seed:state.seed,round:1,wins:0,losses:0,gold:0,phase:'prep',history:[],shop:Array(6).fill(null)};let url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));let a=document.createElement('a');a.href=url;a.download='packbound-build.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);return}
if(b.id==='rivalimport'){if(mode!=='battle')$('rivalfile').click();return}
if(b.id==='rivalclear'){rival=null;render();return}
if(b.id==='pause'&&battle){battle.paused=!battle.paused;b.textContent=battle.paused?'Fortsetzen':'Pause';return}
if(b.id==='speed'&&battle){battle.rate=battle.rate===1?2:battle.rate===2?4:1;b.textContent='Tempo '+battle.rate+'×';return}
if(b.id==='skip'&&battle){advanceFight(Infinity);return}
if(b.id==='continue'){finishBattle();return}
if(b.hasAttribute('data-close')){closeModal();return}
if(b.dataset.class&&Object.hasOwn(CLASSES,b.dataset.class)){state=newRun(b.dataset.class,Date.now()>>>0,$('gamemode').value||'classic');rival=null;selected=null;closeModal();render();return}
if(b.dataset.act==='new'){action('new');return}
if(!state||mode||state.phase!=='prep'){if(b.dataset.craft!==undefined&&mode==='craft'){let r=RECIPES[+b.dataset.craft];if(r&&craft(state,r)){render();craftModal();toast('Item hergestellt.')}}return}
if(b.dataset.item!==undefined){selectItem(+b.dataset.item);return}
if(b.dataset.select!==undefined){selectItem(+b.dataset.select);return}
if(b.dataset.cell!==undefined&&selected!==null){let [x,y]=b.dataset.cell.split(',').map(Number);place(x,y);return}
if(b.dataset.buy!==undefined){if(buy(state,+b.dataset.buy)){render();toast('Item gekauft.');tone(550)}return}
if(b.dataset.lock!==undefined){let o=state.shop[+b.dataset.lock];if(o){o.lock=!o.lock;render()}return}
if(b.dataset.act)action(b.dataset.act)
});
$('file').addEventListener('change',async ev=>{let f=ev.target.files[0];if(f&&f.size<1000000)acceptSave(await f.text());else if(f)toast('Datei zu groß.');ev.target.value=''});
$('rivalfile').addEventListener('change',async ev=>{let f=ev.target.files[0];try{if(!f||f.size>100000||mode==='battle')throw Error();let v=JSON.parse(await f.text());if(!valid(v))throw Error();rival={cls:v.cls,pockets:v.pockets||[],items:v.items.filter(i=>i.x!=null).map(i=>({id:i.id,key:i.key,x:i.x,y:i.y,rot:i.rot,quality:i.quality}))};render();toast('Gegner für den nächsten Kampf geladen.')}catch{toast('Ungültiger Gegner-Build.')}ev.target.value=''});
document.addEventListener('keydown',ev=>{if(ev.key==='Escape'){if(mode)closeModal();else if(selected!==null){selected=null;render()}return}if(mode||!state||state.phase!=='prep'||/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName))return;if(ev.key.toLowerCase()==='r'&&selected!==null){ev.preventDefault();action('rotate')}if((ev.key==='Enter'||ev.key===' ')&&document.activeElement.dataset.item){ev.preventDefault();selectItem(+document.activeElement.dataset.item)}});
document.addEventListener('dragstart',ev=>{let el=ev.target.closest('[data-item]');if(!el||mode){ev.preventDefault();return}selected=+el.dataset.item;rotation=state.items.find(i=>i.id===selected).rot;ev.dataTransfer.setData('text/plain',String(selected));ev.dataTransfer.effectAllowed='move';el.classList.add('held')});
function boardPoint(ev){let board=$('board'),r=board.getBoundingClientRect(),cell=(r.width-4)/8;return [Math.floor((ev.clientX-r.left-2)/cell),Math.floor((ev.clientY-r.top-2)/cell)]}
document.addEventListener('dragover',ev=>{if(mode||selected===null||!ev.target.closest('#board'))return;ev.preventDefault();let [x,y]=boardPoint(ev),it=state.items.find(i=>i.id===selected);document.querySelectorAll('.cell.good,.cell.bad').forEach(e=>e.classList.remove('good','bad'));if(!it)return;let [w,h]=dims(it.key,rotation),ok=fits(state,it.key,rotation,x,y,it.id);document.querySelectorAll('.cell').forEach(e=>{let [cx,cy]=e.dataset.cell.split(',').map(Number);if(cx>=x&&cx<x+w&&cy>=y&&cy<y+h)e.classList.add(ok?'good':'bad')})});
document.addEventListener('drop',ev=>{if(!mode&&selected!==null&&ev.target.closest('#board')){ev.preventDefault();place(...boardPoint(ev))}});
document.addEventListener('dragend',()=>{document.querySelectorAll('.held,.cell.good,.cell.bad').forEach(e=>e.classList.remove('held','good','bad'))});
choose();
