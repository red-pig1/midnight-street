import { BOARD, CAST, COMMANDS, CONFINEMENT_FEE, CONFINEMENT_POSES, EVENT_CHOICES, FATES, HOSPITAL_FEE, HOUSE, LEGACY_LAST_ROUND, LEGACY_TILES, MAX_PROPERTY_LEVEL, PLAYER, PUBLIC_SURCHARGE, REPORT_FEE, RIVAL_SEATS, SEATS, SERVICES, STAFF, START_CASH, START_TILE, STUDIO, TRAPS, fateDetail, money, propertyLevel, rentAt, rule, shuffleBoard, stationFor, thresholdFor, tileAt, upgradePrice, wardrobeFor } from './catalog.js';
import { CONTRACT_OUTFIT, PORTRAIT_SUFFIX, actorName, addItem, addTraining, artKey, auction, autoRedeemContracts, bankLoan, bill, borrow, canBorrow, closeAuction, clothingOffer, due, eligibleBidders, fundingTarget, garment, level, liquidation, loanTerms, loansFor, mortgageSuspendsRent, npcRedemptionLimit, npcRedemptionTicket, pawn, pay, portraitURL, record, redeem, redeemContractPlayer, rememberLook, repair, repairable, settleLoan, settleVoluntaryContracts, shame, strip, training, trainingComplete } from './economy.js';
import { chanceCards, eventOptions, fateCards, imageSize, itemEnabled, itemFor, itemsFor, normalizeImageSettings, normalizeSettings, startBonus } from './settings.js';
import { applyRentCoupon, clearMarkedTrap, hasItem, heldEffect, itemTargets, markedStreetTrap, movementWithPass, npcTactic, rentCharge, springStreetTrap, useTactic } from './tactics.js';
import { ambientTableChat, flushReactions, queueReaction, replyToTableChat, sendTableChat } from './table-chat.js';
import { bankTickets, buyPhoto, fundingProperties, fundingTickets, isPricedPropertyPhoto, propertyPhotoUnlocked, sellFundingProperty, takeGarment, transferFundingTicket } from './economy.js';
import { DEFAULT_SCENE_POSE, SCENE_POSE_KEYS, SCENE_POSES, normalizeCustomScenePose } from './scene-poses.js';
import { capturePropertyPhoto, captureServicePhoto, captureSoloPhoto, deliverPhotoMail, photoMailBusy, photoWithPrivateOriginal } from './game-photos.js';
import { VICTORY_LINES } from './match-result.js';
export * from './catalog.js';
export * from './economy.js';
export * from './settings.js';
export { heldEffect, itemTargets, rentCharge } from './tactics.js';

function newParcels(state = {}) {
  return Object.fromEntries(BOARD.flatMap((_,position) =>
    tileAt(state,position).type==='property'?[[position,{owner:null,trap:null}]]:[]));
}

export function newGame(seed, invited = [], human = {}, { legacyLayout = false, settings:rawSettings } = {}) {
  const settings = normalizeSettings(rawSettings);
  const boardOrder = legacyLayout ? undefined : shuffleBoard(seed,settings);
  const guests = {}, players = {};
  SEATS.forEach((id,i) => {
    const source = i ? invited[i-1] : human;
    guests[id] = { id:source?.id ?? null, name:source?.name || CAST[id].name, avatar:source?.avatar || '',
      persona:String(source?.persona || STAFF[id].persona).slice(0,1400), appearance:String(source?.appearance || STAFF[id].appearance).slice(0,2400) };
    players[id] = {cash:settings.startCash,pos:START_TILE,look:'signature',items:{},layers:5,closet:Array(5).fill('home'),
      master:null,threshold:thresholdFor(guests[id].persona,STAFF[id].threshold),...(i?{training:0}:{})};
  });
  const s = { schemaVersion:3, maxRounds:null, boardOrder, settings, seed:(seed>>>0)||38924517, round:1, guests, players, parcels:newParcels({boardOrder,settings}),
    loans:[], arrears:[], tickets:[], ticketSeq:0, art:{}, tableChat:[], tasks:[], history:[], serial:0,
    receipt:[], lastMove:null, phase:{kind:'ready'}, landed:null,lastRoll:null,tradedRound:0,armedRound:0 };
  for (const id of RIVAL_SEATS) rememberLook(s,id);
  return s;
}

function migrateOpening(s) {
  const phase = ['opening','opening-result'].includes(s.phase.kind) ? {kind:'ready'}
    : s.phase.resume === 'opening' ? {...s.phase, resume:'ready'} : s.phase;
  const loan = s.loans.find(l => l.id === 1 && l.status === 'active' && l.borrower === 'lan' &&
    l.lender === PLAYER && l.dueRound === 1 && l.amount === 240 &&
    (s.boardOrder?.[l.tile]??l.tile) === STUDIO && tileAt(s,l.tile)?.type === 'property');
  if (!loan) return phase === s.phase ? s : {...s, phase};

  const borrower = actorName(s,loan.borrower);
  const notes = new Set([tileAt(s,loan.tile).name,'镜面写真馆'].flatMap(deed=>[
    '开局已有借据。'+borrower+'欠你 '+money(loan.amount)+'，抵押物是'+deed+'。',
    borrower+'的借据到期。应还 '+loan.amount+'，抵押'+deed+'。'
  ]));
  return {...s, phase, loans:s.loans.filter(l => l !== loan),
    history:s.history.filter(entry => !notes.has(entry.text)), receipt:s.receipt.filter(text => !notes.has(text))};
}

function updateGame(s) {
  s=migrateOpening(s);
  s=updateMedia(s);
  const decoys=Object.entries(s.parcels).filter(([,parcel])=>parcel.trap==='decoy');
  if(decoys.length){
    s={...s,parcels:{...s.parcels}};
    for(const [tile,parcel] of decoys)s.parcels[tile]={...parcel,trap:null};
  }
  if(s.phase.kind==='shop'&&!s.phase.stock){
    s={...s};
    s.phase={...s.phase,stock:shopStock(s)};
  }
  if(s.phase.kind==='invitation'&&s.phase.buyer!==PLAYER){
    s={...s,phase:privateInvitation(s,s.phase.buyer)};
  }
  if(s.tasks.some(t=>t.type==='resume'&&t.phase.kind==='invitation'&&t.phase.buyer!==PLAYER)){
    s={...s,tasks:s.tasks.map(t=>t.type==='resume'&&t.phase.kind==='invitation'&&t.phase.buyer!==PLAYER?
      {...t,phase:privateInvitation(s,t.phase.buyer)}:t)};
  }
  if(s.phase.kind==='pawn') {
    const {tile}=s.phase;
    s={...s,phase:{kind:'bank',tile,landing:tile,remaining:0}};
  }
  if(s.phase.kind!=='finished'){
    if(s.maxRounds!==null)s={...s,maxRounds:null};
    if(s.phase.kind==='incoming')s={...s,phase:{kind:'ready'}};
    if(s.tasks.some(t=>t.type==='resume'&&t.phase.kind==='incoming')){
      s={...s,tasks:s.tasks.map(t=>t.type==='resume'&&t.phase.kind==='incoming'?{...t,phase:{kind:'ready'}}:t)};
    }
    const winner=contractWinner(s);
    if(winner){s={...s,history:[...s.history]};finishMatch(s,winner);}
  }
  if(s.phase.kind==='event-wait'){
    s={...s,history:[...s.history],decks:structuredClone(s.decks||{})};
    s.phase=drawChance(s,PLAYER,s.phase.resume);
    s.receipt=[s.history.at(-1).text];
  }
  if(s.phase.kind==='upgrade'&&Number.isInteger(s.phase.landing)){
    s=structuredClone(s);
    const seq=s.serial;
    s.phase=land(s,s.phase.landing);
    const lines=s.history.filter(entry=>entry.seq>seq).map(entry=>entry.text);
    if(lines.length)s.receipt=lines;
  }
  const beforeRoll=s.round===1 && s.lastRoll==null && s.lastMove==null && s.landed==null &&
    (s.phase.kind==='ready'||s.phase.resume==='ready');
  const moveToStart=beforeRoll&&SEATS.some(id=>s.players[id].pos!==START_TILE);
  const untouched=moveToStart&&s.phase.kind==='ready'&&!s.history.length&&!s.loans.length&&!s.tickets.length&&!s.arrears.length;
  const legacyWardrobe=s.players.player.look==='suit';
  const defaultRed=legacyWardrobe&&s.players.fei.look==='rouge'&&
    !Object.values(s.art).some(job=>job.kind==='portrait'&&job.actor==='fei'&&job.look==='noir')&&
    !s.history.some(e=>e.text.includes(actorName(s,'fei'))&&e.text.includes(COMMANDS.rouge.name));
  const rivals=RIVAL_SEATS.filter(id=>s.players[id].look==='suit'||
    (id==='fei'&&defaultRed));
  const active=s.phase.kind!=='finished';
  const stalePortraits=Object.keys(s.art).filter(key=>{
    const job=s.art[key];
    return job.kind==='portrait'&&!key.endsWith(PORTRAIT_SUFFIX)&&(active||job.status!=='ready');
  });
  const missingPortrait=active&&RIVAL_SEATS.some(id=>!s.art[artKey(s,id)]);
  if(!moveToStart&&!legacyWardrobe&&!rivals.length&&!stalePortraits.length&&!missingPortrait)return s;
  const next={...s,players:{...s.players},art:{...s.art}};
  for(const key of stalePortraits)delete next.art[key];
  if(moveToStart){
    if(untouched)next.parcels=newParcels(s);
    for(const id of SEATS){
      next.players[id]={...s.players[id],pos:START_TILE,...(untouched?{cash:s.settings?.startCash??START_CASH,items:{}}:{})};
    }
  }
  if(legacyWardrobe)next.players.player={...next.players.player,look:'signature'};
  for(const id of rivals){
    const oldLook=s.players[id].look;
    next.players[id]={...next.players[id],look:'signature'};
    for(const [key,job] of Object.entries(next.art)){
      if(job.kind==='portrait'&&job.actor===id&&job.look===oldLook)delete next.art[key];
    }
  }
  if(active)for(const id of RIVAL_SEATS)rememberLook(next,id);
  return next;
}

