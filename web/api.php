<?php
declare(strict_types=1);
define('PB_BOOT',true);
require __DIR__.'/private/bootstrap.php';
require __DIR__.'/private/matches.php';
use function PB\{sessionStart,checkCsrf,input,respond,currentUser,publicUser,transaction,query,table,getRun,putRun,
    newRun,action,cleanRequests,ensureFree,requireRun,aiOpponent,createBattle,battleView,arenaBattle,snapshot,
    joinRequest,requestStatus,inbox,respondChallenge,now,username,password};
try{
    if($_SERVER['REQUEST_METHOD']!=='POST')respond(['error'=>'Methode ungültig.'],405);
    sessionStart();checkCsrf($_SERVER['HTTP_X_CSRF_TOKEN']??null);$a=input();$u=currentUser();
    if(!$u)respond(['error'=>'Bitte anmelden.'],401);
    $uid=(int)$u['id'];$version=(int)$u['auth_version'];session_write_close();
    $op=(string)($a['action']??'');
    $out=transaction(static function()use($uid,$version,$op,$a){
        $users=table('users');
        $fresh=query("SELECT * FROM $users WHERE id=?",[$uid])->fetch();
        if(!$fresh||!$fresh['enabled']||(int)$fresh['auth_version']!==$version)throw new DomainException('Sitzung abgelaufen.');
        cleanRequests();
        if($op==='status')return ['user'=>publicUser($fresh),'run'=>getRun($uid),'active'=>PB\activeRequest($uid),'inbox'=>inbox($uid)];
        if($op==='new'){
            ensureFree($uid);$existing=getRun($uid);
            if($existing && ($a['replace']??false)!==true)throw new DomainException('Vorhandener Durchlauf muss ausdrücklich ersetzt werden.');
            $s=newRun((string)($a['cls']??''),(string)($a['mode']??'classic'));putRun($uid,$s);
            return ['run'=>getRun($uid)];
        }
        if($op==='action'){
            ensureFree($uid);$r=getRun($uid);
            $s=($a['op']??'')==='loot'&&$r?$r['state']:requireRun($uid);
            if((int)($a['revision']??0)!==$r['revision'])throw new DomainException('Spielstand wurde geändert. Bitte neu laden.');
            $data=$a['data']??[];if(!is_array($data))throw new DomainException('Ungültige Aktion.');
            action($s,(string)($a['op']??''),$data);putRun($uid,$s);return ['run'=>getRun($uid)];
        }
        if(in_array($op,['ai','arena','ranked','publish'],true)){
            ensureFree($uid);$s=requireRun($uid);
            if((int)($a['revision']??0)!==getRun($uid)['revision'])throw new DomainException('Spielstand wurde geändert. Bitte neu laden.');
            if($op==='publish'){
                if(!empty($s['lootTainted']))throw new DomainException('Durchläufe mit PvP-Beute können nicht für die Rangliste veröffentlicht werden.');
                snapshot($uid,$s);return ['ok'=>true];
            }
            if($op==='ranked'&&!empty($s['lootTainted']))throw new DomainException('Dieser Durchlauf enthält PvP-Beute. Für die Rangliste einen neuen Durchlauf starten.');
            if($op==='ai'){
                $diff=(string)($a['difficulty']??'normal');
                if(!in_array($diff,['beginner','normal','veteran','expert','master','adaptive'],true))throw new DomainException('Schwierigkeit ungültig.');
                $e=aiOpponent($s,$diff);$id=createBattle($uid,null,'ai',$s,$e);return ['battle'=>battleView($uid,$id)];
            }
            return ['battle'=>arenaBattle($uid,$op)];
        }
        if($op==='join'){
            if((int)($a['revision']??0)!==(getRun($uid)['revision']??0))throw new DomainException('Spielstand wurde geändert.');
            return PB\joinRequest($uid,(string)($a['kind']??'random'),isset($a['target'])?(string)$a['target']:null);
        }
        if($op==='request-status')return requestStatus($uid,(int)($a['id']??0),($a['cancel']??false)===true);
        if($op==='challenge-response')return respondChallenge($uid,(int)($a['id']??0),($a['accept']??false)===true);
        if($op==='battle')return ['battle'=>battleView($uid,(int)($a['id']??0))];
        if($op==='leaderboard')return ['players'=>query("SELECT username,rating,ranked_games FROM $users WHERE enabled=1 AND ranked_games>0 ORDER BY rating DESC,ranked_games DESC LIMIT 50")->fetchAll()];
        if($op==='history'){
            $b=table('battles');
            return ['history'=>query("SELECT id,kind,outcome_a,user_a,created_at FROM $b WHERE user_a=? OR user_b=? ORDER BY id DESC LIMIT 50",[$uid,$uid])->fetchAll()];
        }
        if($op==='cosmetic'){
            $catalog=['forest'=>['marks',20],'ember'=>['tokens',20],'violet'=>['tokens',35]];
            $key=(string)($a['key']??'');if(!isset($catalog[$key]))throw new DomainException('Design unbekannt.');
            $cos=json_decode($fresh['cosmetics']?:'{}',true)?:[];$cos['unlocked']??=[];
            if(!in_array($key,$cos['unlocked'],true)){
                [$cur,$cost]=$catalog[$key];$col=$cur==='marks'?'campaign_marks':'arena_tokens';
                if((int)$fresh[$col]<$cost)throw new DomainException('Zu wenig Marken oder Arenatokens.');
                query("UPDATE $users SET $col=$col-? WHERE id=?",[$cost,$uid]);$cos['unlocked'][]=$key;
            }
            $cos['selected']=$key;query("UPDATE $users SET cosmetics=? WHERE id=?",[json_encode($cos),$uid]);return ['ok'=>true];
        }
        if($op==='admin-users'||str_starts_with($op,'admin-')){
            if($fresh['role']!=='admin')throw new DomainException('Keine Berechtigung.');
            if($op==='admin-users')return ['users'=>query("SELECT id,username,role,enabled,xp,rating FROM $users ORDER BY id")->fetchAll()];
            if($op==='admin-create'){
                $name=username((string)($a['username']??''));$hash=password((string)($a['password']??''));
                if(query("SELECT id FROM $users WHERE username=?",[$name])->fetch())throw new DomainException('Benutzername bereits vergeben.');
                query("INSERT INTO $users (username,password_hash,role) VALUES (?,?,'player')",[$name,$hash]);return ['ok'=>true];
            }
            if($op==='admin-clean'){
                query("DELETE FROM ".table('requests')." WHERE status<>'waiting' AND created_at<DATE_SUB(CURRENT_TIMESTAMP, INTERVAL 7 DAY)");
                query("DELETE FROM ".table('battles')." WHERE created_at<DATE_SUB(CURRENT_TIMESTAMP, INTERVAL 30 DAY)");
                query("DELETE FROM ".table('snapshots')." WHERE created_at<DATE_SUB(CURRENT_TIMESTAMP, INTERVAL 90 DAY)");
                return ['ok'=>true];
            }
            $id=(int)($a['id']??0);$target=query("SELECT * FROM $users WHERE id=?",[$id])->fetch();
            if(!$target||$id===$uid||$target['role']==='admin')throw new DomainException('Dieser Account kann hier nicht geändert werden.');
            if($op==='admin-password'){query("UPDATE $users SET password_hash=?,auth_version=auth_version+1 WHERE id=?",[password((string)($a['password']??'')),$id]);return ['ok'=>true];}
            if($op==='admin-toggle'){
                query("UPDATE $users SET enabled=1-enabled,auth_version=auth_version+1 WHERE id=?",[$id]);
                query("UPDATE ".table('requests')." SET status='cancelled' WHERE status='waiting' AND (owner_id=? OR target_id=?)",[$id,$id]);return ['ok'=>true];
            }
            if($op==='admin-reset'){
                query("UPDATE ".table('requests')." SET status='cancelled' WHERE status='waiting' AND (owner_id=? OR target_id=?)",[$id,$id]);
                query('DELETE FROM '.table('runs').' WHERE user_id=?',[$id]);
                query('DELETE FROM '.table('snapshots').' WHERE user_id=?',[$id]);
                query("UPDATE $users SET xp=0,rating=1000,ranked_games=0,campaign_marks=0,arena_tokens=0,cosmetics=NULL WHERE id=?",[$id]);
                return ['ok'=>true];
            }
            if($op==='admin-delete'){
                query("DELETE FROM $users WHERE id=?",[$id]);return ['ok'=>true];
            }
        }
        throw new DomainException('Unbekannte Aktion.');
    });
    respond($out);
}catch(DomainException $e){respond(['error'=>$e->getMessage()],400);}
catch(Throwable $e){respond(['error'=>'Serverfehler. Bitte später erneut versuchen.'],500);}
