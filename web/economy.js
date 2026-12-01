import { CAST, HOUSE, LOAN, PLAYER, SEATS, money, propertyValue, rentAt, rule, tileAt, wardrobeFor } from './catalog.js';
import { imageSize, itemFor } from './settings.js';
import { queueReaction } from './table-chat.js';

export function actorName(s, id) {
  return id === HOUSE ? '会所' : s.guests?.[id]?.name || CAST[id]?.name || '来宾';
}
export function record(s, text) {
  s.serial = (s.serial || 0) + 1;
  s.history.push({ round: s.round, seq: s.serial, text });
}
function outstanding(s,id) { return s.arrears.filter(d => d.borrower === id); }
export function due(s,id) { return outstanding(s,id).reduce((n,d) => n + d.amount,0); }
export function accountBalance(s,id) { return s.players[id].cash-due(s,id); }
export const trainingComplete=(s,id)=>id!==PLAYER&&training(s,id)>=100;
export function paymentRecipient(s,id) {
  if(id===HOUSE)return HOUSE;
  return trainingComplete(s,id)?s.players[id].master??HOUSE:id;
}

function credit(s,id,amount,source,reason) {
  if(id===HOUSE||!amount)return {debtPaid:0,cashAdded:0};
  const p=s.players[id],beforeCash=p.cash,beforeDue=due(s,id);
  p.cash+=amount;
  clearDebts(s,id,p.cash);
  return {debtPaid:beforeDue-due(s,id),cashAdded:p.cash-beforeCash};
}

export function pay(s, from, to, amount, reason) {
  rule(Number.isSafeInteger(amount) && amount >= 0, '付款金额无效');
  rule(from===HOUSE||!trainingComplete(s,from),'调教完成角色的资金已冻结');
  if(from!==HOUSE)clearDebts(s,from,s.players[from]?.cash??0);
  rule(from === HOUSE || s.players[from]?.cash >= amount, '现金不足');
  if (from !== HOUSE) s.players[from].cash -= amount;
  const recipient=paymentRecipient(s,to);
  const receipt=recipient!==HOUSE?credit(s,recipient,amount,from,reason):null;
  if(amount&&from!==recipient&&(reason||s.players[from]&&s.players[recipient])){
    queueReaction(s,from,'paid',recipient,amount,reason);
    queueReaction(s,recipient,'received',from,amount,reason,receipt?.debtPaid?{debtPaid:receipt.debtPaid,cashAdded:receipt.cashAdded}:undefined);
  }
  return recipient;
}
export function addItem(s, id, item, amount) {
  const p = s.players[id];
  rule(itemFor(s,item) && (p.items[item] || 0) + amount >= 0, '这件道具不足');
  p.items[item] = (p.items[item] || 0) + amount;
}
export function level(s, id) { return 5 - s.players[id].layers; }
export function shame(s, id) { return level(s, id) * 20; }
export function garment(s, id) { return wardrobeFor(id).pieces[level(s,id)] || '无可出当衣物'; }
export const PORTRAIT_SUFFIX = '-hd-v3';
export const CONTRACT_OUTFIT=6;
export const portraitLevel=(s,id)=>s.players[id].master?(s.players[id].contractLook??CONTRACT_OUTFIT):level(s,id);
export const portraitLabel=(s,id)=>portraitLevel(s,id)===CONTRACT_OUTFIT?'契侍':wardrobeFor(id).levels[portraitLevel(s,id)];
export const hasAftermath=(s,id)=>s.players[id].aftermathUntil>s.round;
export const artKey = (s,id,outfitLevel=portraitLevel(s,id),aftermath=hasAftermath(s,id)) =>
  id+'-'+s.players[id].look+'-'+outfitLevel+(aftermath?'-aftermath':'')+PORTRAIT_SUFFIX;