function updateMedia(s) {
  function updatePhase(p) {
    let next=p;
    if(p.resume&&typeof p.resume==='object'){
      const resume=updatePhase(p.resume);
      if(resume!==p.resume)next={...next,resume};
    }
    if(p.contract?.resume){
      const resume=updatePhase(p.contract.resume);
      if(resume!==p.contract.resume)next={...next,contract:{...p.contract,resume}};
    }
    if(p.kind==='funding'&&p.refusePhoto&&p.rentTile!=null){
      next={...next,reason:tileAt(s,p.rentTile).name+'租金',rentAmount:rentCharge(s,p.rentTile),refusePhoto:false};
    }
    if(p.kind==='private-scene'&&s.art[p.imageKey]?.kind==='private-scene'){
      const job=s.art[p.imageKey];
      next={...next,pose:job?.pose,customPose:job?.customPose,climax:!!job?.climax};
      delete next.imageKey;
    }
    if(p.kind==='street-trap'&&p.bank){
      next={...next,stop:p.bank};delete next.bank;
    }
    return next;
  }
  const phase=updatePhase(s.phase);
  const tasks=s.tasks.map(task=>{
    if(task.type!=='resume')return task;
    const next=updatePhase(task.phase);
    return next===task.phase?task:{...task,phase:next};
  });
  const entries=Object.entries(s.art);
  const retired=job=>job.actor===PLAYER||['photo','private-scene'].includes(job.kind);
  const needsVersion=job=>['property-photo','solo-photo'].includes(job.kind)&&job.renderVersion==null&&!job.url&&job.status!=='ready';
  const hasPlayerPhotos=[s.propertyPhotos,s.soloPhotos].some(list=>list?.some(photo=>photo.actor===PLAYER));
  const oldTickets=s.tickets.some(ticket=>ticket.source==='trap'&&ticket.sourceLabel==='更衣机关');
  const mail=s.mail?.filter(photo=>RIVAL_SEATS.includes(photo.actor)&&s.art[photo.id]?.kind==='mail-photo');
  const scenes=s.privateScenes?.filter(photo=>RIVAL_SEATS.includes(photo.actor)&&['service-photo','confinement-photo'].includes(s.art[photo.id]?.kind));
  if(phase===s.phase&&tasks.every((task,index)=>task===s.tasks[index])&&mail?.length===s.mail?.length&&scenes?.length===s.privateScenes?.length&&
    !hasPlayerPhotos&&!oldTickets&&!entries.some(([,job])=>retired(job)||needsVersion(job)))return s;
  const next={...s,phase,tasks,art:Object.fromEntries(entries.flatMap(([key,job])=>
    retired(job)?[]:[[key,needsVersion(job)?{...job,renderVersion:1}:job]]))};
  if(mail?.length)next.mail=mail;else delete next.mail;
  if(scenes?.length)next.privateScenes=scenes;else delete next.privateScenes;
  for(const key of ['propertyPhotos','soloPhotos']){
    if(s[key])next[key]=s[key].filter(photo=>photo.actor!==PLAYER);
  }
  if(oldTickets)next.tickets=s.tickets.map(ticket=>ticket.source==='trap'&&ticket.sourceLabel==='更衣机关'?
    {...ticket,sourceLabel:TRAPS.strip.name}:ticket);
  return next;
}

export function loadGame(saved) {
  if (!saved?.players?.player || !saved.parcels || typeof saved.phase?.kind !== 'string') return null;
  if (saved.schemaVersion===3) return updateGame(saved);
  if (![1,2].includes(saved.schemaVersion)) return null;
  const s=structuredClone(saved);
  if (s.schemaVersion===1) {
    s.parcels=newParcels();
    for(const [i,p] of Object.entries(saved.parcels)) s.parcels[LEGACY_TILES[i]]=p;
    for(const p of Object.values(s.players)) p.pos=LEGACY_TILES[p.pos];
    for(const l of s.loans||[]) l.tile=LEGACY_TILES[l.tile];
    if(s.landed!=null) s.landed=LEGACY_TILES[s.landed];
    if(s.phase.tile!=null) s.phase.tile=LEGACY_TILES[s.phase.tile];
  }
  const fresh=newGame(s.seed,RIVAL_SEATS.map(id=>s.guests?.[id]),s.guests?.player,{legacyLayout:true});
  const result={...fresh,...s,schemaVersion:3,maxRounds:LEGACY_LAST_ROUND,guests:fresh.guests,art:{},players:{}};
  for(const id of SEATS) {
    const p={...fresh.players[id],...s.players[id]}, missing=2-(s.players[id]?.layers??2);
    p.closet=Array.from({length:5},(_,i)=>i<missing?'lost':'home');
    p.layers=5-missing;
    result.players[id]=p;
    if(result.phase.kind!=='finished')rememberLook(result,id);
  }
  result.serial=result.history.length;
  result.history=result.history.map((e,i)=>({...e,seq:i+1}));
  if(result.phase.kind==='finished') result.ended=true;
  return updateGame(result);
}
function cash(s,id) { return s.players[id].cash; }
const nextSeed = seed => (Math.imul(1664525, seed) + 1013904223) >>> 0;
function dice(state, faces=6) {
  state.seed = nextSeed(state.seed);
  return Math.floor(state.seed / (2 ** 32) * faces) + 1;
}
function resultRoll(state, max) {
  state.resultSeed = nextSeed(state.resultSeed ?? (state.seed ^ 0x5ed60541));
  return Math.floor(state.resultSeed / (2 ** 32) * max);
}
function resultStats(state, seat) {
  return (state.resultStats ??= {})[seat] ??= { services: 0, milliliters: 0, orgasms: 0 };
}
function trackService(state, guest, provider, climax) {
  const other = guest === PLAYER ? provider : provider === PLAYER ? guest : null;
  if (!RIVAL_SEATS.includes(other)) return;
  const stats = resultStats(state, other);
  addTraining(state,other,20,'完成与你的服务');
  stats.services += 1;
  stats.orgasms += 1 + resultRoll(state, 3);
  if (climax) {
    stats.milliliters += 10 + resultRoll(state, 21);
    state.players[other].aftermathUntil = state.round + 3;
    rememberLook(state, other);
  }
}

function movementDice(state,id) {
  const effects=state.players[id].effects;
  if(effects?.fakeRolls>0){
    effects.fakeRolls--;
    record(state,actorName(state,id)+'受假骰子影响'+(effects.fakeRolls?'，还有一次移动投掷受限。':'，两次受限投掷已结束。'));
    if(!effects.fakeRolls)delete effects.fakeRolls;
    return [dice(state,3)];
  }
  const prepared=effects?.moveDice;
  if(!prepared)return [dice(state)];
  delete effects.moveDice;
  return prepared.points==null?[dice(state),dice(state)]:[prepared.points];
}

function skipForSoloEvent(state,id,resume) {
  const p=state.players[id];
  if(!p.effects?.aphrodisiac)return false;
  if(RIVAL_SEATS.includes(id)&&p.effects.aphrodisiac===PLAYER)resultStats(state,id).orgasms+=1;
  delete p.effects.aphrodisiac;
  const key=id!==PLAYER?captureSoloPhoto(state,id):null;
  record(state,actorName(state,id)+'受媚药影响，跳过这次常规行动。');
  state.phase={kind:'solo-event',actor:id,tile:p.pos,imageKey:key,resume};
  return true;
}

function shopStock(s) {
  const pool=Object.keys(itemsFor(s)).filter(item=>itemEnabled(s,item));
  const stock=[];
  while(stock.length<3&&pool.length){
    s.seed=nextSeed(s.seed);
    stock.push(pool.splice(Math.floor(s.seed/2**32*pool.length),1)[0]);
  }
  return stock;
}

function draw(state,kind,cardPool,actor) {
  state.decks??={};
  const salt=kind==='chance'?0x4348414e:0x46415445;
  const deck=state.decks[kind]??={seed:(state.seed^salt)>>>0,pile:[]};
  if(!deck.pile.length){
    deck.pile=Object.keys(cardPool);
    for(let i=deck.pile.length-1;i>0;i--){
      deck.seed=nextSeed(deck.seed);
      const j=Math.floor(deck.seed/2**32*(i+1));
      [deck.pile[i],deck.pile[j]]=[deck.pile[j],deck.pile[i]];
    }
  }
  const key=deck.pile.pop(), card=cardPool[key];
  state.lastCard={kind,actor,id:key,title:card.title,tile:state.players[actor].pos,seq:state.serial+1};
  record(state,actorName(state,actor)+'抽到「'+card.title+'」。');
  return {id:key,...card};
}

function move(state, id, steps) {
  const player = state.players[id];
  const start = player.pos;
  const target = player.pos + steps;
  player.pos = target % BOARD.length;
  const bonus=startBonus(state);
  if(target>=BOARD.length&&bonus){
    pay(state,HOUSE,id,bonus,'经过入口奖励');
    record(state, `${actorName(state, id)}经过${tileAt(state,START_TILE).name}，领了 ${money(bonus)}。`);
  }
  state.lastMove = { actor:id, start, end:player.pos, steps };
  return player.pos;
}

function moveCompleted(state,id,steps) {
  const player=state.players[id],start=player.pos;
  player.pos=(start+steps)%BOARD.length;
  state.lastMove={actor:id,start,end:player.pos,steps};
  return player.pos;
}

function moveToStop(s,id,steps) {
  const start=s.players[id].pos;
  for(let step=1;step<=steps;step++){
    const tile=(start+step)%BOARD.length;
    const type=tileAt(s,tile).type;
    const captive=s.parcels[tile]?.owner===id?SEATS.find(seat=>s.players[seat].detained?.owner===id&&
      s.players[seat].detained.tile===tile&&s.players[seat].pos===tile):undefined;
    if(!captive&&type!=='bank'&&type!=='shop')continue;
    move(s,id,step);
    return {kind:captive?'confinement':type,tile,landing:(start+steps)%BOARD.length,remaining:steps-step,
      ...(captive?{captive}:{})};
  }
  move(s,id,steps);
  return null;
}

function repayAtBank(s,id,resume) {
  const loan=bankLoan(s,id);
  if(!loan)return;
  if(cash(s,id)>=loan.amount)settleLoan(s,loan);
  else s.phase={kind:'funding',actor:id,loanId:loan.id,resume,reason:'银行贷款到期'};
}

function redeemNpcAtBank(s,id,resume) {
  s.phase={kind:'bank',actor:id};
  for(let ticket=npcRedemptionTicket(s,id,true);ticket;ticket=npcRedemptionTicket(s,id,true)){
    redeem(s,id,ticket.id);
  }
  s.phase=resume;
}

function springTrap(state, id, tile, blocked = false) {
  const parcel = state.parcels[tile];
  const trap = parcel.trap;
  if (!trap) return;
  parcel.trap = null;
  if(trap==='rope'){
    state.players[id].detained={tile,owner:parcel.owner};
    if(id===PLAYER)delete state.bonusRollRound;
    else state.tasks=state.tasks.filter(task=>!(task.type==='move'&&task.id===id&&task.bonus));
    record(state,actorName(state,id)+'踩中'+TRAPS.rope.name+'，将跳过下一次常规行动。');
    return;
  }
  if(trap!=='strip')return;
  if (blocked) {
    record(state, `${actorName(state, id)}用${blocked}挡住了${TRAPS.strip.name}。`);
  } else {
    record(state, `${actorName(state, id)}踩中${TRAPS.strip.name}。`);
    if(state.players[id].layers>0)takeGarment(state,id,parcel.owner,'trap',TRAPS.strip.name);
    else record(state,actorName(state,id)+'没有衣物可掉落。');
  }
}

function releaseCaptive(s,id,message) {
  if(!s.players[id].detained)return;
  delete s.players[id].detained;
  record(s,actorName(s,id)+message);
}

function skipDetained(s,id) {
  if(!s.players[id].detained)return false;
  releaseCaptive(s,id,'跳过本回合，现已解除囚禁。');
  return true;
}

function canUpgrade(state, tile, id = PLAYER) {
  return state.parcels[tile]?.owner===id && propertyLevel(state,tile)<MAX_PROPERTY_LEVEL &&
    !state.loans.some(loan=>loan.status==='active'&&loan.tile===tile);
}

function upgradeProperty(state, id, tile) {
  rule(canUpgrade(state,tile,id),'这块地产暂时不能升级');
  const cost=upgradePrice(state,tile);
  pay(state,id,HOUSE,cost,'升级'+tileAt(state,tile).name);
  const level=propertyLevel(state,tile)+1;
  state.parcels[tile].level=level;
  record(state,actorName(state,id)+'支付 '+money(cost)+'，将'+tileAt(state,tile).name+'升至 '+level+' 级。本夜租金 '+money(rentAt(state,tile))+'。');
}

export function tradeTerms(state, seller, deal) {
  const player = state.players[seller];
  rule(player && deal && typeof deal.public === 'boolean', '请设置交易条款');
  rule(!trainingComplete(state,seller),'调教完成角色不再参与交易');
  const { command, item } = deal;
  rule(command!=='strip','请使用购买衣物');
  rule(command || item, '至少选择一项条款');
  if (command) {
    rule(Object.hasOwn(COMMANDS, command), '这条命令无法执行');
    rule(player.layers > 0, '对方身上已经没有可用衣装');
    rule(command !== player.look, '对方已经穿着这套衣装');
  }
  if (item) rule(hasItem(state,seller,item), '对方没有这件可用道具');
  return [command ? COMMANDS[command].name : '', item ? `交出${itemFor(state,item).name}` : ''].filter(Boolean);
}

