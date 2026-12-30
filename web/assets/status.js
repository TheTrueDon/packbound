'use strict';
// Preview uses the same item modifiers as the combat simulation.
function previewItem(it,s){
 const d=ITEMS[it.key],m=modifiers(it,s.items,s.pockets||[]),sources=[];
 const base=modifiers(it,[],[]);
 if(base.damage||base.heal||base.speed||base.crit)
   sources.push({name:qualityLabel(it.quality),...base});
 for(const other of s.items){
   if(other.id===it.id||other.x==null)continue;
   const v=modifiers(it,[other],[]);
   const delta={damage:v.damage-base.damage,heal:v.heal-base.heal,speed:v.speed-base.speed,crit:v.crit-base.crit};
   if(v.links)sources.push({name:ITEMS[other.key].n,...delta});
 }
 for(const p of s.pockets||[]){
   const v=modifiers(it,[],[p]);
   const delta={damage:v.damage-base.damage,heal:v.heal-base.heal,speed:v.speed-base.speed,crit:v.crit-base.crit};
   if(v.links)sources.push({name:POCKETS[p.kind].n,...delta});
 }
 return {d,m,sources,damage:d.d==null?null:Math.round(d.d+m.damage),
   heal:d.heal==null?null:d.heal+m.heal,
   crit:d.t==='weapon'?Math.min(1,.08+(d.crit||0)+m.crit):null,
   cooldown:d.cd?d.cd/(1+m.speed):null};
}
function previewBonuses(v){
 return [v.damage?'+'+v.damage+' Schaden':'',v.heal?'+'+v.heal+' Heilung':'',
   v.speed?'+'+Math.round(v.speed*100)+' % Tempo':'',v.crit?'+'+Math.round(v.crit*100)+' % Krit-Chance':''].filter(Boolean).join(' · ');
}
function previewRows(it,s){
 const p=previewItem(it,s),d=p.d;
 const rows=[
   p.damage!==null?p.damage+' Schaden pro Treffer':'',
   p.crit!==null?Math.round(p.crit*100)+' % Krit-Chance':'',
   p.heal!==null?p.heal+' Heilung '+(d.t==='potion'?'einmalig':'pro Aktivierung'):'',
   d.block?d.block+' Rüstung '+(d.t==='potion'?'einmalig':'pro Aktivierung'):'',
   d.sta?d.sta+' Ausdauer pro Angriff':'',
   p.cooldown!==null?p.cooldown.toLocaleString('de-DE',{maximumFractionDigits:2})+' s Grundintervall nach Boni':'',
   ...[['poison','Gift'],['burn','Brennen'],['frost','Frost'],['blind','Blendung'],['thorns','Dornen'],['leech','Heilung beim Treffer'],['energy','Ausdauer']].map(([k,n])=>d[k]?d[k]+' '+n:''),
   d.cleanse?'Entfernt negative Zustände':''
 ].filter(Boolean);
 return '<p class="sub">'+(rows.join(' · ')||d.desc)+'</p>'+
   (p.sources.length?'<ul class="status-sources">'+p.sources.map(v=>'<li>'+v.name+' · '+previewBonuses(v)+'</li>').join('')+'</ul>':'');
}
function characterStatus(s){
 const c=CLASSES[s.cls],a=ABILITIES[s.cls],equipped=s.items.filter(i=>i.x!=null);
 return '<section class="panel character-status"><div class="eyebrow">Vor dem Kampf</div><h2>Charakterstatus</h2>'+
   '<p class="sub">'+c.n+' · Werte für deinen aktuellen Rucksack</p>'+
   '<div class="status-grid">'+[['Leben',c.hp],['Ausdauer',c.sta],['Regeneration','0,85 / s'],['Items',equipped.length]].map(([k,v])=>'<div class="status-value"><span>'+k+'</span><strong>'+v+'</strong></div>').join('')+'</div>'+
   '<p class="sub"><strong>'+a.n+'</strong> · alle '+a.cd+' s · '+previewAbility(a)+'</p>'+
   '<h3>Ausrüstung im Kampf</h3><p class="sub">Wähle ein Item für seine Werte und aktiven Boni. Vorratsitems zählen nicht. Rüstung startet bei 0 und wird im Kampf erzeugt.</p>'+
   (equipped.map(it=>'<details class="status-item"><summary>'+ITEMS[it.key].n+' <span class="tag">'+qualityLabel(it.quality)+'</span></summary>'+previewRows(it,s)+'</details>').join('')||'<p class="sub">Keine Items ausgerüstet.</p>')+
   '<p class="sub">Kritische Treffer verursachen 1,5-fachen Schaden. Klassenfähigkeiten, Zustände und Ausdauer können den tatsächlichen Kampfverlauf verändern.</p></section>';
}
function previewAbility(a){
 return [['armor','Rüstung'],['poison','Gift'],['burn','Brennen'],['frost','Frost'],['blind','Blendung'],['thorns','Dornen'],['power','Angriffskraft'],['heal','Heilung']].filter(([k])=>a[k]).map(([k,n])=>a[k]+' '+n).join(' · ');
}

function qualityLabel(q){return q==='master'?'Meisterhaft':q==='fine'?'Verfeinert':'Gewöhnlich'}
