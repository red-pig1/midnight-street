import {BOARD,CAST,COMMANDS,CONFINEMENT_FEE,CONTRACT_OUTFIT,EVENT_CHOICES,HOSPITAL_FEE,HOUSE,ITEMS,PLAYER,REPORT_FEE,RIVAL_SEATS,SEATS,SERVICES,START_TILE,STATIONS,TITLE,TRAPS,actorName,artKey,assets,canBorrow,eligibleBidders,fundingTarget,garment,hasAftermath,isCustomProperty,level,loanTerms,money,mortgageSuspendsRent,nextMarkedParcel,nextTurnAction,pawnBuyers,pawnPrice,pledged,portraitLabel,portraitLevel,portraitURL,ranking,rentAt,rentMultiplier,repairable,shame,stationFor,tileAt,validEventChoices,wardrobeFor} from './engine.js';
import {FIXED_TILES,LEVELS,LOAN,LOOKS,MAX_PROPERTY_LEVEL,PHOTO_TIERS,PHOTO_TRAINING_POINTS,PROPERTY_CARDS,START_BONUS,START_CASH,fateDetail,propertyCardAt,propertyLevel,propertyValue,upgradePrice} from './catalog.js';
import {die,icon,tumblingDie} from './art.js';
import {heldEffect,itemTargets,rentCharge,servicePrice} from './engine.js';
import {accountBalance,auctionTerms,bankTickets,bidLimit,clothingOffer,displayedPortrait,due,fundingProperties,fundingTickets,photoPaymentAvailable,propertyPhotoUnlocked,training,trainingComplete} from './economy.js';
import {stageOpponents} from './engine.js';
import {chanceCards,defaultSettings,eventOptions,fateCards,IMAGE_PRESETS,itemEnabled,itemFor,itemsFor,MATCH_LIMITS,startBonus,TILE_TYPES} from './settings.js';
import {CHAT_LIMIT,validTableSticker} from './table-chat.js';
import {CUSTOM_SCENE_DESCRIPTION_LIMIT,DEFAULT_SCENE_POSE,SCENE_POSES} from './scene-poses.js';
import {RESULT_STATS,VICTORY_LINES,VICTORY_PROMPT_VERSION,settlementRows} from './match-result.js';
import {ALBUM_CATEGORIES,albumPhotos,photoMailBusy} from './game-photos.js';
import {CONFINEMENT_LABELS,PREVIEW_CATEGORIES,PREVIEW_ITEMS,developerPropertyReference,developerTemplateKey,studioEffectKey} from './art-preview.js';

