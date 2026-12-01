import { BOARD, PROPERTY_CARDS, propertyCardAt } from './catalog.js';
import { propertyPhotoReference } from './game-photos.js';

export const PREVIEW_CATEGORIES = {
  portrait:'立绘', property:'房产卡', item:'道具卡', mail:'写真图', service:'侍奉图', victory:'结算图',
};

export const PREVIEW_ITEMS = {camera:'照相机', aphrodisiac:'媚药'};
export const CONFINEMENT_LABELS = {
  suspended:'悬吊', seated:'坐姿', 'side-kneel':'侧跪', 'side-recline':'侧卧', leaning:'倚靠',
};

export function developerTemplateKey(selection) {
  const {category,level,item,photoTier,scene}=selection;
  if(category==='portrait')return 'portrait-'+level;
  if(category==='property')return 'property-2';
  if(category==='item')return item;
  if(category==='mail')return 'mail-'+photoTier;
  if(category==='service')return scene==='confinement'?'confinement':'service';
  return 'victory';
}

export function studioEffectKey(template,{aftermath,climax}) {
  if(aftermath&&template.startsWith('portrait-'))return template+'-aftermath';
  if(climax&&(template==='service'||template==='confinement'))return template+'-climax';
  return null;
}

export function developerPropertyKey(selection) {
  if(selection.category==='property')return selection.property;
  if(selection.category==='item'&&selection.item==='camera'&&selection.locations[selection.location]?.property)return selection.location;
  return null;
}

export function developerPropertyReference(selection) {
  const id=developerPropertyKey(selection);
  if(!id)return null;
  const card=selection.locations[id], draft=selection.propertyPromptDraft[id];
  return {scenePrompt:draft?.photoPrompt??card.scenePrompt,photoCoverage:{...card.photoCoverage,...draft?.photoCoverage}};
}

export function previewLocations(settings) {
  const ids = new Set([...Object.keys(PROPERTY_CARDS), ...Object.keys(settings?.propertyCards ?? {})]);
  const entries = Array.from(ids, id => {
    const card = propertyCardAt(settings, id);
    return [id, {name:card.name, ...propertyPhotoReference(card), property:true}];
  });
  BOARD.forEach((tile, index) => {
    if(tile.type !== 'property') entries.push(['tile-'+index, {name:tile.name, ...propertyPhotoReference(tile)}]);
  });
  return Object.fromEntries(entries);
}
