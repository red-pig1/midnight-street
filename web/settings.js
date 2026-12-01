import { BOARD, CHANCE_CARDS, EVENT_CHOICES, FATES, ITEMS, PROPERTY_CARDS, START_BONUS, START_CASH, STATIONS, isCustomProperty, money, rule } from './catalog.js';

export const MATCH_LIMITS = {
  imageMin:256, imageMax:2048, imageStep:8, cashMax:100000, effectMax:10000, deckMax:50, itemMax:40, choiceMax:12, propertyPromptMax:600, photoCoverageMax:4000, customPropertyMax:100,
};
export const TILE_TYPES = {
  chance:'机会', fate:'命运', shop:'商店', park:'休息', payout:'现金奖励', incident:'意外事件',
};
export const IMAGE_PRESETS = {
  portrait:{low:[576,1024], medium:[864,1536], high:[1152,2048]},
  photo:{low:[480,672], medium:[640,896], high:[960,1344]},
};
const defaults = {
  portraitWidth:IMAGE_PRESETS.portrait.low[0], portraitHeight:IMAGE_PRESETS.portrait.low[1],
  photoWidth:IMAGE_PRESETS.photo.low[0], photoHeight:IMAGE_PRESETS.photo.low[1], startCash:START_CASH, startBonus:START_BONUS,
};
export function imageSize(settings,group) {
  const width=group+'Width', height=group+'Height';
  return {width:settings?.[width]??defaults[width],height:settings?.[height]??defaults[height]};
}
export function normalizeImageSettings(raw={}) {
  const {imageMin,imageMax,imageStep}=MATCH_LIMITS;
  return Object.fromEntries(['portraitWidth','portraitHeight','photoWidth','photoHeight'].map(key=>
    [key,integer(raw[key]??defaults[key],key.startsWith('portrait')?'立绘尺寸':'照片尺寸',imageMin,imageMax,imageStep)]));
}
const tileAppearance = {
  chance:{icon:'spark',hint:'抽机会卡'},
  fate:{icon:'cards',hint:'抽命运卡'},
  shop:{icon:'tickets',hint:'经过或停留可购买道具'},
  park:{icon:'moon',hint:'免费休息'},
  payout:{icon:'coins'},
};

export function defaultSettings() {
  return {...defaults,items:{},disabledItems:[],specialTiles:{},propertyCards:{},disabledProperties:[],chanceCards:structuredClone(CHANCE_CARDS),fateCards:structuredClone(FATES)};
}

export const chanceCards = state => state.settings?.chanceCards??CHANCE_CARDS;
export const fateCards = state => state.settings?.fateCards??FATES;
export const startBonus = state => state.settings?.startBonus??START_BONUS;
const itemUsage={inspect:'抵达陷阱格或遇到地产机关时',robe:'触发绊衣线或在有窃衣机关的地产付租时',
  remote:'双方掷出盲骰、揭晓点数前',clip:'自己回合，选择同格对手',hook:'自己回合，选择同格对手',
  snare:'自己回合，布置在当前格',tripwire:'自己回合，布置在当前格',pass:'自己回合，下次掷骰前',
  patch:'自己回合，有待修补衣物时',coupon:'自己回合，预先使用',
  fixedDie:'掷移动骰前选择点数',doubleDie:'掷移动骰前使用',fakeDie:'自己回合，指定一位对手',
  exemption:'进入风纪室的事件触发时',medical:'进入护理室的事件触发时',
  aphrodisiac:'自己回合，选择同格对手',camera:'自己回合，选择同格对手'};
const baseItems=Object.fromEntries(Object.entries(ITEMS).map(([id,item])=>[id,{...item,effect:id,usage:itemUsage[id]}]));
export function itemFor(state,id) {
  const configured=state.settings?.items;
  const override=configured&&Object.hasOwn(configured,id)?configured[id]:null;
  if(!override)return Object.hasOwn(baseItems,id)?baseItems[id]:null;
  const item={...baseItems[override.effect],...override};
  if(id==='hook'&&item.name==='寄衣钩')item.name=baseItems.hook.name;
  return item;
}
export function itemsFor(state) {
  const ids=new Set([...Object.keys(baseItems),...Object.keys(state.settings?.items??{})]);
  return Object.fromEntries([...ids].map(id=>[id,itemFor(state,id)]));
}
export const itemEnabled = (state,item) => !!itemFor(state,item)&&!state.settings?.disabledItems?.includes(item);