export function quotePrice(state, seller, deal) {
  tradeTerms(state, seller, deal);
  const due = loansFor(state, seller).filter(loan => loan.dueRound <= state.round).reduce((sum, loan) => sum + loan.amount, 0);
  const short = Math.max(0, due - cash(state, seller));
  const discount = Math.min(20, Math.floor(short / 3));
  const style = { lan: 5, fei: -5, rin: 15, player: 0 }[seller];
  const commandPrice = deal.command ? COMMANDS[deal.command].price + style + (deal.public ? PUBLIC_SURCHARGE : 0) - discount : 0;
  return commandPrice + (deal.item ? itemFor(state,deal.item).price : 0);
}

function performTrade(state, buyer, seller, deal, price) {
  const terms = tradeTerms(state, seller, deal);
  pay(state, buyer, seller, price,'桌边议价成交');
  if (deal.command) { state.players[seller].look = deal.command; rememberLook(state,seller); }
  if (deal.item) {
    addItem(state, seller, deal.item, -1);
    addItem(state, buyer, deal.item, 1);
  }
  const venue = deal.command ? (deal.public ? '公开场 · ' : '包厢 · ') : '';
  record(state, `${actorName(state, buyer)}付给${actorName(state, seller)} ${money(price)}。${venue}${terms.join('、')}。`);
}
function buyClothing(s,seller) {
  rule(s.phase.kind==='ready'&&s.tradedRound!==s.round,'本夜暂时不能发起交易');
  rule(RIVAL_SEATS.includes(seller),'请选择一位同桌角色');
  rule(!trainingComplete(s,seller),'调教完成角色不再参与交易');
  const {price,expectedShame,threshold}=clothingOffer(s,seller);
  rule(price,'对方已经没有可出售的衣物');
  rule(expectedShame<=threshold,'预计羞耻度 '+expectedShame+'/'+threshold+'，对方拒绝出售');
  rule(cash(s,PLAYER)>=price,'现金不足 '+money(price));
  pawn(s,seller,PLAYER,{purchase:true});
  s.tradedRound=s.round;
  s.phase={kind:'trade-result',resume:'ready',seller,paid:price,clothing:true};
}

function offer(state, action) {
  const resume = state.phase.kind;
  rule(resume === 'ready', '当前无法报价');
  rule(state.tradedRound !== state.round, '这轮已经完成过一笔报价');
  const seller = action.seller;
  rule(Object.hasOwn(CAST, seller) && seller !== PLAYER, '请选择一位对手');
  const { deal, bid } = action;
  rule(Number.isSafeInteger(bid) && bid > 0 && bid <= cash(state, PLAYER), '请填入余额以内的价款');
  const asking = quotePrice(state, seller, deal);
  if (bid >= asking) {
    performTrade(state, PLAYER, seller, deal, bid);
    state.tradedRound = state.round;
    state.phase = { kind: 'trade-result', resume, seller, deal, bid, asking, paid: bid };
    return;
  }
  const kind = bid >= Math.ceil(asking * 0.7) ? 'counter' : 'trade-result';
  state.phase = { kind, resume, seller, deal, bid, asking, paid: 0 };
  record(state, kind === 'counter'
    ? `${actorName(state, seller)}把 ${money(bid)} 还价到 ${money(asking)}。`
    : `${actorName(state, seller)}拒绝了 ${money(bid)} 的报价。`);
}

function replyToCounter(state, accept) {
  const pending = state.phase;
  if (accept) {
    if(pending.deal?.command==='strip'){
      state.phase={kind:pending.resume};
      buyClothing(state,pending.seller);
      return;
    }
    performTrade(state, PLAYER, pending.seller, pending.deal, pending.asking);
    state.tradedRound = state.round;
    state.phase = { ...pending, kind: 'trade-result', paid: pending.asking };
  } else {
    state.phase = { kind: pending.resume };
  }
}

function validEventOptions(state,actor,card) {
  return eventOptions(state,card).filter(entry => (entry.price ?? 0) <= cash(state,actor) &&
      (!entry.item || itemEnabled(state,entry.item)) &&
      (entry.id !== 'gamble' || itemEnabled(state,'inspect')) &&
      (!entry.clothes || state.players[actor].layers > 0) &&
      (!entry.repair || repairable(state,actor)>=0));
}

export function validEventChoices(state,actor=PLAYER,card=state.phase.card) {
  return validEventOptions(state,actor,card).map(entry=>entry.id);
}

function drawChance(state,actor,resume='end-turn') {
  const card=draw(state,'chance',chanceCards(state),actor);
  if(actor===PLAYER)return {kind:'event',card,resume,tile:state.players[actor].pos};
  const p=state.players[actor], choices=validEventOptions(state,actor,card);
  const choice=choices.find(option=>option.repair)||
    choices.find(option=>option.income&&!option.clothes)||
    choices.find(option=>option.item&&(!option.price||(!p.items[option.item]&&p.cash-option.price>=CAST[actor].reserve)));
  if(choice)applyEventChoice(state,actor,card,choice);
  else record(state,actorName(state,actor)+'谢绝了「'+card.title+'」。');
}

function enterDuel(state, opponent, reward, tile = null, resume = 'end-turn') {
  rule(state.players[PLAYER].layers > 0, '你没有可押的衣装');
  state.phase = { kind: 'duel', opponent, reward, tile, resume, usedRemote: false };
}

export function stageOpponents(s) {
  return RIVAL_SEATS.filter(id=>!trainingComplete(s,id)&&!s.players[id].hold&&!s.players[id].detained&&s.players[id].layers>0);
}

export function rentWithPrivacy(s,tile,id=PLAYER) {
  const multiplier={2:1.25,3:1.5}[propertyLevel(s,tile)]??1;
  const base=rentAt(s,tile);
  return rentCharge(s,tile,id)+Math.ceil(base*multiplier)-base;
}

function defenseItem(s, effect, selected) {
  if(selected==null||selected===effect)return heldEffect(s,PLAYER,effect);
  return hasItem(s,PLAYER,selected)&&itemFor(s,selected).effect===effect?selected:null;
}

function settlePlayerRent(s,tile,{item}={}) {
  const parcel=s.parcels[tile], spot=tileAt(s,tile);
  const amount=rentCharge(s,tile);
  let blocked=false;
  if(item!=null){
    const robe=defenseItem(s,'robe',item);
    rule(parcel.trap==='strip'&&s.players[PLAYER].layers>0&&robe,'这里没有可用浴袍挡下的机关');
    addItem(s,PLAYER,robe,-1);
    blocked=itemFor(s,robe).name;
  }
  springTrap(s,PLAYER,tile,blocked);
  applyRentCoupon(s,tile,PLAYER);
  bill(s,PLAYER,parcel.owner,amount,spot.name+'租金',{kind:'rent-result',tile});
}

function resolveDuel(state, forcedWinner) {
  const duel = state.phase;
  const challenger=duel.challenger??PLAYER;
  const opponent=challenger===duel.opponent?PLAYER:duel.opponent;
  const [attack,defense]=challenger===duel.opponent?[duel.theirs,duel.yours]:[duel.yours,duel.theirs];
  if(!forcedWinner&&!duel.usedRemote){
    const threatened=attack===defense?[challenger,opponent]:[attack>defense?opponent:challenger];
    for(const id of threatened.filter(id=>id!==PLAYER)){
      const item=heldEffect(state,id,'remote');
      if(!item)continue;
      addItem(state,id,item,-1);
      forcedWinner=id;
      record(state,actorName(state,id)+'使用'+itemFor(state,item).name+'，直接赢得盲骰。');
      break;
    }
  }
  const result=forcedWinner?forcedWinner===challenger?'win':'loss':
    attack>defense?'win':attack<defense?'loss':'draw';
  let rentOwed = false;
  if (duel.tile != null) {
    if(state.parcels[duel.tile].trap==='strip')state.parcels[duel.tile].trap=null;
    rentOwed = result !== 'win';
  } else if (result === 'win') {
    if (duel.reward === 'inspect') {
      if(itemEnabled(state,'inspect')) addItem(state, PLAYER, 'inspect', 1);
    }
    else if(duel.reward==='cash'){
      pay(state,HOUSE,challenger,90,'公开舞台盲骰奖金');
      strip(state,opponent);
    }
  }
  if(duel.tile!=null)capturePropertyPhoto(state,challenger,duel.tile);
  if (result === 'loss') strip(state, challenger,'lost',duel.cardLoss);
  const outcome = { win: '赢了', loss: '输了', draw: '打成平手' }[result];
  record(state,`${actorName(state,challenger)}盲骰 ${attack} 比 ${defense}，${forcedWinner?'由道具决定胜负，':''}${outcome}。`);
  const after = duel.npcOnly?duel.resume:{ ...duel, kind: 'duel-result', result, forcedWinner };
  if (rentOwed) {
    const spot=tileAt(state,duel.tile);
    const amount=rentCharge(state,duel.tile,challenger);
    applyRentCoupon(state,duel.tile,challenger);
    bill(state, challenger, state.parcels[duel.tile].owner, amount, spot.name+'租金',after);
  }
  else state.phase = after;
}

function useEvent(state, id) {
  const { card, resume } = state.phase;
  if (!id) {
    record(state,'你谢绝了「'+card.title+'」。');
    state.phase = { kind: resume };
    return;
  }
  const choice=validEventOptions(state,PLAYER,card).find(option=>option.id===id);
  rule(choice, '这张牌上的交易已无法执行');
  if (id === 'gamble') {
    record(state,'你接受了「'+card.title+'」的盲骰挑战。');
    enterDuel(state, 'fei', 'inspect', null, resume);
    state.phase.cardLoss={kind:'chance',title:card.title};
    return;
  }
  applyEventChoice(state,PLAYER,card,choice);
  state.phase = { kind: resume };
}

function applyEventChoice(state,actor,card,choice) {
  if(choice.price)pay(state,actor,HOUSE,choice.price,'机会卡「'+card.title+'」');
  if(choice.clothes)strip(state,actor,'lost',{kind:'chance',title:card.title});
  if(choice.income)pay(state,HOUSE,actor,choice.income,'机会卡「'+card.title+'」');
  if(choice.item)addItem(state,actor,choice.item,1);
  if(choice.repair)repair(state,actor,0);
  record(state,actorName(state,actor)+'处理了「'+card.title+'」 · '+choice.detail+'。');
}

function buyProperty(state, id, tile) {
  const parcel = state.parcels[tile];
  rule(parcel && !parcel.owner, '这块地已有主');
  const spot=tileAt(state,tile);
  pay(state, id, HOUSE, spot.price,'买下'+spot.name);
  parcel.owner = id;
  record(state, `${actorName(state, id)}付了 ${money(spot.price)}，买下${spot.name}。`);
}

export function nextMarkedParcel(state, id = PLAYER) {
  const position = state.players[id].pos;
  for (let distance = 1; distance < BOARD.length; distance++) {
    const tile = (position + distance) % BOARD.length;
    const parcel = state.parcels[tile];
    if (markedStreetTrap(state,tile,id)||parcel?.trap && parcel.owner !== id) return tile;
  }
  return null;
}

