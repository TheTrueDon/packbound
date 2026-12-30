<?php
declare(strict_types=1);
define('PB_BOOT',true);
require __DIR__.'/private/bootstrap.php';
use function PB\{sessionStart,config,currentUser,publicUser,csrf,checkCsrf,input,respond,query,table,transaction,now};
try{
    if(!is_file(__DIR__.'/private/config.php'))respond(['installed'=>false],503);
    sessionStart();
    if($_SERVER['REQUEST_METHOD']==='GET'){
        $u=currentUser();respond(['installed'=>true,'csrf'=>csrf(),'user'=>$u?publicUser($u):null]);
    }
    if($_SERVER['REQUEST_METHOD']!=='POST')respond(['error'=>'Methode ungültig.'],405);
    $a=input();checkCsrf($_SERVER['HTTP_X_CSRF_TOKEN']??null);
    if(($a['action']??'')==='logout'){
        $_SESSION=[];session_regenerate_id(true);$_SESSION['csrf']=bin2hex(random_bytes(32));
        respond(['ok'=>true,'csrf'=>csrf()]);
    }
    if(($a['action']??'')!=='login')respond(['error'=>'Unbekannte Aktion.'],400);
    $name=substr(trim((string)($a['username']??'')),0,64);$pass=(string)($a['password']??'');
    if(strlen($pass)>72)throw new DomainException('Anmeldung fehlgeschlagen.');
    $secret=config()['secret'];$ip=$_SERVER['REMOTE_ADDR']??'unknown';
    $buckets=[hash_hmac('sha256','ip:'.$ip,$secret),hash_hmac('sha256','user:'.strtolower($name),$secret)];
    $allowed=transaction(static function()use($buckets){
        $t=table('throttle');$n=now();
        query("DELETE FROM $t WHERE until_time<=?",[$n]);
        foreach($buckets as $b){
            $r=query("SELECT attempts FROM $t WHERE bucket=?",[$b])->fetch();
            if($r&&(int)$r['attempts']>=12)return false;
        }
        foreach($buckets as $b)query("INSERT INTO $t (bucket,attempts,until_time) VALUES (?,1,?) ON DUPLICATE KEY UPDATE attempts=attempts+1",[$b,$n+900]);
        return true;
    });
    if(!$allowed)respond(['error'=>'Zu viele Anmeldeversuche. Bitte später erneut versuchen.'],429);
    $u=query('SELECT * FROM '.table('users').' WHERE username=?',[$name])->fetch();
    $hash=$u['password_hash']??password_hash(bin2hex(random_bytes(16)),PASSWORD_DEFAULT);
    if(!password_verify($pass,$hash)||!$u||!$u['enabled'])respond(['error'=>'Anmeldung fehlgeschlagen.'],401);
    transaction(static function()use($buckets,$u){
        foreach($buckets as $b)query('DELETE FROM '.table('throttle').' WHERE bucket=?',[$b]);
        $fresh=query('SELECT enabled,auth_version FROM '.table('users').' WHERE id=?',[$u['id']])->fetch();
        if(!$fresh||!$fresh['enabled']||$fresh['auth_version']!==$u['auth_version'])throw new DomainException('Anmeldung fehlgeschlagen.');
    });
    session_regenerate_id(true);$_SESSION['uid']=(int)$u['id'];$_SESSION['auth_version']=(int)$u['auth_version'];
    $_SESSION['csrf']=bin2hex(random_bytes(32));
    respond(['ok'=>true,'csrf'=>csrf(),'user'=>publicUser($u)]);
}catch(DomainException $e){respond(['error'=>$e->getMessage()],400);}
catch(Throwable $e){respond(['error'=>'Anmeldung derzeit nicht verfügbar. HTTPS und Installation prüfen.'],503);}