export function eventOptions(state,card) {
  return (card?.choices??Object.keys(EVENT_CHOICES)).flatMap((value,index)=>{
    if(typeof value==='string'){
      const option=Object.hasOwn(EVENT_CHOICES,value)?EVENT_CHOICES[value]:null;
      if(!option)return [];
      if(!option.item)return [{id:value,...option}];
      const item=itemFor(state,option.item);
      return item?[{...option,id:value,label:option.price?'花 '+money(option.price)+' 买 '+item.name:'领走'+item.name,
        detail:(option.price?'现金 −'+money(option.price)+' · ':'')+item.name+' +1'}]:[];
    }
    const item=value&&itemFor(state,value.item);
    return item?[{id:'buy:'+index,item:value.item,price:value.price,label:'花 '+money(value.price)+' 买 '+item.name,
      detail:'现金 −'+money(value.price)+' · '+item.name+' +1'}]:[];
  });
}

function integer(value, label, min, max, step = 1) {
  rule(Number.isSafeInteger(value)&&value>=min&&value<=max&&value%step===0,
    label+'必须是 '+min+' 到 '+max+' 之间'+(step===1?'的整数':'、'+step+' 的整数倍'));
  return value;
}

function cleanText(value, label, max, required = true) {
  rule(typeof value==='string'&&value.trim().length<=max&&(!required||value.trim().length),
    label+'须'+(required?'填写，且':'')+'不超过 '+max+' 字');
  return value.trim();
}

function object(value, label) {
  rule(value&&typeof value==='object'&&!Array.isArray(value),label+'格式无效');
  return value;
}

function normalizeTiles(tiles) {
  return Object.fromEntries(Object.entries(object(tiles,'特殊地块')).map(([index,value])=>{
    const original=/^(0|[1-9]\d*)$/.test(index)?BOARD[index]:null;
    rule(original,'特殊地块编号无效');
    const label='第 '+(Number(index)+1)+' 格';
    const input=object(value,label);
    const type=input.type??original.type;
    const editable=original.type==='property'||Object.hasOwn(TILE_TYPES,original.type);
    rule(editable?Object.hasOwn(TILE_TYPES,type):type===original.type,label+'的地块类型无效');
    const name=cleanText(input.name,label+'名称',24);
    const description=cleanText(input.description??'',label+'说明',180,false);
    const tile={name,description,type,...(tileAppearance[type]??{icon:original.icon,hint:original.hint})};
    if(type==='payout'){
      tile.amount=integer(input.amount??45,label+'奖励',1,MATCH_LIMITS.effectMax);
      tile.hint='停留领 '+money(tile.amount);
    }
    if(type==='incident'){
      tile.fate=input.fate??original.fate;
      rule(['injury','patrol'].includes(tile.fate),label+'请选择意外事件效果');
      const injury=tile.fate==='injury';
      tile.icon=injury?'bolt':'shield';
      tile.hint=injury?'跌倒后前往护理室':'被叫住后前往风纪室';
    }
    return [index,tile];
  }));
}

function normalizeItems(raw) {
  const entries=Object.entries(object(raw,'道具库'));
  rule(Object.keys(ITEMS).length+entries.filter(([id])=>!Object.hasOwn(ITEMS,id)).length<=MATCH_LIMITS.itemMax,'本局最多设置 '+MATCH_LIMITS.itemMax+' 种道具');
  return Object.fromEntries(entries.map(([id,value])=>{
    const builtin=Object.hasOwn(ITEMS,id);
    rule(builtin||/^item-[1-9]\d{0,5}$/.test(id),'道具编号无效');
    const item=object(value,'道具');
    const effect=item.effect??(builtin?id:null);
    rule(Object.hasOwn(ITEMS,effect)&&(!builtin||effect===id),'道具效果无效');
    const name=cleanText(item.name,'道具名称',24);
    const price=integer(item.price,'道具价格',0,MATCH_LIMITS.effectMax);
    return [id,{effect,name,price}];
  }));
}

export function normalizePhotoCoverage(value) {
  return Object.fromEntries(Object.entries(object(value,'拍摄范围')).map(([key,text])=>{
    rule(key==='default'||/^(?:female|male)\.[0-5]$/.test(key),'拍摄范围档位无效');
    return [key,cleanText(text,'拍摄范围',MATCH_LIMITS.photoCoverageMax,false)];
  }).filter(([key,text])=>key==='default'||text));
}

export function normalizePropertyCard(value) {
  const card=object(value,'地产卡');
  return {
    name:cleanText(card.name,'地产名称',24),
    description:cleanText(card.description??'','地产介绍',180,false),
    price:integer(card.price,'地产价格',1,MATCH_LIMITS.effectMax),
    rent:integer(card.rent,'基础租金',0,MATCH_LIMITS.effectMax),
    photoPrompt:cleanText(card.photoPrompt,'走光照提示词',MATCH_LIMITS.propertyPromptMax),
    ...(card.photoCoverage===undefined?{}:{photoCoverage:normalizePhotoCoverage(card.photoCoverage)}),
  };
}