function drawFate(state, id, fateId) {
  const tile=state.players[id].pos, spot=tileAt(state,tile);
  const fate=fateId?FATES[fateId]:draw(state,'fate',fateCards(state),id);
  const label = actorName(state, id);
  const detail=fateDetail(fate,state,itemsFor(state));
  const card={kind:'fate', title:fate.title, scene:fate.scene, detail, tile, incident:!!fateId};
  if (fate.station) {
    const station = stationFor(state,fate.station);
    const protection=heldEffect(state,id,fate.station==='hospital'?'medical':'exemption');
    if(protection){
      addItem(state,id,protection,-1);
      card.detail='已用'+itemFor(state,protection).name+'挡下'+station.name+'事件，留在'+spot.name+'。';
      record(state,label+card.detail);
      return card;
    }
    state.players[id].pos = station.tile;
    state.players[id].hold = fate.station;
    if (id === PLAYER) state.landed = station.tile;
    else state.phase.tile=station.tile;
    record(state, `${label}在${spot.name}遇到「${fate.title}」，前往${station.name}。`);
  } else if(fate.clothes){
    record(state,label+'抽到「'+fate.title+'」。');
    if(state.players[id].layers>0)strip(state,id,'lost',{kind:'fate',title:fate.title});
    else record(state,label+'没有可失去的衣物。');
  } else if(fate.amount<0) {
    const resume=id===PLAYER?card:state.phase;
    record(state,label+'应付 '+money(-fate.amount)+'（'+fate.title+'）。');
    bill(state,id,HOUSE,-fate.amount,fate.title,resume);
    return state.phase;
  } else if(fate.item){
    if(itemEnabled(state,fate.item)){
      addItem(state,id,fate.item,1);
      record(state,label+detail);
    }else record(state,'「'+fate.title+'」提供的道具在本局已停用。');
  }else{
    pay(state,HOUSE,id,fate.amount,'命运卡「'+fate.title+'」');
    record(state,label+detail);
  }
  return card;
}

function skipHeldTurn(state, id) {
  const station = stationFor(state,state.players[id].hold);
  delete state.players[id].hold;
  state.players[id].closedRound=state.round;
  record(state, `${actorName(state, id)}在${station.name}停留了一轮。`);
}

function attemptRelease(s,id) {
  const roll=dice(s);
  const station=stationFor(s,s.players[id].hold);
  record(s,actorName(s,id)+'在'+station.name+'掷出 '+roll+' 点'+(roll===6?'，获准提前离开。':'，本回合继续停留。'));
  if(roll===6)delete s.players[id].hold;
  else skipHeldTurn(s,id);
  return roll;
}

function armProperty(s,id,tile,trap) {
  const p=s.players[id], parcel=s.parcels[tile];
  rule(p.armedRound!==s.round&&(id!==PLAYER||s.armedRound!==s.round)&&parcel?.owner===id&&
    !parcel.trap&&!mortgageSuspendsRent(s,tile),'这块地暂时不能布置机关');
  const {name,cost}=TRAPS[trap];
  pay(s,id,HOUSE,cost,'布置'+name);
  parcel.trap=trap;p.armedRound=s.round;
  record(s,actorName(s,id)+'在'+tileAt(s,tile).name+'布下'+name+'。');
}

function npcArm(s,id) {
  const p=s.players[id];
  if(p.armedRound===s.round||p.cash-TRAPS.strip.cost<CAST[id].reserve+due(s,id))return;
  const target=Object.keys(s.parcels).map(Number).filter(tile=>s.parcels[tile].owner===id&&!s.parcels[tile].trap&&
    !mortgageSuspendsRent(s,tile)).map(tile=>({tile,nearby:SEATS.filter(other=>{
      const visitor=s.players[other], distance=(tile-visitor.pos+BOARD.length)%BOARD.length;
      return other!==id&&!visitor.hold&&!visitor.detained&&(visitor.layers>0||visitor.cash>=CONFINEMENT_FEE)&&distance>=1&&distance<=6&&
        visitor.master!==id&&p.master!==other;
    }).length})).filter(spot=>spot.nearby).sort((a,b)=>b.nearby-a.nearby||rentAt(s,b.tile)-rentAt(s,a.tile))[0];
  if(target){
    const canAffordRope=p.cash-TRAPS.rope.cost>=CAST[id].reserve+due(s,id);
    armProperty(s,id,target.tile,target.nearby>=2&&canAffordRope?'rope':'strip');
  }
}

function contractLanding(s,visitor,owner,tile,resume) {
  const guest=s.players[visitor], host=s.players[owner];
  if(guest.master!==owner&&host.master!==visitor)return false;
  record(s,actorName(s,visitor)+'在'+tileAt(s,tile).name+'享受主从免租。');
  s.phase=resume;
  if(guest.master===owner){
    if(visitor===PLAYER||owner===PLAYER)enterScene(s,owner,visitor,'intimate',0,false,{resume,actor:visitor,tile});
    else recordContractService(s,owner,visitor);
  }
  return true;
}

function recordContractService(s,owner,servant) {
  record(s,actorName(s,servant)+'为'+actorName(s,owner)+'完成一次免费服务。');
  reactToService(s,owner,servant,'contract');
}

function reactToService(s,buyer,seller,mode) {
  queueReaction(s,buyer,'service',seller,undefined,undefined,{role:'guest',mode});
  queueReaction(s,seller,'service',buyer,undefined,undefined,{role:'provider',mode});
}

function captiveAt(s,owner,tile) {
  if(s.parcels[tile]?.owner!==owner)return undefined;
  return SEATS.find(id=>s.players[id].pos===tile&&s.players[id].detained?.tile===tile&&s.players[id].detained.owner===owner);
}

function cameraPreview(s,actor,target,resume) {
  const tile=s.players[actor].pos;
  const imageKey=capturePropertyPhoto(s,target,tile,actor);
  s.phase={kind:'camera-preview',actor,tile,imageKey,resume};
}

function land(state, tile) {
  const spot = tileAt(state,tile);
  const parcel = state.parcels[tile];
  if (parcel) {
    if (!parcel.owner) return { kind: 'purchase', tile };
    if (parcel.owner === PLAYER) return { kind: canUpgrade(state,tile)?'upgrade':'owned', tile };
    if(contractLanding(state,PLAYER,parcel.owner,tile,{kind:'rent-result',tile}))return state.phase;
    if (mortgageSuspendsRent(state,tile)) {
      record(state, spot.name+'已抵押，本次免租。');
      return {kind:'rent-result',tile};
    }
    if (state.players[parcel.owner].hold || state.players[parcel.owner].closedRound===state.round) {
      record(state, `${actorName(state, parcel.owner)}暂停营业，${spot.name}这次免租。`);
      return { kind: 'end-turn' };
    }
    return { kind: 'rent', tile };
  }
  if (spot.type === 'chance') return drawChance(state,PLAYER);
  if (spot.type === 'fate' || spot.type === 'incident') return drawFate(state, PLAYER, spot.fate);
  if(spot.type==='shop')return {kind:'shop',tile,stock:shopStock(state)};
  if (['stage', 'hospital', 'police', 'park'].includes(spot.type)) return { kind: spot.type, tile };
  if (spot.type === 'payout') {
    const amount=spot.amount??45;
    pay(state,HOUSE,PLAYER,amount);
    record(state,spot.name+'分给你 '+money(amount)+'。');
  }
  return { kind: 'end-turn' };
}

function landPlayer(s,tile,stop=null) {
  if(!stop?.remaining){
    if(markedStreetTrap(s,tile,PLAYER)&&heldEffect(s,PLAYER,'inspect')){
      s.phase={kind:'street-trap',tile,stop};
      return;
    }
    springStreetTrap(s,PLAYER,tile);
  }
  if(stop?.kind==='bank'){
    const loan=bankLoan(s,PLAYER);
    s.phase=loan?{...stop,repaymentId:loan.id}:stop;
    if(loan)repayAtBank(s,PLAYER,s.phase);
  }else if(stop?.kind==='shop')s.phase={...stop,stock:shopStock(s)};
  else if(stop?.kind==='confinement')s.phase={...stop,actor:PLAYER};
  else if(s.parcels[tile]?.owner!==PLAYER&&s.parcels[tile]?.trap==='rope'){
    if(heldEffect(s,PLAYER,'inspect'))s.phase={kind:'rope-trap',tile};
    else{
      springTrap(s,PLAYER,tile);
      s.phase=land(s,tile);
    }
  }else s.phase=land(s,tile);
}

function continuePlayer(s,phase) {
  if(!phase.remaining){
    s.phase=phase.kind==='confinement'?land(s,phase.tile):{kind:'end-turn'};
    return;
  }
  const stop=moveToStop(s,PLAYER,phase.remaining);
  const tile=s.players.player.pos;
  s.landed=tile;
  record(s,'你从'+tileAt(s,phase.tile).name+'出发，'+(stop?.remaining?'途中经过':'到达')+tileAt(s,tile).name+'。');
  landPlayer(s,tile,stop);
}

function continueConfinement(s,phase) {
  const next=captiveAt(s,phase.actor,phase.tile);
  if(next){
    const {imageKey,pose,...stop}=phase;
    s.phase={...stop,kind:'confinement',captive:next};
  }else if(phase.actor===PLAYER)continuePlayer(s,{...phase,kind:'confinement'});
  else{
    const {actor,tile,remaining}=phase;
    s.tasks.unshift(remaining?{type:'walk',id:actor,steps:remaining,continuing:true}:{type:'land',id:actor});
    s.phase={kind:'parade',actor,tile,step:'confinement'};
  }
}

function resolveCaptivity(s,phase,choice,climax=false) {
  const {captive,actor,tile}=phase;
  rule(captiveAt(s,actor,tile)===captive,'这个囚禁事件已结束');
  if(choice==='cash'){
    rule(cash(s,captive)>=CONFINEMENT_FEE,'对方现金不足 '+money(CONFINEMENT_FEE));
    pay(s,captive,actor,CONFINEMENT_FEE,'囚禁赎金');
    record(s,actorName(s,captive)+'支付 '+money(CONFINEMENT_FEE)+' 给'+actorName(s,actor)+'。');
  }else if(choice==='clothes'){
    rule(s.players[captive].layers>0,'对方没有可取走的衣物');
    takeGarment(s,captive,actor,'trap',TRAPS.rope.name);
  }else{
    rule(choice==='service','请选择可用的囚禁选项');
    const pose=CONFINEMENT_POSES[dice(s,CONFINEMENT_POSES.length)-1];
    const imageKey='confinement-'+(s.serial+1);
    const subject=captive===PLAYER?actor:captive;
    s.art[imageKey]={kind:'confinement-photo',actor:subject,
      look:s.players[subject].look,level:level(s,subject),pose,climax,subjectIsCaptive:subject===captive,status:'queued',width:1280,height:720};
    if([actor,captive].includes(PLAYER)){
      (s.privateScenes??=[]).push({id:imageKey,actor:subject,night:s.round,service:'confinement'});
    }
    record(s,actorName(s,actor)+'在'+tileAt(s,tile).name+'进入囚禁服务场景。');
    s.phase={...phase,kind:'confinement-scene',pose,imageKey,climax};
    return;
  }
  releaseCaptive(s,captive,'已解除囚禁。');
  continueConfinement(s,phase);
}

function buyNpcItem(s,id,stock) {
  const order=['clip','remote','fixedDie','doubleDie','fakeDie','exemption','medical','snare','tripwire','hook',
    'pass','coupon','patch','robe','inspect','aphrodisiac','camera'];
  const p=s.players[id];
  const [item,itemDef]=stock.map(item=>[item,itemFor(s,item)]).filter(([, {effect,price}])=>
    !heldEffect(s,id,effect)&&p.cash>=CAST[id].reserve+price&&
    (effect!=='patch'||repairable(s,id)>=0))
    .sort(([,a],[,b])=>order.indexOf(a.effect)-order.indexOf(b.effect)||a.price-b.price)[0]??[];
  if(!item)return;
  const {price,name}=itemDef;
  pay(s,id,HOUSE,price,'买入'+name);
  addItem(s,id,item,1);
  record(s,actorName(s,id)+'付 '+money(price)+' 买入'+name+'。');
}

