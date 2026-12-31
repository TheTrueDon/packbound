'use strict';
// Packbound v0.5.1: account, authoritative server actions and bounded matchmaking.
(() => {
 let account=null,csrfToken='',remote=false,revision=0,busy=false,pending=null,replayOnly=false;
 let waitingId=null,pollTimer=null,pollDeadline=0,installed=false,homeVisible=true;
 const originalRender=render,localPlace=place,localStart=startBattle,localFinish=finishBattle,localRound=finishRound;
 finishRound=function(s,won){localRound(s,won);s.history=s.history.slice(-100)};
 const offlineProfile=()=>{try{return JSON.parse(localStorage.getItem('pb3-offline-profile')||'null')||{xp:0,marks:0,unlocked:[],theme:''}}catch{return {xp:0,marks:0,unlocked:[],theme:''}}};
 function saveOfflineProfile(p){try{localStorage.setItem('pb3-offline-profile',JSON.stringify(p))}catch{}}
 function offlineProfileMenu(){let p=offlineProfile();modal('<div class="eyebrow">Lokaler Fortschritt</div><h2>Offline-Profil</h2><p>XP '+Number(p.xp||0)+' · Kampagnenmarken '+Number(p.marks||0)+'</p><p class="sub">Dieser Fortschritt bleibt auf diesem Gerät und zählt nicht für die Online-Wertung.</p><div class="actions"><button data-offcos="forest">Wald · 20 Marken</button><button data-offcos="ember">Glut · 20 Marken</button><button data-offcos="violet">Nacht · 35 Marken</button><button data-offcos="default">Standard</button></div><button data-close>Schließen</button>','offline-profile')}
 function offlineEnemy(s,level){
   if(level==='adaptive'){let h=s.history.slice(-5),rate=h.length?h.filter(Boolean).length/h.length:.5;level=rate>=.8?'expert':rate<=.2?'beginner':'normal'}
   const rnd=rng((s.seed^Math.imul(s.round,19273))>>>0),classes=Object.keys(CLASSES),cls=classes[Math.floor(rnd()*classes.length)];
   const e=newRun(cls,Math.floor(rnd()*4294967295),'classic'),levels={beginner:0,normal:1,veteran:2,expert:3,master:4},n=levels[level]??1;
   for(let r=0;r<=Math.min(12,s.round-1);r++){
     if(r)e.gold+=4+Math.floor((r+1)/3)+(n?2:0);
     if(r>1&&e.gold>=expansionCost(e)+6)expand(e,'speed');
     rollShop(e);
     for(let j=0;j<1+Math.floor(n/2);j++){
       let choices=e.shop.map((o,i)=>({o,i,score:o&&offerCost(o)<=e.gold?rnd()*Math.max(.5,5-n)+(ITEMS[o.key].t==='weapon'?n:0)-offerCost(o)*.15:-Infinity})).sort((a,b)=>b.score-a.score);
       if(choices[0].score===-Infinity)break;buy(e,choices[0].i);
     }
     if(n>=2)for(let m of adjacentRecipes(e).slice(0,n-1))craftPair(e,m.index,m.ids);
   }
   e.name=['Aschenwache','Nebeljäger','Runenritter','Glutwächter'][Math.floor(rnd()*4)];e.hp=CLASSES[cls].hp;
   if(s.gameMode==='boss'&&s.round%3===0){e.name='Boss · '+e.name;e.hp=Math.round(e.hp*1.35);e.bossPower=1.3}
   return e;
 }
 function localDifficulty(){
   modal('<div class="eyebrow">Offline-Kampagne</div><h2>Schwierigkeit</h2><div class="menuGrid">'+
    [['beginner','Anfänger'],['normal','Normal'],['veteran','Veteran'],['expert','Experte'],['master','Meister'],['adaptive','Adaptiv']].map(([k,n])=>'<button data-local-diff="'+k+'">'+n+'</button>').join('')+
    '</div><button data-close>Zurück</button>','difficulty');
 }
 function startLocalDifficulty(level){let old=opponent;opponent=()=>offlineEnemy(state,level);try{localStart()}finally{opponent=old}}
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 async function request(url,body){
   const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),15000);
   try {
     const opts={credentials:'same-origin',cache:'no-store',signal:controller.signal};
     if(body!==undefined){opts.method='POST';opts.headers={'Content-Type':'application/json','X-CSRF-Token':csrfToken};opts.body=JSON.stringify(body)}
     const r=await fetch(url,opts);let data;
     try{data=await r.json()}catch{throw Error('Serverantwort nicht lesbar.')}
     if(!r.ok)throw Error(data.error||'Server nicht verfügbar.');
     return data;
   }finally{clearTimeout(timeout)}
 }
 const api=(action,data={})=>request('api.php',{action,...data});
 function error(e){toast(e.name==='AbortError'?'Zeitüberschreitung. Bitte Status prüfen.':e.message||'Verbindung fehlgeschlagen.')}
 function showHome(){
   clearTimeout(pollTimer);waitingId=null;homeVisible=true;remote=false;pending=null;replayOnly=false;
   state=null;selected=null;mode='';for(const id of ['save','load','export','import'])$(id).hidden=true;document.body.classList.add('homeView');$('main').innerHTML='';$('stats').innerHTML='';
   modal('<div class="eyebrow">Dungeon Arena</div><h2>Packbound v0.5.1</h2><p>Kampagne spielen, Builds teilen und gegen andere antreten.</p><div class="menuGrid">'+
    (account?'<button data-pb="online"><strong>Online spielen</strong><small>Account '+esc(account.username)+'</small></button>'+
      '<button data-pb="profile"><strong>Mein Profil</strong><small>Fortschritt und Designs</small></button>'+
      '<button data-pb="history"><strong>Battle-Verlauf</strong><small>Ergebnisse und Replays</small></button>'+
      '<button data-pb="leaderboard"><strong>Rangliste</strong><small>Gewertete Spieler</small></button>'+
      (account.role==='admin'?'<button data-pb="admin"><strong>Administration</strong><small>Accounts verwalten</small></button>':'')+
      '<button data-pb="logout"><strong>Abmelden</strong></button>':
      (installed?'<button class="primary" data-pb="login"><strong>Anmelden</strong><small>Für Online-Battles</small></button>':
      (location.protocol==='file:'?'<div class="notice">Offline-Modus</div>':'<div class="notice">Online-Dienst nicht erreichbar oder noch nicht installiert. <a href="install.php">Installation öffnen</a></div>')))+
    '<button data-pb="offline"><strong>Offline-Kampagne</strong><small>Ohne Account und ohne Gegner warten</small></button></div>','home');
 }
 async function boot(){
   if(location.protocol==='file:'){showHome();return}
   try{let r=await request('auth.php');installed=r.installed;csrfToken=r.csrf;account=r.user;$('invites').hidden=!account}
   catch{installed=false}
   showHome();
 }
 function enterOffline(){
   remote=false;homeVisible=false;state=null;selected=null;mode='';for(const id of ['save','load','export','import'])$(id).hidden=false;document.body.classList.remove('homeView');
   let saved=null;try{saved=JSON.parse(localStorage.getItem('pb3-offline')||'null')}catch{}
   if(saved&&valid(saved)&&saved.phase==='prep'){
     modal('<div class="eyebrow">Offline</div><h2>Kampagne fortsetzen?</h2><div class="actions"><button class="primary" data-pb="offline-resume">Fortsetzen</button><button data-pb="offline-new">Neuer Durchlauf</button></div>','offline-choice');
   }else choose();
 }
 function applyRun(r){if(r){state=r.state;revision=r.revision;selected=null}}
 render=function(){
   originalRender();
   for(const id of ['save','load','export','import'])$(id).hidden=remote;
   if(remote){
     const old=$('sharebuild')?.parentElement;
     if(old){old.innerHTML='<button data-pb="publish">Build veröffentlichen</button><button data-pb="inbox">Einladungen</button><button data-pb="history">Battle-Verlauf</button>';}
   }
   if(!remote&&!homeVisible&&state){try{localStorage.setItem('pb3-offline',JSON.stringify(state))}catch{}}
   document.body.dataset.theme=remote?(account?.cosmetics?.selected||''):(offlineProfile().theme||'');
   if(!remote){const old=$('sharebuild')?.parentElement;if(old)old.innerHTML='<button data-pb="offline-profile">Offline-Fortschritt</button>'}
 };
 async function enterOnline(){
   if(!account)return;let r=await api('status');account=r.user;remote=true;homeVisible=false;
   document.body.classList.remove('homeView');applyRun(r.run);$('overlay').classList.add('hidden');mode='';
   if(state?.pendingLoot){render();showLoot();return}
   if(state&&state.phase==='prep')render();else if(state){render();modal('<h2>Durchlauf beendet</h2><button data-pb="new-online">Neuer Durchlauf</button>','ended')}else choose();
   if(r.active)waitModal(Number(r.active.id),Math.max(1,Number(r.active.expires_at)-Math.floor(Date.now()/1000)));
   else if(r.inbox?.length)showInbox(r.inbox);
 }
 function loginForm(){
   modal('<div class="eyebrow">Account</div><h2>Anmelden</h2><form class="form" id="loginForm">'+
     '<label>Benutzername<input name="username" autocomplete="username" required maxlength="32"></label>'+
     '<label>Passwort<input name="password" type="password" autocomplete="current-password" required></label>'+
     '<button class="primary">Anmelden</button></form><button data-pb="home">Zurück</button>','login');
 }
 async function remoteAction(op,data={},after=null){
   if(busy)return;busy=true;
   try{let r=await api('action',{op,data,revision});applyRun(r.run);render();if(after)after()}
   catch(e){error(e);try{let r=await api('status');applyRun(r.run);render()}catch{}}
   finally{busy=false}
 }
 place=function(x,y){
   if(!remote)return localPlace(x,y);
   if(selected===null)return false;
   let id=selected;remoteAction('move',{id,x,y,rot:rotation},()=>offerNearbyCraft(id));return true;
 };
 const localCommitRotation=commitRotation;
 commitRotation=function(it,rot,pos){
   if(!remote)return localCommitRotation(it,rot,pos);
   let id=it.id;
   remoteAction('rotate',{id,rot,x:pos.x,y:pos.y},()=>{
     selected=id;rotation=rot;render();
   });
 };
 function battleMenu(){
   if(!remote)return localStart();
   modal('<div class="eyebrow">Arena</div><h2>Battle auswählen</h2><div class="menuGrid">'+
    '<button data-pb="ai-menu"><strong>Kampagne</strong><small>Gegen Computergegner</small></button>'+
    '<button data-battle="arena"><strong>Arena</strong><small>Gespeicherter Spieler-Build</small></button>'+
    '<button data-battle="ranked"><strong>Ranglisten-Arena</strong><small>Mit MMR-Wertung</small></button>'+
    '<button data-pb="random"><strong>Random Live</strong><small>Maximal 60 Sekunden Suche</small></button>'+
    '<button data-pb="challenge"><strong>Spieler herausfordern</strong><small>Benutzername eingeben</small></button>'+
    '<button data-pb="inbox"><strong>Einladungen</strong></button>'+
    '<button data-pb="publish"><strong>Build veröffentlichen</strong><small>Für asynchrone Gegner</small></button></div>'+
    '<p class="sub">Bei PvP können deine ausgerüsteten Items im Gegnerpool gespeichert werden.</p><button data-close>Zurück</button>','battle-menu');
 }
 startBattle=function(){if(remote)battleMenu();else localDifficulty()};
 function playRemote(view,onlyReplay=false){
   pending=onlyReplay?null:view.run;replayOnly=onlyReplay;let res=view.result;
   selected=null;battle={res,pos:0,clock:0,rate:1,paused:false,done:false};
   modal('<div class="arenaTheme theme'+((state?.round||1)%3)+'"><div class="eyebrow">Battle · '+esc(view.kind)+'</div><h2>Kampfprotokoll</h2>'+
    '<div class="fight" id="arenaFight"><div class="fighter" id="fa"></div><div class="fighter enemy" id="fb"></div></div>'+
    '<div class="row"><button id="pause">Pause</button><button id="speed">Tempo 1×</button><button id="skip">Vorspulen</button><span class="sub" id="clock"></span></div>'+
    '<div class="log" id="log" style="margin-top:10px"></div></div><div id="fightstats"></div>'+
    '<div class="actions"><button id="continue" class="primary hidden">Weiter</button></div>','battle');
   paintFight();timer=setInterval(()=>{if(!battle||battle.paused||battle.done)return;battle.clock+=.1*battle.rate;advanceFight(battle.clock)},100);
 }
 finishBattle=function(){
   if(replayOnly){battle=null;replayOnly=false;mode='';$('overlay').classList.add('hidden');if(homeVisible)showHome();else render();return}
   if(!remote){
     if(battle?.done){
       let p=offlineProfile();p.xp+=battle.res.won?30:15;p.marks+=battle.res.won?3:1;saveOfflineProfile(p);
       let loot=rollLocalLoot(battle.res.won,battle.enemy,!!battle.enemy?.bossPower||!!battle.enemy?.boss);
       if(loot)state.pendingLoot=loot;
     }
     localFinish();if(state?.pendingLoot)showLoot();return;
   }
   if(!battle?.done)return;
   battle=null;mode='';$('overlay').classList.add('hidden');
   if(replayOnly){replayOnly=false;render();return}
   applyRun(pending);pending=null;render();
   if(state?.pendingLoot){showLoot();return}
   if(state?.phase!=='prep')modal('<div class="eyebrow">Durchlauf beendet</div><h2>'+(state.phase==='won'?'Arena gemeistert!':'Durchlauf beendet')+'</h2><p>'+state.wins+' Siege · '+state.losses+' Niederlagen</p><button data-act="new">Neuer Durchlauf</button>','end');
 };
 async function startRemoteBattle(kind,difficulty='normal'){
   if(busy)return;busy=true;
   try{let r=await api(kind,{revision,difficulty});playRemote(r.battle)}
   catch(e){error(e)}finally{busy=false}
 }
 async function join(kind,target=''){
   if(busy)return;busy=true;
   try{let r=await api('join',{kind,target,revision});if(r.status==='matched')playRemote(r.battle);
     else waitModal(Number(r.requestId),Number(r.expiresIn))}
   catch(e){error(e)}finally{busy=false}
 }
 function waitModal(id,seconds){
   clearTimeout(pollTimer);waitingId=id;pollDeadline=Date.now()+seconds*1000;
   modal('<div class="eyebrow">Matchmaking</div><h2>Gegner wird gesucht …</h2><p class="sub" id="waitclock"></p>'+
      '<div class="actions"><button data-pb="cancel">Suche abbrechen</button><button data-pb="cancel-campaign">Abbrechen und Kampagne</button></div>','waiting');
   poll(id);
 }
 async function poll(id){
   if(waitingId!==id||mode!=='waiting')return;
   const left=Math.max(0,Math.ceil((pollDeadline-Date.now())/1000));
   if($('waitclock'))$('waitclock').textContent='Noch '+left+' Sekunden';
   try{
     let r=await api('request-status',{id});if(waitingId!==id)return;
     if(r.status==='matched'){waitingId=null;playRemote(r.battle);return}
     if(r.status!=='waiting'){waitingId=null;mode='';closeModal();let v=await api('status');applyRun(v.run);render();toast('Suche beendet · '+r.status);return}
     if(left===0){await cancelWait(false);return}
     pollTimer=setTimeout(()=>poll(id),2000);
   }catch(e){
     if(waitingId!==id)return;
     if(Date.now()>pollDeadline+15000){waitingId=null;mode='';closeModal();toast('Suche beendet. Status und Verlauf prüfen.');return}
     pollTimer=setTimeout(()=>poll(id),4000);
   }
 }
 async function cancelWait(campaign){
   let id=waitingId;if(!id)return;
   clearTimeout(pollTimer);
   try{let r=await api('request-status',{id,cancel:true});waitingId=null;
     if(r.status==='matched'){playRemote(r.battle);return}
     mode='';closeModal();let v=await api('status');applyRun(v.run);render();
     if(campaign)startRemoteBattle('ai');else toast('Suche abgebrochen.');
   }catch(e){error(e);pollTimer=setTimeout(()=>poll(id),2000)}
 }
 function showInbox(rows){
   modal('<div class="eyebrow">Duell</div><h2>Einladungen</h2>'+
    (rows.length?rows.map(r=>'<div class="adminrow"><strong>'+esc(r.username)+'</strong><button data-accept="'+Number(r.id)+'">Annehmen</button><button data-decline="'+Number(r.id)+'">Ablehnen</button></div>').join(''):'<p>Keine offenen Einladungen.</p>')+
    '<div class="actions"><button data-close>Schließen</button></div>','inbox');
 }
 async function inbox(){let r=await api('status');showInbox(r.inbox||[])}
 function profile(){
   if(!account)return;
   modal('<div class="eyebrow">Account</div><h2>'+esc(account.username)+'</h2>'+
    '<p>XP '+account.xp+' · Level '+(1+Math.floor(account.xp/100))+' · MMR '+account.rating+'</p>'+
    '<p>Kampagnenmarken '+account.campaignMarks+' · Arenatokens '+account.arenaTokens+'</p>'+
    '<div class="sep"></div><h3>Farbstimmungen</h3><div class="actions">'+
    [['forest','Wald · 20 Marken'],['ember','Glut · 20 Tokens'],['violet','Nacht · 35 Tokens']].map(([k,n])=>'<button data-cosmetic="'+k+'">'+n+'</button>').join('')+
    '</div><div class="actions"><button data-pb="home">Hauptmenü</button></div>','profile');
 }
 async function history(){
   let r=await api('history');
   modal('<div class="eyebrow">Account</div><h2>Battle-Verlauf</h2>'+
    (r.history.length?r.history.map(b=>{
      let own=Number(b.user_a)===account.id,out=Number(b.outcome_a);
      let label=out===2?'Unentschieden':(own?out===1:out===0)?'Sieg':'Niederlage';
      return '<div class="adminrow"><span>'+esc(b.created_at)+' · '+esc(b.kind)+' · '+label+'</span><button data-replay="'+Number(b.id)+'">Replay</button></div>'
    }).join(''):'<p>Noch keine Kämpfe.</p>')+'<button data-pb="home">Hauptmenü</button>','history');
 }
 async function admin(){
   let r=await api('admin-users');
   modal('<div class="eyebrow">Administration</div><h2>Accounts</h2>'+
    '<form class="form" id="createForm"><label>Benutzername<input name="username" required minlength="3" maxlength="32" autocomplete="off"></label>'+
    '<label>Initialpasswort<input name="password" type="password" required minlength="12" maxlength="72" autocomplete="new-password"></label><button class="primary">Spieler anlegen</button></form>'+
    r.users.map(u=>'<div class="adminrow"><strong>'+esc(u.username)+'</strong><span class="tag">'+esc(u.role)+' · '+(Number(u.enabled)?'aktiv':'gesperrt')+'</span>'+
     (u.role==='admin'?'':'<button data-pass="'+Number(u.id)+'">Passwort</button><button data-admin="admin-toggle" data-id="'+Number(u.id)+'">Sperren / aktivieren</button>'+
       '<button data-admin="admin-reset" data-id="'+Number(u.id)+'">Fortschritt löschen</button><button class="danger" data-admin="admin-delete" data-id="'+Number(u.id)+'">Account löschen</button>')+'</div>').join('')+
    '<div class="actions"><button data-pb="clean">Alte Replays und Builds bereinigen</button><button data-pb="home">Hauptmenü</button></div>','admin');
 }
 async function leaderboard(){
   let r=await api('leaderboard');
   modal('<div class="eyebrow">Arena</div><h2>Rangliste</h2>'+
    (r.players.length?r.players.map((u,i)=>'<div class="adminrow"><strong>'+Number(i+1)+'. '+esc(u.username)+'</strong><span class="tag">MMR '+Number(u.rating)+' · '+Number(u.ranked_games)+' Kämpfe</span></div>').join(''):'<p>Noch keine gewerteten Kämpfe.</p>')+
    '<button data-pb="home">Hauptmenü</button>','leaderboard');
 }
 function passwordForm(id){
   modal('<h2>Passwort zurücksetzen</h2><form class="form" id="passForm" data-id="'+id+'"><label>Neues Passwort<input name="password" type="password" minlength="12" maxlength="72" required autocomplete="new-password"></label>'+
      '<button class="primary">Passwort setzen</button></form><button data-pb="admin">Zurück</button>','password');
 }
 async function newOnline(cls){
   let m=$('gamemode')?.value||'classic';
   if(state&&!confirm('Vorhandenen Online-Durchlauf ersetzen?'))return;
   let r=await api('new',{cls,mode:m,replace:!!state});applyRun(r.run);closeModal();render();
 }
 // Capture only server-owned mutations. Selection and rotation remain local UI actions.
 document.addEventListener('click',ev=>{
   const b=ev.target.closest('button,[data-item],[data-cell]');if(!b)return;
   const stop=()=>{ev.preventDefault();ev.stopImmediatePropagation()};
   const run=fn=>{stop();Promise.resolve().then(fn).catch(error)};
   if(b.id==='portal'){run(()=>{if(mode==='battle'||mode==='waiting'){toast('Battle oder Suche zuerst beenden.');return}showHome()});return}
   if(b.dataset.localDiff){run(()=>startLocalDifficulty(b.dataset.localDiff));return}
   if(b.dataset.offcos){run(()=>{
     let p=offlineProfile(),key=b.dataset.offcos,cost=key==='forest'?20:key==='ember'?20:35;
     if(key==='default')p.theme='';
     else {if(!['forest','ember','violet'].includes(key))return;
       if(!p.unlocked.includes(key)){if(p.marks<cost)throw Error('Zu wenig Marken.');p.marks-=cost;p.unlocked.push(key)}p.theme=key}
     saveOfflineProfile(p);render();offlineProfileMenu();
   });return}
   if(b.dataset.pb){
     const p=b.dataset.pb;run(async()=>{
       switch(p){
       case 'home':showHome();break;
       case 'login':loginForm();break;
       case 'logout':{let r=await request('auth.php',{action:'logout'});csrfToken=r.csrf;account=null;$('invites').hidden=true;showHome();break}
       case 'offline':enterOffline();break;
       case 'offline-profile':offlineProfileMenu();break;
       case 'offline-new':choose();break;
       case 'offline-resume':{let s=JSON.parse(localStorage.getItem('pb3-offline'));if(!valid(s))throw Error('Spielstand ungültig.');state=s;closeModal();render();if(state.pendingLoot)showLoot();break}
       case 'online':await enterOnline();break;
       case 'new-online':choose();break;
       case 'invites':if(!remote)await enterOnline();await inbox();break;
       case 'profile':{let r=await api('status');account=r.user;profile();break}
       case 'history':await history();break;
       case 'leaderboard':await leaderboard();break;
       case 'clean':if(confirm('Replays älter als 30 Tage und Builds älter als 90 Tage endgültig löschen?')){await api('admin-clean');await admin();toast('Bereinigung abgeschlossen.')}break;
       case 'admin':await admin();break;
       case 'ai-menu':modal('<div class="eyebrow">Kampagne</div><h2>Schwierigkeit</h2><div class="menuGrid">'+
         [['beginner','Anfänger'],['normal','Normal'],['veteran','Veteran'],['expert','Experte'],['master','Meister'],['adaptive','Adaptiv']].map(([k,n])=>'<button data-battle="ai" data-difficulty="'+k+'">'+n+'</button>').join('')+'</div><button data-close>Zurück</button>','difficulty');break;
       case 'random':await join('random');break;
       case 'challenge':modal('<h2>Spieler herausfordern</h2><form class="form" id="challengeForm"><label>Benutzername<input name="target" required pattern="[A-Za-z0-9_]{3,32}" maxlength="32"></label><button class="primary">Einladung senden</button></form><button data-close>Zurück</button>','challenge');break;
       case 'cancel':await cancelWait(false);break;
       case 'cancel-campaign':await cancelWait(true);break;
       case 'inbox':await inbox();break;
       case 'publish':if(confirm('Diesen Build für andere Spieler im Gegnerpool veröffentlichen?')){await api('publish',{revision});toast('Build veröffentlicht.')}break;
       }
     });return;
   }
   if(b.dataset.battle){run(()=>startRemoteBattle(b.dataset.battle,b.dataset.difficulty||'normal'));return}
   if(b.dataset.accept||b.dataset.decline){run(async()=>{
     let id=Number(b.dataset.accept||b.dataset.decline);
     let r=await api('challenge-response',{id,accept:!!b.dataset.accept});
     if(r.status==='matched')playRemote(r.battle);else{toast('Einladung abgelehnt.');await inbox()}
   });return}
   if(b.dataset.replay){run(async()=>{let r=await api('battle',{id:Number(b.dataset.replay)});playRemote(r.battle,true)});return}
   if(b.dataset.admin){run(async()=>{
      if(['admin-reset','admin-delete'].includes(b.dataset.admin)&&!confirm('Diese Änderung kann nicht rückgängig gemacht werden. Fortfahren?'))return;
      await api(b.dataset.admin,{id:Number(b.dataset.id)});await admin();
   });return}
   if(b.dataset.pass){run(()=>passwordForm(Number(b.dataset.pass)));return}
   if(b.dataset.cosmetic){run(async()=>{await api('cosmetic',{key:b.dataset.cosmetic});let r=await api('status');account=r.user;profile();toast('Design ausgewählt.');});return}
   if(!remote){if(['publish','fetchrival'].includes(b.id)){run(()=>toast('Für Online-Battles bitte anmelden.'));}return;}
   if(b.dataset.loot!==undefined&&mode==='loot'){
     run(()=>remoteAction('loot',{choice:Number(b.dataset.loot)},()=>afterLoot()));return
   }
   if(b.id==='save'){run(()=>toast('Online-Spielstand wird automatisch gespeichert.'));return}
   if(b.id==='load'){run(()=>enterOnline());return}
   if(['export','import','sharebuild','rivalimport','fetchrival','publish'].includes(b.id)){
     run(()=>toast('Online-Spielstände werden serverseitig verwaltet. Nutze das Battle-Menü.'));return
   }
   if(b.dataset.class){run(()=>newOnline(b.dataset.class));return}
   if(b.dataset.pocket){run(()=>remoteAction('expand',{kind:b.dataset.pocket},()=>closeModal()));return}
   if(b.dataset.pair){run(()=>{let [index,ids]=b.dataset.pair.split(':');return remoteAction('craft',{index:Number(index),ids:ids.split(',').map(Number)},()=>closeModal())});return}
   if(b.dataset.buy!==undefined){run(()=>remoteAction('buy',{slot:Number(b.dataset.buy)}));return}
   if(b.dataset.lock!==undefined){run(()=>remoteAction('lock',{slot:Number(b.dataset.lock)}));return}
   const op=b.dataset.act;
   if(['stash','sell'].includes(op)){run(()=>remoteAction(op,{id:selected}));return}
   if(['reroll','shopupgrade'].includes(op)){run(()=>remoteAction(op));return}
 },true);
 document.addEventListener('submit',ev=>{
   const f=ev.target;if(!['loginForm','challengeForm','createForm','passForm'].includes(f.id))return;
   ev.preventDefault();if(busy)return;busy=true;
   (async()=>{
     const d=Object.fromEntries(new FormData(f));
     if(f.id==='loginForm'){let r=await request('auth.php',{action:'login',...d});csrfToken=r.csrf;account=r.user;installed=true;$('invites').hidden=false;showHome()}
     if(f.id==='challengeForm'){busy=false;await join('challenge',d.target);}
     if(f.id==='createForm'){await api('admin-create',d);await admin();toast('Account erstellt.')}
     if(f.id==='passForm'){await api('admin-password',{id:Number(f.dataset.id),password:d.password});await admin();toast('Passwort gesetzt.')}
   })().catch(error).finally(()=>{busy=false});
 });
 document.addEventListener('keydown',ev=>{
   if(ev.key==='Escape'&&['home','login','waiting','offline-choice'].includes(mode)){ev.preventDefault();ev.stopImmediatePropagation()}
 },true);
 // All data APIs bypass the offline cache.
 if('serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js').catch(()=>{});
 let inboxCount=0;
 async function checkInbox(){
   if(account&&!busy&&mode!=='battle'&&mode!=='waiting'&&!document.hidden){
     try{let r=await api('status');let n=r.inbox?.length||0;
       $('invites').textContent=n?'Einladungen ('+n+')':'Einladungen';
       if(n>inboxCount)toast('Neue Battle-Einladung.');inboxCount=n;
     }catch{}
   }
   setTimeout(checkInbox,8000);
 }
 boot();setTimeout(checkInbox,8000);
})();