export function portraitURL(s,id,outfitLevel=portraitLevel(s,id)) {
  const key=artKey(s,id,outfitLevel), url=s.art[key]?.url;
  if(url)return url;
  if(hasAftermath(s,id)&&s.art[artKey(s,id,outfitLevel,false)]?.url)return s.art[artKey(s,id,outfitLevel,false)].url;
  if(s.phase.kind!=='finished')return undefined;
  const legacy=key.slice(0,-PORTRAIT_SUFFIX.length);
  return s.art[legacy+'-hd-v2']?.url || s.art[legacy+'-hd']?.url || s.art[legacy+(outfitLevel===3?'-v2':'')]?.url;
}
export function displayedPortrait(s,id) {
  const level=portraitLevel(s,id), target=artKey(s,id,level), normal=artKey(s,id,level,false);
  const direct=[target,normal].find(key=>s.art[key]?.url);
  if(direct)return {key:direct,url:s.art[direct].url,level};
  for(let distance=1;distance<=CONTRACT_OUTFIT;distance++){
    for(const candidate of [level-distance,level+distance]){
      if(candidate<0||candidate>CONTRACT_OUTFIT||candidate===CONTRACT_OUTFIT&&!s.players[id].master)continue;
      const key=artKey(s,id,candidate,false);
      if(s.art[key]?.url)return {key,url:s.art[key].url,level:candidate};
    }
  }
  const url=portraitURL(s,id,level);
  return url?{key:target,url,level}:null;
}
export function rememberLook(s, id) {
  if (id === PLAYER) return;
  const outfit=portraitLevel(s,id);
  const job={kind:'portrait',actor:id,level:outfit,look:s.players[id].look,status:'queued',...imageSize(s.settings,'portrait')};
  s.art[artKey(s,id,outfit,false)]??=job;
  if(hasAftermath(s,id))s.art[artKey(s,id,outfit,true)]??={...job,aftermath:true};
}
function dress(s, id) {
  const p = s.players[id];
  const lastMissing = p.closet.findLastIndex(piece => piece !== 'home');
  p.layers = 4 - lastMissing;
  rememberLook(s, id);
}
export function strip(s, id, destination = 'lost', card) {
  const p = s.players[id], index = level(s, id);
  if (index === 5) return;
  p.closet[index] = destination;
  if(card)(p.cardLosses??={})[index]=card;
  dress(s, id);
  const {pieces,levels}=wardrobeFor(id);
  record(s, actorName(s, id) + '脱下' + pieces[index] + '，当前为' + levels[level(s, id)] + '。');
  addTraining(s,id,5,'脱下'+pieces[index]);
  queueReaction(s,id,'clothes',null,index);
}
export function training(s,id) { return s.players[id].training??0; }
export function addTraining(s,id,amount,reason) {
  if(id===PLAYER)return;
  const before=training(s,id), after=Math.min(100,before+amount);
  if(after===before)return;
  s.players[id].training=after;
  record(s,actorName(s,id)+'因'+reason+'增加 '+(after-before)+' 点调教值（'+after+'/100）。');
}
export function repairable(s, id) { return s.players[id].closet.lastIndexOf('lost'); }
export function repair(s, id, fee, withItem) {
  const index = repairable(s, id);
  rule(index >= 0, '没有可修补的衣物，已出当衣物需向买家赎回');
  const piece=wardrobeFor(id).pieces[index];
  pay(s, id, HOUSE, fee, '修补'+piece);
  s.players[id].closet[index] = 'home';
  if(s.players[id].cardLosses)delete s.players[id].cardLosses[index];
  dress(s, id);
  const method=withItem?'使用'+withItem:fee?'向护理室支付 '+money(fee):'请裁缝帮忙';
  record(s, actorName(s, id) + method + '，修补了' + piece + '。');
}
const pawnValue = index => index>=0&&index<5?200:0;
export function pawnPrice(s, id) { return pawnValue(level(s,id)); }
export function pawnBuyers(s, id) {
  const price = pawnPrice(s, id);
  return price ? SEATS.filter(other => other !== id && !trainingComplete(s,other) && s.players[other].cash >= price) : [];
}
function recordTicket(s,id,buyer,terms) {
  const ticket={id:++s.ticketSeq,seller:id,buyer,index:level(s,id),status:'active',...terms};
  s.tickets.push(ticket);
  strip(s, id, 'pawned');
  return ticket;
}
export function takeGarment(s,id,buyer,source,sourceLabel) {
  const price=pawnPrice(s,id), piece=garment(s,id);
  rule(price>0&&buyer!==id&&SEATS.includes(buyer),'对方身上已经没有可取走的衣物');
  recordTicket(s,id,buyer,{price:0,redeem:price,source,sourceLabel});
  record(s,actorName(s,buyer)+'通过'+sourceLabel+'取得'+actorName(s,id)+'的'+piece+'，赎价 '+money(price)+'。');
}
export function clothingOffer(s,seller) {
  const price=pawnPrice(s,seller), threshold=s.players[seller].threshold;
  return {price, redeem:Math.ceil(price*11/10), piece:garment(s,seller),
    expectedShame:Math.min(100,shame(s,seller)+20), threshold};
}
export function pawn(s, id, buyer, { purchase=false, declined=false }={}) {
  const price=pawnPrice(s,id), piece=garment(s,id);
  rule(!trainingComplete(s,id),'调教完成角色不再参与交易');
  const buyers=pawnBuyers(s,id).filter(other=>other!==PLAYER||!declined);
  const bank=buyer===HOUSE;
  rule(price>0&&(bank?!buyers.length:buyers.includes(buyer)),'买家现金不足或没有可典当衣物');
  const verb=purchase?'购买':'收当';
  pay(s,buyer,id,price,verb+piece);
  const ticket=recordTicket(s,id,buyer,bank?{price,redeem:price,redeemAtBank:true}:{price,redeem:clothingOffer(s,id).redeem,
    ...(purchase?{source:'purchase',sourceLabel:'购买衣物'}:{})});
  const remaining=s.phase.kind==='funding'&&s.phase.actor===id
    ? '，还差 '+money(Math.max(0,fundingTarget(s)-s.players[id].cash))
    : '';
  record(s, (bank?'银行':actorName(s,buyer))+'付给'+actorName(s,id)+' '+money(price)+'，'+verb+piece+'，'+
    (bank?'到银行赎回 ':'赎价 ')+money(ticket.redeem)+remaining+'。');
}
export function redeem(s, id, ticketId, agreedPrice) {
  rule(!trainingComplete(s,id),'调教完成角色的衣物状态已冻结');
  const t = s.tickets.find(row => row.id === ticketId && row.seller === id && row.status === 'active');
  rule(t && s.players[id].closet[t.index] === 'pawned', '当票已结清');
  rule(!t.redeemAtBank||s.phase.kind==='bank'&&(s.phase.actor??PLAYER)===id, '这件衣物须到银行赎回');
  const price = agreedPrice ?? t.redeem;
  rule(Number.isSafeInteger(price) && price >= t.redeem, '赎价低于当票约定');
  const {pieces,levels}=wardrobeFor(id);
  const holder=t.redeemAtBank?'银行':actorName(s,t.buyer);
  pay(s, id, t.buyer, price, (t.redeemAtBank?'到银行':'')+'赎回'+pieces[t.index]);
  t.status = 'redeemed';
  if (price !== t.redeem) t.redeemedFor = price;
  s.players[id].closet[t.index] = 'home';
  dress(s, id);
  record(s, actorName(s, id) + '付给' + holder + ' ' + money(price) + '，赎回' + pieces[t.index] + '，现为' + levels[level(s, id)] + '。');
}
export function pledged(s, tile) { return s.loans.some(l => l.tile === tile && l.status === 'active'); }
export function mortgageSuspendsRent(s, tile) {
  return s.loans.some(l => l.tile === tile && l.status === 'active' && l.suspendsRent);
}
export function loansFor(s, id) { return s.loans.filter(l => l.borrower === id && l.status === 'active'); }
export function bankLoan(s,id) { return loansFor(s,id).find(l=>l.repayAtBank); }
export function loanTerms(s, tile) {
  const advance = Math.floor(propertyValue(s,tile)*LOAN.advanceRate);
  return {advance,amount:advance+Math.ceil(advance*LOAN.feeRate)};
}
export function fundingTarget(s) {
  const {actor,rentTile,rentAmount,loanId}=s.phase;
  const loan=s.loans.find(l=>l.id===loanId&&l.status==='active');
  return due(s,actor)+(rentTile!=null?(rentAmount??rentAt(s,rentTile)):0)+(loan?.amount??0);
}
export function fundingProperties(s, id) {
  return Object.entries(s.parcels).flatMap(([key,parcel])=>{
    if(parcel.owner!==id)return [];
    const tile=Number(key), value=propertyValue(s,tile);
    const loans=s.loans.filter(l=>l.tile===tile&&l.status==='active');
    if(loans.some(l=>l.borrower!==id))return [];
    const debt=loans.reduce((sum,l)=>sum+l.amount,0);
    return [{tile,value,debt,proceeds:value-debt,loans}];
  });
}
export function fundingTickets(s, id) {
  return s.tickets.filter(t=>t.status==='active'&&t.buyer===id&&t.seller!==id&&pawnValue(t.index)&&
    s.players[t.seller]?.closet[t.index]==='pawned').map(ticket=>({ticket,value:pawnValue(ticket.index)}));
}
export function bankTickets(s, id) {
  return s.tickets.filter(t=>t.seller===id&&t.buyer===HOUSE&&t.status==='active'&&t.redeemAtBank&&
    s.players[id].closet[t.index]==='pawned').sort((a,b)=>b.index-a.index);
}
export function sellFundingProperty(s, id, tile) {
  const sale=fundingProperties(s,id).find(p=>p.tile===tile);
  rule(sale?.proceeds>0,'这块地产无法出售或扣除抵押后没有净收入');
  const name=tileAt(s,tile).name;
  for(const loan of sale.loans){
    pay(s,HOUSE,loan.lender,loan.amount,'出售'+name+'结清抵押');
    loan.status='paid';
    record(s,actorName(s,id)+'从出售'+name+'的成交款中偿还抵押 '+money(loan.amount)+'。');
  }
  pay(s,HOUSE,id,sale.proceeds,'出售'+name);
  s.parcels[tile]={owner:null,trap:null};
  record(s,actorName(s,id)+'以 '+money(sale.value)+' 出售'+name+
    (sale.debt?'，从成交款结清抵押 '+money(sale.debt):'')+'，净到账 '+money(sale.proceeds)+'。');
}
export function transferFundingTicket(s, id, ticketId) {
  const transfer=fundingTickets(s,id).find(line=>line.ticket.id===ticketId);
  rule(transfer,'当票已结清或不在你手里');
  const {ticket,value}=transfer, piece=wardrobeFor(ticket.seller).pieces[ticket.index];
  pay(s,HOUSE,id,value,'转当'+piece+'给银行');
  Object.assign(ticket,{buyer:HOUSE,redeem:value,redeemAtBank:true});
  record(s,actorName(s,id)+'把'+actorName(s,ticket.seller)+'的'+piece+'转当给银行，到账 '+money(value)+'，原主到银行付 '+money(value)+' 赎回。');
}
export function canBorrow(s, tile, id = PLAYER) {
  const p=s.phase;
  return p.kind==='bank'&&(p.actor??PLAYER)===id&&!p.repaymentId&&!bankLoan(s,id)&&
    s.parcels[tile]?.owner===id&&!pledged(s,tile);
}
export function borrow(s, tile, id = PLAYER) {
  rule(canBorrow(s,tile,id),'可在银行选择一块自有未抵押地产借款');
  const {advance,amount}=loanTerms(s,tile);
  const loan={
    id: Math.max(0,...s.loans.map(l => l.id || 0)) + 1,
    borrower: id, lender: HOUSE, tile, advance, amount, repayAtBank: true, status: 'active', suspendsRent: true,
  };
  s.loans.push(loan);
  pay(s,HOUSE,id,advance,'从银行取得'+tileAt(s,tile).name+'的抵押借款');
  record(s,actorName(s,id)+'抵押'+tileAt(s,tile).name+'，从银行借到 '+money(advance)+'，下次经过银行时还 '+money(amount)+'。抵押期间暂停收租。');
  return loan;
}
export function settleLoan(s, l) {
  rule(l?.status === 'active','借据已经结清');
  if (s.players[l.borrower].cash-due(s,l.borrower) >= l.amount) {
    pay(s,l.borrower,l.lender,l.amount,'归还'+tileAt(s,l.tile).name+'的抵押借款');
    l.status = 'paid';
    record(s, actorName(s,l.borrower) + '向' + actorName(s,l.lender) + '还清 ' + money(l.amount) + '。');
  } else {
    s.parcels[l.tile] = { owner: l.lender === HOUSE ? null : l.lender, trap: null };
    l.status = 'foreclosed';
    record(s, tileAt(s,l.tile).name + '交给' + actorName(s,l.lender) + '，抵清借款 ' + money(l.amount) + '。');
  }
}
export function assets(s, id) {
  const cash = s.players[id].cash;
  const deeds = Object.entries(s.parcels).reduce((n,[i,p]) => n + (p.owner === id ? propertyValue(s,i) : 0),0);
  let claims = 0, debts = 0;
  for (const l of s.loans.filter(l => l.status === 'active')) {
    if (l.borrower === id) debts += l.amount;
    if (l.lender === id) claims += l.amount;
  }
  for(const debt of s.arrears){
    if(debt.borrower===id)debts+=debt.amount;
    if(paymentRecipient(s,debt.lender)===id)claims+=debt.amount;
  }
  for (const t of s.tickets.filter(t => t.status === 'active')) {
    if (t.seller === id) debts += t.redeemAtBank?t.redeem:t.price;
    if (t.buyer === id) claims += t.price;
  }
  if(s.players[id].master)debts+=s.players[id].releaseDue??0;
  for(const person of Object.values(s.players)){
    if(person.master===id)claims+=person.releaseDue??0;
  }
  return { cash, deeds, claims, debts, total: cash + deeds + claims - debts };
}
export function wealth(s, id) { return assets(s,id).total; }
export function ranking(s) {
  return SEATS.map(id => ({ id, ...assets(s,id), winner: s.players[id].master || id }))
    .sort((a,b) => b.total - a.total || b.cash - a.cash);
}
function clearDebts(s,id,limit) {
  let remaining=Math.max(0,Math.min(limit,s.players[id]?.cash??0));
  for (const d of outstanding(s,id)) {
    const part = Math.min(d.amount,remaining);
    if (part) {
      s.players[id].cash-=part;
      d.amount-=part;
      remaining-=part;
      const recipient=paymentRecipient(s,d.lender);
      record(s, actorName(s,id) + '向' + actorName(s,recipient) + '支付 ' + money(part) + '（' + (d.reason || '旧欠款') + '）。');
      queueReaction(s,id,'paid',recipient,part,d.reason||'旧欠款');
      queueReaction(s,recipient,'received',id,part,d.reason||'旧欠款');
      credit(s,recipient,part,id,d.reason||'旧欠款');
    }
  }
  s.arrears = s.arrears.filter(d => d.amount > 0);
}
export function bill(s, id, lender, amount, reason, resume) {
  lender=paymentRecipient(s,lender);
  if (amount > 0) s.arrears.push({ borrower:id, lender, amount, reason });
  clearDebts(s,id,s.players[id].cash);
  if (!due(s,id)) {
    s.phase = resume;
  } else {
    s.phase = { kind:'funding', actor:id, resume, reason };
    queueReaction(s,id,'short',lender,due(s,id),reason);
  }
}
function auctionOrder(id) {
  const start=SEATS.indexOf(id);
  return [...SEATS.slice(start+1),...SEATS.slice(0,start)];
}
export function bidLimit(s,id) {
  return s.players[id].cash-due(s,id)-(id===PLAYER?0:CAST[id].reserve);
}
export function auctionTerms(s,id) {
  const sums=new Map();
  for(const {lender,amount} of outstanding(s,id)){
    sums.set(lender,(sums.get(lender)??0)+amount);
  }
  const creditors=[...auctionOrder(id),HOUSE].filter(lender=>sums.get(lender)>0)
    .map(lender=>({lender,amount:sums.get(lender)}))
    .sort((a,b)=>b.amount-a.amount);
  const debt=due(s,id);
  let fallback=null;
  for(const {lender} of creditors){
    const seen=new Set([id]);
    let owner=lender;
    while(s.players[owner]&&!seen.has(owner)){
      if(!s.players[owner].master){
        fallback={lender,owner};
        break;
      }
      seen.add(owner);
      owner=s.players[owner].master;
    }
    if(fallback)break;
  }
  return {creditors,debt,minimum:debt+1,fallback};
}
export function eligibleBidders(s, id) {
  const minimum=due(s,id)+1;
  const uncontracted=SEATS.filter(other=>other!==id&&!s.players[other].master&&!trainingComplete(s,other));
  const funded=uncontracted.filter(other=>bidLimit(s,other)>=minimum);
  const free=funded.filter(other=>!s.players[other].unsold);
  return free.length?free:funded;
}
export function auction(s,id,resume) {
  const player=s.players[id];
  if(player.unsold&&player.retryNight!=null&&!resumeAuctionDebt(s,id,resume))return;
  rule(player.unsold||player.layers===0&&due(s,id)>0,'衣物用尽且仍有欠款时才能发起新的破产拍卖');
  s.players[id].unsold = true;
  const bids = {};
  const minimum=due(s,id)+1;
  const worth=Math.max(minimum,Math.floor((90+Math.max(0,wealth(s,id))/8)/10)*10);
  for (const bidder of eligibleBidders(s,id).filter(b => b !== PLAYER)) {
    bids[bidder]=Math.min(worth,bidLimit(s,bidder));
  }
  s.phase = {kind:'auction',actor:id,bids,resume};
  record(s, actorName(s,id) + '进入契侍暗标拍卖。');
}
function resumeAuctionDebt(s,id,resume) {
  clearDebts(s,id,s.players[id].cash);
  if(due(s,id))return true;
  s.players[id].unsold=false;
  delete s.players[id].retryNight;
  s.phase=resume;
  record(s,actorName(s,id)+'的欠款已结清，取消重拍。');
  return false;
}

