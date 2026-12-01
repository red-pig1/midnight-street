import { HOUSE, PLAYER, SEATS, money, rentAt, rule, tileAt, wardrobeFor } from './catalog.js';
import { actorName, addItem, garment, pawnPrice, pay, record, repair, repairable, takeGarment } from './economy.js';
import { itemEnabled, itemFor } from './settings.js';

const tacticalPhases = ['ready','purchase','rent','owned','upgrade','shop','stage','park','police','hospital','fate','rent-result','end-turn'];
const bonusPhases = ['owned','park','rent-result','end-turn','fate'];
const takeLimit = { clip:35, snare:45 };

export function hasItem(s,id,item) {
  return itemEnabled(s,item)&&s.players[id].items[item]>0;
}

export function heldEffect(s,id,effect) {
  if(hasItem(s,id,effect))return effect;
  return Object.keys(s.players[id].items).find(item=>hasItem(s,id,item)&&itemFor(s,item)?.effect===effect);
}

function nextRollAvailable(s,id) {
  return id!==PLAYER||s.phase.kind==='ready'||
    s.bonusRollRound===s.round&&bonusPhases.includes(s.phase.kind);
}

function tacticTargets(s,item,id) {
  const p=s.players[id];
  if(!hasItem(s,id,item)||p.tacticRound===s.round||p.hold||p.detained)return [];
  if(id===PLAYER&&!tacticalPhases.includes(s.phase.kind))return [];
  const {category,effect}=itemFor(s,item);
  if(effect==='fakeDie'){
    return SEATS.filter(target=>target!==id&&!s.players[target].effects?.fakeRolls)
      .map(target=>({id:target,label:'限制'+actorName(s,target)+'的两次移动投掷'}));
  }
  if(category==='nearby'){
    return SEATS.filter(target=>target!==id&&s.players[target].pos===p.pos&&!s.players[target].hold)
      .flatMap(target=>{
        const name=actorName(s,target);
        if(effect==='clip'){
          const amount=Math.min(s.players[target].cash,takeLimit[effect]);
          return amount?[{id:target,label:'从'+name+'取走 '+money(amount)}]:[];
        }
        if(effect==='aphrodisiac')return s.players[target].effects?.aphrodisiac?[]:
          [{id:target,label:'对'+name+'使用媚药'}];
        if(effect==='camera')return target===PLAYER?[]:[{id:target,label:'拍摄'+name}];
        const price=pawnPrice(s,target);
        return price?[{id:target,label:'取走'+name+'的'+garment(s,target)+' · 赎价 '+money(price)}]:[];
      });
  }
  if(['fixedDie','doubleDie'].includes(effect)&&!p.effects?.moveDice&&nextRollAvailable(s,id)){
    return effect==='fixedDie'?Array.from({length:6},(_,index)=>({id:String(index+1),label:'指定 '+(index+1)+' 点'})):
      [{id:null,label:'下次投掷双骰'}];
  }
  if(category==='trap')return s.streetTraps?.[p.pos]?[]:[{id:null,label:'在'+tileAt(s,p.pos).name+'布置'}];
  if(effect==='pass'&&!p.effects?.pass&&nextRollAvailable(s,id))return [{id:null,label:'下次掷骰多走 2 格'}];
  if(effect==='coupon'&&!p.effects?.coupon)return [{id:null,label:'预备下次租金减免'}];
  const missing=repairable(s,id);
  if(effect==='patch'&&missing>=0)return [{id:null,label:'修补'+wardrobeFor(id).pieces[missing]}];
  return [];
}

export function itemTargets(s,item) {
  if(!hasItem(s,PLAYER,item))return [];
  const p=s.phase, trap=s.parcels[p.tile]?.trap;
  const {effect}=itemFor(s,item);
  if(effect==='inspect'&&((['rent','rope-trap'].includes(p.kind)&&trap)||(p.kind==='street-trap'&&markedStreetTrap(s,p.tile,PLAYER)))){
    return [{id:null,label:'查拆'+tileAt(s,p.tile).name+'的机关'}];
  }
  if(effect==='robe'&&p.kind==='rent'&&trap==='strip'&&s.players[PLAYER].layers>0&&s.players[PLAYER].cash>=rentCharge(s,p.tile)){
    return [{id:null,label:'挡机关并付 '+money(rentCharge(s,p.tile))}];
  }
  if(effect==='remote'&&p.kind==='duel'&&p.yours!=null&&p.theirs!=null&&!p.usedRemote)return [{id:null,label:'使用后直接赢下盲骰'}];
  return tacticTargets(s,item,PLAYER);
}

function takeCash(s,from,to,item) {
  const {effect,name}=itemFor(s,item);
  const amount=Math.min(s.players[from].cash,takeLimit[effect]);
  pay(s,from,to,amount,'道具「'+name+'」转移现金');
  record(s,actorName(s,to)+'用'+name+'从'+actorName(s,from)+'取走 '+money(amount)+'。');
}

