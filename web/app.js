import {BOARD, EVENT_CHOICES, HOUSE, PLAYER, RIVAL_SEATS, STAFF, TITLE, TRAPS, acceptsArtResult, actorName, artKey, autoAction, due, level, loadGame, newGame, nextTurnAction, propertyCardAt, transition, thresholdFor, wardrobeFor} from './engine.js';
import {albumSelection,currentActor,gamePage,isMediaModal,lobbyPage,mediaModalView,offerSummary,recordPage,rulesModalView,RULE_CHAPTER_IDS,split,tipAt} from './views.js';
import {PROPERTY_CARDS,displayedPortrait} from './engine.js';
import {defaultSettings,IMAGE_PRESETS,itemEnabled,itemFor,itemsFor,MATCH_LIMITS,normalizeImageSettings,normalizePropertyCard,normalizePropertyLibrary,normalizeSettings} from './settings.js';
import {CHAT_LIMIT,generateTableReaction,repeatsCharacterReply,validTableSticker} from './table-chat.js';
import {DEFAULT_SCENE_POSE,normalizeCustomScenePose} from './scene-poses.js';
import {PREVIEW_CATEGORIES,developerPropertyKey,developerPropertyReference,developerTemplateKey,previewLocations,studioEffectKey} from './art-preview.js';
import {propertyPhotoReference} from './game-photos.js';

const sdk=window.LinSheGameSDK, root=document.querySelector('#app');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const u={lobby:true,loading:true,setup:false,roster:[],selected:[],slot:null,human:{name:'我'},modal:null,draft:null,walk:null,roll:null,cardDraw:null,art:{},artError:'',error:'',failed:false,saving:false,highlight:null,bid:null};
u.settings=defaultSettings();
try{u.rulesChapter=sessionStorage.getItem('spring-rules-chapter')||'start';}
catch{u.rulesChapter='start';}
u.stickerStatus='loading';
u.chatDraft='';
u.chatError='';
u.railView='receipts';
let state=null, sid=null, revision=0, pending=null, timer=null, animation, rollTimer, cardTimer, drawing=null, artTimer, deferred=null;
let portraitAudit=[];
let stack=[], opener=null, lobbyRequest=0, sceneFlight=null, renderedModal=null;
let chatFlight=null, chatResult=null, reactionFlight=null, reactionResult=null;
let tipTimer;
let recordTimer;
let mediaTimer, mailFlight, mailResult;
const recordStorageKey='midnight-street-open-result';
const token=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
const WALK_MS=260;
const TOSS_MS=720, READ_ROLL_MS=480, CARD_DRAW_MS=700;
const TIP_ROTATION_MS=12000;

const title=s=>TITLE+' · '+RIVAL_SEATS.map(id=>actorName(s,id)).join('、');
const named=(key,value)=>Array.from(root.querySelectorAll('[data-act]')).find(e=>
  e.dataset.act===key&&(value===undefined||e.dataset.v===value)&&e.getClientRects().length);
function advanceTip(announce=false) {
  u.tipIndex++;
  const [title,detail]=tipAt(state,u.tipIndex);
  u.tipAnnouncement=announce?title+'。'+detail:'';
  for(const card of root.querySelectorAll('.tip-card')){
    card.querySelector('.tip-title').textContent=title;
    card.querySelector('.tip-detail').textContent=detail;
    card.nextElementSibling.textContent=(!u.modal||u.modal.type==='tips'&&card.closest('.modal'))?u.tipAnnouncement:'';
  }
}
function startTipRotation() {
  clearInterval(tipTimer);
  if(reduced.matches||u.lobby)return;
  tipTimer=setInterval(()=>{
    if(document.hidden||(u.modal&&u.modal.type!=='tips'))return;
    const card=root.querySelector(u.modal?'.modal .tip-card':'.tips .tip-card');
    if(!card||card.matches(':hover,:focus-within'))return;
    const {width,height,top,bottom}=card.getBoundingClientRect();
    if(width&&height&&bottom>0&&top<window.innerHeight)advanceTip();
  },TIP_ROTATION_MS);
}
function capture() {
  const a=document.activeElement;
  const receipts=root.querySelector('#receipts-scroll');
  const reviewing=receipts&&receipts.scrollHeight-receipts.clientHeight-receipts.scrollTop>2;
  const chat=root.querySelector('#chat-scroll');
  const chatReview=chat&&chat.scrollHeight-chat.clientHeight-chat.scrollTop>12;
  return {active:a,name:a?.getAttribute('name'),id:a?.id,act:a?.dataset.act,v:a?.dataset.v,top:root.querySelector('.modal-body')?.scrollTop??0,
    inv:root.querySelector('.invites')?.scrollTop??0,receipts:reviewing?receipts.scrollTop:null,
    itemsTop:root.querySelector('#setup-items-grid')?.scrollTop??0,
    fundingPanels:[...root.querySelectorAll('[data-funding-panel][open]')].map(panel=>panel.dataset.fundingPanel),
    developerDetailsOpen:root.querySelector('.developer-details')?.open,
    developerEditorOpen:root.querySelector('.studio-editor')?.open,
    developerCursor:a?.form?.id==='developer-form'&&a.matches('textarea')?[a.selectionStart,a.selectionEnd,a.selectionDirection]:null,
    left:root.querySelector('.modal-body')?.scrollLeft??0,
    chat:chatReview?chat.scrollTop:null, chatCursor:a?.id==='table-chat-text'?[a.selectionStart,a.selectionEnd,a.selectionDirection]:null};
}
function gameMarkup() {
  const previous=u.roll?.previous;
  return gamePage(previous?{...previous,tableChat:state.tableChat,chatReply:state.chatReply}:state,u);
}
function pageMarkup(){
  const page=u.record?recordPage(u.record,u):u.lobby?lobbyPage(state,u):gameMarkup();
  return (isMediaModal(u.modal)?page+mediaModalView(u):page)+rulesModalView(u.record?null:state,u);
}
function updateView(html) {
  const overlay=root.querySelector('.overlay');
  if(!overlay||!u.modal||renderedModal!==u.modal){
    root.innerHTML=html;
    renderedModal=u.modal;
    return;
  }
  const template=document.createElement('template');
  template.innerHTML=html;
  const current=overlay.querySelector('.modal'), next=template.content.querySelector('.modal');
  current.className=next.className;
  for(const selector of ['header','.standing-status','.modal-body']){
    const existing=current.querySelector(selector), replacement=next.querySelector(selector);
    if(!replacement){existing?.remove();continue;}
    if(!existing){current.insertBefore(replacement,current.querySelector('.modal-body'));continue;}
    const progress=existing.querySelector('.changing'), nextProgress=replacement.querySelector('.changing');
    if(progress&&nextProgress&&!progress.isEqualNode(nextProgress))progress.innerHTML=nextProgress.innerHTML;
    if(!existing.isEqualNode(replacement))existing.replaceWith(replacement);
  }
  for(const selector of ['.mast','main']){
    const existing=root.querySelector(selector), replacement=template.content.querySelector(selector);
    if(!existing||!replacement)continue;
    replacement.inert=true;
    if(!existing.isEqualNode(replacement))existing.replaceWith(replacement);
  }
}
function fitPhotoViewer(viewer=root.querySelector('.modal-photo')) {
  if(!viewer)return;
  for(let i=0;i<2;i++){
    const chrome=[...viewer.querySelectorAll('header, .standing-status, .modal-body > .error')]
      .reduce((total,node)=>total+node.getBoundingClientRect().height,19);
    const height=Math.ceil(chrome)+'px';
    if(viewer.style.getPropertyValue('--photo-controls-height')===height)return;
    viewer.style.setProperty('--photo-controls-height',height);
  }
}
function renderArt() {
  if(!u.record&&!isMediaModal(u.modal)&&(u.lobby||!state))return;
  const slots=root.querySelectorAll('[data-art-slot]');
  if(!slots.length)return;
  const template=document.createElement('template');
  template.innerHTML=pageMarkup();
  const replacements=template.content.querySelectorAll('[data-art-slot]');
  if(slots.length!==replacements.length)return;
  slots.forEach((existing,index)=>{
    const replacement=replacements[index];
    if(existing.dataset.artSlot!==replacement.dataset.artSlot)return;
    if(existing.dataset.artSlot==='developer-details'){
      const details=replacement.querySelector('details');
      if(details)details.open=!!existing.querySelector('details')?.open;
    }
    const current=existing.querySelector('.changing'), next=replacement.querySelector('.changing');
    if(current&&next){
      const label=current.querySelector('span'), nextLabel=next.querySelector('span').textContent;
      const meter=current.querySelector('progress'), value=next.querySelector('progress').getAttribute('value');
      if(label.textContent!==nextLabel)label.textContent=nextLabel;
      if(meter.getAttribute('value')!==value){
        if(value===null)meter.removeAttribute('value');
        else meter.setAttribute('value',value);
      }
    }
    if(!existing.isEqualNode(replacement)){
      const active=document.activeElement;
      const restoreFocus=existing.contains(active);
      existing.replaceWith(replacement);
      if(restoreFocus){
        const actions=Array.from(replacement.querySelectorAll('button[data-act]:enabled'));
        const target=actions.find(button=>button.dataset.act===active.dataset.act&&button.dataset.v===active.dataset.v);
        (target||(active.matches('summary')?replacement.querySelector('summary'):actions.at(-1)))?.focus({preventScroll:true});
      }
    }
  });
  fitPhotoViewer();
}
function renderMailNotes(){
  const notes=[...root.querySelectorAll('[data-mail-note]')];
  if(!notes.length)return;
  const template=document.createElement('template');
  template.innerHTML=pageMarkup();
  const updated=new Map([...template.content.querySelectorAll('[data-mail-note]')].map(node=>[node.dataset.mailNote,node]));
  for(const existing of notes){
    const replacement=updated.get(existing.dataset.mailNote);
    if(replacement&&!existing.isEqualNode(replacement))existing.replaceWith(replacement);
  }
}
function renderChat() {
  const oldLog=root.querySelector('#chat-scroll');
  if(!oldLog||u.lobby||!state)return;
  const template=document.createElement('template');
  template.innerHTML=gameMarkup();
  const nextLog=template.content.querySelector('#chat-scroll');
  if(!nextLog)return;
  if(!oldLog.isEqualNode(nextLog)){
    const nearEnd=oldLog.scrollHeight-oldLog.clientHeight-oldLog.scrollTop<=12;
    const top=oldLog.scrollTop, focused=document.activeElement===oldLog;
    oldLog.replaceWith(nextLog);
    nextLog.scrollTop=nearEnd?nextLog.scrollHeight:top;
    if(focused)nextLog.focus({preventScroll:true});
  }
  const status=root.querySelector('[data-chat-status]'), nextStatus=template.content.querySelector('[data-chat-status]');
  if(status&&nextStatus&&!status.isEqualNode(nextStatus)){
    const focused=status.contains(document.activeElement);
    status.replaceWith(nextStatus);
    if(focused)(nextStatus.querySelector('button')||root.querySelector('#table-chat-text'))?.focus({preventScroll:true});
  }
  const submit=root.querySelector('#chat-form [data-act="chat-send"]');
  const nextSubmit=template.content.querySelector('#chat-form [data-act="chat-send"]');
  if(submit&&nextSubmit)submit.disabled=nextSubmit.disabled;
}
function render(focus=capture()) {
  updateView(pageMarkup());
  fitPhotoViewer();
  const dialog=root.querySelector('.modal');
  if(dialog) {
    root.querySelector('.mast').inert=true;
    root.querySelector('main').inert=true;
    const body=dialog.querySelector('.modal-body');
    const details=body.querySelector('.developer-details');
    if(details&&focus.developerDetailsOpen!==undefined)details.open=focus.developerDetailsOpen;
    const editor=body.querySelector('.studio-editor');
    if(editor&&focus.developerEditorOpen!==undefined)editor.open=focus.developerEditorOpen;
    body.scrollTop=focus.top||0;body.scrollLeft=focus.left||0;
  }
  const inv=root.querySelector('.invites');if(inv)inv.scrollTop=focus.inv||0;
  const items=root.querySelector('#setup-items-grid');if(items)items.scrollTop=focus.itemsTop||0;
  for(const panel of root.querySelectorAll('[data-funding-panel]')){
    if(focus.fundingPanels?.includes(panel.dataset.fundingPanel))panel.open=true;
  }
  const receipts=root.querySelector('#receipts-scroll');
  if(receipts)receipts.scrollTop=focus.receipts??receipts.scrollHeight;
  const chat=root.querySelector('#chat-scroll');
  if(chat)chat.scrollTop=focus.chat??chat.scrollHeight;
  let target=focus.active&&root.contains(focus.active)?focus.active:focus.name?root.querySelector('[name="'+CSS.escape(focus.name)+'"]'):focus.id?document.getElementById(focus.id):focus.act?named(focus.act,focus.v):null;
  if(!target&&focus.active?.matches('summary'))target=dialog?.querySelector('summary');
  if(dialog&&(!target||!dialog.contains(target))) target=dialog;
  if(!dialog&&!target&&focus.act&&state&&!u.lobby){
    const seat=focus.v && state.players[focus.v]?focus.v:u.draft?.other||PLAYER;
    target=root.querySelector('.crew [data-v="'+CSS.escape(seat)+'"]')||root.querySelector('.stage .primary');
  }
  if(u.failed||u.saving){for(const field of root.querySelectorAll('input,select'))field.disabled=true;}
  if(target&&!target.disabled&&target!==document.activeElement)target.focus({preventScroll:true});
  if(target?.id==='table-chat-text'&&focus.chatCursor)target.setSelectionRange(...focus.chatCursor);
  if(target?.matches('textarea')&&focus.developerCursor)target.setSelectionRange(...focus.developerCursor);
  root.setAttribute('aria-busy',String(u.saving||u.starting===true));
}
function open(type,id,fields={}) {
  const returnFocus=u.modal?capture():null;
  if(!u.modal){opener=capture();stack=[];} else stack.push(u.modal);
  u.modal={type,id,...fields};u.error='';if(type==='person')u.highlight=state.players[id].pos;
  if(['photo-view','victory-photo','portrait','temporary-photo'].includes(type))u.modal.original=true;
  if(type==='property-photos'){
    const album=albumSelection(u.record??state,u.modal);
    if(album.tile===null)Object.assign(u.modal,{actor:album.actor,category:album.category});
  }
  if(returnFocus)u.modal.returnFocus=returnFocus;
  if(type==='rules')u.modal.returnFocus=returnFocus??opener;
  if(type==='tile')u.highlight=id;
  stopAuto();if(type!=='chat'&&type!=='image-settings'&&type!=='rules')stopWalk();render({});
}
function close(all=false) {
  if(u.adopting)return;
  const focus=opener;
  const rulesReturnFocus=u.modal?.type==='rules'?u.modal.returnFocus:null;
  const returnFocus=u.modal?.returnFocus;
  if(['trial','bonus','refine','developer'].includes(u.modal?.type)){
    clearTimeout(mediaTimer);discardMedia(u.modal.task);
    if(u.modal.type==='developer')discardMedia(u.modal.lastTask);
    if(u.modal.type==='bonus')u.sceneChoice=null;
  }
  u.modal=all?null:stack.pop()||null;
  if(!u.modal){stack=[];u.highlight=null;}
  u.error='';render(u.modal?returnFocus||{}:rulesReturnFocus||focus||{});schedule();
}
function requestClose(){
  const overlay=root.querySelector('.overlay');
  if(!overlay||overlay.classList.contains('closing'))return;
  if(stack.length||reduced.matches){close();return;}
  const active=u.modal;
  overlay.classList.add('closing');
  setTimeout(()=>{if(active===u.modal)close();},300);
}