export function isPricedPropertyPhoto(photo) {
  return Number.isSafeInteger(photo?.price)&&photo.price>0;
}

export function propertyPhotoUnlocked(photo) {
  return !isPricedPropertyPhoto(photo)||photo.unlocked&&!photo.rejected;
}

export function photoPaymentAvailable(s) {
  return !['funding','auction','private-scene-setup','private-scene','confinement','confinement-scene','rent','duel','counter','finished'].includes(s.phase.kind);
}

function unlockPhoto(s,photo) {
  photo.unlocked = true;
  delete photo.rejected;
  const job = s.art[photo.id];
  if(job?.status==='ready')job.status='queued';
  if(job?.status==='rejected')job.status=job.url||job.kind==='property-photo'?'queued':'idle';
  if(job?.kind==='property-photo'&&job.status==='queued')delete job.url;
}
export function unlockContractPhoto(s, photo) {
  if(photo.unlocked&&!photo.rejected)return;
  photo.unlockedFree=true;
  unlockPhoto(s,photo);
}
export function buyPhoto(s,photo,seller,label) {
  rule(photoPaymentAvailable(s),'请先完成当前结算');
  const short=photo.price-s.players[PLAYER].cash;
  rule(short<=0,'余额不足，还差 '+money(short));
  const recipient=pay(s,PLAYER,seller,photo.price,'解锁'+label);
  unlockPhoto(s,photo);
  record(s,'你付给'+actorName(s,recipient)+' '+money(photo.price)+'，解锁'+label+'。');
}