function atDesk(s,id) {
  const p=s.players[id], i=p.pos, spot=tileAt(s,i), parcel=s.parcels[i];
  const after={kind:'parade',actor:id,step:'result',tile:i};
  const initialSeq=s.serial;
  s.phase=after;
  springStreetTrap(s,id,i);
  if(parcel?.owner!==id&&parcel?.trap==='rope'){
    const inspect=heldEffect(s,id,'inspect');
    if(inspect){
      addItem(s,id,inspect,-1);
      record(s,actorName(s,id)+'用'+itemFor(s,inspect).name+'拆掉了'+spot.name+'的'+TRAPS.rope.name+'。');
      parcel.trap=null;
    }else springTrap(s,id,i);
  }
  npcTactic(s,id,['clip']);
  if(parcel?.owner && parcel.owner!==id) {
    if(contractLanding(s,id,parcel.owner,i,after))return;
    if(mortgageSuspendsRent(s,i)) { record(s,spot.name+'已抵押，'+actorName(s,id)+'本次免租。'); return; }
    if(s.players[parcel.owner].hold || s.players[parcel.owner].closedRound===s.round) { record(s,spot.name+'暂停收租。'); return; }
    npcTactic(s,id,['coupon']);
    const baseRent=rentCharge(s,i,id), available=p.cash-due(s,id);
    if(p.layers>0&&(available<baseRent||available-baseRent<CAST[id].reserve&&shame(s,id)+20<=p.threshold)){
      const owner=parcel.owner;
      const npcOnly=owner!==PLAYER;
      s.phase={kind:'duel',actor:id,opponent:npcOnly?owner:id,challenger:id,reward:'rent',tile:i,resume:after,npcOnly};
      record(s,actorName(s,id)+'向'+actorName(s,owner)+'发起押衣盲骰挑战。');
      if(npcOnly){s.phase.yours=dice(s);s.phase.theirs=dice(s);resolveDuel(s);}
      return;
    }
    const inspect=parcel.trap==='strip'&&p.layers>0&&heldEffect(s,id,'inspect');
    if(inspect){
      addItem(s,id,inspect,-1);
      record(s,actorName(s,id)+'用'+itemFor(s,inspect).name+'拆掉了'+spot.name+'的'+TRAPS.strip.name+'。');
      parcel.trap=null;
    }
    const robe=parcel.trap==='strip'&&p.layers>0&&heldEffect(s,id,'robe');
    const base=rentCharge(s,i,id), privacy=rentWithPrivacy(s,i,id);
    const refuse=propertyLevel(s,i)>=2&&p.cash>=privacy+due(s,id)&&
      (shame(s,id)+propertyLevel(s,i)*20>=p.threshold||p.cash-privacy>=CAST[id].reserve);
    const rent=refuse?privacy:base;
    if(refuse)record(s,actorName(s,id)+'加付 '+money(privacy-base)+'，拒绝在'+spot.name+'拍照。');
    else capturePropertyPhoto(s,id,i);
    if(robe)addItem(s,id,robe,-1);
    springTrap(s,id,i,robe&&itemFor(s,robe).name);
    applyRentCoupon(s,i,id);
    bill(s,id,parcel.owner,rent,spot.name+(refuse?'租金与拒拍费':'租金'),after);
    if(s.phase.kind==='funding')record(s,actorName(s,id)+'需付 '+money(rent)+' 租金，开始筹款。');
  } else if(parcel && !parcel.owner) {
    const owed=loansFor(s,id).reduce((n,l)=>n+l.amount,0);
    if(p.cash-spot.price>=CAST[id].reserve+owed) buyProperty(s,id,i);
    else record(s,actorName(s,id)+'保留现金，放弃购入'+spot.name+'。');
  } else if(canUpgrade(s,i,id) && p.cash-upgradePrice(s,i)>=CAST[id].reserve) upgradeProperty(s,id,i);
  else if(spot.type==='fate'||spot.type==='incident') drawFate(s,id,spot.fate);
  else if(spot.type==='chance')drawChance(s,id);
  else if(spot.type==='payout') {
    const amount=spot.amount??45;
    pay(s,HOUSE,id,amount,spot.name+'营业金');
    record(s,actorName(s,id)+'在'+spot.name+'领取 '+money(amount)+'。');
  } else if(spot.type==='hospital'&&repairable(s,id)>=0&&p.cash>=HOSPITAL_FEE) repair(s,id,HOSPITAL_FEE);
  else if(spot.type==='police'&&p.cash>=REPORT_FEE) {
    const target=nextMarkedParcel(s,id);
    if(target!==null) {pay(s,id,HOUSE,REPORT_FEE);clearMarkedTrap(s,target,id);record(s,actorName(s,id)+'支付 '+money(REPORT_FEE)+'，查拆'+tileAt(s,target).name+'的机关。');}
  } else if(spot.type==='shop')buyNpcItem(s,id,shopStock(s));
  if(s.serial===initialSeq)record(s,actorName(s,id)+'停在'+spot.name+'，本次无支出。');
}

function atCompletedDesk(s,id) {
  const tile=s.players[id].pos,parcel=s.parcels[tile];
  const resume={kind:'parade',actor:id,step:'result',tile};
  if(parcel?.owner&&parcel.owner!==id){
    capturePropertyPhoto(s,id,tile);
    if(contractLanding(s,id,parcel.owner,tile,resume))return;
  }
  record(s,actorName(s,id)+'以调教完成状态经过街区，本次只处理照片与主人服务。');
  s.phase=resume;
}

function newNight(s) {
  s.round++;s.landed=null;
  delete s.bonusRollRound;
  delete s.turnStartSeq;
  deliverPhotoMail(s);
  for(const id of RIVAL_SEATS){
    if(!s.players[id].aftermathUntil||s.players[id].aftermathUntil>s.round)continue;
    delete s.players[id].aftermathUntil;
    for(const [key,job] of Object.entries(s.art)){
      if(job.actor!==id||!job.aftermath||job.status!=='queued')continue;
      if(job.url)job.status='ready';
      else delete s.art[key];
    }
    rememberLook(s,id);
  }
  const hold=s.players.player.hold;
  let next=hold?{kind:'held',station:hold}:{kind:'ready'};
  if(s.players.player.detained||s.players.player.effects?.aphrodisiac)next={kind:'skip-move'};
  else if(!hold && [4,7,10].includes(s.round)) {
    const invitation=privateInvitation(s,RIVAL_SEATS[[4,7,10].indexOf(s.round)]);
    if(invitation.kind==='invitation'&&cash(s,PLAYER)>=invitation.price)next=invitation;
  }
  const retries=SEATS.filter(id=>s.players[id].unsold && s.players[id].retryNight<=s.round);
  if(retries.length) {
    s.tasks=[...retries.map(id=>({type:'auction',id})),{type:'resume',phase:next}];
    advance(s);
  } else s.phase=next;
}

function contractWinner(s) {
  return RIVAL_SEATS.every(id=>trainingComplete(s,id))?PLAYER:null;
}

function finishMatch(s,winner) {
  s.phase={kind:'finished'};
  s.tasks=[];
  s.ended=true;
  s.winner=winner;
  if(winner===PLAYER)s.victoryLine=resultRoll(s,VICTORY_LINES.length);
  record(s,winner===PLAYER?'三位邻舍全部调教完成，你赢得本局。':actorName(s,winner)+'赢得本局。');
}