function stopAuto() {
  clearTimeout(timer);timer=null;
}
function stopWalk() {
  clearTimeout(animation);u.walk=null;
}
function stopRoll() {
  clearTimeout(rollTimer);u.roll=null;
}
function stopCardDraw() {
  clearTimeout(cardTimer);u.cardDraw=null;
}
function startCardDraw() {
  const draw=u.cardDraw;
  if(!draw||draw.started!==null||u.roll||u.walk)return;
  draw.started=performance.now();
  cardTimer=setTimeout(()=>{
    stopCardDraw();
    render();schedule();
  },draw.duration);
}
function animateRoll(steps,previous=null,duel=false,dice=[steps]) {
  stopRoll();
  const duration=reduced.matches?0:TOSS_MS;
  if(!duration)return false;
  u.roll={steps,previous,duel,dice,duration,started:performance.now()};
  const finish=()=>{
    stopRoll();
    if(previous)animateMove(state.lastMove);
    startCardDraw();
    render();schedule();
  };
  rollTimer=setTimeout(()=>{
    if(!previous){finish();return;}
    u.roll.duration=0;
    render();
    rollTimer=setTimeout(finish,READ_ROLL_MS);
  },duration);
  return true;
}
function animateMove(move) {
  stopWalk();
  if(!move||reduced.matches)return;
  const walk={actor:move.actor,pos:move.start};u.walk=walk;
  let step=0;
  function frame(){
    if(u.walk!==walk)return;
    walk.pos=(move.start+(++step))%BOARD.length;
    if(step===move.steps){
      u.walk=null;
      startCardDraw();
    }
    render();
    if(u.walk===walk)animation=setTimeout(frame,WALK_MS);
    else schedule();
  }
  animation=setTimeout(frame,WALK_MS);
}
function schedule() {
  if(!state||u.lobby||pending||u.saving||u.failed||u.roll||u.walk||u.cardDraw||u.adopting)return;
  if(mailResult){
    const result=mailResult;mailResult=null;
    if(sameMail(result)){
      void act({type:'mail-note',id:result.key,attempt:result.attempt,note:result.note});
      return;
    }
  }
  if(!mailFlight)void writeMailNote();
  if(chatResult){
    const result=chatResult;chatResult=null;
    if(result.matchId===state.matchId&&state.chatReply?.id===result.id){
      void act({type:'chat-reply',id:result.id,messages:result.messages},{after:()=>{u.chatBusy=false;}});
      return;
    }
    u.chatBusy=false;renderChat();
  }
  if(deferred){
    const {results,id,matchId}=deferred;deferred=null;
    if(id===sid&&matchId===state.matchId&&Object.entries(results).some(([key,result])=>acceptsArtResult(state,key,result))){
      void act({type:'art-sync',results});return;
    }
  }
  if(!artTimer&&!drawing)planArt(0);
  if(state.chatReply&&!chatFlight&&!u.chatError)void replyAtTable();
  if(reactionResult){
    const {flight,action}=reactionResult;
    reactionResult=null;
    if(reactionIsCurrent(flight)){void act(action);return;}
  }
  const pendingReaction=state.tableReactions?.[0];
  if(pendingReaction&&!reactionFlight&&u.reactionError?.id!==pendingReaction.id)void ambientChat();
  if(u.modal)return;
  if(state.phase.kind==='private-scene'&&!state.phase.written)void sceneDialogue();
  const a=autoAction(state);
  if(!a||timer!==null)return;
  const resultDelay=['trade-done','duel-done'].includes(a.type)?900:0;
  timer=setTimeout(()=>{
    timer=null;
    void act(a);
  }, resultDelay);
}
async function commit(next,{id=sid,rev=revision,after=null,background=false,newMatch=false}={}) {
  if(pending)return;
  next.writeToken=token();
  pending={next,id,rev,after,background,newMatch};return save();
}
async function save() {
  if(!pending||u.saving)return;
  const op=pending;
  const showSaving=!op.background||u.failed;
  let savedInPlace=false;
  u.saving=showSaving;u.failed=false;
  if(showSaving)u.error='';
  stopAuto();
  if(showSaving)render();
  try {
    let saved;
    try{
      const endpoint=op.newMatch?'/matches/start':op.next.phase.kind==='finished'&&op.next.winner?'/records/complete':null;
      saved=endpoint?
        await sdk.ext.request(endpoint,{method:'POST',body:{sessionId:op.id,revision:op.rev,state:op.next}}):
        await sdk.save.write(op.id,title(op.next),op.next,op.rev);
    }
    catch(err){
      let latest;
      try{latest=await sdk.save.load(op.id);}catch{}
      if(latest?.state?.writeToken===op.next.writeToken)saved=latest;
      else if(latest?.state?.kind==='match-result'){
        saved=latest;
      }
      else if(latest&&latest.revision!==op.rev) {
        state=loadGame(latest.state);sid=latest.sessionId;revision=latest.revision;pending=null;stopAuto();stopWalk();stopRoll();stopCardDraw();
        if(op.background==='chat'){chatFlight=null;chatResult=null;u.chatBusy=false;u.chatError='';}
        if(u.lobby){u.slot={sessionId:sid,revision,round:state.round,ended:state.ended};u.setup=false;}
        else if(state.matchId!==op.next.matchId){enter();}
        u.error='另一窗口已更新。本页已载入最新进度，请核对后重新选择。';return;
      } else throw err;
    }
    if(saved.state.kind==='match-result'){
      state=null;sid=null;pending=null;u.slot=null;
      clearInterval(tipTimer);clearTimeout(artTimer);drawing=null;
      stopWalk();stopRoll();stopCardDraw();
      showRecord({...saved.state,sessionId:saved.sessionId},true);
      savedInPlace=true;
      return;
    }
    state=loadGame(saved.state);revision=saved.revision;sid=op.id;pending=null;
    op.after?.();
    savedInPlace=true;
  } catch(error){u.failed=true;u.error='保存失败。'+error.message;}
  finally{
    u.saving=false;
    if(showSaving||!savedInPlace)render();
    else if(op.background==='chat')renderChat();
    else if(op.background==='note')renderMailNotes();
    else renderArt();
    if(!pending)schedule();
  }
}
async function act(a,options={}) {
  if(!state||pending||u.saving||u.lobby)return;
  stopAuto();
  try{
    const prior=state, next=transition(state,a);
    const background=a.type==='art-sync'?'art':a.type==='mail-note'?'note':a.type.startsWith('chat-')?'chat':false;
    await commit(next,{background,after:()=>{
      if(options.close){u.modal=null;stack=[];u.highlight=null;}
      if(a.type==='auction')u.bid=null;
      if(prior.phase.kind==='redeem-offer'&&next.phase.kind!=='redeem-offer')u.redeemPrice=null;
      if(prior.phase.kind!==next.phase.kind)u.sceneChoice=null;
      if(prior.phase.kind!==next.phase.kind)u.highlight=null;
      if(next.lastCard&&prior.lastCard?.seq!==next.lastCard.seq&&!reduced.matches){
        u.cardDraw={card:next.lastCard,started:null,duration:CARD_DRAW_MS};
      }
      if(a.type==='roll'&&!animateRoll(next.lastRoll,prior,false,next.lastDice))animateMove(next.lastMove);
      if(a.type==='duel-roll')animateRoll(next.phase.yours,null,true);
      if(a.type==='release-roll')animateRoll(next.phase.roll,null,true);
      if(next.phase.step==='roll'&&(prior.phase.step!=='roll'||prior.phase.actor!==next.phase.actor)){
        animateRoll(next.phase.steps,null,false,next.phase.dice);
      }
      if(['advance','bank-leave','shop','shop-leave','confinement-choice','confinement-end'].includes(a.type)&&
        next.lastMove?.steps>0&&JSON.stringify(next.lastMove)!==JSON.stringify(prior.lastMove))animateMove(next.lastMove);
      startCardDraw();
      if(['art-retry','art-regenerate','photo-regenerate'].includes(a.type)){
        const key=a.key??artKey(next,a.actor);
        delete u.art[key];u.artError='';planArt(0);
      }
      options.after?.();
    }});
  }catch(err){u.error=err.message;render();schedule();}
}
function planArt(delay=1000){
  clearTimeout(artTimer);artTimer=null;
  if(u.lobby||!state||!portraitAudit.length&&!Object.values(state.art).some(job=>job.status==='queued'&&job.actor!==PLAYER))return;
  artTimer=setTimeout(()=>{artTimer=null;void workArt();},delay);
}
async function workArt() {
  if(drawing||!sid||u.lobby)return;
  const id=sid,matchId=state.matchId,flight={id,matchId};
  const same=()=>drawing===flight&&sid===id&&state.matchId===matchId&&!u.lobby;
  const actor=['person','portrait'].includes(u.modal?.type)?u.modal.id:currentActor(state);
  const audit=portraitAudit.filter(key=>state.art[key]?.status==='ready');
  const attempts=new Map(Object.entries(state.art).filter(([key,job])=>job.status==='queued'||audit.includes(key))
    .map(([key,job])=>[key,job.attempt??0]));
  drawing=flight;
  try{
    const priority=u.modal?.type==='photo-view'?u.modal.id:state.phase.imageKey??artKey(state,actor);
    const response=await sdk.ext.request('/art',{method:'POST',body:{sessionId:id,matchId,priority,audit}});
    if(!same())return;
    portraitAudit=[];
    const results=Object.fromEntries(Object.entries(response)
      .map(([key,result])=>[key,{...result,attempt:result.attempt??attempts.get(key)}])
      .filter(([key,result])=>attempts.has(key)&&result.attempt===attempts.get(key)&&acceptsArtResult(state,key,result)));
    const completed=Object.fromEntries(Object.entries(results).filter(([,j])=>j.status==='ready'||j.status==='error'));
    const repaint=u.artError||JSON.stringify(u.art)!==JSON.stringify(results);
    u.art=results;u.artError='';
    if(Object.keys(completed).length)deferred={id,matchId,results:{...deferred?.results,...completed}};
    if(repaint)renderArt();
    schedule();
  }catch{
    if(same()&&!u.artError){u.artError='无法读取生图进度';renderArt();}
  }finally{
    if(same())planArt(u.artError?12000:1000);
    if(drawing===flight)drawing=null;
  }
}
async function lobby(reopenSetup=false) {
  if(pending)return;
  clearInterval(tipTimer);
  stopAuto();stopWalk();stopRoll();stopCardDraw();clearTimeout(artTimer);artTimer=null;drawing=null;
  const request=++lobbyRequest;
  clearTimeout(recordTimer);
  u.record=null;u.recordsOpen=false;u.lobby=true;u.setup=false;u.modal=null;stack=[];u.loading=true;u.error='';u.rosterError='';u.slotError='';u.stickerStatus='loading';u.reactionError=null;u.reactionBusy=null;render();
  const [rs,hs,ss,es,library,background,mediaOptions]=await Promise.allSettled([sdk.bridge.call('get_characters'),sdk.bridge.call('get_player_profile'),
    sdk.ext.request('/current'),sdk.ext.request('/stickers'),sdk.ext.request('/property-library'),
    sdk.ext.request('/board-background'),sdk.ext.request('/media-options')]);
  if(request!==lobbyRequest||!u.lobby)return;
  if(rs.status==='fulfilled'&&Array.isArray(rs.value))u.roster=rs.value.filter(p=>Number.isSafeInteger(p.id)).map(p=>({id:p.id,name:p.display_name||p.name,avatar:p.avatar_path||p.standing_url,persona:p.personaSummary||''}));
  else u.rosterError='未能读取角色目录，可重新读取。';
  if(hs.status==='fulfilled'){const h=hs.value;u.human={name:h.name||'我',avatar:h.avatar,appearance:h.appearance||h.gender,persona:h.persona};}
  u.stickers=es.status==='fulfilled'?es.value:null;
  u.stickerStatus=u.stickers?.characters?'ready':'error';
  if(background.status==='fulfilled'){
    u.backgrounds=background.value.options??[];
    u.backgroundDefault=background.value.recordId??null;
  }
  if(mediaOptions.status==='fulfilled')u.canRefine=mediaOptions.value.refinement;
  if(library.status==='fulfilled'){
    try {u.library=normalizePropertyLibrary(library.value);Object.assign(u.settings,structuredClone(u.library));}
    catch{u.settingsError='无法读取地产卡库。';}
  }else u.settingsError='无法读取地产卡库。';
  if(ss.status==='fulfilled'){u.slot=ss.value.slot;u.setup=reopenSetup;}
  else u.slotError='当前对局读取失败。';
  if(request===lobbyRequest){u.loading=false;render();}
}
function enter() {
  stopAuto();stopWalk();stopRoll();stopCardDraw();
  clearTimeout(artTimer);artTimer=null;
  u.lobby=false;u.modal=null;u.error='';u.art={};u.artError='';u.highlight=null;u.bid=null;
  u.tipIndex=0;u.tipAnnouncement='';
  startTipRotation();
  stack=[];sceneFlight=null;deferred=null;drawing=null;u.redeemPrice=null;
  u.sceneChoice=null;
  chatFlight=null;chatResult=null;reactionFlight=null;reactionResult=null;u.chatBusy=false;u.chatError='';u.chatDraft='';u.reactionError=null;u.reactionBusy=null;u.railView='receipts';
  mailFlight=null;mailResult=null;
  u.boardBackground=u.backgrounds?.find(item=>item.id===state.backgroundRecordId)?.url??null;
  void updateBoardBackground();
  portraitAudit=RIVAL_SEATS.map(id=>artKey(state,id)).filter(key=>state.art[key]?.status==='ready'&&state.art[key].url);
}
async function start() {
  if(u.starting||pending||u.slotError||u.librarySaving||u.settingsDraft||!root.querySelector('#setup-basics')?.reportValidity())return;
  u.starting=true;render();
  try{
    const settings=normalizeSettings(u.settings);
    const guests=await Promise.all(u.selected.map(async id=>{
      const guest=u.roster.find(g=>g.id===id);const p=await sdk.bridge.call('get_character_profile',{characterId:id});
      return {...guest,persona:p.short_prompt||guest.persona||p.base_prompt,appearance:p.imageAppearance||p.short_prompt||p.base_prompt};
    }));
    const s=newGame(crypto.getRandomValues(new Uint32Array(1))[0],guests,u.human,{settings});
    s.matchId=token();
    if(u.backgroundSelected)s.backgroundRecordId=u.backgroundSelected;
    const slot=u.slot&&!u.slot.ended?u.slot:null;
    await commit(s,{id:slot?.sessionId??'spring-'+s.matchId,rev:slot?.revision??0,after:enter,newMatch:true});
  }catch(e){u.error=e.message;}finally{u.starting=false;render();}
}
async function load(id) {
  if(pending||u.starting)return;u.starting=true;render();
  try{const saved=await sdk.save.load(id);
    if(saved.state.kind==='match-result'){showRecord({...saved.state,sessionId:saved.sessionId},true);return;}
    const s=loadGame(saved.state);
    if(!s)throw Error('无法识别该存档版本。');
    if(saved.state.schemaVersion!==3){
      for(const [seat,person] of Object.entries(s.guests)){
        if(seat===PLAYER){Object.assign(person,Object.fromEntries(Object.entries(u.human).filter(([,v])=>v)));continue;}
        if(person.id){try{const p=await sdk.bridge.call('get_character_profile',{characterId:person.id});person.persona=p.short_prompt||person.persona;person.appearance=p.imageAppearance||person.appearance;}catch{}}
      }
      for(const [seat,person] of Object.entries(s.guests))s.players[seat].threshold=thresholdFor(person.persona,STAFF[seat].threshold);
    }
    const needsWrite=s!==saved.state||!s.matchId;
    if(!s.matchId){
      s.matchId='legacy';
      for(const [key,job] of Object.entries(s.art)){if(job.actor===PLAYER)delete s.art[key];}
    }
    if(needsWrite)await commit(s,{id,rev:saved.revision,after:enter});
    else {state=s;sid=id;revision=saved.revision;enter();render();schedule();}
  }catch(e){u.error=e.message;}finally{u.starting=false;render();}
}
async function listRecords() {
  u.recordsOpen=true;u.recordsLoading=true;u.recordsError='';u.deleteRecord=null;render();
  try {
    const {records}=await sdk.ext.request('/records');
    if(u.recordsOpen)u.records=records;
  } catch(error){if(u.recordsOpen)u.recordsError=error.message;}
  finally{u.recordsLoading=false;if(u.recordsOpen&&!u.record)render();}
}
function showRecord(record,fromGame=false) {
  clearTimeout(recordTimer);
  u.record=record;u.recordFromGame=fromGame;u.recordError='';u.modal=null;stack=[];
  try{sessionStorage.setItem(recordStorageKey,JSON.stringify({id:record.sessionId,fromGame}));}catch{}
  recordTimer=setTimeout(refreshRecord,0);
}
function recordPath(id) {
  return '/records/'+encodeURIComponent(id);
}
async function refreshRecord() {
  const id=u.record?.sessionId;
  if(!id)return;
  const attempt=u.record.victory?.attempt??0;
  try{
    const result=await sdk.ext.request(recordPath(id));
    if(u.record?.sessionId!==id||attempt!==(u.record.victory?.attempt??0))return;
    u.record=result;u.recordError='';
  }catch(error){if(u.record?.sessionId===id)u.recordError=error.message;}
  if(u.record?.sessionId!==id)return;
  renderArt();
  if(['queued','generating'].includes(u.record.victory?.status)||
    u.record.album?.some(photo=>['queued','generating'].includes((photo.job??photo).status))){
    recordTimer=setTimeout(refreshRecord,u.recordError?7000:1000);
  }
}
async function openRecord(id,fromGame=false) {
  if(u.recordBusy)return;
  u.recordBusy=true;u.recordsError='';render();
  try {showRecord(await sdk.ext.request(recordPath(id)),fromGame);}
  catch(error){try{sessionStorage.removeItem(recordStorageKey);}catch{}u.recordsError=error.message;}
  finally{u.recordBusy=false;render();}
}
async function removeRecord(id) {
  if(u.recordBusy||u.deleteRecord!==id||!u.records?.some(record=>record.id===id))return;
  u.recordBusy=true;u.recordsError='';render();
  try{
    await sdk.save.delete(id);
    u.records=u.records.filter(record=>record.id!==id);
    u.backgrounds=u.backgrounds?.filter(record=>record.id!==id);
    if(u.backgroundDefault===id)u.backgroundDefault=null;
    if(u.backgroundSelected===id)u.backgroundSelected=null;
    u.deleteRecord=null;
  }catch(error){u.recordsError=error.message;}
  finally{u.recordBusy=false;render();}
}
async function regenerateVictory(mode) {
  const {sessionId:id,victory}=u.record;
  if(u.recordBusy||!victory)return;
  clearTimeout(recordTimer);
  u.recordBusy=true;u.recordError='';render();
  try{
    const result=await sdk.ext.request(recordPath(id)+'/victory',{method:'POST',body:{attempt:victory.attempt,mode}});
    if(u.record?.sessionId===id)u.record=result;
  }catch(error){if(u.record?.sessionId===id)u.recordError=error.message;}
  finally{
    u.recordBusy=false;
    if(u.record?.sessionId===id){render();recordTimer=setTimeout(refreshRecord,1000);}
  }
}
async function setBoardBackground(){
  const record=u.record;
  if(!record?.victory?.url||u.recordBusy)return;
  u.recordBusy=true;u.recordError='';render();
  try{
    const {recordId}=await sdk.ext.request('/board-background',{method:'POST',body:{recordId:record.sessionId}});
    u.backgroundDefault=recordId;
    const option={id:recordId,url:record.victory.url,round:record.round,completedAt:record.completedAt,winnerName:record.winnerName};
    u.backgrounds=[option,...(u.backgrounds??[]).filter(item=>item.id!==recordId)];
  }catch(error){if(u.record===record)u.recordError=error.message;}
  finally{u.recordBusy=false;render();}
}
async function updateBoardBackground(){
  const id=state?.backgroundRecordId, match=state?.matchId;
  if(!id||u.lobby)return;
  try{
    const {url}=await sdk.ext.request('/board-background/'+encodeURIComponent(id));
    if(u.lobby||state?.matchId!==match||u.boardBackground===url)return;
    u.boardBackground=url;
    const stage=root.querySelector('.stage');
    if(stage){
      const img=stage.querySelector('.board-background');
      if(!url){img?.remove();stage.classList.remove('stage-with-background');}
      else if(img)img.src=url;
      else {const image=document.createElement('img');image.className='board-background';image.alt='';image.src=url;
        image.setAttribute('aria-hidden','true');stage.prepend(image);stage.classList.add('stage-with-background');}
    }
  }catch{}
}
function sameMail({id,matchId,key,attempt}){
  const mail=state?.mail?.find(letter=>letter.id===key);
  return !u.lobby&&sid===id&&state.matchId===matchId&&mail&&!mail.note&&!mail.noteError&&(mail.noteAttempt??0)===attempt;
}
async function writeMailNote(){
  const mail=state.mail?.find(letter=>!letter.note&&!letter.noteError);
  if(!mail)return;
  const flight={id:sid,matchId:state.matchId,key:mail.id,attempt:mail.noteAttempt??0};
  mailFlight=flight;
  let note;
  try{
    const result=await sdk.ext.request('/mail-note',{method:'POST',body:{sessionId:sid,matchId:flight.matchId,key:flight.key,attempt:flight.attempt}});
    note=result.note;
  }catch{}
  if(sameMail(flight))mailResult={...flight,note};
  if(mailFlight===flight){mailFlight=null;schedule();}
}
const mediaPath=id=>'/media-tasks/'+id;
function discardMedia(task){
  if(task?.id)void sdk.ext.request(mediaPath(task.id)+'/discard',{method:'POST'}).catch(()=>{});
}
function trialCard(action,key){
  const characterId=u.selected.find(id=>u.roster.some(role=>role.id===id))??u.roster[0]?.id;
  if(!characterId)return;
  if(action==='setup-property-trial'){
    const card=key==='draft'?u.settingsDraft?.fields:propertyCardAt(u.settings,key);
    if(!card)return;
    if(!card.photoPrompt?.trim()){u.settingsError='请先填写走光照场景提示词。';render();return;}
    open('trial',null,{purpose:'property',name:card.name||'地产卡',...propertyPhotoReference({...card,type:'property'}),characterId,level:0});
    return;
  }
  const item=key==='draft'?u.settingsDraft?.fields:itemFor({settings:u.settings},key);
  if(!item||!['camera','aphrodisiac'].includes(item.effect))return;
  const properties=[...new Set([...Object.keys(PROPERTY_CARDS),...Object.keys(u.settings.propertyCards)])]
    .map(id=>({id,...propertyCardAt(u.settings,id)}));
  open('trial',null,{purpose:item.effect,name:item.name||'道具卡',characterId,level:0,properties,property:properties[0].id});
}
function trialParameters(modal){
  const {purpose,characterId,level}=modal;
  const reference=purpose==='camera'?propertyPhotoReference(modal.properties.find(card=>card.id===modal.property)):
    {scenePrompt:modal.scenePrompt,photoCoverage:modal.photoCoverage};
  return {purpose,characterId,level,...reference,width:u.settings.photoWidth,height:u.settings.photoHeight};
}
function openDeveloperTools(){
  const candidates=[...new Set([...u.selected,...(u.slot?.guests??[]),...u.roster.map(role=>role.id)])]
    .filter(id=>u.roster.some(role=>role.id===id));
  const locations=previewLocations(u.library);
  const property=Object.keys(locations).find(id=>locations[id].property);
  open('developer',null,{category:'portrait',characterId:candidates[0]??'',
    firstCharacter:candidates[0]??'',secondCharacter:candidates[1]??'',thirdCharacter:candidates[2]??'',
    look:'signature',level:0,property,propertyLevel:2,item:'camera',location:property,locations,
    photoTier:'glamour',scene:'ordinary',pose:DEFAULT_SCENE_POSE,confinementPose:'suspended',confinementRole:'captive',description:'',
    settings:normalizeImageSettings(),promptLoading:true,promptDraft:{templates:{},parameters:{}},
    parameterFields:[],propertyPromptDraft:{}});
  void loadDeveloperPrompts(u.modal);
}
async function loadDeveloperPrompts(modal){
  modal.promptLoading=true;
  modal.promptError='';
  render();
  try{
    const {config,defaults}=await sdk.ext.request('/studio-prompts');
    modal.promptSaved=config;
    modal.promptDefaults=defaults;
  }catch(error){modal.promptError=error.message;}
  finally{
    modal.promptLoading=false;
    if(u.modal===modal)void loadDeveloperParameters(modal);
  }
}
function developerSelection(modal){
  const {category,characterId,look,aftermath,property,propertyLevel,location,item,photoTier,scene,pose,
    confinementPose,confinementRole,description,climax}=modal;
  const selection={category,characterId};
  const level=Math.min(modal.level,5);
  if(category==='portrait')Object.assign(selection,{look,level:modal.level,aftermath});
  if(category==='property')Object.assign(selection,{location:property,propertyLevel,level:propertyLevel===3?5:level});
  if(category==='item')Object.assign(selection,{location,item,level});
  if(category==='mail')selection.photoTier=photoTier;
  if(category==='service'){
    Object.assign(selection,{scene,pose:scene==='ordinary'?pose:confinementPose,description,climax});
    if(scene==='confinement')Object.assign(selection,{level,subjectIsCaptive:confinementRole==='captive'});
  }
  return selection;
}
async function loadDeveloperParameters(modal,focus){
  const selection=developerSelection(modal);
  modal.parameterSelection=selection;
  modal.parameterFields=[];
  modal.coverageKey=null;
  modal.parameterError='';
  modal.parameterLoading=!!modal.promptSaved&&!!selection.characterId&&selection.category!=='victory';
  render(focus);
  if(!modal.parameterLoading)return;
  try{
    const {fields,coverageKey}=await sdk.ext.request('/studio-parameters',{method:'POST',body:selection});
    if(modal.parameterSelection===selection)Object.assign(modal,{parameterFields:fields,coverageKey});
  }catch(error){
    if(modal.parameterSelection===selection)modal.parameterError=error.message;
  }finally{
    if(modal.parameterSelection===selection){
      modal.parameterLoading=false;
      if(u.modal===modal)render();
    }
  }
}
function updateDeveloperPrompt(modal,name,value){
  const {promptDraft:draft,promptSaved:saved}=modal;
  if(name.startsWith('studioProperty')){
    const key=developerPropertyKey(modal);
    const card=modal.locations[key];
    const edit=modal.propertyPromptDraft[key]??{};
    if(name==='studioPropertyPrompt'){
      if(value===card.scenePrompt)delete edit.photoPrompt;
      else edit.photoPrompt=value;
    }else{
      const field=name.slice('studioPropertyCoverage-'.length);
      const ranges=edit.photoCoverage??{};
      if(value===(card.photoCoverage[field]??''))delete ranges[field];
      else ranges[field]=value;
      if(Object.keys(ranges).length)edit.photoCoverage=ranges;
      else delete edit.photoCoverage;
    }
    if(Object.keys(edit).length)modal.propertyPromptDraft[key]=edit;
    else delete modal.propertyPromptDraft[key];
  }else if(name.startsWith('studioParameter-')){
    const key=name.slice('studioParameter-'.length);
    const field=modal.parameterFields.find(row=>row.key===key);
    if(!field)return;
    if(value===(saved.parameters[key]??field.text))delete draft.parameters[key];
    else draft.parameters[key]=value===field.text?null:value;
  }else if(name==='studioRules'){
    if(value===saved.rules)delete draft.rules;
    else draft.rules=value;
  }else{
    const template=developerTemplateKey(modal);
    const key=name==='studioEffect'?studioEffectKey(template,modal):template;
    if(!key)return;
    if(value===saved.templates[key])delete draft.templates[key];
    else draft.templates[key]=value;
  }
  modal.promptNotice='';
}
async function saveDeveloperPrompts(modal){
  const form=root.querySelector('#developer-form');
  if(!modal.promptSaved||modal.promptSaving||!form?.elements.studioRules?.reportValidity()||
    !form.elements.studioTemplate.reportValidity()||form.elements.studioEffect?.reportValidity()===false||
    form.elements.studioPropertyPrompt?.reportValidity()===false)return;
  modal.promptSaving=true;
  modal.promptError='';
  modal.promptNotice='';
  const edits=structuredClone(modal.promptDraft);
  const propertyEdits=structuredClone(modal.propertyPromptDraft);
  render();
  try{
    if(edits.rules!==undefined||Object.keys(edits.templates).length||Object.keys(edits.parameters).length){
      const {config}=await sdk.ext.request('/studio-prompts',{method:'POST',body:edits});
      modal.promptSaved=config;
      modal.promptDraft={templates:{},parameters:{}};
    }
    if(Object.keys(propertyEdits).length){
      const library=await sdk.ext.request('/property-library/photo-prompts',{method:'POST',body:propertyEdits});
      u.library=normalizePropertyLibrary(library);
      Object.assign(u.settings,structuredClone(u.library));
      modal.locations=previewLocations(u.library);
      modal.propertyPromptDraft={};
    }
    modal.promptNotice='已保存到游戏';
  }catch(error){modal.promptError=error.message;}
  finally{
    modal.promptSaving=false;
    if(u.modal===modal)render();
  }
}
function generateDeveloperImage(reuse=false){
  const modal=u.modal;
  if(modal?.type!=='developer'||['queued','generating'].includes(modal.task?.status))return;
  if(reuse&&modal.task?.canRegenerate){
    void runMedia({purpose:'developer',regenerate:modal.task.id});
    return;
  }
  const form=root.querySelector('#developer-form');
  if(!modal.promptSaved||modal.parameterLoading||!form?.reportValidity())return;
  const {category}=modal;
  const parameters={purpose:'developer',...developerSelection(modal)};
  const templateKey=developerTemplateKey(modal);
  const effectKey=studioEffectKey(templateKey,modal);
  const {rules,templates,parameters:draftParameters}=modal.promptDraft;
  const currentTemplate=key=>templates[key]??modal.promptSaved.templates[key];
  parameters.promptDraft={rules:rules??modal.promptSaved.rules,
    templates:{[templateKey]:currentTemplate(templateKey),...(effectKey?{[effectKey]:currentTemplate(effectKey)}:{})},
    parameters:Object.fromEntries(modal.parameterFields.filter(({key})=>Object.hasOwn(draftParameters,key))
      .map(({key})=>[key,draftParameters[key]]))};
  const property=developerPropertyReference(modal);
  if(property)Object.assign(parameters,property);
  if(category==='victory'){
    parameters.characterIds=[modal.firstCharacter,modal.secondCharacter,modal.thirdCharacter];
    if(new Set(parameters.characterIds).size!==3){modal.error='请选择三位不同的邻舍角色。';render();return;}
  }else{
    const group=category==='portrait'?'portrait':'photo';
    if(category!=='service')Object.assign(parameters,{width:modal.settings[group+'Width'],height:modal.settings[group+'Height']});
  }
  void runMedia(parameters);
}
async function runMedia(parameters){
  const modal=u.modal;
  if(!modal||!parameters)return;
  const id=token();
  clearTimeout(mediaTimer);
  if(modal.type==='developer')modal.lastTask=modal.task;
  else discardMedia(modal.task);
  modal.parameters=parameters;modal.error='';modal.task={id,status:'queued'};
  render();
  try{
    const task=await sdk.ext.request('/media-tasks',{method:'POST',body:{id,...parameters}});
    if(modal.type==='developer'){discardMedia(modal.lastTask);modal.lastTask=null;}
    if(u.modal!==modal||modal.task?.id!==id){discardMedia(task);return;}
    modal.task=task;
    renderArt();
    if(['queued','generating'].includes(task.status))mediaTimer=setTimeout(()=>pollMedia(modal,id),850);
  }catch(error){
    if(u.modal===modal&&modal.task?.id===id){
      if(modal.type==='developer'&&modal.lastTask){modal.task=modal.lastTask;modal.lastTask=null;modal.error=error.message;}
      else modal.task={id,status:'error',error:error.message};
      if(modal.type==='developer')renderArt();
      else render();
    }else if(modal.type==='developer'){
      discardMedia(modal.lastTask);
    }
  }
}
async function pollMedia(modal,id){
  if(u.modal!==modal||modal.task?.id!==id)return;
  try{
    const task=await sdk.ext.request(mediaPath(id));
    if(u.modal!==modal||modal.task?.id!==id)return;
    const done=['ready','error'].includes(task.status);
    modal.task=task;
    if(done&&modal.type!=='developer')render();
    else renderArt();
    if(!done)mediaTimer=setTimeout(()=>pollMedia(modal,id),850);
  }catch(error){
    if(u.modal===modal&&modal.task?.id===id){
      if(modal.type==='developer'){
        modal.task={...modal.task,status:'error',error:error.message};renderArt();
      }else{modal.task={id,status:'error',error:error.message};render();}
    }
  }
}
function refinementSource(){
  const modal=u.modal;
  if(modal.type==='victory-photo'){
    const {sessionId,victory}=u.record;
    return {kind:'victory',sessionId,url:victory.url};
  }
  if(modal.type==='temporary-photo')return modal.source;
  const key=modal.type==='portrait'?displayedPortrait(state,modal.id)?.key:modal.id;
  const job=state?.art?.[key];
  if(job?.status==='ready'&&job.url)return {kind:'match',sessionId:sid,matchId:state.matchId,key,url:job.url};
}
async function adoptRefinement(){
  const modal=u.modal;
  if(modal?.type!=='refine'||modal.task?.status!=='ready'||u.adopting||pending)return;
  u.adopting=true;modal.error='';render();
  try{
    const result=await sdk.ext.request(mediaPath(modal.task.id)+'/adopt',{method:'POST'});
    if(result.record)u.record=result.record;
    if(result.saved){
      state=loadGame(result.saved.state);revision=result.saved.revision;
    }
    const parent=stack.at(-1);
    if(modal.source.kind==='temporary'&&parent?.source?.id===modal.source.id){
      const origin=stack.at(-2),old=origin?.task;
      if(old?.id===modal.source.id)origin.task={...old,id:modal.task.id,url:result.url};
      parent.url=result.url;parent.source={kind:'temporary',id:modal.task.id};
      modal.task=null;discardMedia(old);
    }
    u.adopting=false;close();
  }catch(error){u.adopting=false;modal.error=error.message;render();schedule();}
}
function stickersFor(seat) {
  return (u.stickers?.characters?.[state.guests[seat].id]?.stickers??[]).filter(validTableSticker);
}
function reactionIsCurrent(flight) {
  const next=state?.tableReactions?.[0];
  return !u.lobby&&sid===flight.sid&&state?.matchId===flight.matchId&&next?.id===flight.id&&next.actor===flight.actor;
}
async function ambientChat() {
  const next=state.tableReactions?.[0];
  if(!next||reactionFlight||u.reactionError?.id===next.id)return;
  const {actor,events,id}=next, p=state.players[actor], person=state.guests[actor];
  const flight={sid,matchId:state.matchId,id,actor};
  reactionFlight=flight;
  u.reactionBusy=id;renderChat();
  const master=next.master===undefined?p.master:next.master;
  const context={seat:actor,name:person.name,persona:person.persona,night:next.night??state.round,
    cash:next.cash??p.cash,clothing:next.clothing??wardrobeFor(actor).levels[level(state,actor)],
    recent:state.tableChat.slice(-18).map(message=>({actor:message.actor,text:message.text??''})),
    master:master?actorName(state,master):null,events:events.map(event=>({...event,other:event.other===HOUSE&&
      /银行|抵押/.test(event.reason??'')?'银行':event.other?actorName(state,event.other):null}))};
  const has=type=>events.some(e=>e.type===type);
  const mood=has('contract')||has('short')?['委屈','无语']:has('clothes')||has('service')?['害羞','惊讶']:
    has('paid')?['心疼','无语']:['开心','得意'];
  const sticker=stickersFor(actor).find(item=>mood.includes(item.key));
  const text=await generateTableReaction((messages,options)=>sdk.llm.chat(messages,options),context);
  if(reactionIsCurrent(flight)){
    if(text){u.reactionError=null;reactionResult={flight,action:{type:'chat-ambient',actor,reactionId:id,text,sticker}};}
    else u.reactionError={id,actor};
  }
  if(reactionFlight===flight){
    reactionFlight=null;u.reactionBusy=null;
    if(root.querySelector('#chat-scroll'))renderChat();
    else if(u.reactionError)render();
    schedule();
  }
}
async function replyAtTable() {
  const request=state.chatReply;
  if(!request||chatFlight)return;
  const flight={sid,matchId:state.matchId,id:request.id};
  const same=()=>chatFlight===flight&&!u.lobby&&sid===flight.sid&&state.matchId===flight.matchId&&state.chatReply?.id===flight.id;
  const stickers=Object.fromEntries(RIVAL_SEATS.map(seat=>[seat,stickersFor(seat)]));
  const players=RIVAL_SEATS.map(seat=>({seat,name:actorName(state,seat),persona:state.guests[seat].persona,
    cash:state.players[seat].cash,clothing:wardrobeFor(seat).levels[level(state,seat)],
    master:state.players[seat].master?actorName(state,state.players[seat].master):null,stickers:stickers[seat].map(item=>item.key)}));
  const transcript=state.tableChat.slice(-12).map(m=>({speaker:actorName(state,m.actor),text:m.text,sticker:m.sticker?.key}));
  const recent=state.tableChat.slice(-18).map(message=>({actor:message.actor,text:message.text??''}));
  const latest=state.tableChat.find(m=>m.id===request.id);
  chatFlight=flight;chatResult=null;u.chatBusy=true;u.chatError='';renderChat();
  let timeout;
  try {
    for(let attempt=0;attempt<3;attempt++){
      try{
        const result=await Promise.race([sdk.llm.chat([
          {role:'system',content:'你代写桌游群聊中的三位邻舍。回复玩家最新发言，选一至两位符合语境的角色，用各自口吻说一两句自然的中文。结合每位角色的 persona。recent 是近期聊天，禁止重复或改写其中同一角色说过的话。可发一张所选角色名册中的表情，也可以只发表情。不要代玩家发言，不改动游戏状态，不虚构本轮结算。仅输出 JSON {"messages":[{"actor":"lan","text":"简短的新回复","sticker":"开心"}]}。actor 用角色 seat，sticker 是表情的键，没有就省略。'},
          {role:'user',content:JSON.stringify({night:state.round,players,transcript,recent,latest:latest?.text,receipts:state.receipt.slice(-5),attempt})},
        ],{responseFormat:'json',temperature:.9}),new Promise((_,reject)=>{timeout=setTimeout(()=>reject(Error('超时')),22000);})]);
        if(!same())return;
        const parsed=JSON.parse(String(result).trim().replace(/^```(?:json)?\s*([\s\S]*?)\s*```$/i,'$1'));
        const messages=Array.isArray(parsed?.messages)?parsed.messages.slice(0,2).flatMap(message=>{
          if(!RIVAL_SEATS.includes(message?.actor))return [];
          const text=typeof message.text==='string'?message.text.trim().slice(0,CHAT_LIMIT):'';
          const sticker=stickers[message.actor].find(item=>item.key===message.sticker);
          return text||sticker?[{actor:message.actor,text,sticker}]:[];
        }):[];
        if(messages.length&&messages.every(message=>!message.text||!repeatsCharacterReply(message.text,message.actor,recent))){
          chatResult={...flight,messages};
          break;
        }
      }catch{}
      finally{clearTimeout(timeout);}
    }
    if(!chatResult||chatResult.id!==flight.id)throw Error('未生成新回复');
  }catch{
    if(same()){u.chatBusy=false;u.chatError='暂时没收到回复，可以重试。';renderChat();}
  }finally{
    if(chatFlight===flight){chatFlight=null;schedule();}
  }
}
function sendTableMessage() {
  const field=root.querySelector('#table-chat-text');
  if(!field||!field.reportValidity()||state.chatReply||u.chatBusy||u.failed)return;
  const draft=field.value;
  if(!draft.trim())return;
  if(pending){u.chatError='正在保存，稍后再发送。';renderChat();return;}
  void act({type:'chat-send',text:draft},{after:()=>{
    if(u.chatDraft===draft){
      u.chatDraft='';
      const input=root.querySelector('#table-chat-text');
      if(input)input.value='';
    }
    u.chatError='';
  }});
}
function configureScene() {
  const form=root.querySelector('#scene-form');
  if(u.modal?.type==='bonus'){
    if(!form?.reportValidity())return;
    const {pose,climax}=form.elements;
    const customPose=pose.value==='custom'?u.sceneChoice?.draft:undefined;
    if(pose.value==='custom'&&!customPose)return;
    void runMedia({purpose:'bonus',recordId:u.record.sessionId,seat:u.modal.seat,pose:pose.value,climax:climax.checked,customPose});
    return;
  }
  if(state?.phase.kind!=='private-scene-setup'||!form?.reportValidity())return;
  const {pose,climax}=form.elements;
  const customPose=pose.value==='custom'?u.sceneChoice?.draft:undefined;
  if(pose.value==='custom'&&(!customPose||u.sceneChoice.busy))return;
  void act({type:'scene-configure',pose:pose.value,climax:climax.checked,customPose});
}
async function draftScenePose() {
  const field=root.querySelector('#scene-form [name="scene-description"]');
  const choice=u.sceneChoice;
  const bonus=u.modal?.type==='bonus'?u.modal:null;
  if((!bonus&&state?.phase.kind!=='private-scene-setup')||!choice||choice.busy||!field?.reportValidity())return;
  const description=field.value.trim();
  if(!description){choice.error='请填写动作描述。';render();return;}
  const id=sid, matchId=state?.matchId;
  const same=()=>u.sceneChoice===choice&&(bonus?u.modal===bonus:!u.lobby&&sid===id&&state?.matchId===matchId&&state.phase.kind==='private-scene-setup');
  choice.busy=true;choice.error='';render();
  try{
    const endpoint=bonus?recordPath(u.record.sessionId)+'/scene-pose':'/scene-pose';
    const response=await sdk.ext.request(endpoint,{method:'POST',body:{sessionId:id,matchId,description}});
    if(!same()||choice.description.trim()!==description)return;
    const draft=normalizeCustomScenePose(response?.pose);
    if(!draft)throw Error('没有收到有效的动作，请重试。');
    choice.draft=draft;
  }catch(error){
    if(same()&&choice.description.trim()===description)choice.error=error.message;
  }finally{
    choice.busy=false;
    if(same())render();
  }
}
async function sceneDialogue(){
  const p=state.phase, id=sid, matchId=state.matchId, key=id+'/'+matchId+'/'+state.round+'/'+p.buyer+'/'+p.seller+'/'+(p.eventId??'');
  if(sceneFlight===key)return;
  sceneFlight=key;
  const people=[p.buyer,p.seller].map(seat=>({name:actorName(state,seat),persona:state.guests[seat].persona}));
  const pose=p.customPose;
  const action=pose?.rule?{name:pose.label,rule:pose.rule,
    playerAction:(p.climax?pose.actionClimax??pose.action:pose.action)?.replaceAll('{name}',people[1].name)}:p.pose;
  let timerId;
  try {
    const response=await Promise.race([sdk.llm.chat([
      {role:'system',content:'写成年角色在私人包厢里履行约定的三句中文场景和对话。保留说话习惯和已选动作。如果 freeContract 为真，本次免费，不要描述收付款。只输出 JSON，例如 {"lines":["简短的入场动作","角色自己的话","离席回应"]}。每句不超过70字。'},
      {role:'user',content:JSON.stringify({people,service:p.service==='intimate'?'亲密侍奉':'私密陪侍',price:p.price,freeContract:!!p.contract,action})}
    ],{responseFormat:'json',temperature:.75}),new Promise(r=>{timerId=setTimeout(()=>r(null),7500);})]);
    const lines=response?JSON.parse(response)?.lines:null;
    if(!Array.isArray(lines)||lines.length!==3||lines.some(l=>typeof l!=='string'||!l.trim()||l.length>70))return;
    if(id===sid && matchId===state.matchId && state.phase.kind==='private-scene' && state.phase.buyer===p.buyer && state.phase.seller===p.seller &&
      state.phase.eventId===p.eventId && !pending && !u.lobby)
      await act({type:'scene-lines',lines});
  }catch{}finally{clearTimeout(timerId);}
}
function revise() {
  const p=state.phase;
  const other=p.seller;
  const intimate=p.service==='intimate';
  const d={other,mode:intimate?'intimate':'strip',price:p.bid};
  const unwind=p.kind==='service-counter'?{type:'service-reply',accept:false}:
    p.kind==='counter'?{type:'reply',accept:false}:{type:'trade-done'};
  void act(unwind,{after:()=>{u.draft=d;open('trade',other);}});
}

