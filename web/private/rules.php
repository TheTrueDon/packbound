<?php
namespace PB;
if (!defined('PB_BOOT')) { http_response_code(404); exit; }

function catalog(): array {
    static $c;
    return $c ??= json_decode(file_get_contents(__DIR__.'/catalog.json'), true, 512, JSON_THROW_ON_ERROR);
}
function randomStream(int $seed): \Closure {
    $s = $seed & 0xffffffff;
    return static function () use (&$s): float {
        $s = ($s * 1664525 + 1013904223) & 0xffffffff;
        return $s / 4294967296;
    };
}
function dimensions(string $key, int $rot = 0): array {
    $c = catalog(); $d = $c['items'][$key]; $w = $d['w']; $h = $d['h'];
    $rows = $c['shapes'][$key] ?? null; $cells = [];
    for ($y=0; $y<$h; $y++) for ($x=0; $x<$w; $x++) {
        if ($rows === null || $rows[$y][$x] === '1') $cells[] = [$x,$y];
    }
    for ($i=0; $i<($rot%4); $i++) {
        $cells = array_map(static fn($p) => [$h-1-$p[1],$p[0]], $cells);
        [$w,$h] = [$h,$w];
    }
    return [$w,$h,$cells];
}
function points(array $i): array {
    if ($i['x'] === null) return [];
    $cells = dimensions($i['key'], $i['rot'])[2];
    return array_map(static fn($p) => [$p[0]+$i['x'],$p[1]+$i['y']], $cells);
}
function fits(array $s, string $key, int $rot, int $x, int $y, ?int $ignore=null): bool {
    [$w,$h,$cells] = dimensions($key,$rot);
    if ($x<0 || $y<0 || $x+$w>$s['bw'] || $y+$h>$s['bh']) return false;
    $used=[];
    foreach ($s['items'] as $i) if ($i['id'] !== $ignore && $i['x'] !== null)
        foreach (points($i) as [$a,$b]) $used["$a,$b"]=true;
    foreach ($cells as [$a,$b]) if (isset($used[($a+$x).','.($b+$y)])) return false;
    return true;
}
function spot(array $s, string $key, ?int $ignore=null): ?array {
    for ($r=0;$r<4;$r++) for ($y=0;$y<$s['bh'];$y++) for ($x=0;$x<$s['bw'];$x++)
        if (fits($s,$key,$r,$x,$y,$ignore)) return ['x'=>$x,'y'=>$y,'rot'=>$r];
    return null;
}
function add(array &$s,string $key,?array $p=null, string $quality='normal'): int {
    $id=$s['next']++;
    $s['items'][]=['id'=>$id,'key'=>$key,'x'=>$p['x']??null,'y'=>$p['y']??null,'rot'=>$p['rot']??0,'quality'=>$quality];
    return $id;
}
function itemIndex(array $s,int $id): int {
    foreach ($s['items'] as $k=>$i) if ($i['id']===$id) return $k;
    throw new \DomainException('Item nicht gefunden.');
}
function adjacent(array $a,array $b): bool {
    foreach(points($a) as [$x,$y]) foreach(points($b) as [$u,$v])
        if(abs($x-$u)+abs($y-$v)===1) return true;
    return false;
}
function stars(array $i): array {
    $d=catalog()['items'][$i['key']];
    if (!isset($d['buff']) || $i['x']===null) return [];
    $offsets=$d['stars']??[[-1,0],[$d['w'],0],[0,-1],[0,$d['h']]];
    $out=[];
    foreach ($offsets as [$x,$y]) {
        $w=$d['w'];$h=$d['h'];
        for($r=0;$r<$i['rot'];$r++){[$x,$y]=[$h-1-$y,$x];[$w,$h]=[$h,$w];}
        $out[]=[$x+$i['x'],$y+$i['y']];
    }
    return $out;
}
function modifiers(array $i,array $items,array $pockets): array {
    $d=catalog()['items'][$i['key']]; $m=['damage'=>0,'heal'=>0,'speed'=>0,'crit'=>0,'links'=>0];
    $cells=[];
    foreach(points($i) as [$x,$y]) $cells["$x,$y"]=true;
    if(!$cells) return $m;
    foreach($items as $o) {
        if($o['id']===$i['id'] || $o['x']===null) continue;
        $touch=false;
        foreach(stars($o) as [$x,$y]) if(isset($cells["$x,$y"])) {$touch=true;break;}
        if(!$touch) continue;
        $b=catalog()['items'][$o['key']]; $type=$b['buff']??''; $bonus=$b['bonus']??0;
        if($type==='weapon' && $d['t']==='weapon') {$m['damage']+=$bonus;$m['links']++;}
        if($type==='heal' && ($d['t']==='heal'||isset($d['heal']))) {$m['heal']+=$bonus;$m['links']++;}
        if($type==='crit' && $d['t']==='weapon') {$m['crit']+=$bonus;$m['links']++;}
        if($type==='all' && isset($d['cd'])) {$m['speed']+=$bonus;$m['links']++;}
    }
    foreach($pockets as $p) {
        $touch=false;foreach($p['cells'] as [$x,$y]) if(isset($cells["$x,$y"])) {$touch=true;break;}
        if(!$touch) continue;
        if($p['kind']==='weapon' && $d['t']==='weapon') {$m['damage']+=2;$m['links']++;}
        if($p['kind']==='heal' && ($d['t']==='heal'||isset($d['heal']))) {$m['heal']+=2;$m['links']++;}
        if($p['kind']==='speed' && isset($d['cd'])) {$m['speed']+=0.1;$m['links']++;}
    }
    $q=$i['quality']??'normal';
    if($q==='fine'||$q==='master') {
        $n=$q==='fine'?1:2;
        if($d['t']==='weapon') $m['damage']+=$n;
        elseif($d['t']==='heal') $m['heal']+=$n;
        elseif(isset($d['cd'])) $m['speed']+=0.05*$n;
    }
    return $m;
}
function rarity(string $key): string {
    $d=catalog()['items'][$key];
    return $d['rarity']??($d['c']>=13?'epic':($d['c']>=9?'rare':($d['c']>=5?'uncommon':'common')));
}
function offerCost(array $o): int {
    return max(1,catalog()['items'][$o['key']]['c']+($o['quality']==='fine'?2:($o['quality']==='master'?4:0))-($o['discount']??0));
}
function rollShop(array &$s): void {
    $rng=randomStream($s['seed']++);$pool=[];$sum=0;$level=$s['shopLevel'];
    $weights=['common'=>50,'uncommon'=>30,'rare'=>15,'epic'=>5+$level*2,'legendary'=>$level];
    foreach(catalog()['items'] as $key=>$d) {
        if(isset($d['cls']) && $d['cls']!==$s['cls']) continue;
        $sum+=$weights[rarity($key)];$pool[]=[$key,$sum];
    }
    foreach($s['shop'] as &$o) {
        if($o && $o['lock']) continue;
        $n=$rng()*$sum;$key=$pool[0][0];
        foreach($pool as [$k,$end]) if($n<$end) {$key=$k;break;}
        $q=$rng();$o=['key'=>$key,'lock'=>false,'quality'=>$q<0.035*$level?'master':($q<0.18*$level?'fine':'normal'),'discount'=>$rng()<0.12?2:0];
    } unset($o);
}
function newRun(string $cls,string $mode='classic'): array {
    $c=catalog();
    if(!isset($c['classes'][$cls])||!isset($c['modes'][$mode])) throw new \DomainException('Ungültige Klasse oder Spielmodus.');
    $seed=random_int(1,0xffffffff);
    $s=['version'=>2,'cls'=>$cls,'gameMode'=>$mode,'seed'=>$seed,'tournamentSeed'=>$seed,
        'round'=>1,'wins'=>0,'losses'=>0,'gold'=>12,'bw'=>$mode==='challenge'?4:5,
        'bh'=>$mode==='challenge'?5:6,'next'=>1,'items'=>[],'shop'=>array_fill(0,6,null),
        'phase'=>'prep','history'=>[],'pockets'=>[],'discovered'=>[],'shopLevel'=>1,'tour'=>0];
    foreach($c['classes'][$cls]['start'] as $key) add($s,$key,spot($s,$key));
    rollShop($s);return $s;
}
function limits(array $s): array {return $s['gameMode']==='challenge'?[5,6]:[8,8];}
function expandCost(array $s): int {return max(1,5+(int)floor(($s['bw']+$s['bh']-11)*2.5));}
function action(array &$s,string $op,array $a): void {
    if($op==='loot'){
        $loot=$s['pendingLoot']??null;$choice=$a['choice']??null;
        if(!$loot||!is_int($choice)||$choice < -1||$choice>=count($loot['items'])) throw new \DomainException('Beuteauswahl ungültig.');
        if($choice>=0){
            if(count($s['items'])>=120) throw new \DomainException('Vorrat voll. Beute überspringen oder vorher Platz schaffen.');
            $item=$loot['items'][$choice];add($s,$item['key'],spot($s,$item['key']),$item['quality']);
            if(in_array($loot['source']??'',['arena','live','challenge'],true))$s['lootTainted']=true;
        }
        unset($s['pendingLoot']);return;
    }
    if(!empty($s['pendingLoot'])) throw new \DomainException('Bitte zuerst die Beute auswählen.');
    if($s['phase']!=='prep') throw new \DomainException('Der Durchlauf ist beendet.');
    $c=catalog();
    switch($op) {
    case 'rotate':
        $id=(int)($a['id']??0);$idx=itemIndex($s,$id);$i=$s['items'][$idx];$r=$a['rot']??null;
        if(!is_int($r)||$r<0||$r>3) throw new \DomainException('Ungültige Drehung.');
        if($i['x']!==null) {
            $x=$a['x']??null;$y=$a['y']??null;
            if(!is_int($x)||!is_int($y)||!fits($s,$i['key'],$r,$x,$y,$id)) throw new \DomainException('Kein Platz zum Drehen.');
            $s['items'][$idx]['x']=$x;$s['items'][$idx]['y']=$y;
        }
        $s['items'][$idx]['rot']=$r;break;
    case 'move':
        $id=(int)($a['id']??0);$idx=itemIndex($s,$id);$i=$s['items'][$idx];
        $x=$a['x']??null;$y=$a['y']??null;$r=$a['rot']??null;
        if(!is_int($x)||!is_int($y)||!is_int($r)||$r<0||$r>3||!fits($s,$i['key'],$r,$x,$y,$id)) throw new \DomainException('Hier ist kein Platz.');
        $s['items'][$idx]['x']=$x;$s['items'][$idx]['y']=$y;$s['items'][$idx]['rot']=$r;break;
    case 'stash':
        $idx=itemIndex($s,(int)($a['id']??0));$s['items'][$idx]['x']=null;$s['items'][$idx]['y']=null;break;
    case 'sell':
        $idx=itemIndex($s,(int)($a['id']??0));$key=$s['items'][$idx]['key'];
        $s['gold']+=max(1,intdiv($c['items'][$key]['c'],2));array_splice($s['items'],$idx,1);break;
    case 'buy':
        $slot=$a['slot']??-1;if(!is_int($slot)||$slot<0||$slot>5||!$s['shop'][$slot]) throw new \DomainException('Kein Angebot.');
        $o=$s['shop'][$slot];$cost=offerCost($o);
        if($s['gold']<$cost||count($s['items'])>=120) throw new \DomainException('Zu wenig Gold oder Vorrat voll.');
        $s['gold']-=$cost;add($s,$o['key'],spot($s,$o['key']),$o['quality']);$s['shop'][$slot]=null;break;
    case 'lock':
        $slot=$a['slot']??-1;if(!is_int($slot)||$slot<0||$slot>5||!$s['shop'][$slot]) throw new \DomainException('Kein Angebot.');
        $s['shop'][$slot]['lock']=!$s['shop'][$slot]['lock'];break;
    case 'reroll':
        if($s['gold']<1) throw new \DomainException('Zu wenig Gold.');
        $s['gold']--;rollShop($s);break;
    case 'shopupgrade':
        $cost=6+$s['shopLevel']*4;
        if($s['shopLevel']>=3||$s['gold']<$cost) throw new \DomainException('Upgrade nicht möglich.');
        $s['gold']-=$cost;$s['shopLevel']++;break;
    case 'expand':
        $kind=$a['kind']??'';[$mw,$mh]=limits($s);$cost=expandCost($s);
        if(!isset($c['pockets'][$kind])||($s['bw']>=$mw&&$s['bh']>=$mh)||$s['gold']<$cost) throw new \DomainException('Tasche nicht möglich.');
        $cells=[];$s['gold']-=$cost;
        if($s['bw']<$mw&&($s['bw']<=$s['bh']-1||$s['bh']===$mh)){
            for($y=0;$y<$s['bh'];$y++) $cells[]=[$s['bw'],$y];$s['bw']++;
        }else{for($x=0;$x<$s['bw'];$x++) $cells[]=[$x,$s['bh']];$s['bh']++;}
        $s['pockets'][]=['kind'=>$kind,'cells'=>$cells];break;
    case 'craft':
        $n=$a['index']??-1;$ids=$a['ids']??[];
        if(!is_int($n)||!isset($c['recipes'][$n])||!is_array($ids)||count($ids)!==2||$ids[0]===$ids[1]) throw new \DomainException('Rezept ungültig.');
        $ia=itemIndex($s,(int)$ids[0]);$ib=itemIndex($s,(int)$ids[1]);$u=$s['items'][$ia];$v=$s['items'][$ib];$r=$c['recipes'][$n];
        if($u['key']!==$r['a'][0]||$v['key']!==$r['a'][1]||!adjacent($u,$v)) throw new \DomainException('Zutaten müssen aneinanderliegen.');
        $s['items']=array_values(array_filter($s['items'],static fn($i)=>!in_array($i['id'],$ids,true)));
        add($s,$r['out'],spot($s,$r['out']));if(!in_array($n,$s['discovered'],true)) $s['discovered'][]=$n;break;
    default: throw new \DomainException('Unbekannte Aktion.');
    }
}
function finishRun(array &$s,bool $won): void {
    $s[$won?'wins':'losses']++;$s['history'][]=$won;
    // Keep an endless run bounded in storage.
    if(count($s['history'])>100) $s['history']=array_slice($s['history'],-100);
    $s['gold']+=4+intdiv($s['round'],3)+($won?2:0);$s['round']++;
    if($s['gameMode']==='tournament'){
        $s['tour']=$won?$s['tour']+1:0;$s['phase']=!$won?'lost':($s['tour']>=2?'won':'prep');
    }else $s['phase']=$s['losses']>=5?'lost':($s['gameMode']!=='endless'&&$s['wins']>=10?'won':'prep');
    if($s['phase']==='prep') rollShop($s);
}
function makeFighter(string $name,string $cls,int $hp,array $items,array $pockets=[],float $scale=1): array {
    $c=catalog();$active=[];
    foreach($items as $i) if($i['x']!==null) {
        $d=$c['items'][$i['key']];
        $active[]=['d'=>$d,'mod'=>modifiers($i,$items,$pockets),'next'=>$d['cd']??0,'used'=>false];
    }
    return ['name'=>$name,'cls'=>$cls,'max'=>$hp,'hp'=>$hp,'sta'=>$c['classes'][$cls]['sta'],
        'maxSta'=>$c['classes'][$cls]['sta'],'armor'=>0,'poison'=>0,'burn'=>0,'frost'=>0,'blind'=>0,
        'power'=>0,'thorns'=>0,'rage'=>false,'bossEnraged'=>false,'bossNext'=>7,'scale'=>$scale,
        'abilityNext'=>$c['abilities'][$cls]['cd'],'active'=>$active,
        'stats'=>['damage'=>0,'healing'=>0,'armor'=>0,'blocked'=>0,'misses'=>0,'crits'=>0,'items'=>[]]];
}
function simulate(array $s,array $e,int $seed): array {
    $c=catalog();$rng=randomStream($seed);$time=0;$events=[];
    $f=[
        makeFighter($c['classes'][$s['cls']]['n'],$s['cls'],$c['classes'][$s['cls']]['hp'],$s['items'],$s['pockets']??[]),
        makeFighter($e['name'],$e['cls'],$e['hp']??$c['classes'][$e['cls']]['hp'],$e['items'],$e['pockets']??[],$e['bossPower']??1)
    ];
    $snap=static function($v){return ['hp'=>$v['hp'],'armor'=>$v['armor'],'sta'=>round($v['sta'],1),
        'poison'=>$v['poison'],'burn'=>$v['burn'],'frost'=>$v['frost'],'blind'=>$v['blind'],'power'=>$v['power']];};
    $emit=static function(string $msg,?string $fx=null,?int $side=null) use (&$f,&$events,&$time,$snap) {
        $events[]=['t'=>round($time,1),'msg'=>$msg,'fx'=>$fx,'side'=>$side===null?null:($side===0?'a':'b'),
            'a'=>$snap($f[0]),'b'=>$snap($f[1])];
    };
    $record=static function(int $side,string $key,string $type,int $n) use (&$f) {
        $f[$side]['stats']['items'][$key]??=['damage'=>0,'healing'=>0,'armor'=>0];
        $f[$side]['stats']['items'][$key][$type]+=$n;$f[$side]['stats'][$type]+=$n;
    };
    $heal=static function(int $side,int $n,string $key) use (&$f,$record): int {
        $h=min($f[$side]['max']-$f[$side]['hp'],$n);$f[$side]['hp']+=$h;$record($side,$key,'healing',$h);return $h;
    };
    $emit('Der Kampf beginnt.');
    for($tick=1;$tick<=900 && $f[0]['hp']>0 && $f[1]['hp']>0;$tick++){
        $time=$tick/10;
        foreach([0,1] as $i) $f[$i]['sta']=min($f[$i]['maxSta'],$f[$i]['sta']+0.085);
        if($tick%10===0){
            foreach([0,1] as $i) {
                $n=$f[$i]['poison']+$f[$i]['burn'];
                if($n){$f[$i]['hp']=max(0,$f[$i]['hp']-$n);$f[$i]['burn']=max(0,$f[$i]['burn']-1);
                    $emit($f[$i]['name']." erleidet $n Zustandsschaden.",'status',$i);}
                $f[$i]['frost']=max(0,$f[$i]['frost']-1);
            }
        }
        if($f[0]['hp']<=0||$f[1]['hp']<=0) break;
        $order=$rng()<0.5?[0,1]:[1,0];
        foreach($order as $i){
            $j=1-$i;
            if($f[$i]['hp']<=0||$f[$j]['hp']<=0) break;
            $name=$f[$i]['name'];
            if($f[$i]['scale']>1 && $time>=$f[$i]['bossNext']){
                $f[$i]['bossNext']=$time+7;$f[$i]['armor']+=10;$emit("$name aktiviert Bossbarriere.",'armor',$i);
            }
            if($f[$i]['scale']>1&&!$f[$i]['bossEnraged']&&$f[$i]['hp']<=$f[$i]['max']*0.5){
                $f[$i]['bossEnraged']=true;$f[$i]['power']+=5;$emit("$name gerät in Zorn.",'ability',$i);
            }
            if($f[$i]['cls']==='warrior'&&!$f[$i]['rage']&&$f[$i]['hp']<=$f[$i]['max']*0.35){
                $f[$i]['rage']=true;$f[$i]['power']+=5;$emit("$name entfesselt Berserkerwut.",'ability',$i);
            }
            $ab=$c['abilities'][$f[$i]['cls']];
            if($time+1e-8 >= $f[$i]['abilityNext']){
                $f[$i]['abilityNext']=$time+$ab['cd'];
                foreach(['armor','power','thorns'] as $k) if(isset($ab[$k])) $f[$i][$k]+=$ab[$k];
                foreach(['poison','burn','blind','frost'] as $k) if(isset($ab[$k])) $f[$j][$k]+=$ab[$k];
                if(isset($ab['armor'])) $record($i,$ab['n'],'armor',$ab['armor']);
                if(isset($ab['heal'])) $heal($i,$ab['heal'],$ab['n']);
                $emit($name.' nutzt '.$ab['n'].'.','ability',$i);
            }
            foreach($f[$i]['active'] as $k=>$v){
                if($f[$i]['hp']<=0||$f[$j]['hp']<=0) break;
                $d=$v['d'];$m=$v['mod'];$n=$d['n'];
                if($d['t']==='potion'&&!$v['used']&&(
                    (isset($d['heal'])&&$f[$i]['hp']<=$f[$i]['max']*0.4)||
                    (isset($d['energy'])&&$f[$i]['sta']<3)||
                    (isset($d['block'])&&$f[$i]['hp']<=$f[$i]['max']*0.6)||
                    (!empty($d['cleanse'])&&($f[$i]['poison']||$f[$i]['burn']||$f[$i]['frost']||$f[$i]['blind'])))){
                    $f[$i]['active'][$k]['used']=true;
                    if(isset($d['heal'])) $heal($i,$d['heal']+$m['heal'],$n);
                    if(isset($d['energy'])) $f[$i]['sta']=min($f[$i]['maxSta'],$f[$i]['sta']+$d['energy']);
                    if(isset($d['block'])) {$f[$i]['armor']+=$d['block'];$record($i,$n,'armor',$d['block']);}
                    if(!empty($d['cleanse'])) foreach(['poison','burn','frost','blind'] as $st) $f[$i][$st]=0;
                    $emit("$name nutzt $n.",'potion',$i);continue;
                }
                if(!isset($d['cd'])||$time+1e-8<$v['next']) continue;
                if($d['t']==='weapon'){
                    if($f[$i]['sta']<$d['sta']) {$f[$i]['active'][$k]['next']=$time+0.2;continue;}
                    $f[$i]['sta']-=$d['sta'];
                    if($f[$i]['blind']>0 && $rng()<min(0.7,$f[$i]['blind']*0.15)){
                        $f[$i]['blind']--;$f[$i]['stats']['misses']++;$emit("$name verfehlt mit $n.",'miss',$i);
                    }else{
                        $damage=(int)round(($d['d']+$m['damage']+$f[$i]['power'])*$f[$i]['scale']);
                        $crit=$rng()<(0.08+($d['crit']??0)+$m['crit']);
                        if($crit){$damage=(int)round($damage*1.5);$f[$i]['stats']['crits']++;}
                        $block=min($f[$j]['armor'],$damage);$f[$j]['armor']-=$block;
                        $f[$j]['hp']=max(0,$f[$j]['hp']-($damage-$block));
                        $f[$j]['stats']['blocked']+=$block;$record($i,$n,'damage',$damage-$block);
                        foreach(['poison','burn','frost','blind'] as $st) $f[$j][$st]+=$d[$st]??0;
                        if(isset($d['leech'])) $heal($i,$d['leech'],$n);
                        $thorn=$f[$j]['thorns'];foreach($f[$j]['active'] as $z) $thorn+=$z['d']['thorns']??0;
                        $f[$i]['hp']=max(0,$f[$i]['hp']-$thorn);
                        $emit("$name · $n: $damage Schaden".($crit?' (Kritisch)':'').($block?" · $block geblockt":'').($thorn?" · $thorn reflektiert":'').'.',$crit?'crit':'attack',$i);
                    }
                }elseif($d['t']==='guard'){
                    $f[$i]['armor']+=$d['block'];$record($i,$n,'armor',$d['block']);
                    $f[$j]['frost']+=$d['frost']??0;$emit("$name · $n: +".$d['block'].' Rüstung.','armor',$i);
                }elseif($d['t']==='heal'){
                    $h=$heal($i,$d['heal']+$m['heal'],$n);$emit("$name · $n: +$h Leben.",'heal',$i);
                }
                $f[$i]['active'][$k]['next']=$time+$d['cd']*(1+min(1.5,$f[$i]['frost']*0.12))/(1+$m['speed']);
            }
        }
    }
    // A time limit always terminates the fight. Compare remaining HP percentages.
    $diff=$f[0]['hp']/$f[0]['max']-$f[1]['hp']/$f[1]['max'];
    $won=$diff>0;$emit(abs($diff)<1e-9?'Unentschieden.':($won?'Sieg!':'Niederlage.'),'end');
    return ['events'=>$events,'won'=>$won,'draw'=>abs($diff)<1e-9,'duration'=>$time,
        'amax'=>$f[0]['max'],'bmax'=>$f[1]['max'],'player'=>['cls'=>$s['cls'],'name'=>$c['classes'][$s['cls']]['n']],
        'enemy'=>['name'=>$e['name'],'cls'=>$e['cls'],'hp'=>$e['hp']??$f[1]['max']],
        'stats'=>['a'=>$f[0]['stats'],'b'=>$f[1]['stats']]];
}
function improvePlacement(array &$s,int $id): void {
    $idx=itemIndex($s,$id);$it=$s['items'][$idx];$best=null;$bestScore=-INF;$tries=0;
    for($rot=0;$rot<4;$rot++)for($y=0;$y<$s['bh'];$y++)for($x=0;$x<$s['bw'];$x++){
        if(!fits($s,$it['key'],$rot,$x,$y,$id))continue;
        $candidate=array_merge($it,['x'=>$x,'y'=>$y,'rot'=>$rot]);
        $others=$s['items'];$others[$idx]=$candidate;
        $m=modifiers($candidate,$others,$s['pockets']);
        $score=$m['damage']+$m['heal']+10*$m['speed']+10*$m['crit'];
        if(isset(catalog()['items'][$it['key']]['buff'])){
            foreach($others as $other)if($other['id']!==$id&&$other['x']!==null){
                $b=modifiers($other,$others,$s['pockets']);
                $score+=$b['damage']+$b['heal']+10*$b['speed']+10*$b['crit'];
            }
        }
        // Prefer compact layouts when bonuses are equal.
        $score-=0.001*($y*$s['bw']+$x);
        if($score>$bestScore){$bestScore=$score;$best=$candidate;}
        if(++$tries>=16)break 3;
    }
    if($best!==null)$s['items'][$idx]=$best;
}
function aiCraft(array &$s,int $limit): void {
    for($n=0;$n<$limit;$n++){
        $done=false;
        foreach(catalog()['recipes'] as $index=>$r){
            foreach($s['items'] as $a){
                if($a['key']!==$r['a'][0]||$a['x']===null)continue;
                foreach($s['items'] as $b){
                    if($b['id']===$a['id']||$b['key']!==$r['a'][1]||$b['x']===null||!adjacent($a,$b))continue;
                    action($s,'craft',['index'=>$index,'ids'=>[$a['id'],$b['id']]]);
                    $done=true;break 3;
                }
            }
        }
        if(!$done)break;
    }
}
function aiOpponent(array $s,string $difficulty='normal'): array {
    if($difficulty==='adaptive'){
        $last=array_slice($s['history'],-5);$rate=count($last)?count(array_filter($last))/count($last):0.5;
        $difficulty=$rate>=0.8?'expert':($rate<=0.2?'beginner':'normal');
    }
    if($s['gameMode']==='tournament'&&($s['tour']??0)===1){
        $one=$s;$one['gameMode']='classic';$one['round']=4;
        $two=$one;$two['seed']=$s['seed']^0x761ac;$two['round']=5;
        $a=aiOpponent($one,$difficulty);$b=aiOpponent($two,$difficulty);
        $r=simulate($a,$b,12345);$winner=$r['won']?$a:$b;
        $winner['name']='Turnierfinale · '.$winner['name'];return $winner;
    }
    $c=catalog();$classes=array_keys($c['classes']);$rng=randomStream($s['seed']^($s['round']*19273));
    $cls=$classes[(int)floor($rng()*count($classes))];$e=newRun($cls,'classic');
    $level=['beginner'=>0,'normal'=>1,'veteran'=>2,'expert'=>3,'master'=>4][$difficulty]??1;
    $style=['weapon','heal','guard','support'][$cls==='mage'||$cls==='frostmage'?3:($cls==='guardian'||$cls==='thornknight'?2:($cls==='alchemist'?1:0))];
    // Buy from the same catalog and budget as players; cap work for very long runs.
    $rounds=min(12,max(0,$s['round']-1));
    for($r=0;$r<=$rounds;$r++){
        if($r>0)$e['gold']+=4+intdiv($r+1,3)+($level>0?2:0);
        if($r>1 && $e['gold']>=expandCost($e)+6 && $e['bw']<8)
            action($e,'expand',['kind'=>$style==='heal'?'heal':($style==='weapon'?'weapon':'speed')]);
        rollShop($e);
        for($buy=0;$buy<1+intdiv($level,2);$buy++){
            $best=-1;$score=-INF;
            foreach($e['shop'] as $slot=>$o){
                if(!$o||offerCost($o)>$e['gold']) continue;
                $d=$c['items'][$o['key']];$v=$rng()*max(0.5,5-$level)+($d['t']===$style?$level*2:0)
                    +($d['t']==='weapon'?$level:0)-offerCost($o)*0.15;
                if($v>$score){$score=$v;$best=$slot;}
            }
            if($best<0) break;
            action($e,'buy',['slot'=>$best]);
            if($level>=3)improvePlacement($e,$e['next']-1);
        }
        if($level>=2)aiCraft($e,$level-1);
    }
    $names=['Aschenwache','Nebeljäger','Runenritter','Glutwächter','Schattenhändler'];
    $e['name']=$names[(int)floor($rng()*count($names))];$e['hp']=$c['classes'][$cls]['hp'];
    if($s['gameMode']==='boss' && $s['round']%3===0){
        $e['name']='Boss · '.$e['name'];$e['hp']=(int)round($e['hp']*1.35);$e['bossPower']=1.3;
    }
    return $e;
}