function advance(s) {
  if(s.phase.kind==='parade'&&s.phase.step==='bank-redemption'){
    redeemNpcAtBank(s,s.phase.actor,s.phase.resume);
    return;
  }
  const task=s.tasks.shift();
  if(!task||task.type==='dawn'){newNight(s);return;}
  const id=task.id, after={kind:'parade',actor:id || PLAYER,step:task.type==='move'?'result':'settle'};
  s.phase=after;
  switch(task.type){
    case 'move': {
      const p=s.players[id];
      if(trainingComplete(s,id)){
        const steps=dice(s);
        record(s,actorName(s,id)+'以调教完成状态自动掷出 '+steps+' 点。');
        s.phase={kind:'parade',actor:id,step:'roll',steps,dice:[steps],completed:true};
        if(steps===6&&!task.bonus)s.tasks.unshift({type:'move',id,bonus:true});
        s.tasks.unshift({type:'walk',id,steps,dice:[steps],completed:true});
        return;
      }
      if(task.bonus&&(p.hold||p.detained)){advance(s);return;}
      if(!task.skipRedemption&&!task.bonus)s.turnStartSeq=s.serial;
      if(!task.bonus&&(skipDetained(s,id)||skipForSoloEvent(s,id,after)))return;
      const ticket=task.skipRedemption||task.bonus?null:npcRedemptionTicket(s,id);
      if(ticket?.buyer===PLAYER){
        s.tasks.unshift({...task,skipRedemption:true});
        s.phase={kind:'redeem-offer',actor:id,ticketId:ticket.id,resume:after};
        return;
      }
      if(ticket)redeem(s,id,ticket.id);
      if(p.hold) {
        const station=stationFor(s,p.hold);
        if(p.cash-station.fee>=CAST[id].reserve){pay(s,id,HOUSE,station.fee);delete p.hold;record(s,actorName(s,id)+'支付 '+money(station.fee)+' 提前离开。');}
        else if(attemptRelease(s,id)!==6)return;
      }
      if(!task.bonus)npcArm(s,id);
      const camera=npcTactic(s,id,['clip','patch','fixedDie','doubleDie','fakeDie','aphrodisiac','camera','snare','tripwire','pass']);
      const rolledDice=movementDice(s,id), steps=rolledDice.reduce((total,value)=>total+value,0);
      record(s,actorName(s,id)+(task.bonus?'再掷出 ':'掷出 ')+rolledDice.join(' + ')+(rolledDice.length>1?' = '+steps:'')+' 点。');
      s.phase={kind:'parade',actor:id,step:'roll',steps,dice:rolledDice};
      if(steps===6&&!task.bonus)s.tasks.unshift({type:'move',id,bonus:true});
      s.tasks.unshift({type:'walk',id,steps:movementWithPass(s,id,steps),dice:rolledDice});
      if(camera)cameraPreview(s,id,camera.target,s.phase);
      return;
    }
    case 'walk': {
      const {steps}=task;
      const stop=task.completed?null:moveToStop(s,id,steps);
      if(task.completed)moveCompleted(s,id,steps);
      const tile=s.players[id].pos;
      record(s,actorName(s,id)+(stop?.remaining?'途中经过':'走到')+tileAt(s,tile).name+'。');
      s.phase={kind:'parade',actor:id,step:'move',tile,steps,dice:task.dice,fromBank:!!(task.fromBank||task.continuing)};
      s.tasks.unshift(stop?{...stop,type:stop.kind,id}:{type:'land',id,completed:!!task.completed});
      return;
    }
    case 'shop': {
      if(!task.remaining)springStreetTrap(s,id,task.tile);
      buyNpcItem(s,id,shopStock(s));
      if(task.remaining)s.tasks.unshift({type:'walk',id,steps:task.remaining,continuing:true});
      s.phase={kind:'parade',actor:id,step:task.remaining?'shop':'result',tile:task.tile};
      return;
    }
    case 'confinement': {
      if(!task.remaining)springStreetTrap(s,id,task.tile);
      s.phase={kind:'confinement',actor:id,tile:task.tile,remaining:task.remaining,landing:task.landing,captive:task.captive};
      return;
    }
    case 'bank': {
      const {tile,landing,remaining}=task;
      const after={kind:'parade',actor:id,step:remaining?'bank':'result',tile};
      if(remaining)s.tasks.unshift({type:'walk',id,steps:remaining,continuing:true});
      s.phase=after;
      if(!remaining)springStreetTrap(s,id,tile);
      if(bankLoan(s,id)){
        repayAtBank(s,id,after);
        if(s.phase.kind==='funding'){
          if(bankTickets(s,id).length)s.phase.resume={...after,step:'bank-redemption',resume:after};
        }else redeemNpcAtBank(s,id,after);
      }
      else{
        redeemNpcAtBank(s,id,after);
        const p=s.players[id], owner=s.parcels[landing]?.owner;
        const rent=owner&&owner!==id&&!mortgageSuspendsRent(s,landing)?rentCharge(s,landing,id):0;
        const need=rent+CAST[id].reserve+due(s,id)-p.cash;
        if(need>0){
          s.phase={kind:'bank',actor:id,tile,landing,remaining};
          const options=Object.keys(s.parcels).map(Number).filter(i=>canBorrow(s,i,id))
            .sort((a,b)=>loanTerms(s,a).advance-loanTerms(s,b).advance);
          const mortgage=options.find(i=>loanTerms(s,i).advance>=need)??options.at(-1);
          if(mortgage!==undefined)borrow(s,mortgage,id);
          s.phase=after;
        }
      }
      return;
    }
    case 'land': if(task.completed)atCompletedDesk(s,id);else atDesk(s,id);return;
    case 'loan': {
      const l=s.loans.find(l=>l.id===task.loan && l.status==='active');
      if(!l){advance(s);return;}
      if(cash(s,id)>=l.amount)settleLoan(s,l);
      else s.phase={kind:'funding',actor:id,loanId:l.id,resume:after,reason:tileAt(s,l.tile).name+'到期抵押'};
      return;
    }
    case 'arrears': if(due(s,id))bill(s,id,HOUSE,0,'到期欠款',after);else advance(s);return;
    case 'auction':
      if(s.players[id].unsold){
        auction(s,id,after);
      }else advance(s);
      return;
    case 'resume': s.phase=task.phase;return;
    default: throw Error('未知回合步骤');
  }
}
function finishRound(s) {
  s.tasks=[...RIVAL_SEATS.map(id=>({type:'move',id})),
    ...s.loans.filter(l=>l.status==='active'&&!l.repayAtBank&&l.dueRound<=s.round&&!trainingComplete(s,l.borrower)).map(l=>({type:'loan',id:l.borrower,loan:l.id})),
    ...SEATS.filter(id=>due(s,id)&&!s.players[id].unsold&&!trainingComplete(s,id)).map(id=>({type:'arrears',id})),{type:'dawn'}];
  advance(s);
}
export function autoAction(s) {
  const p=s.phase;
  if(nextTurnAction(s))return null;
  switch(p.kind){
    case 'parade':return {type:'advance'};
    case 'night-review':return {type:'night-next'};
    case 'skip-move':return {type:'skip-move'};
    case 'solo-event':return p.resume?null:{type:'skip-move'};
    case 'confinement':return p.actor!==PLAYER?{type:'confinement-choice',choice:cash(s,p.captive)>=CONFINEMENT_FEE?
      'cash':s.players[p.captive].layers?'clothes':'service'}:null;
    case 'funding':return p.actor!==PLAYER?{type:'fund-auto'}:null;
    case 'auction':return !eligibleBidders(s,p.actor).includes(PLAYER)?{type:'auction',bid:0}:null;
    case 'trade-result':return p.paid?{type:'trade-done'}:null;
    case 'duel-result':return {type:'duel-done'};
    default:return null;
  }
}
function npcFund(s,id) {
  const shortfall=()=>fundingTarget(s)-cash(s,id);
  const tickets=fundingTickets(s,id).sort((a,b)=>a.value-b.value);
  while(shortfall()>0&&tickets.length){
    const enough=tickets.findIndex(t=>t.value>=shortfall());
    const [entry]=tickets.splice(enough<0?tickets.length-1:enough,1);
    transferFundingTicket(s,id,entry.ticket.id);
  }
  const sales=fundingProperties(s,id).filter(p=>p.proceeds>0).map(p=>({
    ...p, relief:p.proceeds+(p.loans.find(l=>l.id===s.phase.loanId)?.amount??0),
  })).sort((a,b)=>a.relief-b.relief);
  while(shortfall()>0&&sales.length){
    const enough=sales.findIndex(p=>p.relief>=shortfall());
    const [sale]=sales.splice(enough<0?sales.length-1:enough,1);
    sellFundingProperty(s,id,sale.tile);
  }
  liquidation(s);
}
export function nextTurnAction(s) {
  const p=s.phase;
  switch(p.kind){
    case 'redeem-result':return {type:'redeem-continue'};
    case 'duel-result':return p.challenger?{type:'duel-done'}:null;
    case 'owned':case 'park':case 'rent-result':case 'end-turn':case 'fate':
      return {type:s.bonusRollRound===s.round&&!s.players[PLAYER].hold&&!s.players[PLAYER].detained?'roll':'next'};
    case 'parade': {
      const next=s.tasks[0];
      const sameTurn=next?.type==='move'&&next.id===p.actor&&(!next.bonus||!s.players[p.actor].hold&&!s.players[p.actor].detained);
      if(p.step==='result'&&!sameTurn)return {type:'advance'};
      return null;
    }
    default:return null;
  }
}
export function servicePrice(s,seller,service) {
  rule(SERVICES[service],'服务不存在');
  const p=s.players[seller];
  return SERVICES[service].price+Math.round((100-p.threshold)/4+shame(s,seller)/p.threshold*20)-Math.min(16,Math.floor(Math.max(0,110-p.cash)/7));
}
const INVITATION_LINES = {
  lan:'我订了楼上靠窗的包厢。你要是想和我单独待一会儿，今晚可以来找我。',
  fei:'今晚的最后一场已经结束了。我在包厢留了一个位置，你来不来？',
  rin:'门外太吵了。我留了个安静的地方，只邀请了你。你愿意进来吗？',
};
function privateInvitation(s,id) {
  if(!RIVAL_SEATS.includes(id)||s.players[id].master===PLAYER||trainingComplete(s,id))return {kind:'ready'};
  const service='intimate';
  return {kind:'invitation',buyer:PLAYER,seller:id,service,price:servicePrice(s,id,service),note:INVITATION_LINES[id]};
}
function enterScene(s,buyer,seller,service,price,invited=false,contract) {
  rule(cash(s,buyer)>=price,'付款方现金不足');
  if(service==='intimate'&&(buyer===PLAYER||contract&&seller===PLAYER)){
    const count=s.serviceCount??0;
    s.phase={kind:'private-scene-setup',buyer,seller,service,price,invited,pose:SCENE_POSE_KEYS[count%SCENE_POSE_KEYS.length],
      ...(contract?{contract,actor:contract.actor,tile:contract.tile}:{})};
  }else beginScene(s,buyer,seller,service,price,invited);
}
function beginScene(s,buyer,seller,service,price,invited=false,sceneOptions={},contract) {
  rule(cash(s,buyer)>=price,'付款方现金不足');
  const name=actorName(s,seller),reserved=s.players[seller].threshold<57;
  const imageKey=service==='intimate'?captureServicePhoto(s,[buyer,seller],{service,...sceneOptions}):undefined;
  s.phase={kind:'private-scene',buyer,seller,service,price,eventId:s.serial+1,...sceneOptions,...(contract?{contract,actor:contract.actor,tile:contract.tile}:{}),
    ...(imageKey?{imageKey}:{}),
    lines:contract?['两人进入包厢。','「这次按契约履行。」','场景结束后继续本轮行动。']:
      [name+'合上包厢的门，先把谈好的价款记在桌边。', reserved?'「窗帘拉好。我喜欢慢一点。」':'「坐近些，今晚的节奏交给我。」',
        SERVICES[service].name+'结束后，两人按约结账。']};
  record(s,contract?'契约免费场景开始。':invited?'你接受了'+name+'的包厢安排。':name+'接受了你的包厢报价。');
}