function trade(other) {
  u.draft={other,mode:'strip',price:Math.min(100,state.players.player.cash)};
  open('trade',other);
}
function sendOffer() {
  const d=u.draft;if(!offerSummary(state,d).valid)return;
  const a=d.mode==='intimate'?{type:'service',other:d.other,direction:'buy',service:'intimate',bid:+d.price}:
    {type:'buy-clothing',seller:d.other};
  void act(a,{close:true});
}
function sendRedemptionCounter() {
  const field=root.querySelector('#redeem-price');
  if(!field||field.disabled||!field.reportValidity())return;
  void act({type:'redeem-counter',price:field.valueAsNumber});
}
function resetSetupSettings() {
  u.backgroundSelected=u.backgroundDefault??null;
  u.settings=defaultSettings();
  if(u.library)Object.assign(u.settings,structuredClone(u.library));
  u.resolutionModes={};
  u.customResolutions={};
  u.settingsPanel=null;
  u.settingsDraft=null;
  u.settingsError='';
}
function newPurchase() {
  const context={settings:u.settings};
  const item=Object.keys(itemsFor(context)).find(id=>itemEnabled(context,id))??'inspect';
  return {item,price:itemFor(context,item).price};
}
function editSetupEntry(key) {
  const panel=u.settingsPanel;
  let fields;
  if(panel==='items'){
    const item=key==null?null:itemFor({settings:u.settings},key);
    if(key!=null&&!item)return;
    fields=item?{name:item.name,price:item.price,effect:item.effect}:{name:'',price:25,effect:'clip'};
  }else if(panel==='properties'){
    const property=propertyCardAt(u.settings,key);
    if(key!=null&&!property)return;
    const {name,price,rent,description,photoPrompt,photoCoverage}=property??{name:'',price:180,rent:42,description:'',photoPrompt:''};
    fields={name,price,rent,description,photoPrompt,photoCoverage:{...photoCoverage}};
  }else if(panel==='tiles'){
    const position=key==null?BOARD.findIndex((tile,i)=>tile.type==='property'&&!u.settings.specialTiles[i]):Number(key);
    const tile=u.settings.specialTiles[position]??BOARD[position];
    if(!tile)return;
    fields=key==null?{position,type:'chance',name:'',description:'',fate:'injury',amount:45}:
      {position,type:tile.type,name:tile.name,description:tile.description,fate:tile.fate??'injury',amount:tile.amount??45};
  }else if(panel==='chance'||panel==='fate'){
    const card=u.settings[panel+'Cards'][key];
    const choices=panel==='chance'?(card?.choices.map(value=>{
      if(typeof value!=='string')return {...value};
      const option=EVENT_CHOICES[value];
      return option?.item&&option.price!=null?{item:option.item,price:option.price}:value;
    })??[newPurchase()]):[];
    fields={title:card?.title??'',scene:card?.scene??'',choices,
      effect:card?.station?'station':card?.item?'item':card?.clothes?'clothes':'amount',amount:card?.amount??25,
      station:card?.station??'hospital',item:card?.item??'robe'};
  }else return;
  u.settingsDraft={panel,key,fields};
  u.settingsError='';
  render({itemsTop:root.querySelector('#setup-items-grid')?.scrollTop});
  root.querySelector('#setup-editor [name="name"], #setup-editor [name="title"]')?.focus();
}
async function savePropertyLibrary(values) {
  if(u.librarySaving)return false;
  const focus=capture();
  u.librarySaving=true;u.settingsError='';
  render(focus);
  try{
    const library=normalizePropertyLibrary(values);
    const saved=await sdk.ext.request('/property-library',{method:'POST',body:library});
    u.library=normalizePropertyLibrary(saved);
    Object.assign(u.settings,structuredClone(u.library));
    return true;
  }catch{
    u.settingsError='地产卡库保存失败，修改仍在本页，请重试。';
    return false;
  }finally{u.librarySaving=false;render(focus);}
}

