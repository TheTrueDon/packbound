<?php
define('PB_BOOT',true);
require __DIR__.'/../web/private/rules.php';
use function PB\{catalog,newRun,action,fits,simulate,aiOpponent,finishRun,modifiers,stars};
$count=0;
foreach(array_keys(catalog()['classes']) as $cls)foreach(array_keys(catalog()['modes']) as $mode){
    $s=newRun($cls,$mode);
    for($round=0;$round<4&&$s['phase']==='prep';$round++){
        for($slot=0;$slot<6;$slot++){
            try{action($s,'buy',['slot'=>$slot]);}catch(DomainException $e){}
        }
        foreach($s['items'] as $i)if($i['x']!==null&&!fits($s,$i['key'],$i['rot'],$i['x'],$i['y'],$i['id']))throw new Exception('collision');
        $e=aiOpponent($s,'normal');$r=simulate($s,$e,1234+$round);
        if(!count($r['events'])||$r['duration']>90)throw new Exception('combat');
        json_encode($r,JSON_THROW_ON_ERROR);
        finishRun($s,$r['won']);$count++;
    }
}
echo "PHP-Regeltests: $count Kämpfe erfolgreich\n";
