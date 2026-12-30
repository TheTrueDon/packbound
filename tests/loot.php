<?php
declare(strict_types=1);
define('PB_BOOT',true);
require __DIR__.'/../web/private/rules.php';
require __DIR__.'/../web/private/matches.php';
use function PB\{rollLoot,newRun,action};
$enemy=['items'=>[
 ['key'=>'blade','x'=>0,'y'=>0,'quality'=>'fine'],
 ['key'=>'shield','x'=>1,'y'=>0,'quality'=>'master'],
 ['key'=>'wood','x'=>2,'y'=>0,'quality'=>'normal'],
 ['key'=>'apple','x'=>null,'y'=>null,'quality'=>'normal']
]];
if(rollLoot(false,'ai',$enemy,true)!==null||rollLoot(true,'ranked',$enemy)!==null)throw new Exception('Unzulässiger Drop');
$loot=rollLoot(true,'ai',$enemy,true);
if(count($loot['items'])!==2)throw new Exception('Beutepool');
$s=newRun('guardian','classic');$n=count($s['items']);$s['phase']='won';
$loot['source']='live';$s['pendingLoot']=$loot;
action($s,'loot',['choice'=>0]);
if(count($s['items'])!==$n+1||empty($s['lootTainted'])||isset($s['pendingLoot']))throw new Exception('Beuteübernahme');
echo "Beutetests erfolgreich\n";
