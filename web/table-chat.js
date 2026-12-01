import { PLAYER, RIVAL_SEATS, rule, wardrobeFor } from './catalog.js';

export const CHAT_LIMIT = 180;
const HISTORY_LIMIT = 120;

export function validTableSticker(sticker) {
  if (typeof sticker?.key !== 'string' || !sticker.key.trim() || sticker.key.length > 60 ||
      typeof sticker.url !== 'string' || sticker.url.length > 512 || !sticker.url.startsWith('/images/emoji/')) return false;
  try {
    const file=decodeURIComponent(sticker.url.slice('/images/emoji/'.length));
    return /^[^/\\%?#"<>\x00-\x1f\x7f]+\.(png|webp|avif|jpe?g|gif)$/i.test(file);
  } catch { return false; }
}

function chatText(value) {
  rule(value==null||typeof value==='string','聊天内容格式无效');
  const text=value?.trim()||'';
  rule(text.length<=CHAT_LIMIT,'聊天消息不能超过 '+CHAT_LIMIT+' 字');
  return text;
}

function append(s,actor,text,sticker,night=s.round) {
  s.tableChat??=[];
  const id=(s.tableChatSeq??s.tableChat.at(-1)?.id??0)+1;
  const entry={id,actor,night};
  if (text) entry.text=text;
  if (sticker) entry.sticker={key:sticker.key,url:sticker.url};
  s.tableChat.push(entry);
  if(s.tableChat.length>HISTORY_LIMIT){
    const first=s.tableChat[0].id===s.chatReply?.id?1:0;
    s.tableChat.splice(first,s.tableChat.length-HISTORY_LIMIT);
  }
  s.tableChatSeq=id;
  return id;
}

function appendCharacter(s,message,night) {
  rule(RIVAL_SEATS.includes(message?.actor),'这位角色不在牌桌上');
  const text=chatText(message.text), {sticker}=message;
  rule(sticker==null||validTableSticker(sticker),'表情图片无效');
  rule(text||sticker,'聊天消息不能为空');
  append(s,message.actor,text,sticker,night);
}

export function sendTableChat(s,{text}) {
  rule(!s.chatReply,'请等同桌回复后再发送');
  const message=chatText(text);
  rule(message,'聊天消息不能为空');
  s.chatReply={id:append(s,PLAYER,message),night:s.round};
}

export function replyToTableChat(s,{id,messages}) {
  rule(s.chatReply&&s.chatReply.id===id,'该消息已经回复或不存在');
  rule(Array.isArray(messages)&&messages.length>=1&&messages.length<=2,'同桌回复格式无效');
  for(const message of messages)appendCharacter(s,message);
  delete s.chatReply;
}

export function ambientTableChat(s,message) {
  if(message.reactionId!=null){
    const next=s.tableReactions?.[0];
    rule(next?.id===message.reactionId&&next.actor===message.actor,'这条对局反应已处理');
    appendCharacter(s,message,next.night);
    s.tableReactions.shift();
    return;
  }
  rule(s.phase.kind==='parade'&&s.phase.step==='result'&&s.phase.actor===message.actor&&
      !(s.chatAmbientNight>=s.round),'本夜暂时没有新的桌边闲聊');
  appendCharacter(s,message);
  s.chatAmbientNight=s.round;
}

export function queueReaction(s,actor,type,other,amount,reason,details) {
  if(!RIVAL_SEATS.includes(actor))return;
  const drafts=s.reactionDrafts??={};
  (drafts[actor]??=[]).push({type,other,amount,...(reason?{reason}:{}),...details});
}

export function flushReactions(s) {
  if(!s.reactionDrafts)return;
  const queue=s.tableReactions??=[];
  for(const [actor,events] of Object.entries(s.reactionDrafts)){
    const id=(s.tableReactionSeq??0)+1;
    s.tableReactionSeq=id;
    const p=s.players[actor];
    queue.push({id,actor,events,night:s.round,cash:p.cash,clothing:wardrobeFor(actor).levels[5-p.layers],master:p.master});
  }
  delete s.reactionDrafts;
}

function normalizedReply(text) {
  return String(text??'').toLocaleLowerCase().replace(/[\s，。！？!?、,.：:；;“”‘’"'（）()]/g,'');
}

export function repeatsCharacterReply(text,actor,recent=[]) {
  const normalized=normalizedReply(text);
  if(!normalized)return true;
  return recent.some(message=>message.actor===actor&&normalizedReply(message.text)===normalized);
}

function parseReply(response) {
  const raw=typeof response==='string'?response.replace(/^\s*```(?:json)?\s*([\s\S]*?)\s*```\s*$/i,'$1'):'';
  const text=JSON.parse(raw||'null')?.text?.trim();
  if(!text||text.length>60||/[\r\n$￥]|垫付|先垫|分账|你那份|欠我/.test(text))return null;
  const repeatsAmount=/[\d一二两三四五六七八九十百千万][\d一二两三四五六七八九十百千万,.点]*[多来余]?(?:块|元|金币)/;
  return repeatsAmount.test(text)?null:text;
}

export async function generateTableReaction(chat,context,timeout=22000) {
  const recent=(context.recent??[]).filter(message=>message.actor===context.seat).slice(-8);
  for(let attempt=0;attempt<3;attempt++){
    let timer;
    try{
      const response=await Promise.race([
        new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('聊天生成超时')),timeout);}),
        chat([
          {role:'system',content:'结合角色 persona、近期聊天和 events，用符合本人性格的口吻写一句新鲜、自然的第一人称中文感想，60 字以内。events 是唯一发生的事。paid 表示本人已付款，received 表示本人收到款项，short 表示仍需筹款，clothes 表示失衣，contract 表示新契约成立，service 表示服务完成。根据 role、mode、关系和付款结果表达情绪，金额和账目交给回执说明。不要复述、改写或套用 recent 中本人说过的话。仅输出 JSON {"text":"角色自己的话"}。'},
          {role:'user',content:JSON.stringify({...context,attempt,recent:context.recent??[]})},
        ],{responseFormat:'json',temperature:.9}),
      ]);
      const text=parseReply(response);
      if(text&&!repeatsCharacterReply(text,context.seat,recent))return text;
    }catch{}
    finally{clearTimeout(timer);}
  }
  return null;
}
