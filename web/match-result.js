import { PLAYER, RIVAL_SEATS } from './catalog.js';
import { actorName, isPricedPropertyPhoto, propertyPhotoUnlocked } from './economy.js';
import { albumPhotos } from './game-photos.js';

export const VICTORY_LINES = [
  '所有人都成为了你的星怒！',
  '大吉大利，今晚吃B！',
  '你让所有人启动了B计划！',
];
export const VICTORY_PROMPT_VERSION = 5;
const albumJobKinds={mail:['mail-photo'],property:['property-photo'],scene:['service-photo','confinement-photo'],solo:['solo-photo']};

export const RESULT_STATS = [
  ['portraits', '写真'],
  ['propertyPhotos', '走光照'],
  ['services', '性服务'],
  ['milliliters', '内射精液量（mL）'],
  ['orgasms', '高潮'],
];

export function settlementRows(state) {
  return RIVAL_SEATS.map(seat => {
    const { services = 0, milliliters = 0, orgasms = 0 } = state.resultStats?.[seat] ?? {};
    const portraits = new Set((state.mail ?? []).filter(mail => mail.actor === seat).map(mail => mail.id)).size;
    const propertyPhotos = new Set((state.propertyPhotos ?? []).filter(photo => {
      const job = state.art[photo.id];
      return photo.actor === seat && job?.kind === 'property-photo' && !!job.url;
    }).map(photo => photo.id)).size;
    return { seat, name: actorName(state, seat), portraits, propertyPhotos, services, milliliters, orgasms };
  });
}

export function matchRecord(state, completedAt, victoryLine=state.victoryLine) {
  const { matchId, round, winner, writeToken } = state;
  const winnerName = actorName(state, winner);
  const humanWin = winner === PLAYER;
  const album=albumPhotos(state).flatMap(photo=>{
    const job=state.art[photo.id];
    if(photo.category==='property'&&!propertyPhotoUnlocked(photo))return [];
    if(job?.actor!==photo.actor||!albumJobKinds[photo.category].includes(job.kind)||
      !['ready','queued','error'].includes(job.status)||!/^[a-z0-9][\w-]{0,79}$/i.test(photo.id))return [];
    const privateOriginal=job.kind==='mail-photo'||isPricedPropertyPhoto(photo);
    return [{...photo,job:privateOriginal&&job.status!=='ready'?{...job,url:undefined}:job}];
  });
  return {
    kind: 'match-result', ended: true, matchId, round, winner, winnerName, completedAt, writeToken,
    headline: humanWin ? VICTORY_LINES[victoryLine] ?? winnerName+'获胜' : winnerName + '获胜',
    rows: settlementRows(state),
    ...(state.lastVoluntaryContract&&humanWin?{lastVolunteer:actorName(state,state.lastVoluntaryContract)}:{}),
    album,
    cast: RIVAL_SEATS.map(seat => {
      const {id,name,appearance}=state.guests[seat];
      return {id,name,appearance};
    }),
    ...(album.some(entry=>entry.job.status==='queued')?{photoSettings:{photoWidth:state.settings?.photoWidth,photoHeight:state.settings?.photoHeight}}:{}),
    ...(humanWin ? {
      victoryLine,
      victory: { status: 'queued', attempt: 0, promptVersion: VICTORY_PROMPT_VERSION },
    } : {}),
  };
}