function transferDebtToContract(s,id,winner) {
  const debt=due(s,id);
  if(!debt)return 0;
  s.arrears=s.arrears.filter(entry=>entry.borrower!==id);
  s.players[id].releaseDue=(s.players[id].releaseDue??0)+debt;
  record(s,actorName(s,id)+'的未偿欠款 '+money(debt)+' 转为对'+actorName(s,winner)+'的赎身金额。');
  return debt;
}

function setContract(s,id,winner,releasePrice) {
  if(s.players[id].master!==winner){
    delete s.players[id].contractLook;
  }
  transferDebtToContract(s,id,winner);
  s.players[id].master=winner;
  if(releasePrice!=null)s.players[id].releaseDue=releasePrice;
  s.players[id].unsold=false;
  delete s.players[id].retryNight;
  queueReaction(s,id,'contract',winner);
  rememberLook(s,id);
  if (winner === PLAYER) {
    for (const photo of s.mail ?? []) {
      if (photo.actor === id) unlockContractPhoto(s, photo);
    }
    for(const photo of s.propertyPhotos??[]){
      if(photo.owner===id&&isPricedPropertyPhoto(photo))unlockContractPhoto(s,photo);
    }
  }
}
function transferContract(s,id,winner,voluntary=false,releasePrice) {
  setContract(s,id,winner,releasePrice);
  record(s,actorName(s,id)+(voluntary?'主动签约，':'')+'成为'+actorName(s,winner)+'的契侍。');
  for(const other of SEATS.filter(seat=>s.players[seat].master===id)){
    setContract(s,other,winner);
    record(s,actorName(s,other)+(voluntary?'随契约转归，':'随拍卖转归，')+'成为'+actorName(s,winner)+'的契侍。');
  }
}
export function settleVoluntaryContracts(s) {
  if(s.players[PLAYER].master||s.players[PLAYER].unsold)return;
  for(const id of SEATS){
    if(id===PLAYER||training(s,id)<100||s.players[id].master===PLAYER)continue;
    transferContract(s,id,PLAYER,true);
    s.lastVoluntaryContract=id;
  }
  if(s.phase.kind==='auction'&&!s.players[s.phase.actor].unsold)s.phase=s.phase.resume;
}
export function liquidation(s) {
  const {actor:id,resume,loanId} = s.phase;
  const targetLoan = s.loans.find(l=>l.id===loanId && l.status==='active');
  if (targetLoan) settleLoan(s,targetLoan);
  if (s.players[id].cash < due(s,id)) {
    for (const l of loansFor(s,id)) {
      s.parcels[l.tile] = {owner:l.lender===HOUSE ? null : l.lender,trap:null};
      l.status='foreclosed';
      record(s, tileAt(s,l.tile).name + '交割给' + actorName(s,l.lender) + '，抵清 ' + money(l.amount) + '。');
    }
    const deeds = Object.entries(s.parcels).filter(([,p])=>p.owner===id).sort(([a],[b])=>propertyValue(s,a)-propertyValue(s,b));
    for (const [i,p] of deeds) {
      if (s.players[id].cash >= due(s,id)) break;
      const spot = tileAt(s,i), price = Math.floor(propertyValue(s,i)/2);
      p.owner = null; p.trap = null; delete p.level;
      pay(s,HOUSE,id,price,'清算'+spot.name);
      record(s, spot.name + '变现，' + actorName(s,id) + '收到 ' + money(price) + '。');
    }
  }
  while(s.players[id].cash<due(s,id)&&s.players[id].layers>0){
    const buyer=pawnBuyers(s,id).filter(other=>other!==PLAYER||!s.phase.declined)
      .sort((a,b)=>s.players[b].cash-s.players[a].cash)[0]??HOUSE;
    if(buyer===PLAYER){
      s.phase={kind:'pawn-invite',actor:id,resume:s.phase};
      return;
    }
    pawn(s,id,buyer,{declined:s.phase.declined});
  }
  clearDebts(s,id,s.players[id].cash);
  if (due(s,id)&&!(s.players[id].retryNight>s.round)) auction(s,id,resume);
  else s.phase=resume;
}
export function closeAuction(s, bid) {
  const { actor:id, bids, resume }=s.phase;
  const {debt,minimum,fallback}=auctionTerms(s,id);
  const candidates=eligibleBidders(s,id);
  if (candidates.includes(PLAYER)) {
    rule(bid===0||Number.isSafeInteger(bid)&&bid>=minimum&&bid<=bidLimit(s,PLAYER),
      '最低有效出价为 '+money(minimum)+'，且不能超过现金余额。弃拍为 0');
    bids[PLAYER]=bid;
  } else rule(bid===0,'契侍或没有竞拍资格的席位不能出价');
  const winner=auctionOrder(id).filter(b=>candidates.includes(b)&&Number.isSafeInteger(bids[b])&&
    bids[b]>=minimum&&bids[b]<=bidLimit(s,b)).sort((a,b)=>bids[b]-bids[a])[0];
  if (winner) {
    const price=bids[winner];
    pay(s,winner,id,price,'契侍拍卖成交');
    if(s.players[winner].unsold&&!due(s,winner)){
      s.players[winner].unsold=false;
      delete s.players[winner].retryNight;
    }
    record(s,actorName(s,winner)+'以 '+money(price)+' 拍下'+actorName(s,id)+'，还清欠款 '+money(debt)+'，复起金 '+money(price-debt)+'。');
    transferContract(s,id,winner,false,price);
  } else if(fallback) {
    const {lender,owner}=fallback;
    record(s,'无人出有效暗标，'+actorName(s,id)+'免费归属于'+actorName(s,owner)+
      (lender===owner?'（最大债主）':'（债主'+actorName(s,lender)+'的主人）')+'。');
    transferContract(s,id,owner,false,debt);
    if(s.players[owner].unsold&&!due(s,owner)){
      s.players[owner].unsold=false;
      delete s.players[owner].retryNight;
    }
  } else {
    s.players[id].retryNight=s.round+1;
    record(s,actorName(s,id)+'流拍，保留 '+money(debt)+' 欠款。本夜照常行动，下一夜重拍。');
  }
  s.phase=resume;
}