export function useTactic(s,id,item,target=null) {
  rule(tacticTargets(s,item,id).some(option=>option.id===target),'当前无法使用这件道具或选择这个目标');
  const p=s.players[id], name=actorName(s,id), {name:itemName,effect}=itemFor(s,item);
  if(effect!=='camera')addItem(s,id,item,-1);
  p.tacticRound=s.round;
  switch(effect){
    case 'clip': takeCash(s,target,id,item);break;
    case 'hook': takeGarment(s,target,id,'hook',itemName);break;
    case 'camera': return {item, target};
    case 'aphrodisiac':
      (s.players[target].effects??={}).aphrodisiac=id;
      record(s,name+'对'+actorName(s,target)+'使用了'+itemName+'，对方下次常规回合将跳过行动。');
      break;
    case 'fakeDie':
      (s.players[target].effects??={}).fakeRolls=2;
      record(s,name+'对'+actorName(s,target)+'使用了'+itemName+'，对方接下来两次移动投掷限为 1 至 3 点。');
      break;
    case 'fixedDie':case 'doubleDie':
      (p.effects??={}).moveDice=effect==='fixedDie'?{item,points:Number(target)}:{item};
      record(s,name+'使用了'+itemName+'，'+(effect==='fixedDie'?'下次移动投掷指定为 '+target+' 点。':'下次移动投掷两颗骰子。'));
      break;
    case 'snare': case 'tripwire':
      (s.streetTraps??={})[p.pos]={item,placer:id};
      record(s,name+'在'+tileAt(s,p.pos).name+'布下'+itemName+'。');break;
    case 'pass':case 'coupon':
      (p.effects??={})[effect]=item;
      record(s,name+'使用了'+itemName+'。');break;
    case 'patch': repair(s,id,0,itemName);break;
  }
}

export function npcTactic(s,id,items) {
  for(const effect of items){
    const item=heldEffect(s,id,effect);
    if(!item)continue;
    const choices=tacticTargets(s,item,id);
    const choice=effect==='fixedDie'?choices.find(option=>option.id==='6'):
      choices.sort((a,b)=>(s.players[b.id]?.cash??0)-(s.players[a.id]?.cash??0))[0];
    if(choice)return useTactic(s,id,item,choice.id);
  }
}

export function movementWithPass(s,id,roll) {
  const effects=s.players[id].effects;
  if(!effects?.pass)return roll;
  const item=itemFor(s,effects.pass===true?'pass':effects.pass);
  delete effects.pass;
  record(s,actorName(s,id)+'凭'+item.name+'多走 2 格。');
  return roll+2;
}

function rentDiscount(s,tile,id) {
  return s.players[id].effects?.coupon?Math.ceil(rentAt(s,tile)/4):0;
}

export function rentCharge(s,tile,id=PLAYER) {
  return rentAt(s,tile)-rentDiscount(s,tile,id);
}

export function applyRentCoupon(s,tile,id) {
  const amount=rentDiscount(s,tile,id);
  if(!amount)return;
  const owner=s.parcels[tile].owner;
  const effects=s.players[id].effects, item=itemFor(s,effects.coupon===true?'coupon':effects.coupon);
  delete effects.coupon;
  pay(s,HOUSE,owner,amount,tileAt(s,tile).name+'租金补贴');
  record(s,actorName(s,id)+'用'+item.name+'减免 '+money(amount)+'，会所补给'+actorName(s,owner)+'。');
}

export function springStreetTrap(s,id,tile) {
  const trap=markedStreetTrap(s,tile,id);
  if(!trap)return;
  delete s.streetTraps[tile];
  const name=actorName(s,id), {name:itemName,effect}=itemFor(s,trap.item);
  const robe=heldEffect(s,id,'robe'), inspect=id!==PLAYER&&heldEffect(s,id,'inspect');
  if(inspect&&(effect==='snare'?s.players[id].cash>0:s.players[id].layers>0&&!robe)){
    addItem(s,id,inspect,-1);
    record(s,name+'用'+itemFor(s,inspect).name+'拆除了'+tileAt(s,tile).name+'的'+itemName+'。');
    return;
  }
  record(s,name+'踩中'+tileAt(s,tile).name+'的'+itemName+'。');
  if(effect==='snare')takeCash(s,id,trap.placer,trap.item);
  else if(s.players[id].layers>0){
    if(robe){
      addItem(s,id,robe,-1);
      record(s,name+'用'+itemFor(s,robe).name+'挡住了'+itemName+'。');
    }else takeGarment(s,id,trap.placer,'trap',itemName);
  }else record(s,name+'没有衣物可以被钩住。');
}

export function markedStreetTrap(s,tile,id) {
  const trap=s.streetTraps?.[tile];
  return trap?.placer!==id&&itemFor(s,trap?.item)?.category==='trap'?trap:null;
}

export function clearMarkedTrap(s,tile,id) {
  if(markedStreetTrap(s,tile,id))delete s.streetTraps[tile];
  else s.parcels[tile].trap=null;
}
