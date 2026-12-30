<?php
namespace PB;
if (!defined('PB_BOOT')) { http_response_code(404); exit; }
require_once __DIR__.'/rules.php';
const RULES_VERSION='3.0.0';
function config(): array {
    $file=__DIR__.'/config.php';
    if(!is_file($file)) throw new \RuntimeException('Noch nicht installiert.');
    return require $file;
}
function connect(array $c): \PDO {
    $dsn='mysql:host='.$c['host'].';port='.$c['port'].';dbname='.$c['database'].';charset=utf8mb4';
    return new \PDO($dsn,$c['user'],$c['password'],[
        \PDO::ATTR_ERRMODE=>\PDO::ERRMODE_EXCEPTION,\PDO::ATTR_DEFAULT_FETCH_MODE=>\PDO::FETCH_ASSOC,
        \PDO::ATTR_EMULATE_PREPARES=>false,\PDO::ATTR_TIMEOUT=>5]);
}
function db(): \PDO {static $db;return $db??=connect(config());}
function table(string $name): string {
    $allowed=['users','runs','snapshots','battles','requests','mutex','throttle'];
    $prefix=config()['prefix'];
    if(!in_array($name,$allowed,true)||!preg_match('/^[A-Za-z][A-Za-z0-9_]{0,20}$/D',$prefix)) throw new \RuntimeException('Tabellenkonfiguration ungültig.');
    return chr(96).$prefix.$name.chr(96);
}
function query(string $sql,array $args=[]): \PDOStatement {$q=db()->prepare($sql);$q->execute($args);return $q;}
function https(): bool {return (!empty($_SERVER['HTTPS'])&&$_SERVER['HTTPS']!=='off')||($_SERVER['SERVER_PORT']??'')==='443';}
function localHost(): bool {return in_array($_SERVER['REMOTE_ADDR']??'',['127.0.0.1','::1'],true)&&in_array($_SERVER['SERVER_NAME']??'',['localhost','127.0.0.1','::1'],true);}
function sessionStart(): void {
    if(session_status()===PHP_SESSION_ACTIVE)return;
    if(!https()&&!localHost()) throw new \RuntimeException('HTTPS ist für die Anmeldung erforderlich.');
    ini_set('session.use_strict_mode','1');ini_set('session.use_only_cookies','1');
    session_name('PB3'.substr(hash('sha256',__DIR__),0,12));
    $base=rtrim(str_replace(chr(92),'/',dirname($_SERVER['SCRIPT_NAME']??'/')),'/').'/';
    session_set_cookie_params(['lifetime'=>0,'path'=>$base,'secure'=>https(),'httponly'=>true,'samesite'=>'Strict']);
    session_start();$_SESSION['csrf']??=bin2hex(random_bytes(32));
}
function csrf(): string {return $_SESSION['csrf'];}
function checkCsrf(?string $token): void {
    if(!$token||!hash_equals(csrf(),$token)) throw new \DomainException('Sitzung abgelaufen. Bitte neu laden.');
}
function currentUser(): ?array {
    if(empty($_SESSION['uid']))return null;
    $u=query('SELECT * FROM '.table('users').' WHERE id=?',[(int)$_SESSION['uid']])->fetch();
    if(!$u||!$u['enabled']||(int)$u['auth_version']!==(int)($_SESSION['auth_version']??0)){
        unset($_SESSION['uid'],$_SESSION['auth_version']);return null;
    }
    return $u;
}
function publicUser(array $u): array {
    return ['id'=>(int)$u['id'],'username'=>$u['username'],'role'=>$u['role'],'xp'=>(int)$u['xp'],
        'rating'=>(int)$u['rating'],'rankedGames'=>(int)$u['ranked_games'],
        'campaignMarks'=>(int)$u['campaign_marks'],'arenaTokens'=>(int)$u['arena_tokens'],
        'cosmetics'=>json_decode($u['cosmetics']?:'[]',true)?:[]];
}
function username(string $u): string {
    $u=trim($u);
    if(!preg_match('/^[A-Za-z0-9_]{3,32}$/D',$u)) throw new \DomainException('Benutzername: 3–32 Buchstaben, Ziffern oder Unterstriche.');
    return $u;
}
function password(string $p): string {
    if(strlen($p)<12||strlen($p)>72||str_contains($p,"\0")) throw new \DomainException('Passwort muss 12–72 Bytes lang sein.');
    return password_hash($p,PASSWORD_DEFAULT);
}
function input(): array {
    if((int)($_SERVER['CONTENT_LENGTH']??0)>65536)throw new \DomainException('Anfrage zu groß.');
    $raw=file_get_contents('php://input',false,null,0,65537);
    if(strlen($raw)>65536)throw new \DomainException('Anfrage zu groß.');
    $v=json_decode($raw,true);
    if(!is_array($v))throw new \DomainException('Ungültige JSON-Anfrage.');
    return $v;
}
function respond(array $v,int $code=200): never {
    http_response_code($code);header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');header('X-Content-Type-Options: nosniff');
    echo json_encode($v,JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR);exit;
}
function lock(): void {query('SELECT id FROM '.table('mutex').' WHERE id=1 FOR UPDATE')->fetch();}
function transaction(callable $fn): mixed {
    $d=db();$d->beginTransaction();
    try {lock();$r=$fn();$d->commit();return $r;}
    catch(\Throwable $e){if($d->inTransaction())$d->rollBack();throw $e;}
}
function now(): int {return (int)query('SELECT UNIX_TIMESTAMP()')->fetchColumn();}
function getRun(int $uid): ?array {
    $r=query('SELECT state,revision FROM '.table('runs').' WHERE user_id=?',[$uid])->fetch();
    return $r?['state'=>json_decode($r['state'],true,512,JSON_THROW_ON_ERROR),'revision'=>(int)$r['revision']]:null;
}
function putRun(int $uid,array $s): void {
    query('INSERT INTO '.table('runs').' (user_id,state,revision) VALUES (?,?,1) ON DUPLICATE KEY UPDATE state=VALUES(state),revision=revision+1',
        [$uid,json_encode($s,JSON_THROW_ON_ERROR)]);
}
