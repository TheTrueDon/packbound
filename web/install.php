<?php
declare(strict_types=1);
define('PB_BOOT',true);
require __DIR__.'/private/bootstrap.php';
use function PB\{sessionStart,csrf,checkCsrf,connect,password,username};
header('Cache-Control: no-store');header('X-Content-Type-Options: nosniff');header('X-Frame-Options: DENY');
header("Content-Security-Policy: default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; form-action 'self'");
if(is_file(__DIR__.'/private/config.php')) {http_response_code(410);exit('Installation deaktiviert. Packbound ist bereits eingerichtet.');}
if(!is_file(__DIR__.'/private/setup-key.php')) {http_response_code(403);exit('Installationsschlüssel fehlt.');}
define('PB_INSTALL',true);
try{sessionStart();}catch(Throwable $e){http_response_code(403);exit('Bitte HTTPS für die Installation verwenden.');}
$error='';$done=false;
if($_SERVER['REQUEST_METHOD']==='POST'){
    $guard=null;$tmp=null;
    try{
        checkCsrf($_POST['csrf']??null);
        $key=require __DIR__.'/private/setup-key.php';
        if(!hash_equals($key,(string)($_POST['setup_key']??'')))throw new DomainException('Installationsschlüssel ungültig.');
        $host=trim((string)($_POST['host']??''));$port=(int)($_POST['port']??3306);
        $database=trim((string)($_POST['database']??''));$user=trim((string)($_POST['dbuser']??''));
        $prefix=trim((string)($_POST['prefix']??''));$pw=(string)($_POST['dbpass']??'');
        if(!preg_match('/^[A-Za-z0-9._-]+$/D',$host)||$port<1||$port>65535||
           !preg_match('/^[A-Za-z0-9_]+$/D',$database)||$user===''||str_contains($user,"\0")||
           !preg_match('/^[A-Za-z][A-Za-z0-9_]{0,20}$/D',$prefix))
            throw new DomainException('Datenbankfelder oder Präfix ungültig.');
        $admin=username((string)($_POST['admin']??''));$pass=(string)($_POST['adminpass']??'');
        if($pass!==($_POST['confirm']??''))throw new DomainException('Passwörter stimmen nicht überein.');
        $hash=password($pass);
        $dir=__DIR__.'/private';
        $guard=fopen($dir.'/install-guard.php','c+');
        if(!$guard||!flock($guard,LOCK_EX|LOCK_NB))throw new DomainException('Installation läuft bereits.');
        if(is_file($dir.'/config.php'))throw new DomainException('Installation bereits abgeschlossen.');
        if(!is_writable($dir))throw new DomainException('Der private Ordner muss für PHP beschreibbar sein.');
        $cfg=['host'=>$host,'port'=>$port,'database'=>$database,'user'=>$user,'password'=>$pw,
              'prefix'=>$prefix,'secret'=>bin2hex(random_bytes(32))];
        $db=connect($cfg);
        $names=array_map(static fn($n)=>$prefix.$n,['users','runs','snapshots','battles','requests','mutex','throttle']);
        $q=$db->prepare('SELECT TABLE_NAME FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME IN ('.implode(',',array_fill(0,count($names),'?')).')');
        $q->execute($names);
        if($q->fetch())throw new DomainException('Mindestens eine Tabelle mit diesem Präfix existiert bereits. Bitte anderen Präfix wählen oder eine Teilinstallation prüfen.');
        $tmp=$dir.'/config-'.bin2hex(random_bytes(12)).'.php';
        $content="<?php\nif (!defined('PB_BOOT')) { http_response_code(404); exit; }\nreturn ".var_export($cfg,true).";\n";
        if(file_put_contents($tmp,$content,LOCK_EX)===false)throw new RuntimeException('Konfiguration konnte nicht geschrieben werden.');
        chmod($tmp,0600);
        $sql=str_replace('__P__',$prefix,file_get_contents($dir.'/schema.sql'));
        foreach(explode(';',$sql) as $statement)if(trim($statement)!=='')$db->exec($statement);
        $q=$db->prepare('INSERT INTO '.$prefix.'users (username,password_hash,role) VALUES (?,?,?)');
        $q->execute([$admin,$hash,'admin']);
        if(!rename($tmp,$dir.'/config.php'))throw new RuntimeException('Konfiguration konnte nicht aktiviert werden.');
        $tmp=null;@unlink($dir.'/setup-key.php');$done=true;
        $_SESSION=[];session_regenerate_id(true);
    }catch(DomainException $e){$error=$e->getMessage();}
    catch(Throwable $e){$error='Installation fehlgeschlagen. Datenbankzugang, Rechte und Schreibzugriff prüfen. Bei Teilinstallation siehe Anleitung.';}
    finally{if($tmp&&is_file($tmp))@unlink($tmp);if(is_resource($guard)){flock($guard,LOCK_UN);fclose($guard);}}
}
function h($v){return htmlspecialchars((string)$v,ENT_QUOTES|ENT_SUBSTITUTE,'UTF-8');}
?>
<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Packbound Installation</title><link rel="stylesheet" href="assets/style.css"></head>
<body><main style="max-width:680px"><section class="panel"><div class="eyebrow">Packbound v0.5.1</div><h2>Installation</h2>
<?php if($done): ?><p>Installation abgeschlossen. Der Installer ist gesperrt.</p><a href="index.html">Zum Spiel</a>
<?php else: ?>
<?php if($error): ?><p role="alert" style="color:#ff9797"><?=h($error)?></p><?php endif; ?>
<p class="sub">Verwende die bei STRATO angelegte Datenbank. Das Skript erstellt darin die Packbound-Tabellen.</p>
<form method="post" class="form">
<input type="hidden" name="csrf" value="<?=h(csrf())?>">
<label>Installationsschlüssel<input name="setup_key" type="password" required autocomplete="off"></label>
<label>Datenbank-Host<input name="host" required value="<?=h($_POST['host']??'localhost')?>"></label>
<label>Port<input name="port" type="number" value="3306" required></label>
<label>Datenbankname<input name="database" required value="<?=h($_POST['database']??'')?>"></label>
<label>Datenbankbenutzer<input name="dbuser" required value="<?=h($_POST['dbuser']??'')?>"></label>
<label>Datenbankpasswort<input name="dbpass" type="password" autocomplete="new-password"></label>
<label>Tabellenpräfix<input name="prefix" required value="<?=h($_POST['prefix']??'pb3_')?>" pattern="[A-Za-z][A-Za-z0-9_]{0,20}"></label>
<label>Administratorname<input name="admin" required value="<?=h($_POST['admin']??'')?>"></label>
<label>Administratorkennwort<input name="adminpass" type="password" required autocomplete="new-password"></label>
<label>Kennwort wiederholen<input name="confirm" type="password" required autocomplete="new-password"></label>
<button class="primary">Datenbanktabellen anlegen</button></form>
<?php endif; ?></section></main></body></html>