function redeemContract(s,id,automatic=false) {
  const p=s.players[id], amount=p.releaseDue, owner=p.master;
  rule(owner&&Number.isSafeInteger(amount)&&amount>0&&p.cash-due(s,id)>=amount,'赎身所需现金不足');
  pay(s,id,owner,amount,'契侍赎身');
  p.master=null;
  delete p.releaseDue;
  delete p.contractLook;
  record(s,actorName(s,id)+(automatic?'自动':'')+'向'+actorName(s,owner)+'支付 '+money(amount)+'，赎身恢复自由。');
}

export function redeemContractPlayer(s) {
  rule(s.phase.kind==='ready','当前阶段不能赎身');
  rule(s.players[PLAYER].master&&training(s,PLAYER)<100,'你目前不能赎身');
  redeemContract(s,PLAYER);
}

export function autoRedeemContracts(s) {
  for(let pass=0;pass<SEATS.length;pass++){
    let changed=false;
    for(const id of SEATS){
      const p=s.players[id];
      if(id===PLAYER||!p.master||training(s,id)>=100||!p.releaseDue||p.cash-due(s,id)<p.releaseDue)continue;
      redeemContract(s,id,true);
      changed=true;
    }
    if(!changed)return;
  }
}
function redemptionReserve(s,id) {
  return Math.round(CAST[id].reserve*(100-shame(s,id))/100);
}
function redemptionBudget(s,id) {
  return Math.max(0,s.players[id].cash-due(s,id)-redemptionReserve(s,id));
}
export function npcRedemptionLimit(s,ticket) {
  const id=ticket.seller, current=shame(s,id);
  const premium=current+Math.max(0,current-s.players[id].threshold);
  return Math.min(redemptionBudget(s,id),ticket.redeem+premium);
}
export function npcRedemptionTicket(s,id,atBank=false) {
  const tickets=atBank?bankTickets(s,id):s.tickets.filter(t=>t.seller===id&&t.status==='active'&&!t.redeemAtBank)
    .sort((a,b)=>b.index-a.index);
  return tickets.find(t=>redemptionBudget(s,id)>=t.redeem);
}
