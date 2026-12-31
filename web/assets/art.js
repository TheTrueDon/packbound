'use strict';
// Each item is assigned a motif by its actual shape or function.
const ART_CLASSES={
 guardian:'delapouite/sun-priest',hunter:'delapouite/archer',
 mage:'delapouite/wizard-face',warrior:'delapouite/barbarian',
 alchemist:'delapouite/monk-face',duelist:'darkzaitzev/ninja-heroic-stance',
 frostmage:'cathelineau/witch-face',thornknight:'delapouite/dwarf-face'
};
const ART_GROUPS={
 'lorc/broadsword':'blade', 'lorc/plain-dagger':'dagger emberknife',
 'delapouite/war-axe':'relicwar crusher',
 'lorc/crystal-wand':'wand relicmage', 'lorc/wizard-staff':'blindwand',
  'lorc/croc-sword':'venom',
 'lorc/bloody-sword':'vamp', 'lorc/battle-axe':'axe axe2 reaver', 'lorc/pretty-fangs':'relichunt fang bloodfang needle',
 'lorc/bordered-shield':'shield buckler tower', 'lorc/energy-shield':'ward relicguard',
 'lorc/layered-armor':'plate mirror', 'lorc/spiked-armor':'thorn',
 'delapouite/spiked-shoulder-armor':'thornmail', 'lorc/shiny-apple':'apple',
 'delapouite/bread':'bread', 'lorc/linden-leaf':'herb',
 'delapouite/chestnut-leaf':'leaf sunherb', 'delapouite/berries-bowl':'salad',
 'delapouite/belt-armor':'belt', 'delapouite/health-potion':'flask bloodpotion tea',
 'lorc/standing-potion':'tonic tonic2', 'lorc/poison-bottle':'sap antidote',
 'delapouite/magic-potion':'elixir relicalc', 'lorc/jeweled-chalice':'spring',
 'lorc/engagement-ring':'ring', 'packbound/whetstone':'whet',
 'lorc/stone-block':'stone', 'lorc/rune-stone':'rune',
 'delapouite/3d-hammer':'hammer', 'lorc/crystal-cluster':'gem crystal',
 'lorc/spears':'spear', 'lorc/lightning-bow':'frostbow',
 'lorc/barbed-spear':'storm', 'lorc/shining-sword':'sunblade flame',
 'lorc/fireball':'ember embercore',
 'lorc/ice-shield':'iceguard', 'lorc/crown-of-thorns':'briar',
 'delapouite/wood-club':'club', 'lorc/vine-whip':'thornwhip',
 'lorc/hourglass':'hourglass',
 'delapouite/cuckoo-clock':'clock', 'lorc/rainbow-star':'lucky', 'lorc/gem-pendant':'frost',
 'delapouite/diamond-ring':'lens', 'delapouite/log':'wood ironwood',
 'delapouite/coal-pile':'coal', 'delapouite/crescent-staff':'froststaff',
 'lorc/queen-crown':'crown', 'lorc/pointy-sword':'frostblade rapier relicduel',
 'delapouite/bone-mace':'mace'
};
const ITEM_ART={};
for(const [art,keys] of Object.entries(ART_GROUPS))for(const key of keys.split(' '))ITEM_ART[key]=art;
const ART_COLORS={
 frost:'#87d7ff',fire:'#ff9461',poison:'#98db79',shadow:'#c3a0ff',
 apple:'#ef7970',wood:'#c9a078',herb:'#8ed8ac',gold:'#f6ce78',weapon:'#e4ae83',guard:'#9cbce0',heal:'#8ed8ac',
 support:'#c5a5ef',potion:'#d7a2db',material:'#b4bdcb'
};
const ELEMENTS={
 apple:'apple',wood:'wood ironwood bread',herb:'herb leaf salad belt',
 frost:'frostblade frostbow iceguard froststaff frost crystal',
 fire:'flame sunblade ember emberknife embercore relicmage sunherb coal',
 poison:'fang venom needle relichunt thornwhip sap antidote',
 shadow:'reaver blindwand bloodfang',gold:'crown rune'
};
const ART_AUTHORS={
 lorc:'Lorc',delapouite:'Delapouite',darkzaitzev:'DarkZaitzev',cathelineau:'Cathelineau'
};
function artSvg(id,cls=''){
 const paths=PACK_ICON_PATHS[id]||PACK_ICON_PATHS['lorc/broadsword'];
 return '<svg class="pack-art '+cls+'" viewBox="0 0 512 512" aria-hidden="true" focusable="false">'+paths.map(d=>'<path fill="currentColor" d="'+d+'"/>').join('')+'</svg>';
}
function itemArt(key){
 const d=ITEMS[key];let color=Object.keys(ELEMENTS).find(e=>ELEMENTS[e].split(' ').includes(key))||d.t;
 return '<span class="item-art" style="--art-color:'+(ART_COLORS[color]||ART_COLORS.material)+'">'+artSvg(ITEM_ART[key]||'lorc/broadsword')+'</span>';
}
function classArt(cls){return artSvg(ART_CLASSES[cls]||ART_CLASSES.guardian,'class-art')}
function artCredits(){
 const used=[...new Set([...Object.values(ITEM_ART),...Object.values(ART_CLASSES)])].sort();
 return '<div class="eyebrow">Grafiken und Lizenzen</div><h2>Credits</h2><p>Icons made by '+[...new Set(used.map(id=>id.split('/')[0]).filter(a=>a!=='packbound'))].map(a=>ART_AUTHORS[a]).join(', ')+', verfügbar auf <a href="https://game-icons.net/" target="_blank" rel="noopener">Game-icons.net</a> unter <a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noopener">CC BY 3.0</a>. Die SVG-Hintergründe wurden entfernt und die Farben angepasst. Der Wetzstein wurde für Packbound gezeichnet.</p>'+
 '<details><summary>Verwendete Icons und Urheber</summary><ul>'+used.map(id=>{
   let [author,name]=id.split('/');
   if(author==='packbound')return '<li>Wetzstein · Packbound</li>';
   return '<li><a href="https://game-icons.net/1x1/'+author+'/'+name+'.html" target="_blank" rel="noopener">'+name+'</a> · '+ART_AUTHORS[author]+'</li>';
 }).join('')+'</ul></details><div class="actions"><button data-close>Schließen</button></div>';
}
