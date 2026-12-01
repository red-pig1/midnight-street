export const DEFAULT_SCENE_POSE = 'missionary_pov';
export const CUSTOM_SCENE_DESCRIPTION_LIMIT = 200;
export const SCENE_RENDER_VERSION = 4;
export const sceneRenderVersion = job => [3,SCENE_RENDER_VERSION].includes(job?.sceneRenderVersion) ? job.sceneRenderVersion : 2;

// These presets follow the corresponding entries in Neighbor's single-character chat.
export const SCENE_POSES = {
  missionary_pov:{
    label:'正面俯视',
    tags:['missionary','on back','spread legs'],
    climax:['creampie','cum'],
    camera:'The viewer looks down at the partner. She lies on her back on the booth bench with bent, parted knees. Frame her face and waist in the same shot.',
    negative:['view from behind','standing pose','subject on top'],
  },
  doggystyle_pov:{
    label:'后入俯视',
    tags:['doggystyle','all fours','sex from behind'],
    climax:['creampie','cum'],
    camera:'The viewer looks down from behind the kneeling partner. She supports her weight on her hands and knees on the booth bench. Her face may be seen over one shoulder.',
    negative:['lying on back','frontal camera','subject on top'],
  },
  cowgirl_pov:{
    label:'骑乘仰视',
    tags:['cowgirl position','straddling','from below','facing viewer'],
    climax:['creampie','cum'],
    camera:'The viewer is reclining on the booth bench. She straddles the viewer above the lens, facing the lens and looking down toward it. Use a low upward angle from the viewer’s eye line.',
    negative:['view from above','back turned','subject beneath viewer'],
  },
  spooning_pov:{
    label:'侧位抬腿',
    tags:['spooning','lying on side','one leg raised','sex from behind'],
    climax:['creampie','cum'],
    camera:'The eye line is close behind the side-lying partner’s shoulder. Show both subjects lying along the booth bench with the partner’s upper leg raised. Keep the camera close to the viewer’s chest.',
    negative:['standing pose','lying on back','frontal camera'],
  },
  standing_pov:{
    label:'站立后入',
    tags:['standing sex','bent over','against wall','sex from behind'],
    climax:['creampie','cum'],
    camera:'The viewer is standing behind the partner. She remains on her feet, leaning forward on the booth wall or table edge. Keep the vertical relationship clear in a landscape frame.',
    negative:['lying down','kneeling','frontal camera'],
  },
  reverse_cowgirl_pov:{
    label:'背对骑乘',
    tags:['reverse cowgirl','straddling','back turned','looking back','from below'],
    climax:['creampie','cum'],
    camera:'The viewer reclines on the booth bench looking up. She straddles the viewer facing away, with her back dominant in the frame and her face turned slightly over one shoulder.',
    negative:['view from above','torso facing viewer','subject beneath viewer'],
  },
};

export const SCENE_POSE_KEYS = Object.keys(SCENE_POSES);

const nonInsert = ['sex','penetration','vaginal','creampie'];
export const CUSTOM_POSE_KINDS = {
  solo:{label:'单人·自慰·自拍',require:['solo'],forbid:['1boy','faceless male','male','penis','sex','penetration','creampie','2girls','yuri'],
    climax:['orgasm'],negative:['1boy','male','multiple boys','penis','faceless male']},
  insert:{label:'插入类',require:['sex','penetration'],forbid:[]},
  oral:{label:'口交类',require:['fellatio','oral'],forbid:[...nonInsert,'penis'],negative:['2girls','yuri','girl licking girl']},
  hand:{label:'手交类',require:['handjob'],forbid:nonInsert},
  foot:{label:'足交类',require:['footjob'],forbid:nonInsert},
  breast:{label:'胸交类',require:['paizuri'],forbid:nonInsert},
  other:{label:'其他／非插入',require:[],forbid:['penetration','vaginal','creampie']},
};
const identityTags = /^(?:\d+\s*(?:girls?|boys?)|pov|faceless (?:male|female)|male|female|penis)$/i;
const insertTags = /\b(?:penetration|vaginal|creampie|sex)\b/i;
const resultTags = /\b(?:creampie|cum|ejaculation|orgasm)\b/i;
const boundedText = (value,max) => typeof value==='string'?value.replace(/[\x00-\x1f\x7f]/g,' ').trim().slice(0,max):'';