export const esc = value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function safeURL(value) {
  if(typeof value!=='string')return '';
  const path=value.startsWith('/')?value:'/'+value;
  if(/^\/api\/games\/midnight-street\/ext\/media-preview\/[a-f0-9]{32}\.png$/.test(path))return path;
  if(/^\/api\/games\/midnight-street\/ext\/board-background\/[\w-]+\/thumbnail\?v=[\w-]+\.png$/.test(path))return esc(path);
  return /^\/(?:avatars|images|game-media|uploads|standings)\/[^"'<>\\]+$/.test(path)?esc(path):'';
}

export function btn(action,label,opt={}) {
  return '<button type="button" data-act="'+esc(action)+'" data-v="'+esc(opt.v??'')+'" class="button '+(opt.css||'')+'"'+(opt.off?' disabled':'')+(opt.tip?' title="'+esc(opt.tip)+'"':'')+'>'+(opt.ic?icon(opt.ic,16):'')+esc(label)+'</button>';
}
const prim=(a,l,opts={})=>btn(a,l,{...opts,css:'primary'});
const wrap=(...arr)=>'<div class="actions">'+arr.join('')+'</div>';
const para=t=>'<p class="copy">'+esc(t)+'</p>';
const cashDelta=value=>'<span class="'+(value.startsWith('+')?'cash-gain':'cash-loss')+'">'+esc(value)+'</span>';
const line=(a,b,signedCash=false)=>'<div class="line"><span>'+esc(a)+'</span><strong>'+(signedCash?cashDelta(b):esc(b))+'</strong></div>';
const alert=t=>t?'<p class="error" role="alert">'+esc(t)+'</p>':'';
const tag=(n)=>String(n+1).padStart(2,'0');
const opt=(v,label,value)=>'<option value="'+esc(v)+'"'+(String(v)===String(value)?' selected':'')+'>'+esc(label)+'</option>';
function face(person,art,cl='') {
  const src=safeURL(person?.avatar)||safeURL(art);
  return '<span class="face '+cl+(!safeURL(person?.avatar)&&safeURL(art)?' crop-standing':'')+'"><b>'+esc(Array.from(person?.name||'我')[0])+'</b>'+(src?'<img src="'+src+'" alt="" draggable="false">':'')+'</span>';
}
function actorFace(s,id,cl='') {
  const initial=id===PLAYER?'':portraitURL(s,id,0)||portraitURL(s,id);
  return face(s.guests[id],initial,cl);
}
function nav(action,label,ic) {
  return '<button class="nav" data-act="'+action+'" aria-label="'+label+'" title="'+label+'">'+icon(ic,18)+'<span>'+label+'</span></button>';
}
function mast(s,u) {
  return '<header class="mast"><div class="brand"><img src="./mark.svg" alt="">'+TITLE+'</div><div class="mast-right">'+
    (s&&!u.lobby?'<span class="night">第 '+s.round+' 夜</span>':'')+
    (u.failed?(u.modal?'<span class="error" role="status">保存失败</span>':btn('retry','保存失败 · 重试',{ic:'reset',css:'warning'})):'<span class="save" role="status">'+(u.saving?'保存中':s?'已保存':'')+'</span>')+
    (u.lobby||!!s?btn('rules','玩法',{ic:'book'}):'')+
    (s&&!u.lobby?btn('image-settings','生图设置'):'')+
    (!u.lobby?nav('lobby','大厅','door'):'')+'</div></header>';
}
const setupPanels={tiles:'特殊地块',properties:'地产卡',chance:'机会牌堆',fate:'命运牌堆',items:'道具一览'};
const itemCategories={nearby:'同格使用',target:'指定对手',trap:'地块陷阱',self:'自身道具',defense:'应对道具'};
const cameraTrainingRule='你在任意地块用相机拍下同格邻舍时，对方的调教值 +'+PHOTO_TRAINING_POINTS+'。';
function itemList(entries,renderItem) {
  return Object.entries(itemCategories).map(([category,label])=>{
    const items=entries.filter(([,item])=>item.category===category);
    return items.length?'<section class="item-group"><h3>'+esc(label)+'</h3><ul class="item-list">'+items.map(renderItem).join('')+'</ul></section>':'';
  }).join('');
}
function itemInfo(item,detail) {
  return '<div class="item-info">'+icon(item.icon||'bag',20)+'<div><strong>'+esc(item.name)+'</strong> <small>'+esc(detail)+'</small>'+para(item.description)+'</div></div>';
}
function itemCard(item,control,footer) {
  const scoring=item.effect==='camera'?'<div><dt>计分</dt><dd>'+esc(cameraTrainingRule)+'</dd></div>':'';
  return '<li class="setup-entry setup-item" data-kind="'+esc(item.category)+'"><div class="setup-entry-head"><small>'+
    icon(item.icon||'bag',16)+esc(itemCategories[item.category])+'</small>'+control+'</div>'+
    '<div class="setup-item-title"><h4>'+esc(item.name)+'</h4><strong>'+money(item.price)+'</strong></div>'+
    '<dl class="setup-item-rules"><div><dt>使用</dt><dd>'+esc(item.usage)+'</dd></div><div><dt>效果</dt><dd>'+esc(item.description)+'</dd></div>'+scoring+'</dl>'+
    footer+'</li>';
}
function setupItems(settings,u) {
  const match={settings}, entries=Object.entries(itemsFor(match));
  const count=entries.filter(([id])=>itemEnabled(match,id)).length;
  const cards=entries.map(([id,item])=>{
    const enabled=itemEnabled(match,id);
    const trial=['camera','aphrodisiac'].includes(item.effect)?btn('setup-item-trial','试用',{v:id,off:!u.roster.length}):'';
    return itemCard(item,wrap(btn('setup-edit','编辑',{v:id,tip:'编辑'+item.name,off:!!u.settingsDraft}),trial),
      '<label class="item-toggle"><input type="checkbox" name="setup-item" value="'+esc(id)+'" aria-label="启用'+esc(item.name)+'"'+
      (enabled?' checked':'')+(u.settingsDraft?' disabled':'')+'>启用</label>');
  }).join('');
  return '<section class="setup-library" aria-labelledby="setup-library-title"><div class="section-head"><h3 id="setup-library-title">道具一览 <small>启用 '+count+' / '+entries.length+' 种</small></h3>'+
    btn('setup-add','添加道具',{ic:'plus',off:!!u.settingsDraft||entries.length>=MATCH_LIMITS.itemMax})+'</div>'+
    setupEditor(settings,u)+alert(u.settingsError)+'<ul class="setup-entry-grid" id="setup-items-grid">'+cards+'</ul></section>';
}
const tileTypeLabel=type=>TILE_TYPES[type]??{start:'起点',bank:'银行',hospital:'护理室',police:'风纪室',stage:'舞台'}[type]??type;
const setupNumber=(name,label,value,min,max,step=1)=>'<label>'+label+
  '<input type="number" name="'+name+'" value="'+esc(value)+'" min="'+min+'" max="'+max+'" step="'+step+'" required></label>';
const resolutionLabels={low:'低',medium:'中',high:'高'};

function setupItemEditor(settings,{key,fields},u) {
  const builtin=key!=null&&Object.hasOwn(ITEMS,key);
  const match={settings}, template=itemFor(match,fields.effect);
  return '<form id="setup-editor" class="setup-form"><h3 class="setup-wide">'+(key==null?'添加道具':'编辑道具')+'</h3>'+
    '<label>道具名称<input name="name" maxlength="24" value="'+esc(fields.name)+'" required></label>'+
    setupNumber('price','商店售价（金币）',fields.price,0,MATCH_LIMITS.effectMax)+
    (builtin?'':'<label class="setup-wide">效果模板<select name="effect">'+Object.keys(ITEMS).map(id=>opt(id,itemFor(match,id).name,fields.effect)).join('')+'</select></label>')+
    '<div class="setup-wide">'+line('使用',template.usage)+line('效果',template.description)+'</div>'+
    '<div class="actions setup-wide">'+prim('setup-save','保存道具',{ic:'check'})+
    (['camera','aphrodisiac'].includes(fields.effect)?btn('setup-item-trial','试用当前道具',{v:'draft',off:!u.roster.length}):'')+
    btn('setup-edit-cancel','取消')+'</div></form>';
}

function setupEditor(settings,u) {
  const draft=u.settingsDraft;
  if(!draft)return '';
  if(draft.panel==='items')return setupItemEditor(settings,draft,u);
  const {panel,key,fields}=draft, tile=panel==='tiles', chance=panel==='chance';
  if(panel==='properties'){
    const busy=!!draft.busy;
    return '<form id="setup-editor" class="setup-form"><h3 class="setup-wide">'+(key==null?'新增地产卡':'编辑地产卡')+'</h3>'+
      '<div class="setup-wide property-theme"><label>一句话地产主题<input name="propertyTheme" maxlength="180" value="'+esc(draft.theme)+
      '" placeholder="例如 一栋藤蔓会伸到走廊里的旅馆"'+(busy?' disabled':'')+'></label>'+
      btn('setup-generate',busy?'正在生成地产卡…':'生成地产卡',{ic:'spark',off:busy||u.librarySaving})+'</div>'+
      '<fieldset class="setup-property-fields setup-form setup-wide"'+(busy?' disabled':'')+'>'+
      '<label>卡名<input name="name" maxlength="24" value="'+esc(fields.name)+'" required></label>'+
      setupNumber('price','地价（金币）',fields.price,1,MATCH_LIMITS.effectMax)+
      setupNumber('rent','基础租金（金币）',fields.rent,0,MATCH_LIMITS.effectMax)+
      '<label class="setup-wide">地产介绍<textarea name="description" maxlength="180">'+esc(fields.description)+'</textarea></label>'+
      '<label class="setup-wide">地产卡拍摄提示词<textarea name="photoPrompt" maxlength="'+MATCH_LIMITS.propertyPromptMax+'" required>'+
      esc(fields.photoPrompt)+'</textarea></label>'+
      '<label class="setup-wide">默认拍摄范围<textarea name="photoCoverageDefault" maxlength="'+MATCH_LIMITS.photoCoverageMax+'">'+
      esc(fields.photoCoverage?.default??'')+'</textarea></label>'+
      '</fieldset><div class="actions setup-wide">'+prim('setup-save','保存地产卡',{ic:'check',off:busy||u.librarySaving})+
      btn('setup-property-trial','试用当前提示词',{v:'draft',off:busy||!u.roster.length})+
      btn('setup-edit-cancel','取消',{off:u.librarySaving})+'</div></form>';
  }
  const fixed=tile&&key!=null&&!Object.hasOwn(TILE_TYPES,BOARD[key].type);
  const types=Object.entries(TILE_TYPES).map(([id,name])=>opt(id,name,fields.type)).join('');
  const propertyOptions=BOARD.flatMap((spot,i)=>spot.type==='property'&&!settings.specialTiles[i]?[opt(i,spot.name,fields.position)]:[]).join('');
  let content;
  if(tile){
    content=(key==null?'<label>替换的地产<select name="position" required>'+propertyOptions+'</select></label>':'')+
      (fixed?para('地块类型 · '+tileTypeLabel(fields.type)):'<label>地块类型<select name="type">'+types+'</select></label>')+
      '<label>地块名称<input name="name" maxlength="24" value="'+esc(fields.name)+'" required></label>'+
      '<label class="setup-wide">地块介绍<textarea name="description" maxlength="180">'+esc(fields.description)+'</textarea></label>'+
      (fields.type==='payout'?setupNumber('amount','奖励金币',fields.amount,1,MATCH_LIMITS.effectMax):
        fields.type==='incident'?'<label>触发效果<select name="fate">'+opt('injury','前往护理室',fields.fate)+opt('patrol','前往风纪室',fields.fate)+'</select></label>':'');
  }else{
    content='<label>卡牌名称<input name="title" maxlength="30" value="'+esc(fields.title)+'" required></label>'+
      '<label class="setup-wide">卡牌描述<textarea name="scene" maxlength="180">'+esc(fields.scene)+'</textarea></label>';
    if(chance){
      const items=Object.entries(itemsFor({settings}));
      const offers=fields.choices.map((choice,index)=>{
        const remove=btn('setup-choice-remove','移除',{ic:'minus',v:index,tip:'移除第 '+(index+1)+' 项'});
        if(typeof choice==='string')return '<li class="setup-choice-legacy">'+esc(eventOptions({settings},{choices:[choice]})[0]?.label)+remove+'</li>';
        return '<li class="setup-choice-buy">'+setupNumber('choice-price-'+index,'花（金币 $）',choice.price,0,MATCH_LIMITS.effectMax)+
          '<label>买<select name="choice-item-'+index+'">'+items.map(([id,item])=>opt(id,item.name+(itemEnabled({settings},id)?'':'（停用）'),choice.item)).join('')+'</select></label>'+remove+'</li>';
      }).join('');
      content+='<fieldset class="setup-wide setup-purchases"><legend>玩家可选行动（至少一项）</legend><ul>'+offers+'</ul>'+
        btn('setup-choice-add','添加购买选项',{ic:'plus',off:fields.choices.length>=MATCH_LIMITS.choiceMax})+'</fieldset>';
    }else{
      content+='<label>卡牌效果<select name="effect">'+opt('amount','金币增减',fields.effect)+opt('item','获得道具',fields.effect)+
        opt('station','前往指定地块',fields.effect)+opt('clothes','失去一件衣物',fields.effect)+'</select></label>'+
        (fields.effect==='amount'?setupNumber('amount','金币变化（负数为扣款）',fields.amount,-MATCH_LIMITS.effectMax,MATCH_LIMITS.effectMax):
          fields.effect==='item'?'<label>道具<select name="item">'+Object.entries(itemsFor({settings})).map(([id,item])=>opt(id,item.name,fields.item)).join('')+'</select></label>':
          fields.effect==='station'?'<label>目的地<select name="station">'+Object.entries(STATIONS).map(([id,station])=>opt(id,station.name,fields.station)).join('')+'</select></label>':'');
    }
  }
  return '<form id="setup-editor" class="setup-form"><h3 class="setup-wide">'+(key==null?'添加':'编辑')+(tile?'地块':'卡牌')+'</h3>'+content+
    '<div class="actions setup-wide">'+prim('setup-save','保存编辑',{ic:'check'})+
    btn('setup-edit-cancel','取消')+'</div></form>';
}

function resolutionPicker(settings,modes,name,label){
    const {imageMin,imageMax,imageStep}=MATCH_LIMITS;
    const width=settings[name+'Width'], height=settings[name+'Height'];
    const presets=Object.entries(IMAGE_PRESETS[name]);
    const mode=modes?.[name]??presets.find(([,size])=>size[0]===width&&size[1]===height)?.[0]??'custom';
    return '<div class="setup-resolution"><label>'+label+'<select name="'+name+'Preset" data-resolution="'+name+'">'+
      presets.map(([id,size])=>opt(id,resolutionLabels[id]+' · '+size.join(' × '),mode)).join('')+
      opt('custom','自定义',mode)+'</select></label>'+(mode==='custom'?'<div class="setup-custom-size">'+
        setupNumber(name+'Width','宽度（像素）',width,imageMin,imageMax,imageStep)+
        setupNumber(name+'Height','高度（像素）',height,imageMin,imageMax,imageStep)+'</div>':'')+'</div>';
}
function backgroundPicker(u){
  const choices=[{id:'',label:'默认背景'},...(u.backgrounds??[]).map(item=>({...item,label:'第 '+item.round+' 夜 · '+resultDate.format(item.completedAt)}))];
  return '<section class="setup-backgrounds" aria-label="棋盘背景"><h3>棋盘背景</h3><div class="setup-background-grid">'+choices.map(item=>{
    const chosen=(u.backgroundSelected??'')===item.id, url=safeURL(item.thumbnail??item.url);
    return '<button type="button" class="background-card" data-act="setup-background" data-v="'+esc(item.id)+'" aria-pressed="'+chosen+'">'+
      '<span class="background-swatch">'+(url?'<img src="'+url+'" alt="" loading="lazy">':'')+
      (chosen?'<span class="background-check">'+icon('check',16)+'</span>':'')+'</span>'+
      '<span>'+esc(item.label)+'</span></button>';
  }).join('')+'</div></section>';
}
function setupSettings(u) {
  const settings=u.settings??defaultSettings(), panel=u.settingsPanel;
  const {cashMax,deckMax}=MATCH_LIMITS;
  let contents='';
  if(panel==='items')contents=setupItems(settings,u);
  else if(panel){
    const tiles=panel==='tiles', properties=panel==='properties';
    const deck=panel==='chance'?settings.chanceCards:settings.fateCards;
    const entries=tiles?BOARD.flatMap((spot,i)=>{
      const effective=settings.specialTiles[i]??spot;
      return effective.type==='property'?[]:[[i,effective]];
    }):properties?[...new Set([...Object.keys(PROPERTY_CARDS),...Object.keys(settings.propertyCards??{})])].map(id=>[id,propertyCardAt(settings,id)]):Object.entries(deck);
    const full=tiles?BOARD.every((spot,i)=>spot.type!=='property'||settings.specialTiles[i]):properties?
      entries.filter(([id])=>isCustomProperty(id)).length>=MATCH_LIMITS.customPropertyMax:entries.length>=deckMax;
    const cards=entries.map(([key,entry])=>{
      const title=tiles||properties?entry.name:entry.title;
      const kind=properties?'地产':tiles?tileTypeLabel(entry.type):panel==='chance'?'机会':'命运';
      const detail=properties?'地价 '+money(entry.price)+' · 基础租金 '+money(entry.rent):tiles?entry.hint:panel==='chance'?
        eventOptions({settings},entry).map(choice=>choice.label).join(' · '):fateDetail(entry,{settings},itemsFor({settings}));
      const description=tiles||properties?entry.description:entry.scene;
      return '<li class="setup-entry" data-kind="'+esc(tiles||properties?entry.type:panel)+'"><div class="setup-entry-head"><small>'+icon(tiles||properties?entry.icon:panel==='chance'?'spark':'cards',16)+esc(kind)+'</small>'+
        wrap(btn('setup-edit','编辑',{v:key,tip:'编辑'+title,off:!!u.settingsDraft}),
          properties?btn('setup-property-trial','试用',{v:key,off:!u.roster.length}):'')+'</div><h4>'+esc(title)+'</h4>'+
        (description?para(description):'')+(detail?'<small class="setup-entry-effect">'+esc(detail)+'</small>':'')+
        (properties?'<details class="property-prompt"><summary>拍摄提示词与范围</summary>'+para(entry.photoPrompt)+
          (entry.photoCoverage?.default?para(entry.photoCoverage.default):'')+'</details>':'')+
        (properties&&isCustomProperty(key)?'<label class="item-toggle"><input type="checkbox" name="setup-property" value="'+esc(key)+'"'+
          (settings.disabledProperties.includes(key)?'':' checked')+(u.settingsDraft||u.librarySaving?' disabled':'')+'>参与洗牌</label>':'')+'</li>';
    }).join('');
    contents='<section class="setup-library" aria-labelledby="setup-library-title"><div class="section-head"><h3 id="setup-library-title">'+
      setupPanels[panel]+' <small>'+entries.length+(tiles?' 格':' 张')+'</small></h3>'+
      btn('setup-add',properties?'新增地产卡':tiles?'添加地块':'添加卡牌',{ic:'plus',off:full||!!u.settingsDraft||u.librarySaving})+'</div>'+
      setupEditor(settings,u)+alert(u.settingsError)+'<ul class="setup-entry-grid"'+(properties?' id="setup-items-grid"':'')+'>'+cards+'</ul></section>';
  }
  return '<section class="match-settings" aria-labelledby="match-settings-title"><div class="section-head"><h2 id="match-settings-title">开局设置</h2>'+
    btn('setup-defaults','恢复默认',{ic:'reset'})+'</div><form id="setup-basics" class="setup-basics">'+
    setupNumber('startCash','初始资金（每人 · 金币）',settings.startCash,0,cashMax)+
    setupNumber('startBonus','经过起点奖励（金币）',settings.startBonus,0,cashMax)+
    resolutionPicker(settings,u.resolutionModes,'portrait','立绘分辨率（像素）')+
    resolutionPicker(settings,u.resolutionModes,'photo','照片分辨率（像素）')+'</form>'+backgroundPicker(u)+
    '<div class="setup-tabs" role="group" aria-label="开局内容">'+Object.entries(setupPanels).map(([id,name])=>
      '<button type="button" class="button" data-act="setup-panel" data-v="'+id+'" aria-pressed="'+(panel===id)+'"'+
      (u.settingsDraft?' disabled':'')+'>'+name+'</button>').join('')+
    '</div>'+contents+'</section>';
}

function stickerBadge(u,id) {
  const pack=u.stickers?.characters?.[id], total=u.stickers?.total;
  const [status,label]=u.stickerStatus==='loading'?['unknown','表情包读取中']:
    u.stickerStatus==='error'||!Number.isInteger(total)?['unknown','表情包状态未知']:
    pack?.complete?['complete',pack.stickers?.length?'表情包齐全':'表情包齐全 · 未启用']:
    pack?.done>0?['partial','表情包 '+pack.done+' / '+total]:['empty','未生成表情包'];
  return '<small class="sticker-badge" data-status="'+status+'">'+esc(label)+'</small>';
}

export function lobbyPage(s,u) {
  if(!u.setup){
    const active=u.slot&&!u.slot.ended;
    if(u.recordsOpen)return recordsPage(u);
    const developer=btn('developer-tools','开发者工具',{off:u.loading||u.starting});
    return mast(s,u)+'<main class="lobby lobby-entry"><section class="lobby-main"><div class="section-head"><h1>本夜同桌</h1></div>'+
      (u.loading?para('正在读取对局…'):u.slotError?alert(u.slotError)+wrap(btn('load-roster','重新读取对局'),developer):
        (active?para('当前对局 · 第 '+u.slot.round+' 夜'):'')+wrap(
          active?prim('load','继续对局',{v:u.slot.sessionId,ic:'arrow',off:u.starting}):'',
          btn('setup','重开',{ic:'reset',off:u.starting}),btn('records','对局记录',{ic:'book'}),developer))+alert(u.error)+'</section></main>';
  }
  const chosen=u.selected.map(id=>u.roster.find(p=>p.id===id));
  const slot=(p,i)=>'<div class="slot">'+face(p)+'<div><small>'+(i===0?'真人席':'同桌')+'</small><strong>'+esc(p?.name)+'</strong></div></div>';
  return mast(s,u)+'<main class="lobby"><section class="lobby-main"><div class="section-head"><h1>本夜同桌</h1><span>让三位邻舍全部达到调教完成即可获胜</span></div>'+
    '<div class="slots">'+slot(u.human||{name:'我'},0)+RIVAL_SEATS.map((id,i)=>slot(chosen[i]||{name:CAST[id].name+' · 补位'},i+1)).join('')+'</div>'+
    '<div class="section-head"><h2>邀请角色</h2><span>'+chosen.length+' / 3</span></div><div class="invites">'+u.roster.map(p=>{
      const active=u.selected.includes(p.id);
      return '<button class="invite" data-act="invite" data-v="'+p.id+'" aria-pressed="'+active+'"'+(!active&&chosen.length===3?' disabled':'')+'>'+face(p)+
        '<span class="invite-copy"><strong>'+esc(p.name)+'</strong>'+stickerBadge(u,p.id)+'</span>'+icon(active?'check':'plus',15)+'</button>';
    }).join('')+'</div>'+(!u.roster.length?para(u.loading?'正在读取邻舍角色…':'空席将由会所的成年常客补齐。'):'')+
    (u.rosterError?alert(u.rosterError)+btn('load-roster','重新读取角色'):'')+setupSettings(u)+alert(u.error)+
    (u.slot&&!u.slot.ended?para('开始新局后会覆盖当前进度。'):'')+
    wrap(prim('start',u.starting?'正在入席…':'开始新局',{ic:'dice',off:u.loading||u.starting||u.saving||u.failed||!!u.settingsDraft||u.librarySaving}),
      btn('setup-cancel','返回大厅',{off:u.starting}))+'</section></main>';
}

const resultDate=new Intl.DateTimeFormat('zh-CN',{dateStyle:'medium',timeStyle:'short'});
function recordsPage(u) {
  const entries=u.records??[];
  const contents=u.recordsLoading?para('正在读取对局记录…'):
    !entries.length?para('完成一局后，结算会显示在这里。'):
    '<ul class="result-list">'+entries.map(entry=>{
      const {id,completedAt,round,winnerName}=entry;
      const deleting=u.deleteRecord===id;
      return '<li><div class="result-list-entry"><div><strong>'+esc(winnerName)+'获胜</strong>'+
        para(resultDate.format(completedAt)+' · '+round+' 夜')+'</div>'+
        wrap(btn('record-open','查看结算',{v:id,ic:'arrow',off:u.recordBusy}),
          btn('record-delete','删除',{v:id,off:u.recordBusy}))+'</div>'+
        (deleting?'<div class="result-confirm" role="group" aria-label="确认删除对局记录">'+para('删除这局结算和胜利图？')+
          wrap(btn('record-delete-yes','确认删除',{v:id,css:'warning',off:u.recordBusy}),
            btn('record-delete-no','取消',{off:u.recordBusy}))+'</div>':'')+'</li>';
    }).join('')+'</ul>';
  return mast(null,u)+'<main class="lobby result-page"><section class="lobby-main"><div class="section-head"><h1>对局记录</h1>'+
    btn('records-close','返回大厅',{ic:'arrow',off:u.recordBusy})+'</div>'+alert(u.recordsError)+contents+'</section></main>';
}

function resultTable(rows) {
  const highestVolume=Math.max(0,...rows.map(row=>row.milliliters));
  const highestOrgasms=Math.max(0,...rows.map(row=>row.orgasms));
  return '<div class="result-stats"><table><thead><tr><th scope="col">角色</th>'+RESULT_STATS.map(([,label])=>
    '<th scope="col">'+esc(label)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>{
    const award=(row.milliliters>0&&row.milliliters===highestVolume?'<strong class="result-award">榨汁姬</strong>':'')+
      (row.orgasms>0&&row.orgasms===highestOrgasms?'<strong class="result-award">杂鱼小穴</strong>':'');
    return '<tr><th scope="row"><span>'+esc(row.name)+'</span>'+award+'</th>'+RESULT_STATS.map(([key,label])=>
      '<td data-label="'+esc(label)+'">'+row[key]+(key==='milliliters'?' mL':'')+'</td>').join('')+'</tr>';
  }).join('')+'</tbody></table></div>';
}

export function recordPage(record,u) {
  const {victory}=record;
  const url=safeURL(victory?.url);
  const queued=['queued','generating'].includes(victory?.status);
  const controls=victory?wrap(
    !queued?btn('victory-regenerate',victory.status==='error'?'重试胜利图':'重新生成',{ic:'reset',off:u.recordBusy}):'',
    !queued&&victory.promptVersion!==VICTORY_PROMPT_VERSION?btn('victory-redraw','用新版提示词重绘',{ic:'spark',off:u.recordBusy}):'',
    url?btn('board-use-victory',u.backgroundDefault===record.sessionId?'已设为棋盘背景':'用作棋盘背景',
      {off:u.recordBusy||u.backgroundDefault===record.sessionId}):''):'';
  const status=queued?(u.recordError?btn('record-reload','重试读取进度',{ic:'reset'}):
    artProgress({art:{victory}},'victory',false,'胜利图')):victory?.status==='error'?alert(victory.error):'';
  const zoom=url?'<button class="photo-open" data-act="victory-zoom" aria-label="放大胜利图">'+
    '<img class="photo" src="'+url+'" alt="胜利图"><span class="portrait-zoom" aria-hidden="true">'+icon('expand')+'</span></button>':'';
  const image=victory?'<section class="result-picture" aria-label="胜利图" data-art-slot="result-image">'+zoom+status+controls+'</section>':'';
  const viewer=u.modal?.type==='victory-photo'&&url?
    '<div class="overlay"><section class="modal modal-photo'+(u.modal.original?' original':'')+
    '" role="dialog" aria-modal="true" aria-labelledby="dialog-title" tabindex="-1"><header><h2 id="dialog-title">胜利图</h2><div class="standing-tools">'+
    btn('portrait-size',u.modal.original?'适应窗口':'原始尺寸',{ic:'expand'})+
    refinementButton(u,!!url&&!queued)+nav('close','关闭','close')+'</div></header>'+
    '<div class="modal-body"><img class="photo-full" src="'+url+'" alt="胜利图" data-art-slot="result-full"></div></section></div>':'';
  const date=record.completedAt?resultDate.format(record.completedAt)+' · ':'';
  return mast(null,{...u,lobby:true})+'<main class="lobby result-page"'+(u.modal?' inert':'')+'><section class="lobby-main">'+
    '<div class="section-head"><h2>终局结算</h2>'+btn('record-back',u.recordFromGame?'返回大厅':'返回对局记录',{ic:'arrow'})+'</div>'+
    '<p class="result-date">'+esc(date+record.round+' 夜')+'</p><h1 class="result-headline">'+esc(record.headline)+'</h1>'+
    (record.lastVolunteer?para(record.lastVolunteer+'主动签约，成为你的契侍。'):'')+
    resultTable(record.rows)+wrap(btn('record-album','打开相册',{ic:'camera'}),
      record.winner===PLAYER?prim('bonus-service','发起免费服务',{ic:'handshake'}):'')+
    image+alert(u.recordError)+'</section></main>'+viewer+(u.modal?.type==='property-photos'?recordAlbumView(record,u):'');
}
function coords(i) {
  const side=Math.floor(i/10),k=i%10;
  return [[1,k+1],[k+1,11],[11,11-k],[11-k,1]][side].join(' / ');
}
function positionOf(s,u,id) {
  if(u.walk?.actor===id)return u.walk.pos;
  if(u.cardDraw?.started!=null&&u.cardDraw.card.actor===id)return u.cardDraw.card.tile??s.players[id].pos;
  return s.players[id].pos;
}
function tile(s,i,u) {
  const t=tileAt(s,i),p=s.parcels[i],ids=SEATS.filter(id=>positionOf(s,u,id)===i);
  const trap=visibleTrap(s,i), propertyTrap=TRAPS[p?.trap];
  const special=['chance','fate','police','hospital','bank'].includes(t.type);
  const selected=u.highlight??positionOf(s,u,s.phase.actor||PLAYER);
  const deedLevel=p?.owner?Math.min(propertyLevel(s,i),MAX_PROPERTY_LEVEL):0;
  const text=[tag(i)+' '+t.name,p?.owner?'店主 '+actorName(s,p.owner)+' · '+deedLevel+' 级':'',propertyTrap?'地产机关 '+propertyTrap.name:'',trap?'道具陷阱 '+trap.name:'',ids.length?'在场 '+ids.map(id=>actorName(s,id)).join('、'):''].filter(Boolean).join(' · ');
  const pawns=ids.map(id=>'<span class="pawn" style="--seat:'+CAST[id].color+'" title="'+
    esc(actorName(s,id)+(s.players[id].detained?' · 囚禁中':''))+'">'+actorFace(s,id)+
    (s.players[id].detained?'<span class="pawn-lock">'+icon('lock',12)+'</span>':'')+'</span>').join('');
  const ownerColor=p?.owner&&CAST[p.owner]?.color;
  const style='grid-area:'+coords(i)+(ownerColor?';--property-color:'+ownerColor+';--deed-level:'+deedLevel:'');
  const incident=t.type==='incident'?' data-incident="'+esc(t.fate)+'"':'';
  const deeds=deedLevel?'<span class="deed-markers" aria-hidden="true">'+'<i class="deed"></i>'.repeat(deedLevel)+'</span>':'';
  return '<button class="tile '+(t.type==='property'&&ownerColor?'property-owned ':'')+(special?'tile-special ':'')+(i===selected?'selected ':'')+(u.walk?.pos===i?'passing ':'')+(ids.length?'occupied ':'')+(ids.length>1?'crowded':'')+'" data-act="tile" data-v="'+i+'" data-kind="'+t.type+'"'+incident+' style="'+style+'" title="'+esc(text)+'" aria-label="'+esc(text)+'"><span class="tile-top"><i>'+tag(i)+'</i>'+(special?'':icon(t.icon,12))+'</span><strong>'+esc(t.name)+'</strong>'+(special?'<span class="tile-symbol" aria-hidden="true">'+icon(t.icon,25)+'</span>':'')+deeds+(propertyTrap?'<span class="tile-trap tile-property-trap" aria-hidden="true">'+icon('shield',13)+'</span>':'')+(trap?'<span class="tile-trap" aria-hidden="true">'+icon(trap.icon||'bolt',13)+'</span>':'')+'<span class="pawns">'+pawns+'</span></button>';
}
function visibleTrap(s,i){
  const trap=s.streetTraps?.[i];
  return trap?itemFor(s,trap.item):null;
}
function crew(s,u) {
  return '<section class="crew" aria-label="同桌角色"><h2>同桌</h2>'+SEATS.map(id=>{
    const p=s.players[id],pos=positionOf(s,u,id),at=tileAt(s,pos);
    const labels=[id===PLAYER?'你':'',p.master?actorName(s,p.master)+'的契侍':'',p.detained?'囚禁中':p.hold?STATIONS[p.hold].status:''].filter(Boolean).join(' · ');
    const wardrobe=p.layers?'<span class="seat-wardrobe" role="img" aria-label="穿着 '+p.layers+' 件衣服" title="穿着 '+p.layers+' 件衣服">'+icon('shirt',12).repeat(p.layers)+'</span>':'';
    const trainingLabel=id===PLAYER?'':trainingComplete(s,id)?'调教完成':'调教值 '+training(s,id)+'/100';
    const debt=due(s,id),balanceDetails=debt?'<small>可用 '+money(p.cash)+' · 欠款 '+money(debt)+'</small>':'';
    return '<button class="seat" data-act="person" data-v="'+id+'" style="--seat:'+CAST[id].color+'">'+actorFace(s,id)+
      '<span class="seat-copy"><span class="seat-name"><strong>'+esc(actorName(s,id))+'</strong>'+(trainingLabel?'<small class="seat-training'+(trainingComplete(s,id)?' complete':'')+'">'+esc(trainingLabel)+'</small>':'')+'</span><small>'+tag(pos)+' '+esc(at.name)+'</small></span>'+ 
      '<span class="seat-end"><span class="seat-balance">'+wardrobe+'<b class="'+(accountBalance(s,id)<0?'cash-loss':'')+'">'+money(accountBalance(s,id))+'</b></span>'+balanceDetails+ 
      (labels?'<small title="'+esc(labels)+'">'+esc(labels)+'</small>':'')+'</span></button>';
  }).join('')+'</section>';
}
function receiptText(text) {
  return esc(text.replaceAll('更衣机关',TRAPS.strip.name)).replace(/(现金\s+)([+−-]\$\d+(?:,\d{3})*)(?![\d,])/g,(_,prefix,amount)=>prefix+cashDelta(amount));
}
function receipt(s){return s.receipt.length?'<ul class="receipt">'+s.receipt.map(t=>'<li>'+receiptText(t)+'</li>').join('')+'</ul>':para('本次没有资产变动');}
function throwView(steps,roll,faces=[steps]) {
  const elapsed=roll?Math.round(performance.now()-roll.started):0;
  const tumbling=roll&&elapsed<roll.duration;
  return '<div class="dice-pair throw-view" role="status">'+
    faces.map(value=>tumbling?tumblingDie(elapsed,roll.duration):die(value)).join('')+
    para(tumbling?'掷骰中…':'掷出 '+faces.join(' + ')+(faces.length>1?' = '+steps:'')+' 点')+'</div>';
}
function feed(s,entries,showNight=false) {
  const changes=new Map((s.reports||[]).map(r=>[r.seq,r.deltas]));
  return '<ol class="feed">'+entries.map(e=>'<li>'+(showNight?'<small>第 '+e.round+' 夜</small>':'')+
    receiptText(e.text)+(changes.get(e.seq)||[]).map(d=>'<div class="feed-delta">'+receiptText(d)+'</div>').join('')+'</li>').join('')+'</ol>';
}
function recentReceipts(s) {
  const groups=new Map();
  for(const entry of s.history){
    if(!groups.has(entry.round))groups.set(entry.round,[]);
    groups.get(entry.round).push(entry);
  }
  return '<section class="last" aria-labelledby="receipts-title"><h2 id="receipts-title">最近回执</h2>'+
    '<div id="receipts-scroll" class="receipts-scroll" tabindex="0" role="region" aria-label="按夜查看行动记录">'+
    ([...groups].map(([night,entries])=>'<section class="receipt-night"><h3>第 '+esc(night)+' 夜</h3>'+feed(s,entries)+'</section>').join('')||
      para('本局暂无行动记录'))+'</div></section>';
}
function chatMessage(s,message) {
  if(!SEATS.includes(message.actor))return '';
  const own=message.actor===PLAYER, sender=own?'你':actorName(s,message.actor);
  const url=validTableSticker(message.sticker)?esc(message.sticker.url):'';
  const sticker=message.sticker?.key;
  return '<li class="chat-message'+(own?' chat-own':'')+'">'+actorFace(s,message.actor)+
    '<div class="chat-copy"><div class="chat-sender"><strong>'+esc(sender)+'</strong><small>第 '+esc(message.night)+' 夜</small></div>'+
    (message.text?'<p class="chat-bubble">'+esc(message.text)+'</p>':'')+
    (url?'<img class="chat-sticker" src="'+url+'" alt="'+esc(sticker||'表情包')+'" decoding="async" width="112" height="112">':'')+'</div></li>';
}
function tableChat(s,u,rail=false) {
  const messages=(s.tableChat||[]).map(message=>chatMessage(s,message)).join('');
  const paused=!!(u.chatBusy||u.failed||s.chatReply);
  const reaction=u.reactionBusy?'<p class="chat-status" role="status">正在按角色性格生成新回复…</p>':
    u.reactionError&&s.tableReactions?.[0]?.id===u.reactionError.id?
      '<div class="chat-status">'+btn('reaction-retry','重试生成角色回复',{ic:'reset',off:u.saving||u.failed})+'</div>':'';
  return '<section class="table-chat'+(rail?' rail-chat':'')+'" aria-label="同桌聊天">'+
    '<div id="chat-scroll" class="chat-scroll" role="log" aria-label="同桌消息" tabindex="0">'+
    (messages?'<ol class="chat-messages">'+messages+'</ol>':para('还没有聊天消息。'))+'</div>'+
    '<div data-chat-status>'+alert(u.chatError)+(u.chatBusy?'<p class="chat-status" role="status">同桌正在回复…</p>':s.chatReply?
      '<div class="chat-status">'+btn('chat-retry','重试回复',{ic:'reset',off:u.saving||u.failed})+'</div>':'')+reaction+'</div>'+
    '<form id="chat-form" class="chat-form"><input id="table-chat-text" type="text" name="chat" aria-label="聊天消息"'+
    ' placeholder="发消息给同桌" maxlength="'+CHAT_LIMIT+'" autocomplete="off" value="'+esc(u.chatDraft)+'" required>'+
    prim('chat-send','发送',{off:paused})+'</form></section>';
}
function railViews(u) {
  const chat=u.railView==='chat';
  return '<div class="rail-views" role="group" aria-label="同桌侧栏">'+
    '<button type="button" data-act="receipts-rail" aria-pressed="'+!chat+'">最近回执</button>'+
    '<button type="button" data-act="chat-rail" aria-pressed="'+chat+'">同桌聊天</button></div>';
}
function turnReceipt(s) {
  const entries=Number.isInteger(s.turnStartSeq)?s.history.filter(e=>e.seq>s.turnStartSeq):[];
  return entries.length?'<div class="turn-receipt">'+feed(s,entries)+'</div>':receipt(s);
}
function nextTurnButton(s,u) {
  const action=nextTurnAction(s);
  if(!action||u.roll||u.walk||u.cardDraw)return '';
  return action.type==='roll'?wrap(prim('step','再掷一次',{ic:'dice',off:u.saving}),btn('bag','使用道具',{ic:'bag',off:u.saving})):
    wrap(prim('step','下一步',{ic:'arrow',off:u.saving}));
}
function firstRoll(s) {
  return s.round===1 && s.lastRoll==null;
}
const TIPS = {
  purchase:['买地也要留现金','地契能收租，也计入净资产。买完若只剩一点现金，下次付租就可能需要筹款。'],
  rent:['付款前看机关','拆机关券可拆窃衣机关和绳索陷阱。备用浴袍能挡窃衣机关，租金仍需结算。'],
  'street-trap':['落在道具陷阱格','对手把陷阱道具放在所在格。你停在该格时，可用拆机关券提前清除。'],
  duel:['平局也要付租','在地产押衣盲骰时，胜利免租，平局照付，输了还要脱下一件衣物。'],
  inspectDuel:['押衣争取奖品','机会卡的盲骰获胜可领取奖品，平局保留衣物，输了脱下一件。'],
  funding:['先筹款再结算','付不起账单时可以典当衣物。衣物要向当票上的买家赎回。'],
  bank:['经过银行可以抵押','地契可借估值的一半（向下取整）。下次经过或停在银行时归还借款的 120%（向上取整）。'],
  auction:['赎身金额记入契约','拍卖成交款成为赎身金额。无人竞拍时，未偿欠款转给契侍的新主人。'],
  stage:['公开舞台双方押衣','低点方脱一件，平局保留衣物。挑战者获胜领取奖金。'],
  held:['停留也暂停收租','休养和留置期间停掷、停租。提前离开值不值得，要看你有多少地契在收租。'],
  counter:['衣物按件成交','每件衣物基础价 '+money(200)+'。角色会根据脱下后的羞耻度决定是否出售。'],
  event:['机会卡有选择','先看卡面各选项的收益与代价，也可以谢绝本次机会。'],
  fate:['命运卡直接结算','抽到的奖罚会直接结算。现金不足时，先处理筹款账单。'],
  finished:['对局记录','在大厅可以回看已完成对局的结算和胜利图。'],
  default:['别把现金花光','看到好地块也可以先算租金。手头的现金越少，遇到意外支出就越容易变卖资产。'],
};
const generalTips = [
  ['终局条件','三位邻舍都达到调教完成时你获胜。调教值显示在同桌角色名字旁。'],
  ['牌堆里的已抽牌','点机会格或命运格可查牌面和已抽走的牌。牌堆抽完后，下次抽牌时重洗。'],
  ['按夜看回执','回执记下每个人的落点、付款和交易。看完当前结果，再点「下一步」交棒。'],
  ['灰底代表无主','房产成交后，底色会变成店主的座位色。点格子可查地价、租金和在场角色。'],
  ['当票上有买家','典当过的衣物要向原买家赎回。点人物头像可在衣柜里找对应当票。'],
  ['经过商店也能补货','打开货架后可以买一件道具，离开时接着走剩余格数。'],
  ['开账本查明细','账本能看到债权、欠款和地契。筹款前先看看抵押还能换多少现金。'],
  ['在自家地产布置机关','自己回合掷骰前，打开账本地契或自家地产详情。每夜可付费布置一个地产机关。'],
  ['风纪室能查拆机关','被留置后可以付费解禁，或免费掷出 6 点离开。正常到访时可以付费查拆机关。'],
  ['护理室可以补衣','正常到访可以补一件未出当的衣物。休养期间也可以付费提前复工。'],
  ['掷到六点再投一次','结算落点后，本回合可以再投一次。每人每夜最多获得一次追加掷骰。'],
  ['停在自己的地产可升级','停在自己未抵押的地产上，可以付原地价的一半（向上取整）升一级。每升一级，租金增加原基础租金的 50%，最高三级。'],
  ['赎衣邀约可以还价','对方提出赎衣时，可以按当票金额成交，也可以另报一个价格。'],
];
export function tipAt(s,index) {
  const phase=s.phase, kind=phase.kind==='ready'&&firstRoll(s)?'start':phase.kind;
  const duelTip={cash:TIPS.stage,inspect:TIPS.inspectDuel};
  const start=['落点决定机会','首掷决定你走到哪一格。路过'+tileAt(s,START_TILE).name+'可领 '+money(startBonus(s))+'，落在无主地块可以置业。'];
  const current=kind==='start'?start:(kind==='duel'&&duelTip[phase.reward])||TIPS[kind]||TIPS.default;
  const available=[current,...[start,...Object.values(TIPS)].filter(tip=>tip!==current),...generalTips];
  return available[index%available.length];
}
function tips(s,u,location) {
  const [title,detail]=tipAt(s,u.tipIndex??0), description='tip-text-'+location;
  const visible=location===(u.modal?'dialog':'board');
  return '<button type="button" class="tip-card" data-act="next-tip" aria-label="下一条提示" aria-describedby="'+description+'" title="下一条提示">'+
    '<span class="tip-copy" id="'+description+'"><strong class="tip-title">'+esc(title)+'</strong><span class="tip-detail">'+esc(detail)+'</span></span>'+
    icon('arrow',16)+'</button><span class="tip-announcement" role="status">'+esc(visible?u.tipAnnouncement:'')+'</span>';
}
export function currentActor(s) {
  const p=s.phase;
  return p.actor||[p.seller,p.buyer].find(id=>id&&id!==PLAYER)||(p.kind==='rent'?s.parcels[p.tile]?.owner:null)||PLAYER;
}
function artProgress(u,key,changing=false,subject='立绘') {
  const task=u.art[key];
  let label=subject+'排队中', value='';
  if(task?.stage==='saving')label='正在保存'+subject;
  else if(task?.stage==='preparing')label='正在编写提示词';
  else if(task?.stage==='waiting')label='ComfyUI 排队中';
  else if(task?.stage==='sampling'){
    const percentage=Math.round(task.step/task.total*100);
    label=task.step+'/'+task.total+' 步 · '+percentage+'%';
    value=' value="'+percentage+'"';
  }else if(task?.status==='generating')label=changing?'角色正在更衣':'正在生成'+subject;
  return '<div class="changing" role="status"><span>'+label+'</span>'+
    '<progress aria-label="'+subject+'生成进度" max="100"'+value+'></progress></div>';
}
function portrait(s,u,id) {
  const key=artKey(s,id),art=s.art[key],name=actorName(s,id);
  if(id===PLAYER)return '<div class="player-avatar">'+actorFace(s,id)+'</div>';
  const displayed=displayedPortrait(s,id);
  const src=safeURL(displayed?.url);
  const image=src?'<img src="'+src+'" alt="'+esc(name+' · '+portraitLabel(s,id))+'">':'';
  const view=src?'<button type="button" class="portrait-open" data-act="portrait" data-v="'+id+'" title="放大立绘" aria-label="放大'+esc(name)+'的立绘">'+image+
    '<span class="portrait-zoom" aria-hidden="true">'+icon('expand',18)+'</span></button>':actorFace(s,id,'portrait-face');
  const fallback=displayed&&displayed.key!==key?'<small class="portrait-target">目标 · '+esc(portraitLabel(s,id))+'</small>':'';
  const status=fallback+(art?.status==='error'?btn('art-retry',art.blank?'空白图 · 重试立绘':'重试立绘',{v:key,ic:'reset',tip:art.error}):
    u.artError?btn('art-poll','重试读取进度',{ic:'reset'}):
    art?.status==='queued'?artProgress(u,key,level(s,id)>0):'');
  return '<div class="portrait'+(!src?' portrait-pending':'')+(status?' has-status':'')+'" data-art-slot="portrait:'+esc(key)+'">'+view+status+'</div>';
}
function bankTurn(s,u) {
  const { tile,landing,repaymentId,borrowedId }=s.phase;
  const repayment=s.loans.find(loan=>loan.id===repaymentId);
  const borrowed=s.loans.find(loan=>loan.id===borrowedId);
  const off=u.saving||!!u.walk;
  const continueButton=wrap(prim('bank-leave',landing===tile?'离开银行':'继续前往'+tileAt(s,landing).name,{ic:'arrow',off}));
  const tickets=bankTickets(s,PLAYER);
  const wardrobe=tickets.length?'<h3>银行赎衣</h3><div class="funds">'+tickets.map(t=>btn('bank-redeem',
    '赎回'+wardrobeFor(PLAYER).pieces[t.index]+' · '+money(t.redeem),{v:t.id,off:off||s.players[PLAYER].cash<t.redeem})).join('')+'</div>':'';
  if(repayment){
    if(repayment.status==='active')return para('抵押借款待结算。');
    const property=tileAt(s,repayment.tile).name;
    const result=repayment.status==='paid'?line(property+'抵押已还清',money(-repayment.amount),true):
      para(property+'的地契已交割，抵押借款结清。');
    return result+wardrobe+continueButton;
  }
  if(borrowed){
    const property=tileAt(s,borrowed.tile).name;
    const amount=borrowed.advance??loanTerms(s,borrowed.tile).advance;
    return line(property+'抵押到账','+'+money(amount),true)+line('下次到银行还款',money(borrowed.amount))+
      para('抵押期间暂停收租。')+wardrobe+continueButton;
  }
  const offers=Object.keys(s.parcels).map(Number).filter(i=>canBorrow(s,i)).map(i=>{
    const {advance,amount}=loanTerms(s,i);
    return btn('loan',tileAt(s,i).name+'抵押 +'+money(advance)+' · 下次到银行还 '+money(amount),{v:i,off});
  });
  return para('地契可借估值的一半（向下取整）。下次经过或停在银行时归还借款的 120%（向上取整）。抵押期间暂停收租。')+
    (offers.length?'<div class="funds">'+offers.join('')+'</div>':para('暂无可抵押的地契。'))+wardrobe+continueButton;
}
function finance(s) {
  const price=pawnPrice(s,PLAYER);
  const label=pawnBuyers(s,PLAYER).length?'典当'+garment(s,PLAYER):'当给银行';
  return price?'<div class="funds">'+btn('pawn-list',label+' · +'+money(price),{ic:'shirt'})+'</div>':'';
}
function fundingSales(s) {
  const deeds=fundingProperties(s,PLAYER);
  const tickets=fundingTickets(s,PLAYER);
  const group=(title,offers)=>offers.length?'<details class="funding-options" data-funding-panel="'+title+'"><summary>'+title+'（'+offers.length+'）</summary>'+offers.join('')+'</details>':'';
  return group('出售地产',deeds.map(({tile,value,debt,proceeds})=>{
    const name=tileAt(s,tile).name;
    return '<div class="funding-option"><div><strong>'+esc(name)+'</strong>'+
      para('估值 '+money(value)+(debt?' · 先还贷 '+money(debt):''))+'</div>'+
      btn('fund-sell-property',proceeds>0?'出售 · +'+money(proceeds):'无净收入',{v:tile,off:proceeds<=0})+'</div>';
  }))+group('转当衣物',tickets.map(({ticket:t,value})=>
    '<div class="funding-option"><div><strong>'+esc(actorName(s,t.seller)+'的'+wardrobeFor(t.seller).pieces[t.index])+'</strong>'+
    para('银行赎价 '+money(value))+'</div>'+btn('fund-transfer-ticket','转当 · +'+money(value),{v:t.id})+'</div>'));
}
function propertyRentLabel(s,tile) {
  return mortgageSuspendsRent(s,tile)?'抵押中 · 暂停收租':
    money(rentAt(s,tile))+(pledged(s,tile)?' · 已抵押':'');
}
const inventory=(s,item)=>s.players.player.items[item]||0;
function inventoryEntries(s) {
  return Object.entries(itemsFor(s)).filter(([id])=>itemEnabled(s,id));
}
function bagView(s,u) {
  const me=s.players.player, owned=inventoryEntries(s).filter(([id])=>inventory(s,id)>0);
  const library=u.modal.tab==='catalog';
  const tabs='<nav class="album-tabs" aria-label="道具背包">'+
    '<button type="button" data-act="bag-tab" data-v="inventory" aria-pressed="'+!library+'">背包</button>'+
    '<button type="button" data-act="bag-tab" data-v="catalog" aria-pressed="'+library+'">道具图鉴</button></nav>';
  if(library)return tabs+'<ul class="setup-entry-grid bag-catalog">'+Object.entries(itemsFor(s)).map(([id,item])=>
    itemCard(item,'','<div class="item-toggle">持有 '+inventory(s,id)+' 件 · '+(itemEnabled(s,id)?'已启用':'已停用')+'</div>')).join('')+'</ul>';
  const dice=me.effects?.moveDice;
  const pending=[me.effects?.pass?'下次掷骰多走 2 格':'',me.effects?.coupon?'下次付租减免 25%':'',
    me.effects?.fakeRolls?'假骰子 · 剩 '+me.effects.fakeRolls+' 次':'',
    dice?dice.points?'遥控骰子 · '+dice.points+' 点':'双持骰子 · 待投掷':'',
    me.effects?.aphrodisiac?'媚药 · 下次常规回合跳过':''].filter(Boolean);
  return tabs+line('所在格',tag(me.pos)+' · '+tileAt(s,me.pos).name)+
    (pending.length?line('已启用',pending.join(' / ')):'')+
    (owned.some(([,item])=>item.category!=='defense')?para(me.tacticRound===s.round?'今夜已用过一件战术道具。':'每夜可主动使用一件道具。'):'')+
    (owned.length?itemList(owned,([id,item])=>{
      const targets=u.walk?[]:itemTargets(s,id);
      const actions=targets.length?wrap(...targets.map(({id:target,label})=>btn('use-item',label,{v:id+':'+(target??'')}))):
        '<small class="item-unavailable">当前不可用</small>';
      return '<li class="item-row">'+itemInfo(item,'×'+inventory(s,id))+actions+'</li>';
    }):para('行囊是空的。'));
}
function shopView(s,tile) {
  const entries=(s.phase.stock??[]).filter(id=>itemEnabled(s,id)).map(id=>[id,itemFor(s,id)]);
  return (entries.length?'<ul class="item-list shop-items">'+entries.map(([id,item])=>'<li class="item-row">'+itemInfo(item,'')+
    '<div class="shop-purchase"><strong>'+money(item.price)+'</strong>'+btn('shop','买入',{v:id,ic:'coins',off:s.players.player.cash<item.price,tip:'买入'+item.name})+'</div></li>').join('')+'</ul>':para('本局未启用道具。'))+
    wrap(btn('shop-leave',s.phase.remaining?'跳过并继续前进':'离开'+tile.name));
}
function duelRules(s,reward,tile) {
  const wager=garment(s,PLAYER), rent=reward==='rent'?money(rentCharge(s,tile)):'';
  const prizes={rent:'免付 '+rent+' 租金',inspect:'获得 1 张'+itemFor(s,'inspect').name,cash:'获得 '+money(90)};
  return '<div class="duel-rules">'+para('盲骰时双方重新各掷一颗六面骰，点数高的一方获胜。你先看到自己的点数，对手的点数到亮骰时揭晓。')+
    line('你赢',prizes[reward]+(reward==='cash'?'，对手脱一件衣物':'，保留衣装'))+
    line('平局',rent?'付 '+rent+' 租金，保留衣装':'保留衣装')+
    line('你输',(rent?'付 '+rent+' 租金，并脱下':'脱下')+wager)+
    (rent&&s.parcels[tile]?.trap==='strip'?para('亮骰后，无论结果如何，本格窃衣机关都会清除。'):'')+'</div>';
}
function rent(s) {
  const {tile:i,inspected}=s.phase, price=rentCharge(s,i), p=s.parcels[i],cash=s.players.player.cash;
  const robe=heldEffect(s,PLAYER,'robe'), inspect=heldEffect(s,PLAYER,'inspect');
  const canBlock=p.trap==='strip'&&robe&&s.players.player.layers>0;
  return para('店主 '+actorName(s,p.owner)+' · 应付 '+money(price)+' · 现有 '+money(cash)+(cash<price?' · 还差 '+money(price-cash):' · 付后剩 '+money(cash-price)))+
    (price!==rentAt(s,i)?para('租金已减至 '+money(price)+'。'):'')+
    (TRAPS[inspected]?para('已拆除'+TRAPS[inspected].name):'')+wrap(
      prim(cash<price?'fund-rent':'rent',cash<price?'打开筹款账单':'付租 '+money(price),{ic:'coins'}),
      p.trap&&inspect?btn('inspect','拆机关后再决定 · ×'+inventory(s,inspect),{ic:'scan',tip:'使用'+itemFor(s,inspect).name}):'',
      canBlock?btn('robe','挡机关并付 '+money(price),{off:cash<price,tip:'使用'+itemFor(s,robe).name}):'',
      btn('duel-start','押衣盲骰',{off:!s.players.player.layers}))+
    (s.players.player.layers?duelRules(s,'rent',i):para('没有可押的衣装。'));
}
function direction(s,p) {return p.contract?actorName(s,p.seller)+'为'+actorName(s,p.buyer)+'提供免费服务':actorName(s,p.buyer)+'付给'+actorName(s,p.seller)+' '+money(p.price)+' · '+SERVICES[p.service].name;}
function sceneSetup(s,u,p) {
  return para(direction(s,p))+sceneForm(u,p.pose);
}
function sceneForm(u,selectedPose,bonus=false) {
  const choice=u.sceneChoice??{}, pose=choice.pose??selectedPose??DEFAULT_SCENE_POSE, custom=pose==='custom';
  const draft=choice.draft;
  return '<form id="scene-form" class="scene-form"><label>体位动作<select name="pose">'+
    Object.entries(SCENE_POSES).map(([id,action])=>opt(id,action.label,pose)).join('')+opt('custom','自定义',pose)+
    '</select></label><label class="scene-climax"><input type="checkbox" name="climax" aria-describedby="climax-rule"'+(choice.climax?' checked':'')+'>精液表现</label>'+
    '<small id="climax-rule">'+(bonus?'勾选后，在本次场景图中显示精液表现。':'勾选后，服务结算时生成当前档位的差分，效果持续三夜。')+'</small>'+
    (custom?'<div class="scene-custom"><label>动作描述<textarea name="scene-description" rows="3" maxlength="'+CUSTOM_SCENE_DESCRIPTION_LIMIT+'" required>'+esc(choice.description)+'</textarea></label>'+
      btn('scene-draft',choice.busy?'正在生成动作…':draft?'重新生成动作':'生成动作',{ic:'spark',off:choice.busy||u.saving||u.failed})+
      (draft?'<div class="scene-preview"><strong>'+esc(draft.label)+'</strong>'+para(draft.rule??draft.camera)+'</div>':'')+alert(choice.error)+'</div>':'')+
    prim('scene-configure','开始场景',{off:u.saving||u.failed||custom&&(!draft||choice.busy)})+'</form>';
}
function photoTitle(s,key) {
  const mail=s.mail?.find(photo=>photo.id===key&&photo.unlocked&&!photo.rejected);
  if(mail)return actorName(s,mail.actor)+' · '+(PHOTO_TIERS[mail.photoTier]?.label??'写真');
  const property=s.propertyPhotos?.find(p=>p.id===key&&p.actor!==PLAYER&&propertyPhotoUnlocked(p));
  if(property)return actorName(s,property.actor)+' · '+(property.propertyLevel===3?'裸照':'走光照');
  if(s.phase.kind==='confinement-scene'&&s.phase.imageKey===key)return '囚禁场景';
  const scene=s.privateScenes?.find(photo=>photo.id===key&&RIVAL_SEATS.includes(photo.actor));
  if(scene)return actorName(s,scene.actor)+' · '+(scene.service==='confinement'?'囚禁场景':'侍奉照');
  const solo=s.soloPhotos?.find(p=>p.id===key&&p.actor!==PLAYER);
  if(solo)return actorName(s,solo.actor)+' · 自慰照';
  return '';
}
function photoURL(s,key) {
  return safeURL(s.art[key]?.url);
}
function gamePhoto(s,u,key,label,landscape=false) {
  const stage=s.phase.imageKey===key&&['camera-preview','solo-event','confinement-scene'].includes(s.phase.kind)&&landscape;
  const ready=s.art[key]?.status==='ready';
  const advance=stage?(s.phase.kind==='confinement-scene'?prim('confinement-end',ready?'完成并释放':'跳过并释放'):
    prim('photo-continue',ready?'继续行动':'跳过并继续')):'';
  return '<div class="game-photo" data-art-slot="media:'+esc(key)+'">'+gamePhotoContent(s,u,key,label,landscape)+
    (advance?wrap(advance):'')+'</div>';
}
function gamePhotoContent(s,u,key,label,landscape) {
  const job=s.art[key],url=photoURL(s,key);
  const status=job?.status==='queued'?(u.artError?wrap(btn('art-poll','重试读取进度',{ic:'reset'})):artProgress(u,key,false,'图片')):
    job?.status==='error'?para(job.error||'图片生成失败。'):!job?para('图片尚未生成。'):'';
  const controls=job?.status==='error'?wrap(btn('photo-regenerate','重新生成',{v:key,ic:'reset',off:u.saving})):'';
  const image=url?'<button type="button" class="photo-open" data-act="photo-view" data-v="'+esc(key)+'" aria-label="放大'+esc(label)+'" title="放大照片">'+
    '<img class="photo'+(landscape?' scene-image':'')+'" loading="lazy" src="'+url+'" alt="'+esc(label)+'">'+
    '<span class="portrait-zoom" aria-hidden="true">'+icon('expand',18)+'</span></button>':'';
  return image+status+controls;
}
export function albumSelection(s,modal) {
  const photos=albumPhotos(s);
  if(modal.id!=null&&modal.id!==''&&modal.id!==PLAYER)
    return {tile:Number(modal.id),category:'property',photos:photos.filter(photo=>photo.category==='property'&&photo.tile===Number(modal.id))};
  const actors=['all',...RIVAL_SEATS];
  const actor=actors.includes(modal.actor)?modal.actor:'all';
  const visible=photos.filter(photo=>actor==='all'||photo.actor===actor);
  const category=Object.hasOwn(ALBUM_CATEGORIES,modal.category)?modal.category:
    Object.keys(ALBUM_CATEGORIES).find(kind=>visible.some(photo=>photo.category===kind))??'property';
  return {tile:null,actors,actor,category,photos:visible.filter(photo=>photo.category===category)};
}
function propertyPhotoGallery(s,u,album) {
  const {tile,actors,actor,category,photos}=album;
  const archive=s.kind==='match-result';
  const name=id=>id==='all'?'全部角色':archive?s.rows.find(row=>row.seat===id)?.name??CAST[id].name:actorName(s,id);
  const tabs=(act,name,items,selected)=>'<nav class="album-tabs" aria-label="'+name+'">'+items.map(([id,label])=>
    '<button type="button" data-act="'+act+'" data-v="'+id+'" aria-pressed="'+(id===selected)+'">'+esc(label)+'</button>').join('')+'</nav>';
  const filters=tile===null?tabs('album-actor','相册角色',actors.map(id=>[id,name(id)]),actor)+
    tabs('album-category','照片分类',Object.entries(ALBUM_CATEGORIES),category):'';
  if(archive&&!s.album?.length)return filters+para('该局无归档照片。');
  if(!photos.length)return filters+para(tile===null?'这个分类暂无照片。':'此地块暂无照片。');
  const sorted=photos.toReversed().sort((a,b)=>(b.night??0)-(a.night??0));
  const rejected=sorted.filter(photo=>photo.rejected);
  const cards=sorted.filter(photo=>!photo.rejected).map(photo=>{
    const label=photo.title;
    const location=photo.location?' · '+photo.location:'';
    return '<article class="letter"><h4>'+esc(label)+'</h4>'+para('第 '+photo.night+' 夜'+location)+
      (photo.unlockedFree?para('契约免费解锁'):'')+
      (archive?archivedPhoto(photo):
        !propertyPhotoUnlocked(photo)?lockedPropertyPhoto(s,u,photo):
        s.art[photo.id]?.status==='idle'?wrap(viewMailButton(s,photo.id)):gamePhoto(s,u,photo.id,label))+'</article>';
  });
  return filters+(cards.length?'<div class="album-grid">'+cards.join('')+'</div>':'')+
    (rejected.length?'<details class="mail-archive"><summary>已拒绝（'+rejected.length+'）</summary>'+
      '<ul class="feed">'+rejected.map(photo=>'<li>'+esc(photo.title+' · '+photo.location+' · 第 '+photo.night+' 夜')+'</li>').join('')+'</ul></details>':'');
}
function lockedPropertyPhoto(s,u,photo){
  const {id,price}=photo, job=s.art[id], preview=photoURL(s,id);
  const short=Math.max(0,price-s.players[PLAYER].cash), canPay=photoPaymentAvailable(s);
  const ready=job?.status==='ready'&&!!preview;
  const status=ready?'':job?.status==='error'?alert(job.error||'照片生成失败。'):u.artError?
    wrap(btn('art-poll','重试读取进度',{ic:'reset'})):artProgress(u,id,false,'照片');
  const action=ready?prim('unlock-property-photo','支付 '+money(price)+' 解锁',{v:id,off:!!short||!canPay||u.saving}):
    job?.status==='error'?btn('art-retry','重试生成',{v:id,ic:'reset'}):'';
  const message=short?'余额不足，还差 '+money(short):!canPay?'请先完成当前结算':'';
  return '<div data-art-slot="locked-property:'+esc(id)+'">'+
    (preview?'<img class="photo property-photo-preview" src="'+preview+'" loading="lazy" alt="局部打码的地产照预览">':'')+
    (!ready?para('解锁价 '+money(price)):'')+status+(message?para(message):'')+
    wrap(action,btn('reject-property-photo','拒绝',{v:id,off:u.saving}))+'</div>';
}
function archivedPhoto(photo){
  const {id,title}=photo, job=photo.job??photo, url=safeURL(job.url);
  const status=['queued','generating'].includes(job.status)?artProgress({art:{[id]:job}},id,false,'照片'):
    job.status==='error'?para(job.error??'图片生成失败。'):!url?para('照片暂不可用。'):'';
  return '<div data-art-slot="album:'+esc(id)+'">'+(url?
    '<button type="button" class="photo-open" data-act="record-photo" data-v="'+esc(id)+'" aria-label="放大'+esc(title)+'">'+
     '<img class="photo" loading="lazy" src="'+url+'" alt="'+esc(title)+'"></button>':'')+status+'</div>';
}
function recordAlbumView(record,u){
  return '<div class="overlay"><section role="dialog" aria-modal="true" aria-labelledby="dialog-title" tabindex="-1" class="modal modal-album">'+
    '<header><h2 id="dialog-title">本局相册</h2>'+nav('close','关闭','close')+'</header><div class="modal-body">'+
    propertyPhotoGallery(record,u,albumSelection(record,u.modal))+'</div></section></div>';
}
function viewMailButton(s,id){
  return btn('view-mail-photo','查看照片',{v:id,ic:'camera',off:photoMailBusy(s,id)});
}

function mailView(s,u) {
  const {id:sender}=u.modal;
  const mail=s.mail??[];
  const conversations=RIVAL_SEATS.map(id=>{
    const waiting=mail.filter(photo=>photo.actor===id&&!photo.unlocked&&!photo.rejected).length;
    return '<button class="mail-contact" type="button" data-act="mail-thread" data-v="'+id+'" aria-pressed="'+(id===sender)+'">'+
      actorFace(s,id)+'<span>'+esc(actorName(s,id))+'</span>'+(waiting?'<small>'+waiting+' 封待回复</small>':'')+'</button>';
  }).join('');
  const fromSender=mail.filter(photo=>photo.actor===sender);
  const header=photo=>'<h4>'+esc(PHOTO_TIERS[photo.photoTier]?.label??'写真')+'</h4>'+
    para('第 '+photo.night+' 夜 · '+(photo.unlockedFree?'契约免费解锁':money(photo.price)+(photo.unlocked?' · 已解锁':'')))+
    '<div class="letter-note" data-mail-note="'+esc(photo.id)+'">'+(photo.note?para(photo.note):photo.noteError?
      wrap(btn('mail-note-retry','重试留言',{v:photo.id,ic:'reset'})):para('正在写留言…'))+'</div>';
  const display=photo=>{
    const job=s.art[photo.id],preview=photoURL(s,photo.id);
    const idle=job?.status==='idle';
    if(photo.unlocked)return '<article class="letter">'+header(photo)+(idle?wrap(viewMailButton(s,photo.id)):
      gamePhoto(s,u,photo.id,photoTitle(s,photo.id)))+'</article>';
    const reject=btn('reject-photo','拒绝',{v:photo.id});
    const ready=job?.status==='ready';
    const status=ready||idle?'':job?.status==='error'?alert(job.error):u.artError?
      wrap(btn('art-poll','重试读取进度',{ic:'reset'})):artProgress(u,photo.id,false,'写真');
    const locked=!photoPaymentAvailable(s);
    const action=ready?prim('unlock-photo','支付 '+money(photo.price)+' 解锁',{v:photo.id,off:s.players.player.cash<photo.price||locked}):
      job?.status==='error'?btn('art-retry','重试生成',{v:photo.id,ic:'reset',off:photoMailBusy(s,photo.id)}):
      idle?viewMailButton(s,photo.id):'';
    return '<article class="letter" data-art-slot="mail:'+esc(photo.id)+'">'+header(photo)+
      (preview?'<img class="photo" src="'+preview+'" alt="局部打码的写真预览">':'')+status+wrap(action,reject)+'</article>';
  };
  const active=fromSender.filter(photo=>!photo.rejected);
  const rejected=fromSender.filter(photo=>photo.rejected);
  return '<div class="mail-inbox"><nav class="mail-contacts" aria-label="写真会话">'+conversations+'</nav><section class="mail-thread">'+
    (active.length?active.toReversed().map(display).join(''):para('暂无待看写真。'))+
    (rejected.length?'<details class="mail-archive"><summary>已拒绝（'+rejected.length+'）</summary>'+
      rejected.toReversed().map(photo=>'<article class="letter">'+header(photo)+'</article>').join('')+'</details>':'')+'</section></div>';
}
function chanceChoices(s,card) {
  const available=validEventChoices(s,PLAYER,card);
  const options=eventOptions(s,card).filter(choice=>!(choice.item||choice.id==='gamble')||itemEnabled(s,choice.item||'inspect')).map(({id,label,detail})=>{
    return '<li><button type="button" class="button card-option" data-act="event-choice" data-v="'+esc(id)+'"'+
      (available.includes(id)?'':' disabled')+'><strong>'+esc(label)+'</strong><span>'+esc(detail)+'</span></button></li>';
  });
  return options.length?'<ul class="card-options">'+options.join('')+'</ul>':'';
}
function fateText(card) {
  return (card.scene?para(card.scene):'')+'<p class="card-effect">'+esc(card.detail)+'</p>';
}
function deckView(s,kind) {
  const chance=kind==='chance', title=chance?'机会牌堆':'命运牌堆';
  const cards=Object.entries(chance?chanceCards(s):fateCards(s)), pile=s.decks?.[kind]?.pile;
  const left=pile?.length??cards.length;
  return '<section class="deck-view '+kind+'" aria-labelledby="deck-title">'+
    '<div class="deck-heading"><h3 id="deck-title">'+icon(chance?'spark':'cards',18)+title+'</h3>'+
    '<small>剩 '+left+' / '+cards.length+' 张'+(left?'':' · 下次抽牌时重洗')+'</small></div>'+
    '<ul class="deck-index">'+cards.map(([id,card])=>{
      const effects=chance?eventOptions(s,card).map(({label,detail})=>{
        return '<li>'+esc(label)+' <span>'+esc(detail)+'</span></li>';
      }).join(''):'<li>'+esc(fateDetail(card,s,itemsFor(s)))+'</li>';
      const status=pile&&!pile.includes(id)?'<small class="deck-card-status">已抽走</small>':'';
      return '<li><div class="deck-card-heading"><strong>'+esc(card.title)+'</strong>'+status+'</div><ul>'+effects+'</ul></li>';
    }).join('')+'</ul></section>';
}
function cardDrawView(s,draw) {
  const {card,duration,started}=draw;
  if(started===null){
    const tile=card.tile??s.lastMove?.end;
    return ['走格',tile==null?'':para('前往 '+tag(tile)+' · '+tileAt(s,tile).name)];
  }
  const chance=card.kind==='chance';
  const label=chance?'机会卡':'命运卡';
  const elapsed=Math.min(duration,Math.max(0,Math.round(performance.now()-started)));
  const style='--draw-offset:-'+elapsed+'ms;--draw-duration:'+duration+'ms';
  return ['抽'+label,
    '<div class="card-drawing '+(chance?'chance':'fate')+'" style="'+style+'" role="status">'+
    '<div class="card-flip" aria-hidden="true"><span class="card-back">'+icon('cards',29)+'</span>'+
    '<span class="card-front">'+icon(chance?'spark':'cards',25)+'<b>'+label+'</b></span></div>'+
    '<p class="card-reveal">'+esc(card.title)+'</p></div>'];
}
function turn(s,u) {
  if(u.roll?.previous)return ['掷骰',throwView(u.roll.steps,u.roll,u.roll.dice)];
  if(u.cardDraw)return cardDrawView(s,u.cardDraw);
  const p=s.phase, me=s.players.player, t=tileAt(s,p.tile??me.pos), name=id=>actorName(s,id);
  switch(p.kind){
    case 'ready':return [firstRoll(s)?'首次掷骰':'轮到你',para('所在格 '+tag(me.pos)+' · '+tileAt(s,me.pos).name)+wrap(prim('roll','掷骰',{ic:'dice'}),btn('bag','使用道具',{ic:'bag',off:u.saving||!!u.walk}),btn('trade','发起交易',{v:'lan',off:s.tradedRound===s.round}),btn('person','我的衣柜',{v:PLAYER}))];
    case 'street-trap':{
      const trap=visibleTrap(s,p.tile), inspect=heldEffect(s,PLAYER,'inspect');
      return ['发现道具陷阱', (trap?line('布置者',actorName(s,s.streetTraps[p.tile].placer))+line('道具',trap.name)+para(trap.description):'')+
        wrap(inspect?prim('inspect','用'+itemFor(s,inspect).name+'拆除 · ×'+inventory(s,inspect),{ic:'scan',off:!!u.walk}):'',
          btn('trigger-street-trap','继续并结算陷阱',{off:!!u.walk}))];
    }
    case 'rope-trap':return ['发现绳索陷阱',para(TRAPS.rope.description)+wrap(
      prim('inspect','用拆机关券拆除',{ic:'scan',off:!!u.walk}),btn('trigger-rope-trap','继续',{off:!!u.walk}))];
    case 'confinement':{
      const target=s.players[p.captive], shortage=Math.max(0,CONFINEMENT_FEE-target.cash);
      return ['囚禁事件',para(name(p.actor)+'在'+t.name+'遇到被困的'+name(p.captive))+
        (p.actor===PLAYER?'<label class="scene-climax"><input type="checkbox" id="confinement-climax">精液表现</label>':'')+
        (p.actor===PLAYER?wrap(prim('confinement-choice','收 '+money(CONFINEMENT_FEE),{v:'cash',off:!!shortage||!!u.walk}),
          btn('confinement-choice','扒一件衣服',{v:'clothes',off:!target.layers||!!u.walk}),
          btn('confinement-choice','性服务',{v:'service',off:!!u.walk})):'')+
        (shortage?para(name(p.captive)+'还差 '+money(shortage)):'')];
    }
    case 'confinement-scene':return ['囚禁服务',gamePhoto(s,u,p.imageKey,'囚禁场景',true)];
    case 'camera-preview':{
      const shot=s.propertyPhotos.find(photo=>photo.id===p.imageKey);
      return ['相机拍摄',para(name(p.actor)+'拍摄了'+name(shot.actor))+gamePhoto(s,u,p.imageKey,photoTitle(s,p.imageKey),true)];
    }
    case 'rent':return [t.name,rent(s)];
    case 'upgrade':{
      const level=propertyLevel(s,p.tile),cost=upgradePrice(s,p.tile);
      return ['升级'+t.name,line('地产等级',level+' 级 → '+(level+1)+' 级')+
        line('本夜租金',money(rentAt(s,p.tile))+' → '+money(rentAt(s,p.tile,level+1)))+
        line('升级后拍照',level===1?'走光照 · 拒拍加付 25%':'裸照 · 拒拍加付 50%')+
        line('升级费用 / 现有现金',money(cost)+' / '+money(me.cash))+
        wrap(prim('upgrade','升级 · '+money(cost),{off:me.cash<cost||!!u.walk}),btn('skip-upgrade','跳过升级',{off:!!u.walk}))];
    }
    case 'purchase':return [t.name,para('购入 '+money(t.price)+' · 本夜租金 '+money(rentAt(s,p.tile))+' · 现有 '+money(me.cash))+wrap(prim('buy','买下 · '+money(t.price),{off:me.cash<t.price}),btn('skip-buy','放弃购入'))+(me.cash<t.price?finance(s):'')];
    case 'counter':return [name(p.seller)+'的还价',para('你出 '+money(p.bid)+'，对方要价 '+money(p.asking)+'。'+terms(s,p.deal)) +wrap(prim('accept-counter','付 '+money(p.asking)+' 成交',{off:me.cash<p.asking}),btn('revise',reviseLabel(p)),btn('decline-counter','收回报价'))];
    case 'trade-result':return [p.paid?'交易成交':'报价被拒',p.clothing?receipt(s):
      para(p.paid?name(PLAYER)+'付给'+name(p.seller)+' '+money(p.paid)+' · '+terms(s,p.deal):name(p.seller)+'拒绝 '+money(p.bid)+' 的报价。')+
      (p.paid?'':wrap(prim('revise',reviseLabel(p)),btn('trade-done','收回报价')))];
    case 'private-scene-setup':return ['亲密侍奉',sceneSetup(s,u,p)];
    case 'private-scene':return ['私下包厢',para(direction(s,p))+
      p.lines.map(para).join('')+(p.imageKey?gamePhoto(s,u,p.imageKey,photoTitle(s,p.imageKey),true):'')+
      wrap(prim('scene-end',p.contract?'完成履约并继续':'结束并结账'),btn('scene-end','跳过并结算'))];
    case 'invitation':return ['私下邀约',(p.note?para(p.note):'')+para(direction(s,p))+
      para('入席后进入包厢对话，离席时结账。')+
      wrap(prim('service-yes','付 '+money(p.price)+' 入席',{off:s.players[p.buyer].cash<p.price}),btn('service-no','谢绝'))];
    case 'service-counter':return ['对方还价',para('你的报价 '+money(p.bid)+' · '+direction(s,p))+
      wrap(prim('service-yes','按约入席',{off:s.players[p.buyer].cash<p.price}),
        p.service==='intimate'&&p.buyer===PLAYER?btn('revise','修改报价'):'',btn('service-no','谢绝'))];
    case 'funding':{
      const amount=fundingTarget(s), funds=s.players[p.actor].cash;
      const card=p.resume?.kind==='fate'?fateText(p.resume):'';
      const bankLoan=s.loans.find(loan=>loan.id===p.loanId&&loan.repayAtBank);
      const settlement=bankLoan&&funds<amount?para(tileAt(s,bankLoan.tile).name+'的地契将在还款不足时抵债。'):'';
      const pawnNotice=funds<amount&&me.layers
        ? para('清算地产后若仍欠款，将逐件收当。无人收当时由银行按原价收当。')
        : '';
      const controls=wrap(prim('fund-close',funds>=amount?(p.rentTile!=null?'返回原账单':'结清并继续'):'按现有资产清算'));
      const sales=funds<amount?fundingSales(s):'';
      return [name(p.actor)+'的筹款账单',card+line(p.reason,'应付 '+money(amount))+para('现有 '+money(funds)+' · 还差 '+money(Math.max(0,amount-funds)))+(p.actor===PLAYER?settlement+sales+finance(s)+pawnNotice+controls:receipt(s))];
    }
    case 'pawn-invite':{
      const price=pawnPrice(s,p.actor);
      return ['收当邀约',para(name(p.actor)+'希望向你典当'+garment(s,p.actor)+'，当金 '+money(price)+'。')+
        wrap(prim('pawn-yes','接受收当',{off:!price||me.cash<price}),btn('pawn-no','谢绝'))];
    }
    case 'redeem-offer':{
      const ticket=s.tickets.find(t=>t.id===p.ticketId);
      const min=ticket.redeem+1, max=s.players[p.actor].cash;
      return [name(p.actor)+'想赎回衣物',line('衣物',wardrobeFor(ticket.seller).pieces[ticket.index])+line('当票赎价',money(ticket.redeem))+
        line('羞耻度','（'+shame(s,p.actor)+'/'+s.players[p.actor].threshold+'）')+
        (max>=min?'<form id="redeem-counter-form"><label>你的还价（'+money(min)+' 至 '+money(max)+'）'+
          '<input type="number" id="redeem-price" min="'+min+'" max="'+max+'" step="1" required value="'+esc(u.redeemPrice??min)+'"></label>'+
          wrap(btn('redeem-counter','提出还价',{ic:'handshake',off:u.saving}))+'</form>':'')+
        wrap(prim('redeem-yes','按原价成交 · +'+money(ticket.redeem),{ic:'coins',off:max<ticket.redeem}),btn('redeem-no','谢绝'))];
    }
    case 'redeem-counter':return [name(p.actor)+'的最后出价',
      line('你的还价',money(p.asked))+line('对方愿付',money(p.counter))+
      wrap(prim('redeem-yes','按此价成交 · +'+money(p.counter),{ic:'coins',off:s.players[p.actor].cash<p.counter}),btn('redeem-no','谢绝'))];
    case 'redeem-result':return ['赎衣成交',receipt(s)];
    case 'auction':{
      const {creditors,debt,minimum,fallback}=auctionTerms(s,p.actor), bid=u.bid??minimum,maximum=bidLimit(s,PLAYER);
      const defaultOwner=fallback
        ? '免费归 '+name(fallback.owner)+(fallback.lender===fallback.owner?'':'（债主 '+name(fallback.lender)+' 的主人）')+'，未偿欠款转为对新主人的赎身金额。'
        : '保留欠款，下夜重新拍卖。';
      const rules='<div class="auction-rules">'+line('起拍价（剩余欠款）',money(debt))+
        creditors.map(({lender,amount})=>line('欠 '+name(lender),money(amount))).join('')+
        line('最低有效出价',money(minimum))+line('无有效出价',defaultOwner)+'</div>'+
        '<details class="auction-details"><summary>拍卖规则</summary>'+
        para('暗标最高价得标，同价从被拍者下家起按座次优先。契侍不能竞拍。')+
        para('成交款先还清债主，余款作为复起金。成交价成为契侍的赎身金额；免费承接时，剩余欠款转为赎身金额，不会核销。')+
        para('赎身时一次付清给主人。契侍有足够现金时会自动赎身，调教完成后固定归主人。')+
        para('主人与契侍互免租金，主人可设置契侍的立绘档位。')+'</details>';
      return ['契侍暗标拍卖',para(name(p.actor)+'进入破产拍卖。')+rules+(eligibleBidders(s,p.actor).includes(PLAYER)?
        '<form id="auction-form"><label>你的暗标（金币 $）<input type="number" id="auction-bid" min="'+minimum+'" max="'+maximum+
        '" step="1" required value="'+esc(bid)+'"></label><p id="split" class="copy">'+split(bid,debt)+'</p>'+
        wrap(prim('bid','递交暗标',{off:!Number.isSafeInteger(+bid)||+bid<minimum||+bid>maximum}),btn('abstain','弃拍'))+'</form>':
        para('竞拍者正在开标…'))];
    }
    case 'duel':case 'duel-result':{
      const revealed=p.kind==='duel-result', rolled=p.yours!=null&&p.theirs!=null;
      const toss=u.roll?.duel?u.roll:null;
      const animation=toss?tumblingDie(Math.min(toss.duration,Math.round(performance.now()-toss.started)),toss.duration):'';
      const dice='<div class="dice-pair duel-dice throw-view"><div><small>你的盲骰</small>'+(animation||die(p.yours))+
        '</div><b>对</b><div><small>'+esc(name(p.opponent))+'的盲骰</small>'+(animation||die(revealed?p.theirs:null))+'</div></div>';
      if(revealed)return ['押衣盲骰',dice+para(p.result==='draw'?'平局':p.forcedWinner?
        name(p.forcedWinner)+'使用道具直接获胜':name(p.result==='win'?(p.challenger??PLAYER):p.challenger?PLAYER:p.opponent)+'赢了')+turnReceipt(s)];
      const remote=heldEffect(s,PLAYER,'remote');
      const controls=toss?'<p class="copy" role="status">双方掷骰中…</p>':rolled
        ?wrap(prim('duel-reveal','亮骰结算'),remote?btn('remote','直接赢得盲骰 · ×'+inventory(s,remote),{off:p.usedRemote,tip:'使用'+itemFor(s,remote).name}):'')
        :wrap(prim('duel-roll','掷盲骰',{ic:'dice',off:u.saving||!!u.walk}));
      return ['押衣盲骰',dice+(p.challenger?para(name(p.challenger)+'向你发起挑战。对方赢则免租，平局照付，输了还要脱下'+garment(s,p.challenger)+'。'):duelRules(s,p.reward,p.tile))+controls];
    }
    case 'hospital':return [t.name,para('访客可修补未出当的衣物。')+wrap(prim('wardrobe','补一件 · '+money(HOSPITAL_FEE),{off:repairable(s,PLAYER)<0||me.cash<HOSPITAL_FEE}),btn('pass','离开护理室'))];
    case 'police':{const target=nextMarkedParcel(s);return [t.name,para(target===null?'目前没有可查的机关。':'可查拆 '+tileAt(s,target).name+'的机关。')+wrap(prim('report','查拆 · '+money(REPORT_FEE),{off:target===null||me.cash<REPORT_FEE}),btn('pass','离开风纪室'))];}
    case 'held':{const st=stationFor(s,p.station);return [st.name,para(st.status+'期间停掷、停租。每回合可免费尝试一次，掷出 6 点立即释放。')+wrap(prim('release',st.release+' · '+money(st.fee),{off:me.cash<st.fee}),btn('release-roll','掷释放骰',{ic:'dice'}),btn('stay','停留一夜'))];}
    case 'release-result':return [stationFor(s,p.station).name,throwView(p.roll,u.roll)+para(p.roll===6?'掷出 6 点，获准提前离开。':'本回合继续停留，下一回合恢复。')+wrap(prim('release-continue','继续',{off:!!u.roll}))];
    case 'shop':return [t.name,shopView(s,t)];
    case 'bank':return [t.name,bankTurn(s,u)];
    case 'stage':{
      const opponents=stageOpponents(s);
      const rules=!me.layers?para('没有可押的衣装。'):opponents.length?duelRules(s,'cash'):para('暂时没有可押衣物的对手。');
      return [t.name,rules+wrap(...opponents.map(id=>btn('duel-start','挑战'+name(id),{v:id,ic:'dice',off:!me.layers})),
        btn('pass','离开舞台'))];
    }
    case 'event':return [p.card.title,para(p.card.scene)+chanceChoices(s,p.card)+wrap(btn('event-skip','谢绝本次机会'))];
    case 'fate':return [p.title,fateText(p)+turnReceipt(s)];
    case 'night-review':return ['本夜已结束',''];
    case 'skip-move':return ['本回合跳过',para('正在结算本回合。')];
    case 'solo-event':return ['自慰事件',para(name(p.actor??PLAYER)+'跳过本次常规行动。')+
      (p.imageKey?gamePhoto(s,u,p.imageKey,photoTitle(s,p.imageKey),true):p.resume?wrap(prim('photo-continue','继续行动')):'')];
    case 'finished':return ['终局结算',para(s.winner===PLAYER?VICTORY_LINES[s.victoryLine]??name(PLAYER)+'获胜':
      name(s.winner??ranking(s)[0].winner)+'获胜')+resultTable(settlementRows(s))+wrap(prim('lobby','返回大厅'))];
    case 'parade': {
      const title=name(p.actor);
      if(p.step==='roll')return [title+'掷骰',throwView(p.steps,u.roll,p.dice)];
      if(p.step==='move'){
        const destination=para((u.walk?'前往 ':'已到达 ')+tag(p.tile)+' · '+tileAt(s,p.tile).name);
        return [title+(p.fromBank?'继续移动':'移动'),p.fromBank?destination:
          '<div class="dice-pair">'+(p.dice??[p.steps]).map(die).join('')+destination+'</div>'];
      }
      if(p.step==='bank')return [title+'经过银行',turnReceipt(s)];
      if(p.step==='shop')return [title+'经过商店',turnReceipt(s)];
      return [title+'结算',nextTurnAction(s)?turnReceipt(s):receipt(s)];
    }
    case 'rent-result':case 'end-turn':case 'owned':case 'park':return [p.kind==='owned'||p.kind==='park'?t.name:'行动回执',turnReceipt(s)];
    default:return ['存档需要检查',para(p.kind)+wrap(btn('lobby','返回大厅'))];
  }
}
export const split=(bid,debt)=>Number.isSafeInteger(+bid)&&+bid>debt?
  '偿还债主 '+money(debt)+' · 契侍复起金 '+money(+bid-debt):'请输入至少 '+money(debt+1)+' 的整数出价。';
function terms(s,d){return [d.command?COMMANDS[d.command]?.name:'',d.item?itemFor(s,d.item)?.name:'',d.command?(d.public?'公开':'私下'):''].filter(Boolean).join(' · ');}

function loanDetail(s,loan) {
  if(loan.reason)return loan.reason;
  const deadline=loan.repayAtBank?'下次经过或停在银行时还款':'第 '+loan.dueRound+' 夜末到期';
  return tileAt(s,loan.tile).name+' · '+deadline+(loan.advance!=null?' · 已借 '+money(loan.advance):'');
}
function propertyTrapControls(s,tile) {
  const p=s.parcels[tile];
  if(p?.owner!==PLAYER)return '';
  const reason=p.trap?'本格已有机关':s.phase.kind!=='ready'?'自己回合掷骰前可布置':s.armedRound===s.round||s.players.player.armedRound===s.round?'本夜已布置过机关':mortgageSuspendsRent(s,tile)?'抵押期间暂停布置':'';
  return line('地产机关',TRAPS[p.trap]?.name||'未布置')+(reason?para(reason):'')+
    Object.entries(TRAPS).map(([key,trap])=>'<div class="trap-option">'+para(trap.description)+
      btn('arm-'+key,'布置'+trap.name+' · '+money(trap.cost),{v:tile,ic:'shield',
        off:!!reason||s.players.player.cash<trap.cost,tip:s.players.player.cash<trap.cost?'现金不足':undefined,
      })+'</div>').join('')+(p.trap?wrap(btn('remove-trap','拆除机关 · 布置费不退',{v:tile,off:s.phase.kind!=='ready'})):'');
}
function ledger(s,id=PLAYER) {
  const a=assets(s,id), rows=Object.entries(s.parcels).filter(([,p])=>p.owner===id);
  return '<h3>资产明细</h3>'+line('净资产',money(a.total))+line('账户余额',money(accountBalance(s,id)))+
    line('可用现金 / 地产',money(a.cash)+' / '+money(a.deeds))+line('债权 / 欠款',money(a.claims)+' / '+money(a.debts))+
    (s.players[id].master&&s.players[id].releaseDue?line('契侍赎身金额',money(s.players[id].releaseDue)):'')+
    '<h3>地契</h3>'+(!rows.length?para('暂无地契。买下地产后可在这里布置机关。'):'')+rows.map(([i])=>'<div class="entry">'+line(tileAt(s,i).name,money(propertyValue(s,i)))+
      para(propertyLevel(s,i)+' 级 · '+(mortgageSuspendsRent(s,+i)?'':'本夜租金 ')+propertyRentLabel(s,+i))+
      (id===PLAYER?propertyTrapControls(s,i):'')+'</div>').join('')+
    '<h3>借据与欠款</h3>'+[...s.loans.filter(l=>l.status==='active'),...s.arrears].filter(l=>l.borrower===id||l.lender===id).map(l=>
      '<div class="entry">'+line(actorName(s,l.borrower)+' 欠 '+actorName(s,l.lender),money(l.amount))+
      para(loanDetail(s,l))+
      (l.id&&l.borrower===PLAYER&&!l.repayAtBank&&['ready','bank','rent'].includes(s.phase.kind)?btn('repay','提前还清 · '+money(l.amount),{v:l.id,off:a.cash<l.amount}):'')+'</div>').join('')+
    tickets(s,id)+'<h3>行囊</h3>'+inventoryEntries(s).map(([key,o])=>line(o.name,(s.players[id].items[key]||0)+' 件')).join('');
}
function tickets(s,id) {
  const ts=s.tickets.filter(t=>t.buyer===id||t.seller===id);
  const {closet,cardLosses}=s.players[id];
  const losses=Object.entries(cardLosses??{}).filter(([index])=>closet[index]==='lost');
  const repairs=losses.length?'<h4>待修补衣物</h4>'+losses.map(([index,card])=>'<div class="entry">'+
    line(wardrobeFor(id).pieces[index],'可用补衣包')+para((card.kind==='fate'?'命运牌':'机会牌')+'「'+card.title+'」')+'</div>').join(''):'';
  return '<h3>衣物当票</h3>'+(ts.length?ts.map(t=>{
    const holder=t.redeemAtBank?'银行':actorName(s,t.buyer);
    const sourceLabel=t.source==='hook'&&t.sourceLabel==='寄衣钩'?ITEMS.hook.name:t.sourceLabel;
    const status=t.status==='redeemed'?'已赎回':t.redeemAtBank?'到银行赎回':
      t.source==='trap'?'机关掉落':t.source==='hook'?'被直接取走':'当金 '+money(t.price);
    return '<div class="entry">'+line(wardrobeFor(t.seller).pieces[t.index],status)+
      para((sourceLabel?sourceLabel+' · ':'')+actorName(s,t.seller)+'的衣物由'+holder+'持有 · 赎价 '+money(t.redeem)+(t.redeemedFor!=null?' · 成交 '+money(t.redeemedFor):''))+
      (id===PLAYER&&t.seller===PLAYER&&t.status==='active'&&!t.redeemAtBank?btn('redeem','向'+holder+'赎回 · '+money(t.redeem),
        {v:t.id,off:s.players.player.cash<t.redeem||!['ready','hospital'].includes(s.phase.kind)}):'')+'</div>';
  }).join(''):para('暂无当票'))+repairs;
}
function personView(s,u,id) {
  const p=s.players[id], here=level(s,id), complete=trainingComplete(s,id), allowed=['ready','funding','rent','purchase'].includes(s.phase.kind);
  const availablePawn=id===PLAYER&&!complete&&allowed&&pawnPrice(s,id)>0&&
    (s.phase.kind!=='funding'||s.phase.actor===PLAYER&&p.cash<fundingTarget(s));
  const debt=due(s,id),releaseDue=p.releaseDue??0,availableCash=p.cash-debt;
  const {levels,descriptions,pieces}=wardrobeFor(id);
  const outfit='<section class="wardrobe-rows"><h3>当前衣物</h3>'+pieces.map((piece,index)=>{
    if(p.closet[index]==='lost')return line(piece,'破损');
    if(p.closet[index]==='pawned'){
      const ticket=s.tickets.find(t=>t.status==='active'&&t.seller===id&&t.index===index);
      const holder=ticket?.redeemAtBank?'银行':ticket?actorName(s,ticket.buyer):'待核对当票';
      return line(piece,'当出 · '+holder);
    }
    return line(piece,index<here?'已取回，待穿':'穿着');
  }).join('')+'</section>';
  const ownerOutfit=id!==PLAYER&&p.master===PLAYER?'<label>契侍立绘<select name="contract-look" data-actor="'+id+'">'+
    [...levels,'契侍'].map((label,index)=>opt(index,label,portraitLevel(s,id))).join('')+'</select></label>':'';
  const tradeControls=id===PLAYER?btn('pawn-list',p.layers?(pawnBuyers(s,id).length?'典当'+garment(s,id):'当给银行')+' · +'+money(pawnPrice(s,id)):'全裸 · 无可出当衣物',{off:!availablePawn}):
    complete?'':btn('trade','与'+actorName(s,id)+'议价',{v:id,off:s.phase.kind!=='ready'||s.tradedRound===s.round});
  const serviceControl=p.master===PLAYER?btn('contract-service','免费服务',{v:id,
    off:s.phase.kind!=='ready'||!complete&&s.tradedRound===s.round}):'';
  const redemption=id===PLAYER&&p.master&&releaseDue>0?
    line('赎身金额',money(releaseDue))+(availableCash<releaseDue?para('扣除未偿欠款后还差 '+money(releaseDue-availableCash)):'')+
      wrap(prim('contract-redeem','赎身 · '+money(releaseDue),{off:s.phase.kind!=='ready'||availableCash<releaseDue})):'';
  return '<div class="profile">'+portrait(s,u,id)+'<section>'+line('所在格',tag(p.pos)+' '+tileAt(s,p.pos).name)+
    line('账户余额',money(accountBalance(s,id)))+line('可用现金',money(p.cash))+(debt?line('未偿欠款',money(debt)):'')+
    (p.master&&releaseDue>0&&id!==PLAYER?line('赎身金额',money(releaseDue)):'')+
    line('衣装',levels[here])+para(descriptions[here])+line('羞耻度','（'+shame(s,id)+'/'+p.threshold+'）')+
    (id!==PLAYER?line(complete?'状态':'调教值',complete?'调教完成':training(s,id)+'/100'):'')+
    line('契约',(p.master?actorName(s,p.master)+'的契侍':'自由身')+(p.unsold?' · 流拍待重拍':''))+
    (p.detained?line('行动','囚禁中'):'')+ownerOutfit+
    (hasAftermath(s,id)?line('差分有效','至第 '+p.aftermathUntil+' 夜开始'):'')+
    (SEATS.some(x=>s.players[x].master===id)?line('名下契侍',SEATS.filter(x=>s.players[x].master===id).map(x=>actorName(s,x)).join('、')):'')+
    (redemption||'')+wrap(tradeControls,serviceControl,btn('accounts','查看账本',{v:id,ic:'book'}))+'</section></div>'+outfit+tickets(s,id);
}
export function offerSummary(s,d) {
  const seller=d.other, balance=s.players[PLAYER].cash;
  const intimate=d.mode==='intimate';
  if(!intimate){
    const {price,redeem,piece,expectedShame,threshold}=clothingOffer(s,seller);
    if(!price)return {valid:false,message:'对方已经没有可出售的衣物。'};
    const over=expectedShame>threshold;
    const short=Math.max(0,price-balance);
    return {valid:!over&&!short,message:'购买'+actorName(s,seller)+'的'+piece+' · '+money(price)+' · 赎价 '+money(redeem)+
      ' · 脱下后羞耻度 '+expectedShame+'/'+threshold+(over?' · 对方拒绝出售':'')+(short?' · 还差 '+money(short):'')};
  }
  const price=Number(d.price);
  let valid=Number.isSafeInteger(price)&&price>0&&price<=balance;
  let message=actorName(s,PLAYER)+'付给'+actorName(s,seller)+' '+money(price||0)+' · ';
  if(s.players[seller].master===PLAYER){
    message='可从'+actorName(s,seller)+'的人物页发起免费服务。';
    valid=false;
  }else message+='性交易 · 私下包厢 · 对方参考价 '+money(servicePrice(s,seller,'intimate'));
  if(price>balance)message+=' · 余额不足';
  return {valid,message};
}
function reviseLabel(p) {
  return p.service==='intimate'||p.deal?.command==='strip'&&!p.deal.item?'修改报价':'重新报价';
}
function tradeView(s,d) {
  const summary=offerSummary(s,d);
  const intimate=d.mode==='intimate';
  return '<form id="trade-form"><label>对手<select name="other">'+RIVAL_SEATS.map(id=>opt(id,actorName(s,id),d.other)).join('')+'</select></label>'+
    '<label>交易类型<select name="mode">'+opt('strip','购买一件衣物',d.mode)+opt('intimate','性交易',d.mode)+'</select></label>'+
    (intimate?'<label>报价（金币 $）<input id="price" name="price" type="number" inputmode="numeric" min="1" value="'+esc(d.price)+'"></label>':'')+
    '<p class="copy" id="proposal">'+esc(summary.message)+'</p>'+
    prim('send-offer',intimate?'递出报价':'确认购买',{off:!summary.valid,ic:'handshake'})+'</form>';
}
const RULE_CHAPTERS=[
  ['start','快速上手'],
  ['turns','棋盘与回合'],
  ['property','地产与机关'],
  ['spaces','地块与牌堆'],
  ['duels','盲骰与道具'],
  ['clothing','衣柜与交易'],
  ['bank','银行与筹款'],
  ['contracts','拍卖、契侍与胜负'],
  ['photos','私信、相册与结算'],
];
export const RULE_CHAPTER_IDS=RULE_CHAPTERS.map(([id])=>id);
const RULE_SPACE_NAMES={
  start:'入口与营业金',property:'普通地产',bank:'银行',shop:'商店',chance:'机会格',fate:'命运格',
  incident:'意外事件',hospital:'护理室',police:'风纪室',stage:'公开舞台',park:'休息地',payout:'现金奖励',
};
const RULE_SPACE_EFFECTS={
  start:'经过时领取本局设置的起点奖励。',
  property:'购买后按等级收租。租金受等级和当前夜数影响。',
  bank:'按未抵押地契估值的一半借款，下次到银行还款。也可赎回银行持有的衣物。',
  shop:'每次到访刷新最多三件已启用道具，可买一件或离开。沿途经过也会停靠。',
  chance:'抽取一张有选项的机会卡，按牌面选购、领取或参加盲骰。',
  fate:'抽取一张命运卡，按牌面领取金额、物品或前往指定地点。',
  incident:'根据地块效果前往护理室或风纪室。',
  hospital:'正常到访时可花钱修补一件破损衣物。留置时可付费离开、休养或掷释放骰。',
  police:'正常到访时可花钱拆除下一处对手机关。留置时可付费离开、等待或掷释放骰。',
  stage:'选择一名未留置且有衣可押的对手，双方各掷一颗骰子。',
  park:'停留休息，没有地租。',
  payout:'停在这里领取本局设置的现金奖励。',
};
const ruleText=value=>'<p class="copy">'+esc(value)+'</p>';
const ruleList=values=>'<ul class="rules-list">'+values.map(value=>'<li>'+esc(value)+'</li>').join('')+'</ul>';
function ruleTable(headings,rows){
  return '<div class="rules-table-wrap"><table class="rules-table"><thead><tr>'+
    headings.map(value=>'<th scope="col">'+esc(value)+'</th>').join('')+'</tr></thead><tbody>'+
    rows.map(row=>'<tr>'+row.map(value=>'<td>'+esc(value)+'</td>').join('')+'</tr>').join('')+
    '</tbody></table></div>';
}
function ruleSection(title,body){
  return '<section class="rules-section"><h3>'+esc(title)+'</h3>'+body+'</section>';
}
function ruleRows(rows){
  return '<dl class="rules-facts">'+rows.map(([label,value])=>'<div><dt>'+esc(label)+'</dt><dd>'+esc(value)+'</dd></div>').join('')+'</dl>';
}
function ruleChapterContent(state,settings,chapter,isMatch){
  const world=state??{settings};
  const spaces=Array.from({length:BOARD.length},(_,position)=>({position,tile:tileAt(world,position)}));
  const properties=spaces.filter(({tile})=>tile.type==='property');
  const itemEntries=Object.entries(itemsFor(world));
  const chanceDeck=chanceCards(world),fateDeck=fateCards(world);
  const startCash=settings.startCash??START_CASH,startBonus=settings.startBonus??START_BONUS;
  const night=isMatch?state.round:1;
  const multiplier=1+Math.floor((night-1)/7);
  switch(chapter){
    case 'start':
      return ruleText('目标：让三位邻舍都达到调教完成。当前查看的是'+
        (isMatch?'本局设置':'默认设置')+'。')+
        ruleSection('开局金额',ruleRows([['每人初始现金',money(startCash)],['经过入口奖励',money(startBonus)],['开局地契','无']]))+
        ruleSection('一个回合',ruleList([
          '按轮到的席位掷移动骰，棋子沿 40 格环形路线前进。',
          '处理落点、交易或临时停靠，再查看回执并点「下一步」交给下一位。',
          '棋盘上的地块每局会洗牌。固定位置包括 '+FIXED_TILES.map(position=>BOARD[position].name).join('、')+'。',
        ]))+
        ruleSection('看懂棋盘',ruleList([
          '灰色地产尚未出售，地产底色变为地主的座位色。',
          '地产右上角圆点表示等级，停在自有地产上才可升级。',
          '点击任意地块查看介绍、价格、店主、机关和同格角色。',
        ]));
    case 'turns':
      return ruleSection('移动与交棒',ruleList([
        '正常回合掷一颗六面骰。移动途中经过 '+tileAt(world,START_TILE).name+' 可领 '+money(startBonus)+'。',
        '掷出 6 点会先处理落点，再获得一次加掷机会；每名角色每夜最多触发一次。',
        '路上经过银行、商店或自己绳索陷阱上的受困者时会先停靠，处理完继续走剩余步数。',
        '所有席位完成当夜行动后，点「下一步」进入下一夜。当前规则没有固定夜数上限。',
      ]))+
        ruleSection('移动类道具',ruleList([
          '近路通行证令下一次移动多走 2 格，掷出 6 的追加掷骰规则仍适用。',
          '遥控骰子指定下一次移动的点数。双持骰子投两颗骰子并按合计移动。',
          '假骰子令目标接下来两次移动各投 1 至 3 点。受到限制时，已准备的移动骰道具顺延。',
        ]))+
        ruleSection('每夜限制',ruleList([
          '每夜可以完成一笔主动交易、一次普通契侍免费服务和一次主动道具使用。调教完成角色的免费服务不占次数。',
          '调教完成的邻舍每夜自动掷骰移动，只处理照片和给主人服务，不再参与地产、租金、筹款或事件结算。其现金、地产和欠款冻结。',
          '角色留置或受到媚药影响时，会按事件规则跳过常规移动。',
          '行动回执按夜保留，可在右侧记录区滚动查看。',
        ]));
    case 'property':
      return ruleSection('置业、收租和升级',ruleRows([
        ['当前有效地产格',String(properties.length)],
        ['停留升级','自有、未抵押的地产可升级。每级花原地价一半，向上取整。'],
        ['等级租金','1 级为基础租金，2 级为 1.5 倍，3 级为 2 倍。'],
        ['夜数租金','第 1 至 7 夜为 1 倍，第 8 至 14 夜为 2 倍，此后每 7 夜增加 1 倍。当前参考第 '+night+' 夜，共 '+multiplier+' 倍。'],
        ['抵押期间','停止收租，不能升级。抵押地契可按规则出售并先清偿关联贷款。'],
      ]))+
        ruleSection('本局地产卡',ruleTable(['地产','地价','基础租金','介绍'],properties.map(({tile})=>[
          tile.name,money(tile.price),money(tile.rent),tile.description,
        ])))+
        ruleSection('地产机关',ruleTable(['机关','布置费','触发与处理'],[
          [TRAPS.strip.name,money(TRAPS.strip.cost),TRAPS.strip.description],
          [TRAPS.rope.name,money(TRAPS.rope.cost),TRAPS.rope.description],
        ]))+
        ruleSection('地产拍摄',ruleList([
          '2 级地产可触发走光照，拒拍时在当前租金上加付 25%。',
          '3 级地产可触发裸照，拒拍时在当前租金上加付 50%。照片采用该地产卡的拍摄提示和范围。',
          '拆机关券可移除地产机关。布置费不退，每块地产只有一个机关位置。',
        ]));
    case 'spaces':{
      const spaceRows=Object.keys(RULE_SPACE_NAMES).flatMap(type=>{
        const matching=spaces.filter(entry=>entry.tile.type===type);
        return matching.length?[[RULE_SPACE_NAMES[type],String(matching.length),matching.map(({tile})=>tile.name).join('、'),
          RULE_SPACE_EFFECTS[type]]]:[];
      });
      const chanceRows=Object.values(chanceDeck).map(card=>[
        card.title,
        eventOptions(world,card).map(option=>option.label+(option.detail?' · '+option.detail:'')).join('；')||'没有可执行选项',
        '机会牌可选择一项，或谢绝。',
      ]);
      const fateRows=Object.values(fateDeck).map(card=>[
        card.title,fateDetail(card,world,itemsFor(world)),
        card.station?'前往指定地点；留置时按留置规则处理。':'按牌面结算金额、物品或衣物。',
      ]);
      return ruleSection('地块类型',ruleTable(['类型','数量','本局地块','效果'],spaceRows))+
        ruleSection('机会牌堆',ruleTable(['牌名','可选内容','处理'],chanceRows))+
        ruleSection('命运牌堆',ruleTable(['牌名','效果','处理'],fateRows))+
        ruleSection('留置与释放',ruleList([
          '因事件进入护理室或风纪室后，停掷、停租。每次留置回合可花费对应费用提前离开、休养或免费投一次释放骰。',
          '释放骰掷出 6 时立即离开并可正常行动；失败则跳过本回合。',
          '免责卡阻挡进入风纪室的事件，医疗包阻挡进入护理室的事件。',
        ]));
    }
    case 'duels':
      return ruleSection('盲骰结果',ruleTable(['对局','胜','平','负'],[
        ['对手地产押衣挑战','挑战者免租','照常付租，双方保留衣物','照常付租，挑战者失去一件衣物'],
        ['公开舞台','挑战者获 $90，落败方失去一件衣物','双方保留衣物，无奖金','挑战者失去一件衣物'],
        ['机会牌盲骰','获得牌面奖励','双方保留衣物','失去一件衣物'],
      ]))+
        ruleSection('投骰与临场道具',ruleList([
          '盲骰双方都会各自新掷一颗骰子，不沿用之前的移动骰点数。',
          '两方结果显示前可消耗遥控震动器，直接赢下本场。每场最多触发一次。',
          '主动道具每人每夜最多使用一件。碰面类道具需要同格目标，陷阱类道具布置在当前格。',
          '具体价格、用途和启用状态以本局道具表为准。',
        ]))+
        ruleSection('本局道具',ruleTable(['道具','价格','使用时机','效果','状态'],itemEntries.map(([id,item])=>[
          item.name,money(item.price),item.usage??'见卡片说明',item.description+(item.effect==='camera'?' '+cameraTrainingRule:''),itemEnabled(world,id)?'启用':'停用',
        ])));
    case 'clothing':{
      const rivalOutfit=wardrobeFor(RIVAL_SEATS[0]);
      const thresholdRows=RIVAL_SEATS.map(id=>[
        isMatch?actorName(state,id):CAST[id].name,
        isMatch?String(state.players[id].threshold):'按该角色人设计算，开局后可在人像页查看',
      ]);
      return ruleSection('衣装与羞耻度',ruleTable(['档位','同桌衣装','羞耻度'],LEVELS.map((name,index)=>[
        name,rivalOutfit.descriptions[index],String(index*20),
      ])))+
        ruleText('真人玩家使用自己的衣物显示。邻舍可接受羞耻度按角色人设计算；购买衣物后，预计羞耻度超过可接受值时会拒绝，等于阈值时可成交。')+
        ruleSection('交易与当票',ruleList([
          '角色页或交易入口可购买一件外层衣物。每件衣物成交价 $200，成交后由买家持有当票。',
          '普通私人当票赎价 $220。银行当票和机关取衣票按 $200 赎回。衣物可以向持票人议价；银行当票须到银行赎回。',
          '无人买得起时可直接当给银行。机会或命运牌损失的衣物显示在当票页，可用补衣包修补。',
          '羞耻度按衣装档位升高，角色现金预留额随羞耻度下降。羞耻越高，角色越可能拿出现金赎衣，也越能接受高于票面的还价。',
          '每夜可以完成一笔主动交易，包含购买衣物或性交易。性服务由对方按角色和当前状态给出参考价，玩家在桌边议价。',
          '人物页、衣物当票和同桌名单会显示穿着、破损、当出和持有人。',
        ]))+
        ruleSection('角色可接受羞耻度参考',ruleTable(['角色','参考值'],thresholdRows))+
        ruleSection('补衣与拍照',ruleList([
          '后台护理室支付 '+money(HOSPITAL_FEE)+' 可修补一件未出当的破损衣物。补衣包可免费修补。',
          '玩家地产拍下的地产照直接开放。其他地产拍下的照片由当时地主出售，二级 '+money(PHOTO_TIERS.boudoir.price)+'、三级 '+money(PHOTO_TIERS.uncovered.price)+'；照片保留拍摄时的收款人。',
          '每项事件的实际拍摄与拒拍金额以落点账单和照片详情为准。',
        ]));
    }
    case 'bank':
      return ruleSection('银行抵押',ruleList([
        '经过或停在银行时，可用一块自有、未抵押地产借出估值的一半，向下取整。',
        '下次经过或停到银行时，归还借款本金加 20% 费用，向上取整。抵押期间停收该地产租金并禁止升级。',
        '在银行赎回银行当票衣物时，按票面基础价支付。到访银行会先处理到期贷款，再继续剩余移动。',
      ]))+
        ruleSection('现金不足时筹款',ruleList([
          '先按原账单筹款。可出售地产，按包含升级费用的估值成交，所得先清偿该地产抵押，再返回原账单。',
          '可将持有的他人衣物当票转给银行，按该件 $200 基础价到账。原主到银行按同价赎回。',
          '电脑筹款时先转当衣物，再出售地产，现金足够后停止。',
          '强制清算先交割抵押地产，再以估值一半（向下取整）变现其他地产，并当出外层衣物。筹款后仍欠的账款按债主保留，账面余额显示为负数。',
          '以后收到现金会优先偿还欠款。债款结清前，可用现金不会增加。',
        ]))+
        ruleSection('抵押估值规则',ruleRows([
          ['贷款到账','地契估值 × '+Math.round(LOAN.advanceRate*100)+'%，向下取整'],
          ['下次还款','到账金额 × '+Math.round((1+LOAN.feeRate)*100)+'%，向上取整'],
          ['出售地契','包含已投入升级费用的完整估值，先扣清抵押余额'],
        ]));
    case 'contracts':
      return ruleSection('契侍拍卖',ruleList([
        '衣物用尽且仍欠款时进入暗标拍卖。最低有效出价为当前剩余欠款加 $1，契侍不能竞拍。',
        '最高有效暗标得标，同价时按被拍者下家起算的座次优先。成交款先还债主，余款作为复起金，成交价记为赎身金额。',
        '无人出有效暗标时免费归最大债主；债主为契侍时由其主人承接。未偿欠款转为对新主人的赎身金额，不会核销。',
        '没有可承接的玩家债主时保留欠款，下夜重拍。收入优先偿还债主，债款还清后取消重拍。',
        '成交或承接时，名下契侍一并转归新主人。契侍和主人互免地产租金；契侍停在主人的地产时另履行一次免费服务。',
        '契侍的赎身金额一次付清给主人。真人在人物页主动赎身，电脑现金足够时自动赎身。',
      ]))+
        ruleSection('调教值与胜负',ruleTable(['事件','增加调教值'],[
          ['实际脱下一件衣物','+5'],
          ['你在任意地块用照相机拍下同格邻舍，或邻舍在你的地产被拍照','+'+PHOTO_TRAINING_POINTS+'（每张一次）'],
          ['与玩家完成一次服务','+20'],
          ['玩家首次解锁一封写真','+5'],
        ]))+
        ruleText('角色名字旁显示调教值，达到 100 后改显示「调教完成」。完成角色不能赎身，固定归主人至本局结束。她们每夜自动走动并触发照片与给主人服务，现金、地契和欠款冻结，服务不占交易次数。三位邻舍全部调教完成时玩家获胜。');
    case 'photos':
      return ruleSection('写真私信',ruleList([
        '私信按角色分会话。全桌最早从第二夜开始，每隔至少四夜发送一封；同一角色前一封被解锁或拒绝后才可再发。',
        '收到私信不立即占用图片队列。选择查看照片后才排队生成，三档照片分别标价 '+money(PHOTO_TIERS.glamour.price)+'、'+money(PHOTO_TIERS.boudoir.price)+'、'+money(PHOTO_TIERS.uncovered.price)+'。',
        '支付后由发件角色收款并解锁同一张原图。可以拒绝，拒绝的消息归入已拒绝。自己名下契侍的照片免费解锁。',
      ]))+
        ruleSection('相册与图片',ruleList([
          '相册按邻舍分组，并可筛选写真、走光照、侍奉照和自慰照。地产照片保留拍摄时的地块、等级、衣装和地主。',
          '点击图片可按原始尺寸打开。已有图片可查看或重新生成，正在处理时会显示生成进度。',
          '页头「生图设置」可调整立绘与照片分辨率。低、中、高档立绘分别为 576×1024、864×1536、1152×2048，照片分别为 480×672、640×896、960×1344；也可自定义尺寸。新任务采用创建时的尺寸。立绘差分持续三夜。',
          '完成对局后进入结算页；大厅「对局记录」可回看结算和已归档照片。未完成对局从大厅继续或重开。',
        ]))+
        ruleSection('图片分辨率预设',ruleTable(['档位','立绘尺寸','照片尺寸'],Object.entries(IMAGE_PRESETS.portrait).map(([mode,[width,height]])=>[
          ({low:'低',medium:'中',high:'高'})[mode],width+' × '+height,
          IMAGE_PRESETS.photo[mode].join(' × '),
        ])))+
        ruleSection('聊天与统计',ruleList([
          '同桌聊天按角色分开，可发文字和已生成的表情。角色按各自性格生成新回复，对收款、付款、失衣和契约作出反应。',
          '结算统计记录写真、地产照、与你的服务次数、高潮次数和精液量。电脑之间的服务不计入玩家统计。',
        ]));
    default:
      return ruleText('选择章节查看游戏规则。');
  }
}
export function rulesModalView(s,u){
  if(u.modal?.type!=='rules')return '';
  const inMatch=!u.lobby&&!u.record&&!!s?.players;
  const rulesState=inMatch?s:null;
  const settings=inMatch?s.settings:u.settings??defaultSettings();
  const chapters=RULE_CHAPTERS.map(([id,label])=>'<button type="button" class="rules-chapter'+
    (id===u.modal.chapter?' selected':'')+'" data-act="rules-chapter" data-v="'+id+'" aria-current="'+
    (id===u.modal.chapter?'page':'false')+'">'+esc(label)+'</button>').join('');
  const options=RULE_CHAPTERS.map(([id,label])=>opt(id,label,u.modal.chapter)).join('');
  const audience=u.record?'记录中的规则参考':u.lobby?(u.setup?'按当前开局设置展示':'默认规则'):'按本局设置展示';
  const chapter=RULE_CHAPTERS.find(([id])=>id===u.modal.chapter)?.[1]??'玩法规则';
  return '<div class="overlay"><section role="dialog" aria-modal="true" aria-labelledby="dialog-title" tabindex="-1" class="modal modal-rules">'+
    '<header><div class="rules-heading"><h2 id="dialog-title">玩法</h2><small>'+esc(audience)+'</small></div>'+nav('close','关闭','close')+'</header>'+
    '<div class="modal-body"><div class="rules-mobile-select"><label>章节<select name="rules-chapter">'+options+'</select></label></div>'+
    '<div class="rules-layout"><nav class="rules-chapters" aria-label="玩法章节">'+chapters+'</nav>'+
    '<article class="rules-article" aria-label="'+esc(chapter)+'">'+ruleChapterContent(rulesState,settings,u.modal.chapter,inMatch)+'</article></div></div></section></div>';
}
function modalView(s,u) {
  const m=u.modal; let title,content,standingStatus='',standingActions='';
  if(m.type==='person'){title=actorName(s,m.id);content=personView(s,u,m.id);}
  if(m.type==='portrait'){
    title=actorName(s,m.id)+' · '+portraitLabel(s,m.id);
    const key=artKey(s,m.id), job=s.art[key], displayed=displayedPortrait(s,m.id),url=safeURL(displayed?.url);
    content=url?'<img class="standing-full" data-art-slot="standing-image" src="'+url+'" alt="'+esc(title)+'">':
      '<p class="copy" data-art-slot="standing-image">立绘尚未就绪</p>';
    standingActions=btn('portrait-size',m.original?'适应窗口':'原始尺寸',{ic:'expand',off:!url})+
      (job?.status==='error'&&!job.url?btn('art-retry','重试立绘',{ic:'reset',v:key,off:u.saving}):
        btn('art-regenerate','重新生成',{ic:'reset',v:m.id,off:!job?.url||u.saving||job?.status==='queued'}))+
      refinementButton(u,!!displayed&&s.art[displayed.key]?.status==='ready');
    if(job?.status==='queued'){
      standingStatus=(displayed?.key!==key?para('目标档位 · '+portraitLabel(s,m.id)):'')+
        (u.artError?btn('art-poll','重试读取进度',{ic:'reset'}):artProgress(u,key));
    }else if(job?.status==='error'){
      standingStatus='<p role="alert">'+esc(job.error||'立绘生成失败')+'</p>';
    }
  }
  if(m.type==='photo-view'){
    const key=m.id, job=s.art[key];
    const label=photoTitle(s,key),url=label?photoURL(s,key):'';
    title=label||'照片';
    content=url?'<img class="photo-full" data-art-slot="standing-image" src="'+url+'" alt="'+esc(title)+'">':
      '<p class="copy" data-art-slot="standing-image">照片尚未就绪</p>';
    standingActions=btn('portrait-size',m.original?'适应窗口':'原始尺寸',{ic:'expand',off:!url})+
      btn('photo-regenerate','重新生成',{ic:'reset',v:key,tip:'沿用当前提示词重新采样',off:!label||!job||u.saving||job.status==='queued'||!url&&job.status!=='error'})+
      refinementButton(u,!!url&&job?.status==='ready');
    if(job?.status==='queued')standingStatus=u.artError?btn('art-poll','重试读取进度',{ic:'reset'}):artProgress(u,key,false,'照片');
    if(job?.status==='error')standingStatus='<p role="alert">'+esc(job.error||'照片生成失败')+'</p>';
  }
  if(m.type==='tile'){
    const i=m.id,p=s.parcels[i],t=tileAt(s,i),ids=SEATS.filter(id=>s.players[id].pos===i);
    const trap=visibleTrap(s,i);
    const photos=s.propertyPhotos?.filter(photo=>photo.tile===i).length||0;
    title=tag(i)+' · '+t.name;
    content='<p class="place-description">'+esc(t.description)+'</p>'+
      (p?line('店主',p.owner?actorName(s,p.owner):'可购入')+line(p.owner?'估值 / 本夜租金':'地价 / 本夜租金',money(propertyValue(s,i))+' / '+propertyRentLabel(s,i))+
        (p.owner?line('地产等级',propertyLevel(s,i)+' / '+MAX_PROPERTY_LEVEL+' 级'):'')+
        (photos?wrap(btn('property-photos','查看地块照片 · '+photos,{ic:'camera',v:i})):'')+
        (rentMultiplier(s)>1&&!mortgageSuspendsRent(s,i)?para('本夜租金为基础租金的 '+rentMultiplier(s)+' 倍。'):'')+
        (p.owner===PLAYER?propertyTrapControls(s,i):TRAPS[p.trap]?line('地产机关',TRAPS[p.trap].name):''):para(t.hint))+
      (trap?line('道具陷阱',trap.name+' · '+actorName(s,s.streetTraps[i].placer))+para(trap.description):'')+
      '<h3>在场角色</h3>'+(ids.length?wrap(...ids.map(id=>btn('person',actorName(s,id),{v:id}))):para('此格无人'))+
      (['chance','fate'].includes(t.type)?deckView(s,t.type):'');
  }
  if(m.type==='accounts'){title=actorName(s,m.id)+'的账本';content=ledger(s,m.id);}
  if(m.type==='history'){title='本局记录';content=feed(s,[...s.history].reverse(),true);}
  if(m.type==='bag'){title='道具行囊';content=bagView(s,u);}
  if(m.type==='tips'){title='对局提示';content=tips(s,u,'dialog');}
  if(m.type==='chat'){title='同桌聊天';content=tableChat(s,u);}
  if(m.type==='mail'){title='写真私信';content=mailView(s,u);}
  if(m.type==='property-photos'){
    const album=albumSelection(s,m), {tile}=album;
    title=tile===null?'本局相册':(tileAt(s,tile)?.name||'地块')+' · 照片';
    content=propertyPhotoGallery(s,u,album);
  }
  if(m.type==='trade'){title='桌边议价';content=tradeView(s,u.draft);}
  if(m.type==='image-settings'){
    title='生图设置';
    content='<form id="game-image-settings" class="setup-form">'+
      resolutionPicker(m.settings,m.resolutionModes,'portrait','立绘分辨率（像素）')+
      resolutionPicker(m.settings,m.resolutionModes,'photo','照片分辨率（像素）')+
      '<div class="setup-wide">'+para('保存后应用于本局新创建的图片。')+
      wrap(prim('image-settings-save','保存',{ic:'check',off:u.saving||u.failed}))+'</div></form>';
  }
  if(m.type==='pawn-list'){
    title='典当'+garment(s,PLAYER);
    const price=pawnPrice(s,PLAYER), buyers=pawnBuyers(s,PLAYER), {levels}=wardrobeFor(PLAYER);
    content=para('当金 '+money(price)+' · 赎价 '+money(buyers.length?Math.ceil(price*11/10):price)+
      ' · 成交后进入'+levels[Math.min(levels.length-1,level(s,PLAYER)+1)]+'。')+
      (buyers.length?wrap(...buyers.map(id=>btn('pawn-clothes','当给'+actorName(s,id),{v:id}))):
        para('目前没有买得起的对手。经过或停在银行时可以赎回。')+wrap(prim('pawn-clothes','当给银行',{v:HOUSE,off:!price})));
  }
  const full=m.type==='portrait'||m.type==='photo-view', close=nav('close','关闭','close');
  const imageDialog=m.type==='photo-view'?' modal-photo':' modal-standing';
  return '<div class="overlay"><section role="dialog" aria-modal="true" aria-labelledby="dialog-title" tabindex="-1" class="modal'+(full?imageDialog+(m.original?' original':''):m.type==='chat'?' modal-chat':m.type==='property-photos'?' modal-album':m.type==='bag'&&m.tab==='catalog'?' modal-catalog':'')+'"><header><h2 id="dialog-title">'+esc(title)+'</h2>'+
    (full?'<div class="standing-tools"><span class="standing-actions" data-art-slot="standing-actions">'+standingActions+'</span>'+close+'</div>':close)+
    (u.failed?btn('retry','保存失败 · 重试',{ic:'reset',css:'warning'}):'')+'</header>'+
    (full?'<div class="standing-status" data-art-slot="standing-status">'+standingStatus+'</div>':'')+
    '<div class="modal-body">'+alert(u.error)+content+'</div></section></div>';
}
export function gamePage(s,u) {
  const draw=!u.roll?.previous&&u.cardDraw?.started!=null?u.cardDraw.card:null;
  const [title,content]=turn(s,u),id=draw?.actor||currentActor(s);
  const eventMedia=!u.roll&&!u.cardDraw&&['camera-preview','solo-event','confinement-scene','private-scene'].includes(s.phase.kind)&&!!s.phase.imageKey;
  const unread=(s.mail??[]).filter(photo=>!photo.rejected&&!photo.unlocked).length;
  const mover=draw?.actor||s.phase.actor||PLAYER, place=u.walk?.pos??draw?.tile??s.phase.tile??s.players[mover].pos;
  const spot=tileAt(s,place);
  const present=SEATS.filter(seat=>positionOf(s,u,seat)===place);
  const seatList=present.length?'<div class="present"><small>在场</small>'+present.map(seat=>'<button data-act="person" data-v="'+seat+'" title="'+esc(actorName(s,seat))+'">'+actorFace(s,seat)+'<span>'+esc(actorName(s,seat))+'</span></button>').join('')+'</div>':'';
  const role=s.phase.kind==='rent'?'店主':id!==mover?'交易对手':'';
  const review=s.phase.kind==='night-review'||s.phase.kind==='finished';
  const moverName=review?'本夜结算':mover===PLAYER?'你的回合':actorName(s,mover)+'的回合';
  const chance=draw?draw.kind==='chance':!u.cardDraw&&s.phase.kind==='event';
  const fate=draw?draw.kind==='fate':!u.cardDraw&&(s.phase.kind==='fate'||s.phase.kind==='funding'&&s.phase.resume?.kind==='fate');
  const cardLabel=chance||fate?'<span class="card-type '+(chance?'chance':'fate')+'">'+
    icon(chance?'spark':'cards',14)+(chance?'机会卡':'命运卡')+'</span>':'';
  const dueling=s.phase.kind==='duel'||s.phase.kind==='duel-result'||s.phase.resume?.kind==='duel-result';
  const lastPoints=s.lastDice?.length===2?s.lastDice.join(' + ')+' = '+s.lastRoll:s.lastRoll;
  const playerDice=mover===PLAYER&&!u.roll&&!u.cardDraw&&!review&&!dueling&&s.lastMove?.actor===PLAYER&&s.landed!=null
    ?'<span class="last-dice">'+icon('dice',14)+' '+lastPoints+' 点</span>':'';
  const canUse=u.walk||u.roll||u.cardDraw?0:inventoryEntries(s).filter(([item])=>itemTargets(s,item).length).length;
  const railChat=u.railView==='chat'&&u.modal?.type!=='chat';
  const reactionAlert=u.reactionError?.id===s.tableReactions?.[0]?.id?
    '<div class="chat-reaction-alert" role="status"><span>角色的新回复未生成。</span>'+btn('reaction-retry','重试生成',{ic:'reset'})+'</div>':'';
  const background=safeURL(u.boardBackground);

  return mast(s,u)+'<main class="arena"'+(u.modal?' inert':'')+'><div class="board-wrap"><div class="ring" role="group" aria-label="40 格棋盘">'+BOARD.map((_,i)=>tile(s,i,u)).join('')+
    '<div class="mini">'+portrait(s,u,id)+'<div class="mini-place"><small>'+esc(moverName)+'</small><button class="place-link" data-act="tile" data-v="'+place+'">'+esc(spot.name)+icon('chevron',14)+'</button><small>'+tag(place)+(role?' · '+esc(role+' '+actorName(s,id)):'')+'</small></div>'+seatList+'</div></div>'+
    '<section class="stage'+(id!==PLAYER&&!eventMedia?' stage-with-art':'')+(review?' stage-review':'')+(eventMedia?' stage-event-media':'')+
    (background?' stage-with-background':'')+'" aria-label="当前行动">'+
      (background?'<img src="'+background+'" class="board-background" alt="" aria-hidden="true">':'')+
      (id!==PLAYER&&!eventMedia?'<figure class="stage-art">'+portrait(s,u,id)+'<figcaption>'+esc(actorName(s,id)+(role?' · '+role:''))+'</figcaption></figure>':'')+
      '<div class="stage-body"><div class="stage-decision"><div class="eyeline">'+icon('dice',15)+' 第 '+s.round+' 夜 <span>'+esc(moverName)+'</span>'+cardLabel+playerDice+'</div>'+
      '<h1>'+esc(title)+'</h1>'+(!u.modal?alert(u.error):'')+content+nextTurnButton(s,u)+'</div>'+
      (review?'':'<div class="stage-place"><button class="place-link" data-act="tile" data-v="'+place+'">'+icon(spot.icon,18)+esc(tag(place)+' · '+spot.name)+icon('chevron',14)+'</button>'+
      '<p class="place-description">'+esc(spot.description)+'</p>'+seatList+'</div>')+'</div></section></div>'+
    '<aside class="rail'+(railChat?' rail-show-chat':'')+'">'+crew(s,u)+'<div class="quick">'+nav('accounts','账本','book')+nav('bag','道具'+(canUse?' '+canUse:''),'bag')+nav('history','记录','plot')+nav('property-photos','相册','camera')+nav('mail','私信'+(unread?' '+unread:''),'cards')+nav('tips','提示','spark')+nav('chat','聊天','chat')+nav('rules','玩法','book')+'</div>'+reactionAlert+ 
    railViews(u)+recentReceipts(s)+(railChat?tableChat(s,u,true):'')+
    '<section class="tips" aria-labelledby="tips-title"><h2 id="tips-title">'+icon('spark',16)+'对局提示</h2>'+tips(s,u,'board')+'</section></aside></main>'+
    (u.modal&&!isMediaModal(u.modal)&&u.modal.type!=='rules'?modalView(s,u):'');
}

export const isMediaModal=modal=>['trial','bonus','temporary-photo','refine','developer'].includes(modal?.type);

function refinementButton(u,enabled){
  return u.canRefine&&enabled?btn('refine-start','放大细化',{ic:'expand'}):'';
}
function temporaryResult({task,error},label){
  const pending=mediaBusy(task);
  const url=safeURL(task?.url);
  return '<section class="temporary-result" data-art-slot="temporary-result">'+
    (url?'<button type="button" class="photo-open" data-act="temporary-zoom" aria-label="放大'+esc(label)+'">'+
      '<img src="'+url+'" class="photo" alt="'+esc(label)+'"></button>':'')+
    (pending?artProgress({art:{task}},'task',false,label):'')+
    alert(error??task?.error)+'</section>';
}
function developerDetails(task){
  const info=task?.details;
  if(!info)return '<div data-art-slot="developer-details"></div>';
  const section=(title,value)=>value?'<h3>'+title+'</h3><pre>'+esc(value)+'</pre>':'';
  const studio=info.studio;
  return '<div data-art-slot="developer-details"><details class="developer-details"><summary>生图请求</summary>'+
    line('接口',info.route)+line('请求尺寸',info.width+' × '+info.height)+
    (info.loraCount!==undefined?line('角色 LoRA',String(info.loraCount)+' 项'):'')+
    (studio?section('共用写词规则',studio.request?.rules)+
      section(studio.reused?'原写词请求（本次复用）':studio.provider==='sdk'?'发送给邻舍 LLM 的请求':'发送给图片实验室的请求',studio.request?.instruction)+
      section('角色资料',(studio.request?.references??studio.request?.characters)?.join('\n\n'))+
      section(studio.provider==='sdk'?'邻舍 LLM 返回的提示词':'图片实验室返回的提示词',studio.prompt):'')+
    section('生图正向提示词',info.prompt)+section('生图负向提示词',info.negativePrompt)+'</details></div>';
}
function studioEditor(m){
  if(m.promptLoading)return para('正在读取固定提示词…');
  if(!m.promptSaved)return alert(m.promptError)+btn('developer-prompts-load','重新读取固定提示词',{ic:'reset'});
  const key=developerTemplateKey(m);
  const effect=studioEffectKey(key,m);
  const rules=m.promptDraft.rules??m.promptSaved.rules;
  const template=m.promptDraft.templates[key]??m.promptSaved.templates[key];
  const field=(name,label,text,limit,rows,{required=true,placeholder=''}={})=>
    '<label>'+esc(label)+'<textarea form="developer-form" name="'+esc(name)+'" rows="'+rows+'" maxlength="'+limit+'"'+
    (required?' required':'')+(placeholder?' placeholder="'+esc(placeholder)+'"':'')+
    (m.promptSaving?' readonly':'')+'>'+esc(text??'')+'</textarea></label>';
  const labels={'Current clothing':'当前衣装','Action':'动作','Selected action':'动作',
    'Camera reference':'机位参考','Coverage':'拍摄范围','Climax effect':'精液表现状态'};
  const parameterFields=m.parameterFields.map(({key,prefix,text})=>{
    const {parameters}=m.promptDraft;
    const value=Object.hasOwn(parameters,key)?parameters[key]??text:m.promptSaved.parameters[key]??text;
    return field('studioParameter-'+key,labels[prefix],value,4000,3,
      {required:false,placeholder:text===null?'根据自定义动作生成':''});
  }).join('');
  const property=developerPropertyReference(m);
  const propertyPrompt=property?field('studioPropertyPrompt','地产卡拍摄提示词',
    property.scenePrompt,MATCH_LIMITS.propertyPromptMax,4)+
    field('studioPropertyCoverage-default','默认拍摄范围',property.photoCoverage.default,MATCH_LIMITS.photoCoverageMax,3,{required:false})+
    (m.coverageKey?field('studioPropertyCoverage-'+m.coverageKey,'拍摄范围 · '+LEVELS[Number(m.coverageKey.split('.')[1])],
      property.photoCoverage[m.coverageKey],MATCH_LIMITS.photoCoverageMax,3,{required:false,placeholder:'留空时沿用默认拍摄范围'}):''):'';
  const parameters=m.parameterLoading?para('正在读取拼装文案…'):m.parameterError?
    alert(m.parameterError)+btn('developer-parameters-load','重试读取拼装文案',{ic:'reset'}):parameterFields;
  return '<details class="studio-editor"><summary>固定提示词</summary><div class="studio-editor-fields">'+
    field('studioTemplate','场景模板',template,4000,6)+
    (effect?field('studioEffect',m.category==='portrait'?'立绘差分模板':'精液表现模板',
      m.promptDraft.templates[effect]??m.promptSaved.templates[effect],4000,3):'')+
    propertyPrompt+parameters+
    field('studioRules','共用写词规则',rules,14000,5)+
    wrap(btn('developer-prompts-save',m.promptSaving?'保存中…':'保存到游戏',{ic:'check',off:m.promptSaving}),
      btn('developer-prompts-reset','恢复本页默认',{ic:'reset',off:m.promptSaving}))+
    (m.promptNotice?'<small role="status">'+esc(m.promptNotice)+'</small>':'')+alert(m.promptError)+'</div></details>';
}
function developerView(m,u){
  const {category}=m;
  const tabs='<div class="setup-tabs" role="group" aria-label="生图类型">'+Object.entries(PREVIEW_CATEGORIES).map(([key,label])=>
    '<button type="button" class="button" data-act="developer-category" data-v="'+key+'" aria-pressed="'+(key===category)+'">'+label+'</button>').join('')+'</div>';
  const select=(name,label,options,value)=>'<label>'+label+'<select name="'+name+'" required>'+options.map(([key,text])=>opt(key,text,value)).join('')+'</select></label>';
  const roles=[['','请选择角色'],...u.roster.map(({id,name})=>[id,name])];
  const checkbox=(name,label)=>'<label class="preview-check"><input type="checkbox" name="'+name+'"'+(m[name]?' checked':'')+'>'+label+'</label>';
  const outfits=LEVELS.map((label,index)=>[index,label]);
  const locations=Object.entries(m.locations);
  let fields=category==='victory'?['firstCharacter','secondCharacter','thirdCharacter'].map((field,index)=>
    select(field,'角色 '+(index+1),roles,m[field])).join(''):select('characterId','邻舍角色',roles,m.characterId);
  if(category==='portrait')fields+=select('look','造型',Object.entries(LOOKS),m.look)+
    select('level','衣装档位',[...outfits,[CONTRACT_OUTFIT,'契侍']],m.level)+checkbox('aftermath','立绘差分');
  if(category==='property')fields+=select('property','地产卡',locations.filter(([,card])=>card.property).map(([id,card])=>[id,card.name]),m.property)+
    select('propertyLevel','拍摄等级',[[2,'二级 · 走光照'],[3,'三级 · 裸照']],m.propertyLevel)+
    (m.propertyLevel===3?para('拍摄时衣装 · 全裸'):select('level','拍摄时衣装',outfits,Math.min(m.level,5)));
  if(category==='item')fields+=select('item','道具卡',Object.entries(PREVIEW_ITEMS),m.item)+
    (m.item==='camera'?select('location','拍摄地块',locations.map(([id,card])=>[id,card.name]),m.location):'')+
    select('level','拍摄时衣装',outfits,Math.min(m.level,5));
  if(category==='mail')fields+=select('photoTier','写真档位',Object.entries(PHOTO_TIERS).map(([key,tier])=>[key,tier.label]),m.photoTier);
  if(category==='service'){
    fields+=select('scene','场景',[['ordinary','普通场景'],['confinement','囚禁场景']],m.scene);
    fields+=m.scene==='confinement'?select('confinementPose','动作',Object.entries(CONFINEMENT_LABELS),m.confinementPose)+
      select('confinementRole','入镜角色身份',[['captive','受困者'],['visitor','到访者']],m.confinementRole)+
      select('level','衣装档位',outfits,Math.min(m.level,5)):
      select('pose','动作',[...Object.entries(SCENE_POSES).map(([key,pose])=>[key,pose.label]),['custom','自定义']],m.pose);
    if(m.scene==='ordinary'&&m.pose==='custom')fields+='<label>动作描述<textarea name="description" rows="3" maxlength="'+
      CUSTOM_SCENE_DESCRIPTION_LIMIT+'" required>'+esc(m.description)+'</textarea></label>';
    fields+=checkbox('climax','精液表现');
  }
  const fixedSize=category==='service'||category==='victory';
  const group=category==='portrait'?'portrait':'photo';
  return tabs+'<div class="developer-layout"><form id="developer-form" class="developer-form">'+fields+
    (fixedSize?para('1280 × 720'):resolutionPicker(m.settings,m.resolutionModes,group,'分辨率（像素）'))+
    (!u.roster.length?alert(u.rosterError||'邻舍角色目录为空。'):'')+
    '<div data-art-slot="developer-actions">'+wrap(prim('developer-generate','试生',{off:!m.promptSaved||m.parameterLoading||!u.roster.length||mediaBusy(m.task)}),
      m.task?.canRegenerate?btn('developer-regenerate','用原提示词重生',{ic:'reset',off:mediaBusy(m.task)}):'')+'</div></form>'+
    '<div class="developer-output">'+studioEditor(m)+temporaryResult(m,'试用图')+developerDetails(m.task)+'</div></div>';
}
function mediaBusy(task){
  return task?.status==='queued'||task?.status==='generating';
}
export function mediaModalView(u) {
  const m=u.modal;
  let title,body,tools='',viewer=false;
  if(m.type==='developer'){
    title='开发者工具';
    body=developerView(m,u);
  }else if(m.type==='trial'){
    const busy=!!m.task&&['queued','generating'].includes(m.task.status);
    title=m.name+' · 试用';
    body='<form id="trial-form"><label>邻舍角色<select name="characterId">'+
      u.roster.map(role=>opt(role.id,role.name,m.characterId)).join('')+'</select></label>'+
      '<label>衣装档位<select name="level">'+LEVELS.map((label,index)=>opt(index,label,m.level)).join('')+'</select></label>'+
      (m.purpose==='camera'?'<label>拍摄地块<select name="property">'+m.properties.map(card=>opt(card.id,card.name,m.property)).join('')+'</select></label>':'')+
      para(u.settings.photoWidth+' × '+u.settings.photoHeight)+
      wrap(prim('media-generate',m.task?.status==='error'?'重试':m.task?.status==='ready'?'再次试用':'生成试用图',{off:busy}))+'</form>'+
      temporaryResult(m,'试用图');
  }else if(m.type==='bonus'){
    title='免费服务';
    const cast=u.record?.cast??[];
    const current=cast.find(person=>person.seat===m.seat);
    body=m.task?para((current?.name??'同桌角色')+'进入包厢。')+temporaryResult(m,'场景图')+
      wrap(prim('bonus-next',m.task.status==='ready'?'结束并继续':'跳过并继续'),
        m.task.status==='error'?btn('media-generate','重试场景图',{ic:'reset'}):''):
      '<label>同桌角色<select name="bonus-seat">'+cast.map(person=>opt(person.seat,person.name,m.seat)).join('')+'</select></label>'+
      sceneForm(u,DEFAULT_SCENE_POSE,true)+alert(m.error);
  }else if(m.type==='refine'){
    title='放大细化';
    body=temporaryResult(m,'细化图')+wrap(
      m.task?.status==='ready'?prim('refine-adopt','使用细化图',{ic:'check',off:u.adopting}):'',
      m.task?.status==='error'||m.error&&!m.task?btn('media-generate','重试细化',{ic:'reset'}):'',
      btn('close',m.task?.status==='ready'?'保留原图':'返回',{off:u.adopting}));
  }else{
    title=m.label??'照片';
    viewer=true;
    body='<img class="photo-full" src="'+safeURL(m.url)+'" alt="'+esc(title)+'" data-art-slot="temporary-full">';
    tools=btn('portrait-size',m.original?'适应窗口':'原始尺寸',{ic:'expand'})+refinementButton(u,!!m.source);
  }
  return '<div class="overlay"><section class="modal'+(viewer?' modal-photo'+(m.original?' original':''):m.type==='developer'?' modal-media modal-developer':' modal-media')+
    '" role="dialog" aria-modal="true" aria-labelledby="dialog-title" tabindex="-1"><header><h2 id="dialog-title">'+esc(title)+
    '</h2><div class="standing-tools">'+tools+nav('close','关闭','close')+'</div></header><div class="modal-body">'+alert(u.error)+body+
    '</div></section></div>';
}
