'use strict';
// Game-icons.net artwork, adapted to transparent, recolorable silhouettes.
const ART_CLASSES={
 guardian:'delapouite/black-knight-helm',hunter:'lorc/bowman',
 mage:'lorc/crystal-wand',warrior:'lorc/crossed-swords',
 alchemist:'delapouite/health-potion',duelist:'lorc/pointy-sword',
 frostmage:'lorc/frostfire',thornknight:'delapouite/custodian-helmet'
};
const ART_GROUPS={
 'lorc/broadsword':'blade relicduel',
 'lorc/plain-dagger':'dagger emberknife',
 'lorc/battle-axe':'axe axe2 relicwar crusher',
 'lorc/crystal-wand':'wand relicmage blindwand',
 'lorc/croc-sword':'fang vamp reaver bloodfang needle venom relichunt',
 'lorc/bordered-shield':'shield buckler ward relicguard',
 'lorc/layered-armor':'plate thorn thornmail mirror',
 'lorc/glass-heart':'apple elixir ring spring',
 'lorc/linden-leaf':'herb belt leaf salad sunherb',
 'delapouite/health-potion':'flask tonic tonic2 bloodpotion antidote tea sap relicalc',
 'lorc/rune-stone':'whet stone rune hammer',
 'lorc/crystal-cluster':'gem crystal',
 'delapouite/bread':'bread',
 'lorc/ice-spear':'spear frostbow',
 'lorc/fire-ring':'flame',
 'lorc/fire-axe':'storm',
 'lorc/ice-shield':'iceguard',
 'lorc/magic-shield':'briar',
 'lorc/floating-crystal':'lucky clock frost',
 'lorc/flat-hammer':'club',
 'lorc/flamed-leaf':'thornwhip',
 'lorc/energy-sword':'rapier',
 'lorc/fluffy-flame':'ember embercore coal',
 'delapouite/herbs-bundle':'wood ironwood',
 'delapouite/crescent-staff':'froststaff',
 'lorc/queen-crown':'crown',
 'lorc/dripping-sword':'frostblade',
 'lorc/pointy-sword':'sunblade',
 'lorc/double-ringed-orb':'hourglass',
 'delapouite/diamond-ring':'lens',
 'delapouite/ancient-sword':''
};
const ITEM_ART={};
for(const [art,keys] of Object.entries(ART_GROUPS))for(const key of keys.split(' ').filter(Boolean))ITEM_ART[key]=art;
const ART_COLORS={
 frost:'#87d7ff',fire:'#ff9461',poison:'#98db79',shadow:'#c3a0ff',
 gold:'#f6ce78',weapon:'#e4ae83',guard:'#9cbce0',heal:'#8ed8ac',
 support:'#c5a5ef',potion:'#d7a2db',material:'#b4bdcb'
};
const ELEMENTS={
 frost:'frostblade frostbow iceguard froststaff frost crystal',
 fire:'flame sunblade ember emberknife embercore relicmage sunherb coal',
 poison:'fang venom needle relichunt thornwhip sap',
 shadow:'reaver blindwand bloodfang',
 gold:'crown rune sunblade'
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
 const used=[...new Set([...Object.values(ITEM_ART),...Object.values(ART_CLASSES)])].filter(k=>PACK_ICON_PATHS[k]).sort();
 return '<div class="eyebrow">Grafiken und Lizenzen</div><h2>Credits</h2><p>Icons made by Lorc und Delapouite, verfügbar auf <a href="https://game-icons.net/" target="_blank" rel="noopener">Game-icons.net</a> unter <a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noopener">CC BY 3.0</a>. Für Packbound wurden Hintergründe entfernt und die Farben angepasst.</p>'+
 '<details><summary>Verwendete Icons und Urheber</summary><ul>'+used.map(id=>{let [author,name]=id.split('/');return '<li><a href="https://game-icons.net/1x1/'+author+'/'+name+'.html" target="_blank" rel="noopener">'+name+'</a> · '+(author==='lorc'?'Lorc':'Delapouite')+'</li>'}).join('')+'</ul></details><div class="actions"><button data-close>Schließen</button></div>';
}
Object.assign(ITEM_ART,{
 tower:'delapouite/healing-shield',mace:'delapouite/bone-mace',
 thorn:'delapouite/dragon-shield',plate:'delapouite/chest-armor',
 gem:'delapouite/fire-gem',relicduel:'delapouite/ancient-sword',
 herb:'delapouite/chestnut-leaf',ring:'lorc/glass-heart',
 ward:'lorc/energy-shield',crown:'lorc/crown',
 blindwand:'lorc/crystal-ball',thornmail:'delapouite/heart-armor',
 relicwar:'delapouite/axe-sword'
});
