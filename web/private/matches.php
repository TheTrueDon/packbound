<?php
namespace PB;
if (!defined('PB_BOOT')) { http_response_code(404); exit; }
function cleanRequests(): void {
    $t=table('requests');$now=now();
    query("UPDATE $t SET status='expired' WHERE status='waiting' AND (expires_at<=? OR (kind='random' AND last_seen<?))",[$now,$now-15]);
}
function activeRequest(int $uid): ?array {
    return query("SELECT * FROM ".table('requests')." WHERE owner_id=? AND status='waiting' ORDER BY id LIMIT 1",[$uid])->fetch()?:null;
}
function ensureFree(int $uid): void {
    if(activeRequest($uid))throw new \DomainException('Bitte zuerst die laufende Suche beenden.');
}
function requireRun(int $uid): array {
    $r=getRun($uid);
    if(!$r||$r['state']['phase']!=='prep') throw new \DomainException('Bitte einen aktiven Online-Durchlauf starten.');
    if(!empty($r['state']['pendingLoot'])) throw new \DomainException('Bitte zuerst die Beute auswählen.');
    return $r['state'];
}
function snapshot(int $uid,array $s): void {
    // Runs containing copied PvP loot must not enter the ranked pool.
    if(!empty($s['lootTainted']))return;
    $u=query('SELECT rating FROM '.table('users').' WHERE id=?',[$uid])->fetch();
    $payload=['cls'=>$s['cls'],'items'=>array_values(array_filter($s['items'],static fn($i)=>$i['x']!==null)),
        'pockets'=>$s['pockets'],'bw'=>$s['bw'],'bh'=>$s['bh']];
    $json=json_encode($payload,JSON_THROW_ON_ERROR);
    $hash=hash('sha256',RULES_VERSION.'|'.$s['round'].'|'.$s['wins'].'|'.$s['losses'].'|'.$json);
    query('INSERT IGNORE INTO '.table('snapshots').' (user_id,fingerprint,rules_version,round_no,wins,losses,rating,payload) VALUES (?,?,?,?,?,?,?,?)',
        [$uid,$hash,RULES_VERSION,$s['round'],$s['wins'],$s['losses'],$u['rating'],$json]);
}
function playerEnemy(array $s,string $name): array {
    return ['name'=>$name,'cls'=>$s['cls'],'hp'=>catalog()['classes'][$s['cls']]['hp'],
        'items'=>$s['items'],'pockets'=>$s['pockets']];
}
function reverseResult(array $r,array $enemy): array {
    foreach($r['events'] as &$e){
        [$e['a'],$e['b']]=[$e['b'],$e['a']];
        if($e['side']!==null)$e['side']=$e['side']==='a'?'b':'a';
        if($e['fx']==='end')$e['msg']=$r['draw']?'Unentschieden.':($r['won']?'Niederlage.':'Sieg!');
    }unset($e);
    [$r['amax'],$r['bmax']]=[$r['bmax'],$r['amax']];
    [$r['stats']['a'],$r['stats']['b']]=[$r['stats']['b'],$r['stats']['a']];
    $r['player']=['cls'=>$r['enemy']['cls'],'name'=>catalog()['classes'][$r['enemy']['cls']]['n']];
    $r['won']=!$r['won']&&!$r['draw'];$r['enemy']=['name'=>$enemy['name'],'cls'=>$enemy['cls'],'hp'=>$enemy['hp']];return $r;
}
function rollLoot(bool $won,string $kind,array $enemy,bool $boss=false): ?array {
    if(!$won||$kind==='ranked')return null;
    $chance=$kind==='ai'?($boss?100:20):30;
    if(random_int(1,100)>$chance)return null;
    $catalog=catalog()['items'];$pool=[];
    foreach($enemy['items'] as $i)if($i['x']!==null&&isset($catalog[$i['key']])&&$catalog[$i['key']]['t']!=='material'){
        $pool[]=['key'=>$i['key'],'quality'=>in_array($i['quality']??'normal',['normal','fine','master'],true)?($i['quality']??'normal'):'normal'];
    }
    if(!$pool)return null;
    shuffle($pool);
    return ['items'=>array_slice($pool,0,$boss?3:1),'choice'=>$boss,'source'=>$kind];
}
function award(int $uid,array &$s,bool $won,string $kind,?int $ratingDelta=null,?array $loot=null): void {
    if($loot!==null)$s['pendingLoot']=$loot;
    finishRun($s,$won);putRun($uid,$s);
    $xp=$won?30:15;$marks=$kind==='ai'?($won?3:1):0;$tokens=$kind!=='ai'?($won?3:1):0;
    $sql='UPDATE '.table('users').' SET xp=xp+?,campaign_marks=campaign_marks+?,arena_tokens=arena_tokens+?';
    $args=[$xp,$marks,$tokens];
    if($ratingDelta!==null){$sql.=',rating=GREATEST(0,rating+?),ranked_games=ranked_games+1';$args[]=$ratingDelta;}
    $args[]=$uid;query($sql.' WHERE id=?',$args);
}
// Called inside the global transaction. The result and both rewards commit together.
function createBattle(int $a,?int $b,string $kind,array $sa,array $enemy,?int $ratingOpponent=null): int {
    $result=simulate($sa,$enemy,random_int(1,0xffffffff));
    $reverse=null;
    if($b!==null){
        $name=query('SELECT username FROM '.table('users').' WHERE id=?',[$a])->fetchColumn();
        $reverse=reverseResult($result,playerEnemy($sa,(string)$name));
    }
    query('INSERT INTO '.table('battles').' (user_a,user_b,kind,result_a,result_b,outcome_a) VALUES (?,?,?,?,?,?)',
        [$a,$b,$kind,json_encode($result,JSON_THROW_ON_ERROR),$reverse?json_encode($reverse,JSON_THROW_ON_ERROR):null,
         $result['draw']?2:($result['won']?1:0)]);
    $id=(int)db()->lastInsertId();$delta=null;
    if($kind==='ranked' && $ratingOpponent!==null){
        $rating=(int)query('SELECT rating FROM '.table('users').' WHERE id=?',[$a])->fetchColumn();
        $expected=1/(1+pow(10,($ratingOpponent-$rating)/400));
        $score=$result['draw']?0.5:($result['won']?1:0);
        $delta=(int)round(24*($score-$expected));
    }
    $boss=$kind==='ai'&&($enemy['bossPower']??1)>1;
    award($a,$sa,$result['won'],$kind,$delta,rollLoot($result['won'],$kind,$enemy,$boss));
    if($b!==null){
        $sb=requireRun($b);award($b,$sb,$reverse['won'],$kind,null,rollLoot($reverse['won'],$kind,$sa));
    }
    return $id;
}
function battleView(int $uid,int $id): array {
    $b=query('SELECT * FROM '.table('battles').' WHERE id=? AND (user_a=? OR user_b=?)',[$id,$uid,$uid])->fetch();
    if(!$b)throw new \DomainException('Battle nicht gefunden.');
    $json=(int)$b['user_a']===$uid?$b['result_a']:$b['result_b'];
    return ['id'=>$id,'kind'=>$b['kind'],'result'=>json_decode($json,true,512,JSON_THROW_ON_ERROR),
        'run'=>getRun($uid)];
}
function arenaBattle(int $uid,string $kind): array {
    $s=requireRun($uid);$u=query('SELECT rating FROM '.table('users').' WHERE id=?',[$uid])->fetch();
    $rating=(int)$u['rating'];$t=table('snapshots');$users=table('users');
    $rows=query("SELECT s.* FROM $t s JOIN $users u ON u.id=s.user_id WHERE s.user_id<>? AND u.enabled=1 AND s.rules_version=? AND s.round_no BETWEEN ? AND ? ORDER BY s.id DESC LIMIT 300",
        [$uid,RULES_VERSION,max(1,$s['round']-1),$s['round']+1])->fetchAll();
    $best=[];$tier=PHP_INT_MAX;
    foreach($rows as $r){
        $rd=abs((int)$r['round_no']-$s['round']);$wd=abs((int)$r['wins']-$s['wins']);
        $md=abs((int)$r['rating']-$rating);
        if($rd===0&&$wd===0&&$md<=100)$t=0;
        elseif($rd===0&&$wd<=1&&$md<=200)$t=1;
        elseif($rd<=1&&$wd<=1&&$md<=300)$t=2;
        else continue;
        if($t<$tier){$tier=$t;$best=[];}if($t===$tier)$best[]=$r;
    }
    if(!$best)throw new \DomainException('Kein ausreichend ähnlicher Build vorhanden. Kampagne oder Live-Suche wählen.');
    $row=$best[random_int(0,count($best)-1)];$e=json_decode($row['payload'],true,512,JSON_THROW_ON_ERROR);
    $e=playerEnemy($e,'Arena-Build');snapshot($uid,$s);
    $id=createBattle($uid,null,$kind,$s,$e,$kind==='ranked'?(int)$row['rating']:null);
    return battleView($uid,$id);
}
function joinRequest(int $uid,string $kind,?string $target): array {
    ensureFree($uid);$s=requireRun($uid);$now=now();$targetId=null;
    if($kind==='challenge'){
        $name=username($target??'');
        $u=query('SELECT id FROM '.table('users').' WHERE username=? AND enabled=1',[$name])->fetch();
        if(!$u||(int)$u['id']===$uid)throw new \DomainException('Spieler nicht verfügbar.');
        $targetId=(int)$u['id'];
    }elseif($kind!=='random') throw new \DomainException('Ungültige Suche.');
    if($kind==='random'){
        $rows=query("SELECT * FROM ".table('requests')." WHERE kind='random' AND status='waiting' AND owner_id<>? AND expires_at>? AND last_seen>=? ORDER BY id LIMIT 100",
            [$uid,$now,$now-15])->fetchAll();
        $rating=(int)query('SELECT rating FROM '.table('users').' WHERE id=?',[$uid])->fetchColumn();
        foreach($rows as $r){
            $other=(int)$r['owner_id'];$os=getRun($other);
            $ou=query('SELECT username,rating,enabled FROM '.table('users').' WHERE id=?',[$other])->fetch();
            if(!$os||!$ou||!$ou['enabled'])continue;
            $o=$os['state'];
            if($o['phase']!=='prep'||abs($o['round']-$s['round'])>1||abs($o['wins']-$s['wins'])>1||
                abs((int)$ou['rating']-$rating)>300)continue;
            $id=createBattle($uid,$other,'live',$s,playerEnemy($o,$ou['username']));
            query("UPDATE ".table('requests')." SET status='matched',battle_id=? WHERE id=?",[$id,$r['id']]);
            snapshot($uid,$s);return ['status'=>'matched','battle'=>battleView($uid,$id)];
        }
    }
    query('INSERT INTO '.table('requests').' (owner_id,target_id,kind,expires_at,last_seen) VALUES (?,?,?,?,?)',
        [$uid,$targetId,$kind,$now+($kind==='random'?60:120),$now]);
    return ['status'=>'waiting','requestId'=>(int)db()->lastInsertId(),'expiresIn'=>$kind==='random'?60:120];
}
function requestStatus(int $uid,int $id,bool $cancel=false): array {
    $r=query('SELECT * FROM '.table('requests').' WHERE id=? AND owner_id=?',[$id,$uid])->fetch();
    if(!$r)throw new \DomainException('Suche nicht gefunden.');
    if($r['status']==='matched')return ['status'=>'matched','battle'=>battleView($uid,(int)$r['battle_id'])];
    if($r['status']!=='waiting')return ['status'=>$r['status']];
    if($cancel){query("UPDATE ".table('requests')." SET status='cancelled' WHERE id=?",[$id]);return ['status'=>'cancelled'];}
    query('UPDATE '.table('requests').' SET last_seen=? WHERE id=?',[now(),$id]);
    return ['status'=>'waiting','requestId'=>$id,'expiresIn'=>max(0,(int)$r['expires_at']-now())];
}
function inbox(int $uid): array {
    return query("SELECT r.id,u.username,r.expires_at FROM ".table('requests')." r JOIN ".table('users').
        " u ON u.id=r.owner_id WHERE r.target_id=? AND r.kind='challenge' AND r.status='waiting' AND u.enabled=1 ORDER BY r.id",[$uid])->fetchAll();
}
function respondChallenge(int $uid,int $id,bool $accept): array {
    $r=query("SELECT * FROM ".table('requests')." WHERE id=? AND target_id=? AND kind='challenge' AND status='waiting'",[$id,$uid])->fetch();
    if(!$r)throw new \DomainException('Einladung abgelaufen.');
    if(!$accept){query("UPDATE ".table('requests')." SET status='declined' WHERE id=?",[$id]);return ['status'=>'declined'];}
    ensureFree($uid);$s=requireRun($uid);$owner=(int)$r['owner_id'];$o=requireRun($owner);
    $name=query('SELECT username FROM '.table('users').' WHERE id=? AND enabled=1',[$owner])->fetchColumn();
    if(!$name)throw new \DomainException('Einladender nicht verfügbar.');
    $battle=createBattle($uid,$owner,'challenge',$s,playerEnemy($o,$name));
    query("UPDATE ".table('requests')." SET status='matched',battle_id=? WHERE id=?",[$battle,$id]);
    return ['status'=>'matched','battle'=>battleView($uid,$battle)];
}