function customTagList(value) {
  const entries=typeof value==='string'?value.split(','):Array.isArray(value)?value:[];
  return [...new Set(entries.filter(tag=>typeof tag==='string').map(tag=>tag.trim().toLowerCase())
    .filter(tag=>/^[a-z0-9][a-z0-9 '\-]{0,55}$/.test(tag)))].slice(0,18);
}

function legacyCustomPose(value) {
  if(!Object.hasOwn(CUSTOM_POSE_KINDS,value.kind))return null;
  const {kind}=value;
  const label=boundedText(value.label,14),camera=boundedText(value.camera,200);
  const tags=customTagList(value.tags).filter(tag=>!identityTags.test(tag)&&!resultTags.test(tag)&&
    (kind==='insert'||!insertTags.test(tag))&&(kind==='solo'||tag!=='solo'));
  if(!label||!camera||!tags.length)return null;
  const blocked=kind==='solo'?['1boy','multiple boys','faceless male']:kind==='oral'?['2girls','yuri','girl licking girl']:[];
  const negative=[...blocked,...customTagList(value.negative)];
  const climax=customTagList(value.climax).filter(tag=>resultTags.test(tag)&&(kind==='insert'||!insertTags.test(tag)));
  return {label,kind,tags:[...new Set([...tags.slice(0,16),...CUSTOM_POSE_KINDS[kind].require])],camera,
    negative:[...new Set(negative)].slice(0,18),climax:climax.slice(0,4)};
}

function nativeTags(value, limit) {
  const text=(Array.isArray(value)?value.filter(entry=>typeof entry==='string').join(','):boundedText(value,400));
  return [...new Set(text.toLowerCase().replace(/_/g,' ').split(',').map(tag=>tag.replace(/\s+/g,' ').trim())
    .filter(tag=>tag&&tag!=='other'&&/^[a-z0-9][a-z0-9 '\-]{0,59}$/.test(tag)))].slice(0,limit);
}

export function normalizeCustomScenePose(value,{description,keys=[]}={}) {
  if(!value||typeof value!=='object'||Array.isArray(value))return null;
  if(value.rule==null&&description==null)return legacyCustomPose(value);
  const rawKind=boundedText(value.kind,20).toLowerCase();
  const explicitSolo=description&&/(?:角色|她|他)\s*(?:独自|一个人|单独)|(?:只有|仅有)\s*(?:角色本人|她一人|他一人)/.test(description)&&
    !/我|两人|双方|对方|伴侣|搭档|另一[个人]/.test(description);
  const kind=explicitSolo?'solo':Object.hasOwn(CUSTOM_POSE_KINDS,rawKind)?rawKind:'insert';
  const definition=CUSTOM_POSE_KINDS[kind];
  const label=boundedText(value.label,14), rule=boundedText(value.rule,200);
  const actionTags=nativeTags(value.tags,32);
  if(!label||!rule||!actionTags.length)return null;
  const acceptTag=tag=>!identityTags.test(tag)&&!definition.forbid.includes(tag)&&(kind==='solo'||tag!=='solo')&&
    (kind!=='solo'||!/\b(?:multiple boys|missionary|cowgirl|doggystyle|spooning|fellatio|handjob|footjob|paizuri|partner)\b/.test(tag));
  const tags=[...new Set([...actionTags.filter(acceptTag),...definition.require])];
  if(!tags.length)return null;
  const keyCandidate=boundedText(value.key,40).toLowerCase().replace(/[^a-z0-9]+/g,'_').replace(/^_+|_+$/g,'');
  const base=/^[a-z][a-z0-9_]{2,39}$/.test(keyCandidate)?keyCandidate:'custom_pose';
  let key=base;
  for(let index=2;keys.includes(key);index++)key=base.slice(0,35)+'_'+index;
  const signature=nativeTags(value.signature,3).filter(acceptTag);
  if(!signature.length)signature.push(tags.find(tag=>!definition.require.includes(tag))??tags[0]);
  const proposedClimax=nativeTags(value.climaxTags??value.climax_tags,4).filter(tag=>resultTags.test(tag)&&acceptTag(tag));
  const freeHands=Number(value.freeHands??value.free_hands);
  return {key,label,kind,tags:tags.join(', '),actTags:definition.require,signature,
    rule,action:boundedText(value.action,80)||null,actionClimax:boundedText(value.actionClimax??value.action_climax,80)||null,
    negative:definition.negative??[],climaxTags:proposedClimax.length?proposedClimax:definition.climax??[],
    freeHands:Number.isInteger(freeHands)&&freeHands>=0&&freeHands<=2?freeHands:1,
    sourcePrompt:boundedText(description??value.sourcePrompt,CUSTOM_SCENE_DESCRIPTION_LIMIT),solo:kind==='solo',custom:true};
}
