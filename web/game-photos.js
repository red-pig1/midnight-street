import { PHOTO_TIERS, PHOTO_TRAINING_POINTS, PLAYER, RIVAL_SEATS, propertyLevel, tileAt } from './catalog.js';
import { actorName, addTraining, isPricedPropertyPhoto, level, record, unlockContractPhoto } from './economy.js';
import { SCENE_RENDER_VERSION } from './scene-poses.js';
import { imageSize } from './settings.js';

const specialBackdrops = {
  start:'A neon-lit entrance with brass signs and dark stone paving.',
  bank:'A bank lobby with brass teller grilles and warm desk lamps.',
  hospital:'A quiet backstage care room with folding cots and a sewing kit.',
  police:'A night security office with a clipboard and frosted windows.',
  stage:'A public stage with footlights, dark curtains and an empty aisle.',
  chance:'A street noticeboard lit by a warm lamp.',
  fate:'A night street kiosk with a flip-card display.',
  shop:'A late-night shop counter with shelves of small boxed goods.',
  park:'A quiet park bench lit by a distant streetlamp.',
  incident:'A quiet street corner with wet stone steps and a streetlight.',
  payout:'A ticket booth window with paper stubs and a brass counter.',
};

export const propertyPhotoReference = tile => ({
  scenePrompt:tile.photoPrompt??specialBackdrops[tile.type],
  ...(tile.type==='property'?{photoCoverage:{...tile.photoCoverage}}:{}),
});

export const ALBUM_CATEGORIES={mail:'写真',property:'走光照',scene:'侍奉照',solo:'自慰照'};

export function photoWithPrivateOriginal(state,key,kind) {
  if(kind!=='mail-photo'&&kind!=='property-photo')return undefined;
  const photos=state?.kind==='match-result'?state.album:
    kind==='mail-photo'?state?.mail:state?.propertyPhotos;
  const photo=photos?.find(entry=>entry.id===key);
  return kind==='mail-photo'||isPricedPropertyPhoto(photo)?photo:undefined;
}

export function albumPhotos(state) {
  if(state.kind==='match-result')return state.album??[];
  const groups={
    mail:(state.mail??[]).filter(photo=>photo.unlocked&&!photo.rejected),
    property:state.propertyPhotos??[],scene:state.privateScenes??[],solo:state.soloPhotos??[],
  };
  return Object.entries(groups).flatMap(([category,photos])=>photos.filter(photo=>RIVAL_SEATS.includes(photo.actor)).map(photo=>{
    const {id,actor,night,tile}=photo;
    let label=ALBUM_CATEGORIES[category], location='';
    if(category==='mail')label=PHOTO_TIERS[photo.photoTier]?.label??label;
    if(category==='scene'&&photo.service==='confinement')label='囚禁场景';
    if(category==='property'){
      if(photo.propertyLevel===3)label='裸照';
      location=(tileAt(state,tile)?.name??'地块')+' · '+
        (photo.photographer?'拍摄者 '+actorName(state,photo.photographer):'拍摄地主 '+actorName(state,photo.owner));
    }
    const sale=category==='property'&&isPricedPropertyPhoto(photo)?
      {owner:photo.owner,price:photo.price,unlocked:photo.unlocked,unlockedFree:photo.unlockedFree,rejected:photo.rejected}:{};
    return {id,actor,night,tile,category,title:actorName(state,actor)+' · '+label,location,...sale};
  }));
}