async function generatePropertyDraft() {
  const draft=u.settingsDraft;
  if(draft?.panel!=='properties'||draft.busy||u.librarySaving)return;
  const theme=draft.theme?.trim();
  if(!theme){u.settingsError='先输入一句地产主题。';render({name:'propertyTheme'});return;}
  draft.busy=true;u.settingsError='';render();
  try{
    const card=await sdk.ext.request('/property-draft',{method:'POST',body:{theme}});
    if(u.settingsDraft!==draft)return;
    draft.fields=normalizePropertyCard({...card,photoCoverage:{...draft.fields.photoCoverage,...card.photoCoverage}});
  }catch{
    if(u.settingsDraft===draft)u.settingsError='未能生成有效的地产卡，可重试或手填。';
  }finally{
    if(u.settingsDraft===draft){draft.busy=false;render({name:'propertyTheme'});}
  }
}

async function saveSetupEntry() {
  const {panel,key,fields}=u.settingsDraft;
  const next=structuredClone(u.settings);
  try{
    let editedItem;
    if(panel==='items'){
      const {name,price,effect}=fields;
      editedItem=key;
      if(editedItem==null){
        let counter=1;
        while(Object.hasOwn(next.items,'item-'+counter))counter++;
        editedItem='item-'+counter;
      }
      next.items[editedItem]={name,price,effect};
      u.settings.items=normalizeSettings(next).items;
    }else if(panel==='properties'){
      let counter=1;
      while(Object.hasOwn(next.propertyCards,'property-'+counter))counter++;
      editedItem=key??'property-'+counter;
      next.propertyCards[editedItem]=fields;
      if(!await savePropertyLibrary(next))return;
    }else if(panel==='tiles'){
      const {position,name,description,type,amount,fate}=fields;
      next.specialTiles[position]={name,description,type,amount,fate};
      const {specialTiles}=normalizeSettings({specialTiles:next.specialTiles});
      u.settings.specialTiles=specialTiles;
    }else{
      const deckName=panel+'Cards', deck=next[deckName];
      const {title,scene,choices,effect}=fields;
      let id=key;
      if(id==null){
        let counter=1;
        while(Object.hasOwn(deck,'custom-'+counter))counter++;
        id='custom-'+counter;
      }
      deck[id]=panel==='chance'?{title,scene,choices}:{title,scene,[effect]:effect==='clothes'?true:fields[effect]};
      u.settings[deckName]=normalizeSettings(next)[deckName];
    }
    u.settingsDraft=null;
    u.settingsError='';
    render({itemsTop:root.querySelector('#setup-items-grid')?.scrollTop});
    (editedItem?named('setup-edit',editedItem):named('setup-panel',panel))?.focus();
  }catch(error){
    u.settingsError=error.message;
    render();
  }
}