export function normalizePropertyLibrary(raw={}) {
  object(raw,'地产卡库');
  const entries=Object.entries(object(raw.propertyCards??{},'地产卡'));
  rule(entries.filter(([id])=>isCustomProperty(id)).length<=MATCH_LIMITS.customPropertyMax,'自定义地产卡最多 '+MATCH_LIMITS.customPropertyMax+' 张');
  const propertyCards=Object.fromEntries(entries.map(([id,value])=>{
    rule(Object.hasOwn(PROPERTY_CARDS,id)||isCustomProperty(id),'地产卡编号无效');
    return [id,normalizePropertyCard(value)];
  }));
  const disabled=raw.disabledProperties??[];
  rule(Array.isArray(disabled)&&disabled.every(id=>isCustomProperty(id)&&Object.hasOwn(propertyCards,id)),'停用列表包含无效的地产卡');
  return {propertyCards,disabledProperties:[...new Set(disabled)]};
}

function normalizeDeck(deck, chance, state) {
  const label=chance?'机会牌堆':'命运牌堆';
  const cards=Object.entries(object(deck,label));
  rule(cards.length>=1&&cards.length<=MATCH_LIMITS.deckMax,label+'须有 1 到 '+MATCH_LIMITS.deckMax+' 张牌');
  return Object.fromEntries(cards.map(([id,value])=>{
    rule(/^[a-z\d_-]{1,40}$/i.test(id)&&!Object.hasOwn(Object.prototype,id),label+'的卡牌编号无效');
    const card=object(value,label+'卡牌');
    const title=cleanText(card.title,'卡牌名称',30);
    const scene=cleanText(card.scene??'','卡牌说明',180,false);
    if(chance){
      rule(Array.isArray(card.choices)&&card.choices.length&&card.choices.length<=MATCH_LIMITS.choiceMax,
        '「'+title+'」须有 1 到 '+MATCH_LIMITS.choiceMax+' 个机会选项');
      const seen=new Set();
      const choices=card.choices.flatMap(value=>{
        if(typeof value==='string'){
          rule(Object.hasOwn(EVENT_CHOICES,value),'「'+title+'」的机会效果无效');
          if(seen.has(value))return [];
          seen.add(value);return [value];
        }
        const offer=object(value,'购买选项');
        rule(itemFor(state,offer.item),'「'+title+'」的道具无效');
        return [{item:offer.item,price:integer(offer.price,'购买价格',0,MATCH_LIMITS.effectMax)}];
      });
      return [id,{title,scene,choices}];
    }
    if(card.station!=null){
      rule(Object.hasOwn(STATIONS,card.station),'「'+title+'」的目的地无效');
      return [id,{title,scene,station:card.station}];
    }
    if(card.item!=null){
      rule(itemFor(state,card.item),'「'+title+'」的道具无效');
      return [id,{title,scene,item:card.item}];
    }
    if(card.clothes===true)return [id,{title,scene,clothes:true}];
    const amount=integer(card.amount,'「'+title+'」的金币数',-MATCH_LIMITS.effectMax,MATCH_LIMITS.effectMax);
    return [id,{title,scene,amount}];
  }));
}

export function normalizeSettings(raw = {}) {
  object(raw,'对局设置');
  const {cashMax}=MATCH_LIMITS;
  const settings={...defaultSettings(),...normalizeImageSettings(raw)};
  settings.startCash=integer(raw.startCash??defaults.startCash,'初始资金',0,cashMax);
  settings.startBonus=integer(raw.startBonus??defaults.startBonus,'起点奖励',0,cashMax);
  if(raw.items!=null)settings.items=normalizeItems(raw.items);
  if(raw.disabledItems!=null){
    rule(Array.isArray(raw.disabledItems)&&raw.disabledItems.every(item=>typeof item==='string'&&itemFor({settings},item)),
      '停用道具列表包含无效道具');
    settings.disabledItems=[...new Set(raw.disabledItems)];
  }
  if(raw.specialTiles!=null)settings.specialTiles=normalizeTiles(raw.specialTiles);
  Object.assign(settings,normalizePropertyLibrary(raw));
  if(raw.chanceCards!=null)settings.chanceCards=normalizeDeck(raw.chanceCards,true,{settings});
  if(raw.fateCards!=null)settings.fateCards=normalizeDeck(raw.fateCards,false,{settings});
  return settings;
}