function settleScene(s,phase) {
  const {buyer,seller,service,price,contract,climax}=phase;
  if(contract){
    recordContractService(s,buyer,seller);
    s.phase=contract.resume;
  }else{
    pay(s,buyer,seller,price,SERVICES[service].name);
    record(s,actorName(s,buyer)+'向'+actorName(s,seller)+'支付 '+money(price)+'，'+SERVICES[service].name+'已履约。');
    reactToService(s,buyer,seller,'paid');
    if(!trainingComplete(s,seller))s.tradedRound=s.round;
    s.phase={kind:'ready'};
  }
  s.serviceCount=(s.serviceCount??0)+1;
  if(service==='intimate')trackService(s,buyer,seller,climax);
}
function negotiate(s,a) {
  rule(s.phase.kind==='ready' && s.tradedRound!==s.round,'本夜暂时不能发起交易');
  const seller=a.other, buyer=PLAYER, price=a.bid;
  rule(RIVAL_SEATS.includes(seller)&&a.direction==='buy'&&a.service==='intimate','请选择对手并发起性交易报价');
  rule(!trainingComplete(s,seller),'调教完成角色只向主人提供免费服务');
  rule(s.players[seller].master!==PLAYER,'请在该角色的人物页发起免费服务');
  rule(Number.isSafeInteger(price)&&price>0&&price<=cash(s,buyer),'报价超过付款人的余额');
  const ask=servicePrice(s,seller,a.service);
  if(price>=ask)enterScene(s,buyer,seller,a.service,price);
  else if(price>=ask*.65)s.phase={kind:'service-counter',buyer,seller,service:a.service,price:ask,bid:price};
  else {
    record(s,actorName(s,seller)+'谢绝了这次包厢报价。');
    s.phase={kind:'trade-result',resume:'ready',seller,service:a.service,bid:price};
  }
}
export function acceptsArtResult(state,key,result) {
  const job=state.art[key];
  if(!job||job.actor===PLAYER||result.attempt!=null&&result.attempt!==(job.attempt??0))return false;
  if(result.masked&&photoWithPrivateOriginal(state,key,job.kind)?.unlocked)return false;
  if(result.blank&&result.url)return result.status==='error'&&job.kind==='portrait'&&job.status==='ready'&&job.url===result.url;
  return job.status==='queued';
}
export function transition(previous, action) {
  const effect=action.type==='use-item'&&itemFor(previous,action.item)?.effect;
  if(['inspect','robe','remote'].includes(effect)){
    rule(itemTargets(previous,action.item).length&&action.target==null,'当前无法使用这件道具');
    action={type:effect==='robe'?'rent':effect,item:action.item};
  }
  const state = structuredClone(previous);
  const phase = state.phase;
  const requirePhase = (...kinds) => rule(kinds.includes(phase.kind), '当前步骤已结算或该动作暂不可用');
  const initialSeq=state.serial;
  switch (action.type) {
    case 'image-settings':
      rule(phase.kind!=='finished','本局已经结算');
      for(const job of Object.values(state.art)){
        if(!job.width&&job.status!=='idle'&&['portrait','mail-photo','solo-photo','property-photo'].includes(job.kind)){
          Object.assign(job,imageSize(state.settings,job.kind==='portrait'?'portrait':'photo'));
        }
      }
      state.settings={...state.settings,...normalizeImageSettings({...state.settings,...action.settings})};
      break;
    case 'chat-send': sendTableChat(state,action); break;
    case 'chat-reply': replyToTableChat(state,action); break;
    case 'chat-ambient': ambientTableChat(state,action); break;
    case 'advance': requirePhase('parade'); advance(state); break;
    case 'fund-auto': requirePhase('funding');rule(phase.actor!==PLAYER,'请选择筹款方式');npcFund(state,phase.actor);break;
    case 'fund-sell-property':
    case 'fund-transfer-ticket':
      requirePhase('funding');
      rule(phase.actor===PLAYER&&cash(state,PLAYER)<fundingTarget(state),'当前账单无需继续筹款');
      if(action.type==='fund-sell-property')sellFundingProperty(state,PLAYER,action.tile);
      else transferFundingTicket(state,PLAYER,action.id);
      break;
    case 'fund-rent':
      requirePhase('rent');
      state.phase={kind:'funding',actor:PLAYER,
        reason:tileAt(state,phase.tile).name+'租金',
        rentTile:phase.tile,rentAmount:rentCharge(state,phase.tile),resume:phase};
      break;
    case 'fund-close': {
      requirePhase('funding');rule(phase.actor===PLAYER,'当前为对手行动');
      if(phase.rentTile!=null) {
        const tile=phase.rentTile;
        if(cash(state,PLAYER)>=fundingTarget(state)){state.phase=phase.resume;break;}
        settlePlayerRent(state,tile);
      }
      liquidation(state);
      break;
    }

    case 'pawn-invite': {
      requirePhase('pawn-invite');
      state.phase=phase.resume;
      if(action.accept)pawn(state,phase.actor,PLAYER);
      else state.phase.declined=true;
      break;
    }
    case 'redeem-offer':
      requirePhase('redeem-offer','redeem-counter');
      if(action.accept){
        const ticket=state.tickets.find(t=>t.id===phase.ticketId);
        rule(ticket?.buyer===PLAYER,'这张当票不在你手里');
        rule(npcRedemptionLimit(state,ticket)>=(phase.counter??ticket.redeem),'对方目前无法支付这笔赎价');
        redeem(state,phase.actor,ticket.id,phase.counter);
        if(phase.kind==='redeem-counter'){
          state.phase={...phase,kind:'redeem-result',paid:phase.counter};
          break;
        }
      }else record(state,'你暂留'+actorName(state,phase.actor)+'的当票。');
      state.phase=phase.resume;
      break;
    case 'redeem-counter': {
      requirePhase('redeem-offer');
      const ticket=state.tickets.find(t=>t.id===phase.ticketId&&t.buyer===PLAYER&&t.seller===phase.actor&&t.status==='active');
      rule(ticket,'这张当票已结清或不在你手里');
      const price=action.price;
      rule(Number.isSafeInteger(price)&&price>ticket.redeem&&price<=cash(state,phase.actor),'还价须高于原赎价，且不超过对方现金');
      const counter=npcRedemptionLimit(state,ticket);
      if(price<=counter){
        redeem(state,phase.actor,ticket.id,price);
        state.phase={...phase,kind:'redeem-result',paid:price};
      }else{
        const offer=Math.max(ticket.redeem,counter);
        record(state,actorName(state,phase.actor)+'谢绝 '+money(price)+' 的赎价，最后出 '+money(offer)+'。');
        state.phase={...phase,kind:'redeem-counter',asked:price,counter:offer};
      }
      break;
    }
    case 'redeem-continue':
      requirePhase('redeem-result');
      state.phase=phase.resume;
      break;
    case 'auction': {
      requirePhase('auction');
      closeAuction(state,action.bid);
      break;
    }
    case 'pawn-clothes':
      requirePhase('ready','rent','funding','purchase');
      rule(phase.kind!=='funding'||phase.actor===PLAYER,'当前为对手筹款');
      rule(RIVAL_SEATS.includes(action.buyer)||action.buyer===HOUSE,'请选择同桌角色或银行收当');
      rule(phase.kind!=='funding'||cash(state,PLAYER)<fundingTarget(state),'当前账单无需继续筹款');
      pawn(state,PLAYER,action.buyer);break;
    case 'contract-redeem':
      requirePhase('ready');
      redeemContractPlayer(state);
      break;
    case 'redeem': requirePhase('ready','hospital');redeem(state,PLAYER,action.id);break;
    case 'buy-clothing': buyClothing(state,action.seller);break;
    case 'service': negotiate(state,action);break;
    case 'contract-service':
      requirePhase('ready');
      rule(state.players[action.seller]?.master===PLAYER&&
        (trainingComplete(state,action.seller)||state.tradedRound!==state.round),'本夜不能发起这项免费服务');
      if(!trainingComplete(state,action.seller))state.tradedRound=state.round;
      enterScene(state,PLAYER,action.seller,'intimate',0,false,{resume:{kind:'ready'},actor:PLAYER});
      break;
    case 'service-reply':
      requirePhase('service-counter','invitation');
      if(action.accept)enterScene(state,phase.buyer,phase.seller,phase.service,phase.price,phase.kind==='invitation');
      else state.phase={kind:'ready'};break;
    case 'scene-configure': {
      requirePhase('private-scene-setup');
      const customPose=action.pose==='custom'?normalizeCustomScenePose(action.customPose):null;
      const pose=action.pose??phase.pose??DEFAULT_SCENE_POSE;
      rule((customPose||Object.hasOwn(SCENE_POSES,pose))&&typeof action.climax==='boolean','请选择有效的场景动作');
      const sceneOptions={...(customPose?{customPose}:{pose}),climax:action.climax};
      beginScene(state,phase.buyer,phase.seller,phase.service,phase.price,phase.invited,sceneOptions,phase.contract);
      break;
    }
    case 'scene-lines':
      requirePhase('private-scene');rule(!phase.written && Array.isArray(action.lines) && action.lines.length===3 && action.lines.every(l=>typeof l==='string' && l.trim() && l.length<=70),'场景已经更新');
      phase.lines=action.lines;phase.written=true;break;
    case 'scene-end':
      requirePhase('private-scene');
      settleScene(state,phase);
      break;
    case 'view-mail-photo': {
      const mail=state.mail?.find(entry=>entry.id===action.id&&!entry.rejected);
      const job=mail&&state.art[mail.id];
      rule(phase.kind!=='finished'&&job?.status==='idle','这张写真已在处理');
      rule(!photoMailBusy(state,mail.id),'请先等当前这张写真完成');
      Object.assign(job,imageSize(state.settings,'photo'));
      job.status='queued';
      break;
    }
    case 'mail-note':
    case 'mail-note-retry': {
      const mail=state.mail?.find(entry=>entry.id===action.id);
      rule(mail&&!mail.note&&phase.kind!=='finished','这封信的留言已处理');
      if(action.type==='mail-note-retry'){
        rule(mail.noteError,'留言正在生成');
        delete mail.noteError;
        mail.noteAttempt=(mail.noteAttempt??0)+1;
      }else{
        rule((mail.noteAttempt??0)===action.attempt&&!mail.noteError,'留言已更新');
        if(action.note&&typeof action.note==='string'&&action.note.length<=100)mail.note=action.note;
        else mail.noteError=true;
      }
      break;
    }
    case 'unlock-photo':
    case 'reject-photo': {
      const mail=state.mail?.find(entry=>entry.id===action.id);
      rule(phase.kind!=='finished'&&mail&&!mail.unlocked&&!mail.rejected,'这封写真已处理');
      const job=state.art[mail.id];
      if(action.type==='unlock-photo'){
        rule(job?.status==='ready','写真尚未就绪');
        buyPhoto(state,mail,mail.actor,'私人写真');
        addTraining(state,mail.actor,5,'你解锁写真');
      }else{
        mail.rejected=true;
        if(job?.status==='queued'||job?.status==='idle')job.status='rejected';
        record(state,'你归档了'+actorName(state,mail.actor)+'的写真私信。');
      }
      break;
    }
    case 'unlock-property-photo':
    case 'reject-property-photo': {
      const photo=state.propertyPhotos?.find(entry=>entry.id===action.id);
      rule(phase.kind!=='finished'&&isPricedPropertyPhoto(photo)&&!photo.unlocked&&!photo.rejected,'这张地产照已处理');
      rule(RIVAL_SEATS.includes(photo.owner),'找不到拍摄时的地主');
      const job=state.art[photo.id];
      const label=tileAt(state,photo.tile).name+'的'+(photo.propertyLevel===3?'裸照':'走光照');
      if(action.type==='unlock-property-photo'){
        rule(job?.status==='ready'&&job.url,'照片尚未就绪');
        buyPhoto(state,photo,photo.owner,label);
      }else{
        photo.rejected=true;
        if(job?.status==='queued')job.status='rejected';
        record(state,'你将'+label+'收进「已拒绝」。');
      }
      break;
    }
    case 'art-sync': {
      for(const [key,result] of Object.entries(action.results)){
        const job=state.art[key];
        if(!acceptsArtResult(state,key,result))continue;
        if(result.status==='ready'){
          rule(/^\/game-media\/midnight-street\/[\w-]+\/[\w-]+\.png$/.test(result.url),'图片地址无效');
          job.url=result.url;job.status='ready';delete job.error;delete job.blank;
          if(job.kind==='mail-photo')job.readyAttempt=job.attempt;
        }else if(result.status==='error'){
          job.status='error';job.error=String(result.error||'生成失败').slice(0,180);
          if(result.blank){
            job.blank=true;
            if(result.url)delete job.url;
          }
        }
      }
      break;
    }
    case 'art-retry': {
      const job=state.art[action.key];
      rule(job?.status==='error'&&RIVAL_SEATS.includes(job.actor),'此图无需重试');
      rule(!photoWithPrivateOriginal(state,action.key,job.kind)?.rejected,'这张照片已归档');
      if(job.kind==='mail-photo')rule(!photoMailBusy(state,action.key),'请先等当前这张写真完成');
      job.status='queued';job.attempt=(job.attempt??0)+1;delete job.error;delete job.blank;break;
    }
    case 'art-regenerate': {
      const actor=action.actor;
      rule(RIVAL_SEATS.includes(actor),'此角色没有立绘');
      const url=portraitURL(state,actor);
      const key=artKey(state,actor);
      rule(url&&state.art[key]?.status!=='queued','立绘尚未就绪');
      rememberLook(state,actor);
      const job=state.art[key];
      job.status='queued';job.attempt=(job.attempt??0)+1;
      job.url=url;delete job.error;delete job.blank;break;
    }
    case 'contract-look': {
      const {actor,level:outfit}=action;
      rule(RIVAL_SEATS.includes(actor)&&state.players[actor].master===PLAYER,'仅当前主人可设置契侍立绘');
      rule(Number.isInteger(outfit)&&outfit>=0&&outfit<=CONTRACT_OUTFIT,'立绘档位无效');
      state.players[actor].contractLook=outfit;
      rememberLook(state,actor);
      break;
    }
    case 'photo-regenerate': {
      const key=action.key;
      const job=Object.hasOwn(state.art,key)?state.art[key]:null;
      const visible=job?.kind==='property-photo'?state.propertyPhotos?.some(photo=>photo.id===key):
        job?.kind==='solo-photo'?state.soloPhotos?.some(photo=>photo.id===key):
        job?.kind==='mail-photo'?state.mail?.some(photo=>photo.id===key&&photo.unlocked&&!photo.rejected):
        state.privateScenes?.some(photo=>photo.id===key)||
          job?.kind==='confinement-photo'&&phase.kind==='confinement-scene'&&phase.imageKey===key;
      rule(visible&&job.status!=='queued'&&(job.url||job.status==='error'),'这张照片暂时无法重新生成');
      const property=job.kind==='property-photo'&&state.propertyPhotos.find(photo=>photo.id===key);
      rule(!property||propertyPhotoUnlocked(property),'请先解锁照片');
      if(job.kind==='mail-photo')rule(!photoMailBusy(state,key),'请先等当前这张写真完成');
      job.status='queued';job.attempt=(job.attempt??0)+1;
      delete job.error;delete job.blank;break;
    }

    case 'offer':
      if(action.deal?.command==='strip')buyClothing(state,action.seller);
      else offer(state, action);
      break;
    case 'reply':
      requirePhase('counter');
      replyToCounter(state, action.accept);
      break;
    case 'trade-done':
      requirePhase('trade-result');
      state.phase = { kind: phase.resume };
      break;
    case 'skip-move':
      requirePhase('skip-move','solo-event');
      rule(!phase.resume,'当前回合已跳过');
      state.turnStartSeq=state.serial;
      if(skipDetained(state,PLAYER))state.phase={kind:'end-turn'};
      else if(!skipForSoloEvent(state,PLAYER,{kind:'end-turn'})){
        const station=state.players.player.hold;
        state.phase=station?{kind:'held',station}:{kind:'ready'};
      }
      break;
    case 'photo-continue':
      requirePhase('camera-preview','solo-event');
      rule(phase.resume,'没有可继续的操作');
      state.phase=phase.resume;
      break;
    case 'confinement-choice':
      requirePhase('confinement');
      rule(phase.actor===PLAYER||autoAction(state)?.choice===action.choice,'由地产主人选择');
      resolveCaptivity(state,phase,action.choice,phase.actor===PLAYER&&action.climax===true);
      break;
    case 'confinement-end':
      requirePhase('confinement-scene');
      reactToService(state,phase.actor,phase.captive,'confinement');
      trackService(state,phase.actor,phase.captive,phase.climax);
      record(state,actorName(state,phase.captive)+'完成囚禁服务。');
      if(!state.privateScenes?.some(photo=>photo.id===phase.imageKey))delete state.art[phase.imageKey];
      releaseCaptive(state,phase.captive,'已解除囚禁。');
      continueConfinement(state,phase);
      break;
    case 'roll': {
      const bonus=nextTurnAction(state)?.type==='roll';
      if(!bonus){
        requirePhase('ready');
        if(state.players[PLAYER].tacticRound!==state.round)state.turnStartSeq=state.serial;
      }
      delete state.bonusRollRound;
      const rolls=movementDice(state,PLAYER);
      const steps=rolls.reduce((total,value)=>total+value,0);
      state.lastRoll = steps;
      state.lastDice = rolls;
      const stop=moveToStop(state,PLAYER,movementWithPass(state,PLAYER,steps)), tile=state.players[PLAYER].pos;
      state.landed = tile;
      if(steps===6&&!bonus)state.bonusRollRound=state.round;
      record(state, `你${bonus?'再':''}掷出 ${rolls.join(' + ')}${rolls.length>1?' = '+steps:''} 点，${stop?.remaining?'途中经过':'到达'}${tileAt(state,tile).name}。`);
      landPlayer(state,tile,stop);
      break;
    }
    case 'bank-leave': {
      requirePhase('bank');
      continuePlayer(state,phase);
      break;
    }
    case 'bank-redeem':
      requirePhase('bank');
      rule(!state.loans.some(l=>l.id===phase.repaymentId&&l.status==='active'),'请先结算到期的银行借款');
      rule(bankTickets(state,PLAYER).some(t=>t.id===action.id),'这张当票不能在银行赎回');
      redeem(state,PLAYER,action.id);
      break;
    case 'property-upgrade':
      requirePhase('upgrade');
      rule(phase.tile===state.players[PLAYER].pos,'停在自己的地产上才可升级');
      if(action.buy)upgradeProperty(state,PLAYER,phase.tile);
      state.phase={kind:'owned',tile:phase.tile};
      break;
    case 'purchase':
      requirePhase('purchase');
      if (action.buy) buyProperty(state, PLAYER, phase.tile);
      else record(state,'你放弃购入'+tileAt(state,phase.tile).name+'。');
      state.phase = { kind: 'end-turn' };
      break;
    case 'rent': {
      requirePhase('rent');
      settlePlayerRent(state,phase.tile,action);
      break;
    }
    case 'inspect': {
      requirePhase('rent','street-trap','rope-trap');
      const street=phase.kind==='street-trap';
      const trap=street?markedStreetTrap(state,phase.tile,PLAYER):state.parcels[phase.tile]?.trap;
      const item=defenseItem(state,'inspect',action.item);
      rule(trap&&item,'当前没有可拆除的机关，或缺少拆机关道具');
      const name=street?itemFor(state,trap.item).name:TRAPS[trap].name;
      addItem(state,PLAYER,item,-1);
      record(state,'你用'+itemFor(state,item).name+'拆掉了'+tileAt(state,phase.tile).name+'的'+name+'。');
      if(street){
        delete state.streetTraps[phase.tile];
        landPlayer(state,phase.tile,phase.stop??phase.bank);
      }else if(phase.kind==='rope-trap'){
        state.parcels[phase.tile].trap=null;
        state.phase=land(state,phase.tile);
      }else{
        state.phase={...phase,inspected:trap};
        state.parcels[phase.tile].trap=null;
      }
      break;
    }
    case 'trigger-street-trap':
      requirePhase('street-trap');
      springStreetTrap(state,PLAYER,phase.tile);
      landPlayer(state,phase.tile,phase.stop??phase.bank);
      break;
    case 'trigger-rope-trap':
      requirePhase('rope-trap');
      springTrap(state,PLAYER,phase.tile);
      state.phase=land(state,phase.tile);
      break;
    case 'duel-start':
      requirePhase('rent', 'stage');
      if (phase.kind === 'rent') enterDuel(state, state.parcels[phase.tile].owner, 'rent', phase.tile);
      else {
        rule(stageOpponents(state).includes(action.opponent),'请选择有衣物可押且未留置的对手');
        enterDuel(state, action.opponent, 'cash');
      }
      break;
    case 'duel-roll':
      requirePhase('duel');
      rule(phase.yours==null&&phase.theirs==null,'双方已经掷过盲骰');
      phase.yours=dice(state);
      phase.theirs=dice(state);
      break;
    case 'remote': {
      requirePhase('duel');
      rule(phase.yours!=null&&phase.theirs!=null,'请先掷盲骰');
      rule(!phase.usedRemote, '这局已经用过道具');
      const item=defenseItem(state,'remote',action.item);
      rule(item,'没有可用的遥控震动器');
      addItem(state,PLAYER,item,-1);
      phase.usedRemote = true;
      record(state,'你使用'+itemFor(state,item).name+'，直接赢得盲骰。');
      resolveDuel(state,PLAYER);
      break;
    }
    case 'duel-reveal':
      requirePhase('duel');
      rule(phase.yours!=null&&phase.theirs!=null,'请先掷盲骰');
      resolveDuel(state);
      break;
    case 'duel-done':
      requirePhase('duel-result');
      state.phase = typeof phase.resume==='string'?{kind:phase.resume}:phase.resume;
      break;
    case 'pass':
      requirePhase('owned', 'stage', 'shop', 'rent-result', 'fate', 'hospital', 'police', 'park');
      if(phase.kind==='shop')continuePlayer(state,phase);
      else state.phase = { kind: 'end-turn' };
      break;
    case 'release': {
      requirePhase('held');
      const station = stationFor(state,phase.station);
      pay(state, PLAYER, 'bank', station.fee);
      delete state.players[PLAYER].hold;
      record(state, `你付了 ${money(station.fee)} ${station.release}。`);
      state.phase = { kind: 'ready' };
      break;
    }
    case 'release-roll': {
      requirePhase('held');
      state.turnStartSeq=state.serial;
      const roll=attemptRelease(state,PLAYER);
      state.phase={kind:'release-result',station:phase.station,roll};
      break;
    }
    case 'release-continue':
      requirePhase('release-result');state.phase={kind:phase.roll===6?'ready':'end-turn'};break;
    case 'stay':
      requirePhase('held');
      state.turnStartSeq=state.serial;
      skipHeldTurn(state, PLAYER);
      state.phase = { kind: 'end-turn' };
      break;
    case 'wardrobe':
      requirePhase('hospital');
      repair(state,PLAYER,HOSPITAL_FEE);
      state.phase = { kind: 'end-turn' };
      break;
    case 'report': {
      requirePhase('police');
      const tile = nextMarkedParcel(state);
      rule(tile !== null, '街上没有可查处的机关');
      pay(state, PLAYER, 'bank', REPORT_FEE);
      clearMarkedTrap(state,tile,PLAYER);
      record(state, `风纪室拆除了${tileAt(state,tile).name}的机关。`);
      state.phase = { kind: 'end-turn' };
      break;
    }
    case 'loan':
      phase.borrowedId=borrow(state,action.tile).id;
      break;
    case 'repay': {
      requirePhase('ready', 'bank', 'rent');
      const loan = loansFor(state, PLAYER).find(entry => entry.id === action.id&&!entry.repayAtBank);
      rule(loan && cash(state, PLAYER) >= loan.amount, '还款余额不足');
      settleLoan(state, loan);
      break;
    }
    case 'arm': {
      requirePhase('ready');
      rule(Object.hasOwn(TRAPS,action.trap),'机关不存在');
      armProperty(state,PLAYER,action.tile,action.trap);
      break;
    }
    case 'remove-trap': {
      requirePhase('ready');
      const parcel=state.parcels[action.tile];
      rule(parcel?.owner===PLAYER&&Object.hasOwn(TRAPS,parcel.trap),'仅可拆除自己的地产机关');
      record(state,'你拆除了'+tileAt(state,action.tile).name+'的'+TRAPS[parcel.trap].name+'，布置费不退。');
      parcel.trap=null;
      break;
    }
    case 'shop-leave':
      requirePhase('shop');
      continuePlayer(state,phase);
      break;
    case 'shop': {
      requirePhase('shop');
      rule(phase.stock?.includes(action.item)&&itemEnabled(state,action.item),'本次商店没有这件商品');
      const {name,price}=itemFor(state,action.item);
      pay(state,PLAYER,HOUSE,price);
      addItem(state, PLAYER, action.item, 1);
      record(state,'你花了 '+money(price)+'，买下'+name+'。');
      continuePlayer(state,phase);
      break;
    }
    case 'use-item':
      if(phase.kind==='ready'&&state.players[PLAYER].tacticRound!==state.round)state.turnStartSeq=state.serial;
      if(useTactic(state,PLAYER,action.item,action.target))cameraPreview(state,PLAYER,action.target,phase);
      break;
    case 'event-ready':
      requirePhase('event-wait');
      state.phase=drawChance(state,PLAYER,phase.resume);
      break;
    case 'event-choice':
      requirePhase('event');
      useEvent(state, action.id);
      break;
    case 'next':
      requirePhase('end-turn','owned','park','rent-result','fate');
      rule(nextTurnAction(state).type==='next','掷出 6 点后还可以再掷一次');
      finishRound(state);
      break;
    case 'night-next':
      requirePhase('night-review');
      newNight(state);
      break;
    default:
      throw new Error('动作无效');
  }
  for(const id of SEATS){
    const detention=state.players[id].detained;
    if(detention&&state.parcels[detention.tile]?.owner!==detention.owner){
      releaseCaptive(state,id,'因地产易主提前解除囚禁。');
    }
  }
  autoRedeemContracts(state);
  if(state.phase.kind!=='finished'){
    settleVoluntaryContracts(state);
    const winner=contractWinner(state);
    if(winner)finishMatch(state,winner);
  }
  if(state.serial>initialSeq) {
    const lines=state.history.filter(e=>e.seq>initialSeq).map(e=>e.text);
    const deltas=[];
    for(const id of SEATS) {
      const before=previous.players[id],after=state.players[id],parts=[];
      const delta=after.cash-before.cash;
      if(delta)parts.push('现金 '+(delta>0?'+':'')+money(delta)+' → '+money(after.cash));
      for(const [key,item] of Object.entries(itemsFor(state))) {
        const count=(after.items[key]||0)-(before.items[key]||0);
        if(count)parts.push(item.name+' '+(count>0?'+':'')+count);
      }
      if(before.layers!==after.layers){
        const {levels}=wardrobeFor(id);
        parts.push(levels[level(previous,id)]+' → '+levels[level(state,id)]);
      }
      if(parts.length)deltas.push(actorName(state,id)+'：'+parts.join(' · '));
    }
    state.receipt=[...lines,...deltas];
    if(deltas.length){
      state.reports??=[];
      state.reports.push({seq:state.serial,round:state.round,lines,deltas});
    }
  }

  flushReactions(state);
  return state;
}