export function capturePropertyPhoto(state, actor, tile, photographer) {
  if(actor==='player')return;
  const property = state.parcels[tile];
  const tier = photographer ? 2 : propertyLevel(state,tile);
  const owner = property?.owner;
  if(!photographer&&(tier<2||!owner||owner===actor))return;
  const spot=tileAt(state,tile);
  const id=(photographer?'camera-photo-':'deed-photo-')+(state.serial+1);
  const outfit=level(state,actor);
  const reference=propertyPhotoReference(spot);
  const price=owner===PLAYER?0:tier===3?PHOTO_TIERS.uncovered.price:PHOTO_TIERS.boudoir.price;
  const contract=state.players[owner]?.master===PLAYER;
  (state.propertyPhotos??=[]).push({id,actor,tile,night:state.round,level:outfit,propertyLevel:tier,scenePrompt:reference.scenePrompt,
    ...(photographer?{photographer}:{owner,price,unlocked:price===0||contract,...(contract?{unlockedFree:true}:{})})});
  state.art[id]={kind:'property-photo',actor,look:state.players[actor].look,level:outfit,propertyLevel:tier,...reference,renderVersion:1,status:'queued',
    ...imageSize(state.settings,'photo')};
  const source=photographer?actorName(state,photographer)+'用照相机':spot.name;
  record(state,source+'拍下了'+actorName(state,actor)+'的'+(tier===3?'裸照':'走光照')+'。');
  const playerUsedCamera=photographer===PLAYER;
  if(playerUsedCamera||owner===PLAYER){
    addTraining(state,actor,PHOTO_TRAINING_POINTS,playerUsedCamera?'被你用照相机拍摄':'在你的地产被拍照');
  }
  return id;
}

export function captureSoloPhoto(state,actor) {
  const id='solo-photo-'+(state.serial+1);
  const outfit=level(state,actor);
  const tile=state.players[actor].pos;
  (state.soloPhotos??=[]).push({id,actor,night:state.round,level:outfit,tile});
  state.art[id]={kind:'solo-photo',actor,look:state.players[actor].look,level:outfit,renderVersion:1,status:'queued',
    ...imageSize(state.settings,'photo')};
  return id;
}

export function deliverPhotoMail(state) {
  const mail = state.mail ?? [];
  if (state.round < 2 || state.round - (mail.at(-1)?.night ?? -2) < 4) return;
  const available = RIVAL_SEATS.map((actor, index) => ({ actor, index, previous: mail.filter(entry => entry.actor === actor) }))
    .filter(({ previous }) => previous.every(entry => entry.unlocked || entry.rejected) &&
      state.round - (previous.at(-1)?.night ?? 0) >= 2)
    .sort((a, b) => (a.previous.at(-1)?.night ?? 0) - (b.previous.at(-1)?.night ?? 0));
  const sender = available[0];
  if (!sender) return;
  const { actor, index, previous } = sender;
  const tiers = Object.keys(PHOTO_TIERS);
  const photoTier = tiers[(index + previous.length) % tiers.length];
  const { label, price } = PHOTO_TIERS[photoTier];
  const id = 'mail-photo-' + actor + '-' + state.round;
  const entry = { id, actor, photoTier, price, night: state.round };
  state.mail = mail;
  mail.push(entry);
  state.art[id] = { kind: 'mail-photo', actor, photoTier, look: state.players[actor].look,
    level: level(state, actor), status: 'idle' };
  if (state.players[actor].master === PLAYER) unlockContractPhoto(state, entry);
  record(state, actorName(state, actor) + '寄来了一张' + label + '。');
}

export function photoMailBusy(state, key) {
  return Object.entries(state.art).some(([id, job]) =>
    id !== key && job.kind === 'mail-photo' && job.status === 'queued' && (!job.url || job.attempt!==job.readyAttempt));
}

export function captureServicePhoto(state, participants, options) {
  const actor = participants.find(id => RIVAL_SEATS.includes(id));
  if (!actor || !participants.includes(PLAYER)) return;
  const id = 'service-photo-' + (state.serial + 1);
  const { service, pose, customPose, climax } = options;
  (state.privateScenes ??= []).push({ id, actor, night: state.round, service });
  state.art[id] = { kind: 'service-photo', actor, look: state.players[actor].look, level: level(state, actor),
    service, pose, customPose, climax, sceneRenderVersion: SCENE_RENDER_VERSION, status: 'queued', width:1280,height:720 };
  return id;
}