const map={
  upgrade:{type:'property-upgrade',buy:true},'skip-upgrade':{type:'property-upgrade',buy:false},
  buy:{type:'purchase',buy:true},'skip-buy':{type:'purchase',buy:false},robe:{type:'rent',item:'robe'},
  'accept-counter':{type:'reply',accept:true},'decline-counter':{type:'reply',accept:false},
  'redeem-yes':{type:'redeem-offer',accept:true},'redeem-no':{type:'redeem-offer',accept:false},
  'service-yes':{type:'service-reply',accept:true},'service-no':{type:'service-reply',accept:false},
  'pawn-yes':{type:'pawn-invite',accept:true},'pawn-no':{type:'pawn-invite',accept:false},
  'event-skip':{type:'event-choice'},abstain:{type:'auction',bid:0}
};
root.addEventListener('click',e=>{
  const b=e.target.closest('[data-act]');if(!b||b.disabled)return;
  const a=b.dataset.act,v=b.dataset.v;
  if(a==='rules'){
    u.rulesChapter=RULE_CHAPTER_IDS.includes(u.rulesChapter)?u.rulesChapter:'start';
    open('rules',null,{chapter:u.rulesChapter});return;
  }
  if(a==='rules-chapter'&&u.modal?.type==='rules'){
    if(!RULE_CHAPTER_IDS.includes(v))return;
    u.modal.chapter=v;u.rulesChapter=v;
    try{sessionStorage.setItem('spring-rules-chapter',v);}catch{}
    render({act:a,v,top:0});return;
  }
  if(a==='close'&&u.modal?.type==='rules'){requestClose();return;}
  if(a==='retry'){void save();return;}
  if(a==='next-tip'){
    advanceTip(true);startTipRotation();return;
  }
  if(a==='chat-rail'||a==='receipts-rail'){
    u.railView=a==='chat-rail'?'chat':'receipts';render();return;
  }
  if(a==='chat-retry'&&state?.chatReply&&!u.chatBusy){
    u.chatError='';renderChat();schedule();return;
  }
  if(a==='reaction-retry'&&state?.tableReactions?.[0]?.id===u.reactionError?.id&&!u.reactionBusy){
    u.reactionError=null;
    if(root.querySelector('#chat-scroll'))renderChat();
    else render();
    schedule();return;
  }
  if(a==='chat-send'){sendTableMessage();return;}
  if(a==='image-settings'&&state&&!u.lobby){
    open(a,null,{settings:normalizeImageSettings(state.settings)});
    return;
  }
  if(u.saving||u.failed||u.starting||u.librarySaving||u.roll?.previous||u.roll?.duel||u.cardDraw)return;
  if(u.walk&&(state.phase.kind==='bank'||state.phase.resume?.kind==='bank')&&
    ['loan','bank-leave','bank-redeem','fund-close','pawn-list','fund-sell-property','fund-transfer-ticket'].includes(a))return;
  if(a==='close'){requestClose();return;}
  if(a==='records'){void listRecords();return;}
  if(a==='records-close'||a==='record-back'){
    clearTimeout(recordTimer);
    const fromGame=u.recordFromGame;
    u.record=null;u.recordFromGame=false;
    try{sessionStorage.removeItem(recordStorageKey);}catch{}
    if(a==='record-back'&&fromGame){void lobby();return;}
    if(a==='records-close')u.recordsOpen=false;
    render();return;
  }
  if(a==='record-open'){void openRecord(v);return;}
  if(a==='record-delete'){u.deleteRecord=v;render({act:'record-delete-yes',v});return;}
  if(a==='record-delete-no'){const id=u.deleteRecord;u.deleteRecord=null;render({act:'record-delete',v:id});return;}
  if(a==='record-delete-yes'){void removeRecord(v);return;}
  if(a==='victory-regenerate'||a==='victory-redraw'){void regenerateVictory(a==='victory-redraw'?'redraw':'seed');return;}
  if(a==='board-use-victory'){void setBoardBackground();return;}
  if(a==='record-reload'){clearTimeout(recordTimer);void refreshRecord();return;}
  if(a==='record-album'&&u.record){open('property-photos');return;}
  if(a==='record-photo'&&u.record){
    const photo=u.record.album?.find(entry=>entry.id===v), url=(photo?.job??photo)?.url;
    if(url)open('temporary-photo',null,{url,label:photo.title});
    return;
  }
  if(a==='victory-zoom'){open('victory-photo');return;}
  if(a==='bonus-service'&&u.record?.winner===PLAYER){
    u.sceneChoice={description:''};
    open('bonus',null,{seat:u.record.cast?.[0]?.seat??RIVAL_SEATS[0]});return;
  }
  if(a==='bonus-next'&&u.modal?.type==='bonus'){
    clearTimeout(mediaTimer);discardMedia(u.modal.task);
    u.modal.task=null;u.modal.parameters=null;u.modal.error='';render();return;
  }
  if(a==='setup-property-trial'||a==='setup-item-trial'){trialCard(a,v);return;}
  if(a==='developer-tools'){openDeveloperTools();return;}
  if(a==='developer-category'&&u.modal?.type==='developer'&&Object.hasOwn(PREVIEW_CATEGORIES,v)){
    u.modal.category=v;u.modal.error='';void loadDeveloperParameters(u.modal,{...capture(),act:a,v,active:null});return;
  }
  if(u.modal?.type==='developer'){
    const modal=u.modal;
    if(a==='developer-prompts-load'){void loadDeveloperPrompts(modal);return;}
    if(a==='developer-parameters-load'){void loadDeveloperParameters(modal);return;}
    if(a==='developer-prompts-save'){void saveDeveloperPrompts(modal);return;}
    if(a==='developer-prompts-reset'&&modal.promptDefaults&&!modal.promptSaving){
      const template=developerTemplateKey(modal), effect=studioEffectKey(template,modal);
      updateDeveloperPrompt(modal,'studioRules',modal.promptDefaults.rules);
      updateDeveloperPrompt(modal,'studioTemplate',modal.promptDefaults.templates[template]);
      if(effect)updateDeveloperPrompt(modal,'studioEffect',modal.promptDefaults.templates[effect]);
      for(const field of modal.parameterFields)updateDeveloperPrompt(modal,'studioParameter-'+field.key,field.text);
      const property=modal.locations[developerPropertyKey(modal)];
      if(property){
        updateDeveloperPrompt(modal,'studioPropertyPrompt',property.scenePrompt);
        updateDeveloperPrompt(modal,'studioPropertyCoverage-default',property.photoCoverage.default??'');
        if(modal.coverageKey)updateDeveloperPrompt(modal,'studioPropertyCoverage-'+modal.coverageKey,'');
      }
      modal.promptError='';render();return;
    }
  }
  if(a==='developer-generate'||a==='developer-regenerate'){generateDeveloperImage(a==='developer-regenerate');return;}
  if(a==='setup-background'&&u.setup){
    u.backgroundSelected=v&&u.backgrounds?.some(item=>item.id===v)?v:null;
    render({act:a,v});
    return;
  }
  if(a==='media-generate'){
    void runMedia(u.modal.type==='trial'?trialParameters(u.modal):u.modal.parameters);return;
  }
  if(a==='temporary-zoom'&&u.modal?.task?.url){
    const {type,task}=u.modal;
    open('temporary-photo',null,{url:task.url,label:type==='bonus'?'场景图':type==='refine'?'细化图':'试用图',
      source:['refine','developer'].includes(type)?null:{kind:'temporary',id:task.id}});return;
  }
  if(a==='refine-start'){
    const source=refinementSource();
    if(source){open('refine',null,{source});void runMedia({purpose:'refine',source});}
    return;
  }
  if(a==='refine-adopt'){void adoptRefinement();return;}
  if(a==='chat'){open('chat');return;}
  if(a==='mail'){
    const waiting=state.mail?.find(photo=>!photo.unlocked&&!photo.rejected);
    open('mail',waiting?.actor??RIVAL_SEATS[0]);return;
  }
  if(a==='mail-thread'&&u.modal?.type==='mail'&&RIVAL_SEATS.includes(v)){
    u.modal.id=v;u.error='';render({act:a,v,top:0});return;
  }
  if(a==='setup'){u.selected=u.slot?.guests?.filter(id=>u.roster.some(p=>p.id===id))||[];resetSetupSettings();u.setup=true;render();return;}
  if(a==='setup-cancel'){resetSetupSettings();u.setup=false;render();return;}
  if(a==='setup-defaults'){resetSetupSettings();render();return;}
  if(a==='setup-panel'){
    u.settingsPanel=u.settingsPanel===v?null:v;
    u.settingsDraft=null;u.settingsError='';render();return;
  }
  if(a==='setup-add'||a==='setup-edit'){editSetupEntry(a==='setup-add'?null:v);return;}
  if(a==='setup-generate'){void generatePropertyDraft();return;}
  if(a==='setup-save'){
    if(u.settingsDraft&&root.querySelector('#setup-editor')?.reportValidity())saveSetupEntry();
    return;
  }
  if((a==='setup-choice-add'||a==='setup-choice-remove')&&u.settingsDraft?.panel==='chance'){
    const choices=u.settingsDraft.fields.choices;
    if(a==='setup-choice-add'&&choices.length<MATCH_LIMITS.choiceMax){
      choices.push(newPurchase());u.settingsError='';render({name:'choice-price-'+(choices.length-1)});
    }else if(a==='setup-choice-remove'){
      choices.splice(Number(v),1);u.settingsError='';render({act:'setup-choice-add'});
    }
    return;
  }
  if(a==='setup-edit-cancel'){
    const {panel,key}=u.settingsDraft;
    u.settingsDraft=null;u.settingsError='';render();
    named(key==null?'setup-add':'setup-edit',key??'')?.focus();return;
  }
  if(a==='start'){void start();return;}
  if(a==='image-settings-save'&&u.modal?.type==='image-settings'){
    if(root.querySelector('#game-image-settings')?.reportValidity())
      void act({type:'image-settings',settings:u.modal.settings},{close:true});
    return;
  }
  if(a==='scene-configure'){configureScene();return;}
  if(a==='scene-draft'){void draftScenePose();return;}
  if(a==='load'){void load(v);return;}
  if(a==='lobby'||a==='load-roster'){void lobby(a==='load-roster'&&u.setup);return;}
  if(a==='invite'){const id=+v;u.selected=u.selected.includes(id)?u.selected.filter(x=>x!==id):[...u.selected,id].slice(0,3);render();return;}
  if(a==='step'){
    const next=nextTurnAction(state);
    if(next&&!u.walk&&!u.roll)void act(next);
    return;
  }
  if(a==='trade'){trade(v||'lan');return;}
  if(a==='revise'){revise();return;}
  if(a==='send-offer'){sendOffer();return;}
  if(a==='redeem-counter'){sendRedemptionCounter();return;}
  if((a==='album-actor'||a==='album-category')&&u.modal?.type==='property-photos'){
    const album=albumSelection(u.record??state,u.modal);
    if(album.tile!==null)return;
    if(a==='album-actor'&&album.actors.includes(v)&&v!==album.actor){
      u.modal.actor=v;
    }else if(a==='album-category'&&v!==album.category){
      u.modal.actor=album.actor;
      u.modal.category=v;
    }else return;
    u.error='';render({act:a,v,top:0});return;
  }
  if(a==='photo-view'){open(a,v);return;}
  if(a==='portrait-size'&&['portrait','photo-view','victory-photo','temporary-photo'].includes(u.modal?.type)){
    u.modal.original=!u.modal.original;render({...capture(),top:0,left:0});return;
  }
  if(a==='art-poll'){u.artError='';render();planArt(0);return;}
  if(a==='property-photos'){open(a,v);return;}
  if(a==='bag-tab'&&u.modal?.type==='bag'){
    u.modal.tab=v;
    render({act:a,v,top:0});
    return;
  }
  if(u.walk&&['bag','use-item','shop','shop-leave','confinement-choice','trigger-street-trap','trigger-rope-trap','inspect'].includes(a))return;
  if(['person','tile','accounts','history','pawn-list','portrait','tips','bag'].includes(a)){open(a,a==='tile'?+v:v||PLAYER);return;}
  let cmd=map[a]||{type:a};
  if(a==='bid'){
    const field=root.querySelector('#auction-bid');
    if(!field?.reportValidity())return;
    cmd={type:'auction',bid:field.valueAsNumber};
  }
  if(['repay','redeem','bank-redeem','fund-transfer-ticket'].includes(a))cmd={type:a,id:+v};
  if(a==='loan'||a==='fund-sell-property')cmd={type:a,tile:+v};
  if(a==='shop')cmd={type:a,item:v};
  if(a==='duel-start')cmd={type:a,opponent:v};
  if(a==='contract-service')cmd={type:a,seller:v};
  if(a==='contract-redeem')cmd={type:a};
  if(a==='use-item'){
    const [item,target]=v.split(':');
    cmd={type:a,item,target:target||null};
  }
  if(a.startsWith('arm-')&&Object.hasOwn(TRAPS,a.slice(4)))cmd={type:'arm',tile:+v,trap:a.slice(4)};
  if(a==='remove-trap')cmd={type:a,tile:+v};
  if(a==='confinement-choice')cmd={type:a,choice:v,climax:root.querySelector('#confinement-climax')?.checked===true};
  if(a==='pawn-clothes')cmd={type:a,buyer:v};
  if(a==='art-retry'||a==='photo-regenerate')cmd={type:a,key:v};
  if(a==='art-regenerate')cmd={type:a,actor:v};
  if(['event-choice','unlock-photo','reject-photo','unlock-property-photo','reject-property-photo','view-mail-photo','mail-note-retry'].includes(a))cmd={type:a,id:v};
  void act(cmd,{close:a==='use-item'||a==='pawn-clothes'||a==='contract-service'||a==='loan'&&state.phase.kind==='funding'});
});
root.addEventListener('change',e=>{
  if(e.target.name==='rules-chapter'&&u.modal?.type==='rules'){
    if(!RULE_CHAPTER_IDS.includes(e.target.value))return;
    u.modal.chapter=e.target.value;u.rulesChapter=e.target.value;
    try{sessionStorage.setItem('spring-rules-chapter',e.target.value);}catch{}
    render({name:'rules-chapter',top:0});
    return;
  }
  if(e.target.name==='bonus-seat'&&u.modal?.type==='bonus'){u.modal.seat=e.target.value;return;}
  if(e.target.form?.id==='trial-form'){
    const {name,value}=e.target;
    u.modal[name]=name==='property'?value:Number(value);
    return;
  }
  if(e.target.form?.id==='developer-form'&&!e.target.matches('[data-resolution],input[type="number"],textarea')){
    const {name,value,type,checked}=e.target, modal=u.modal;
    modal[name]=type==='checkbox'?checked:['characterId','firstCharacter','secondCharacter','thirdCharacter','level','propertyLevel'].includes(name)&&value?Number(value):value;
    modal.error='';
    if(!['firstCharacter','secondCharacter','thirdCharacter'].includes(name))void loadDeveloperParameters(modal);
    return;
  }
  if(e.target.name==='contract-look'&&u.modal?.type==='person'){
    void act({type:'contract-look',actor:e.target.dataset.actor,level:Number(e.target.value)});
    return;
  }
  if(u.lobby&&u.setup&&e.target.name==='setup-property'){
    const id=e.target.value, disabled=new Set(u.settings.disabledProperties);
    if(e.target.checked)disabled.delete(id);
    else disabled.add(id);
    void savePropertyLibrary({...u.settings,disabledProperties:[...disabled]});
    return;
  }
  if(e.target.closest('#scene-form')){
    const form=e.target.form;
    u.sceneChoice??={description:''};
    Object.assign(u.sceneChoice,{pose:form.elements.pose.value,climax:form.elements.climax.checked});
    if(e.target.name==='pose')render();
    return;
  }
  if(e.target.matches('[data-resolution]')&&['setup-basics','game-image-settings','developer-form'].includes(e.target.form?.id)){
    const field=e.target, group=field.dataset.resolution;
    const model=field.form.id==='setup-basics'?u:u.modal;
    const width=group+'Width', height=group+'Height', current=[model.settings[width],model.settings[height]];
    model.resolutionModes??={};
    model.customResolutions??={};
    if(model.resolutionModes[group]==='custom')model.customResolutions[group]=current;
    model.resolutionModes[group]=field.value;
    const size=IMAGE_PRESETS[group][field.value]??model.customResolutions[group]??current;
    [model.settings[width],model.settings[height]]=size;
    render();
    return;
  }
  if(u.lobby&&u.setup&&e.target.name==='setup-item'){
    const disabled=new Set(u.settings.disabledItems);
    if(e.target.checked)disabled.delete(e.target.value);
    else disabled.add(e.target.value);
    u.settings.disabledItems=[...disabled];
    const toggled=e.target.value;
    render({itemsTop:root.querySelector('#setup-items-grid')?.scrollTop});
    root.querySelector('[name="setup-item"][value="'+CSS.escape(toggled)+'"]')?.focus({preventScroll:true});
    return;
  }
  if(e.target.closest('#setup-editor')&&u.settingsDraft){
    const field=e.target;
    if(field.name.startsWith('choice-item-')){
      u.settingsDraft.fields.choices[Number(field.name.slice('choice-item-'.length))].item=field.value;
    }else if(field.tagName==='SELECT'){
      u.settingsDraft.fields[field.name]=field.name==='position'?Number(field.value):field.value;
      if(field.name==='type'||field.name==='effect')render();
    }
    return;
  }
  if(!e.target.closest('#trade-form')||!e.target.name||e.target.name==='price')return;
  const d=u.draft, field=e.target.name, value=e.target.value;
  d[field]=value;
  u.error='';render();
});
root.addEventListener('input',e=>{
  const field=e.target;
  if(field.id==='table-chat-text'){u.chatDraft=field.value;return;}
  if(field.name==='scene-description'&&field.form?.id==='scene-form'){
    const choice=u.sceneChoice;
    if(choice.description.trim()!==field.value.trim()){
      choice.draft=null;choice.error='';
      field.form.querySelector('.scene-preview')?.remove();
      field.form.querySelector('.error')?.remove();
      field.form.querySelector('[data-act="scene-configure"]').disabled=true;
    }
    choice.description=field.value;return;
  }
  if(field.form?.id==='developer-form'&&field.matches('textarea')){
    if(field.name==='description')u.modal.description=field.value;
    else if(field.name.startsWith('studio')){
      updateDeveloperPrompt(u.modal,field.name,field.value);
      root.querySelector('.studio-editor [role="status"]')?.replaceChildren();
    }
    return;
  }
  if(['setup-basics','game-image-settings','developer-form'].includes(field.form?.id)&&field.type==='number'&&field.name){
    const model=field.form.id==='setup-basics'?u:u.modal;
    model.settings[field.name]=field.value===''?'':field.valueAsNumber;
    return;
  }
  if(field.closest('#setup-editor')&&u.settingsDraft&&field.name){
    if(field.name==='propertyTheme'){u.settingsDraft.theme=field.value;return;}
    if(field.name==='photoCoverageDefault'){u.settingsDraft.fields.photoCoverage.default=field.value;return;}
    if(field.name.startsWith('choice-price-')){
      u.settingsDraft.fields.choices[Number(field.name.slice('choice-price-'.length))].price=field.valueAsNumber;
      return;
    }
    if(field.name.startsWith('choice-item-'))return;
    u.settingsDraft.fields[field.name]=field.type==='number'?field.valueAsNumber:field.value;
    return;
  }
  if(e.target.id==='price'){
    u.draft.price=e.target.value;const r=offerSummary(state,u.draft);
    root.querySelector('#proposal').textContent=r.message;named('send-offer').disabled=!r.valid;
  }
  if(e.target.id==='auction-bid'){
    u.bid=e.target.value;
    root.querySelector('#split').textContent=split(u.bid,due(state,state.phase.actor));
    named('bid').disabled=!e.target.validity.valid;
  }
  if(e.target.id==='redeem-price')u.redeemPrice=e.target.value;
});
root.addEventListener('submit',e=>{
  e.preventDefault();
});
document.addEventListener('keydown',e=>{
  if(e.key==='Enter'&&!e.isComposing&&e.keyCode!==229&&e.target.matches('input:not([type="checkbox"])')){
    const action={'chat-form':'chat-send','trade-form':'send-offer','redeem-counter-form':'redeem-counter','auction-form':'bid',
      'setup-basics':'start','game-image-settings':'image-settings-save','developer-form':'developer-generate',
      'setup-editor':e.target.name==='propertyTheme'?'setup-generate':'setup-save'}[e.target.form?.id];
    if(action){e.preventDefault();named(action)?.click();return;}
  }
  if(!u.modal)return;
  if(e.key==='Escape'){e.preventDefault();if(!pending)requestClose();return;}
  if(e.key!=='Tab')return;
  const all=[...root.querySelectorAll('.modal button:enabled,.modal input:enabled,.modal select:enabled,.modal textarea:enabled,.modal summary')];
  if(e.shiftKey && (e.target===all[0]||e.target.matches('.modal'))){e.preventDefault();all.at(-1)?.focus();}
  if(!e.shiftKey && e.target===all.at(-1)){e.preventDefault();all[0]?.focus();}
});
root.addEventListener('load',e=>{
  const img=e.target;
  if(!img.matches?.('.photo-full')||!img.naturalWidth||!img.naturalHeight)return;
  const viewer=img.closest('.modal-photo');
  viewer.style.setProperty('--photo-ratio',String(img.naturalWidth/img.naturalHeight));
  viewer.style.setProperty('--photo-source-width',img.naturalWidth+'px');
  fitPhotoViewer(viewer);
},true);
window.addEventListener('resize',()=>fitPhotoViewer());
window.addEventListener('focus',()=>{void updateBoardBackground();});
root.addEventListener('error',e=>{
  if(e.target.tagName!=='IMG')return;
  if(e.target.closest('.face'))e.target.hidden=true;
  const background=e.target.closest('.background-card');
  if(background?.dataset.v&&u.backgrounds?.some(item=>item.id===background.dataset.v)){
    u.backgrounds=u.backgrounds.filter(item=>item.id!==background.dataset.v);
    if(u.backgroundSelected===background.dataset.v)u.backgroundSelected=null;
    if(u.backgroundDefault===background.dataset.v)u.backgroundDefault=null;
    render();
  }
  if(e.target.matches('.board-background')){
    u.boardBackground=null;e.target.closest('.stage')?.classList.remove('stage-with-background');e.target.remove();
  }
},true);
reduced.addEventListener('change',startTipRotation);
async function boot(){
  if(!sdk){root.textContent='请从邻舍游戏馆打开《'+TITLE+'》。';return;}
  try{
    await sdk.ready;await lobby();
    let previous;
    try{previous=JSON.parse(sessionStorage.getItem(recordStorageKey)??'null');}catch{}
    if(/^[a-zA-Z0-9][\w-]{0,79}$/.test(previous?.id??'')){
      if(!previous.fromGame)await listRecords();
      await openRecord(previous.id,!!previous.fromGame);
    }
  }catch(e){root.textContent=e.message;}
}
void boot();
