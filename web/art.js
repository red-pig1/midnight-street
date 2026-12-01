const icons = {
  door: '<path d="M3 21h18M6 21V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17M13 11v2"/>',
  glass: '<path d="M8 22h8m-4-9v9M4 3h16l-8 10zM6.5 6h11"/>',
  spark: '<path d="M9.94 2.66a.5.5 0 0 1 .12 0l1.66 5.02a2 2 0 0 0 1.26 1.26L18 10.6l-5.02 1.66a2 2 0 0 0-1.26 1.26l-1.66 5.02-1.66-5.02a2 2 0 0 0-1.26-1.26L2.12 10.6l5.02-1.66A2 2 0 0 0 8.4 7.68zM19 2v6m-3-3h6m-2 11v4m-2-2h4"/>',
  bed: '<path d="M2 18v-5m20 5v-5M2 15h20v-4a2 2 0 0 0-2-2h-1M2 15V7a1 1 0 0 1 1-1h16v3M6 9h4a2 2 0 0 1 2 2v4m4-6h3"/>',
  landmark: '<path d="M3 22h18M6 18v-7m6 7v-7m6 7v-7M2 8l10-5 10 5z"/>',
  music: '<path d="M9 18V5l12-2v13"/><ellipse cx="6" cy="18" rx="3" ry="2"/><ellipse cx="18" cy="16" rx="3" ry="2"/>',
  bag: '<path d="M6 7h12l3 14H3zM9 9V5a3 3 0 0 1 6 0v4"/>',
  mic: '<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10v1a7 7 0 0 0 14 0v-1m-7 8v4m-4 0h8"/>',
  camera: '<path d="M4 6h4l2-3h4l2 3h4a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z"/><circle cx="12" cy="13" r="4"/>',
  key: '<path d="m15.5 8.5.01 0M13 11 3 21v-4l2-2h2v-2l3-3a5.5 5.5 0 1 1 3 3l-1 1"/>',
  tickets: '<path d="M4 6h16v4a2 2 0 0 0 0 4v4H4v-4a2 2 0 0 0 0-4zm10 0v2m0 3v2m0 3v2"/>',
  diamond: '<path d="M6 3h12l4 6-10 12L2 9zM2 9h20M9 3l-2 6 5 12 5-12-2-6"/>',
  moon: '<path d="M20.99 13.35a9 9 0 1 1-10.34-10.34 7 7 0 0 0 10.34 10.34z"/>',
  coins: '<circle cx="8" cy="8" r="6"/><path d="M18.09 10.37a6 6 0 1 1-7.72 7.72M8 6v4m8 4v4"/>',
  eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/>',
  wine: '<path d="M8 3h8a1 1 0 0 1 1 1v3a5 5 0 0 1-10 0V4a1 1 0 0 1 1-1zm4 9v9m-4 0h8M7 7h10"/>',
  scan: '<path d="M4 7V4h3m10 0h3v3m0 10v3h-3M7 20H4v-3M7 12h10"/>',
  shirt: '<path d="m8 3-5 3-2 5 4 2 1-2v10h12V11l1 2 4-2-2-5-5-3a4 4 0 0 1-8 0z"/>',
  radio: '<circle cx="12" cy="12" r="2"/><path d="M8.46 8.46a5 5 0 0 0 0 7.08m7.08 0a5 5 0 0 0 0-7.08M5.64 5.64a9 9 0 0 0 0 12.72m12.72 0a9 9 0 0 0 0-12.72"/>',
  dice: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 8h.01m8 0h.01m-4 4h.01m-4 4h.01m8 0h.01" stroke-width="3"/>',
  arrow: '<path d="M5 12h14m-6-6 6 6-6 6"/>',
  play: '<path d="M5 5a1 1 0 0 1 1.55-.83l12 7a1 1 0 0 1 0 1.66l-12 7A1 1 0 0 1 5 19z"/>',
  pause: '<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>',
  fast: '<path d="M3 17a1 1 0 0 0 1.5.86l7-5a1 1 0 0 0 0-1.72l-7-5A1 1 0 0 0 3 7zm10 0a1 1 0 0 0 1.5.86l7-5a1 1 0 0 0 0-1.72l-7-5A1 1 0 0 0 13 7z"/>',
  check: '<path d="m20 6-11 11-5-5"/>',
  reset: '<path d="M3 12a9 9 0 1 0 2.6-6.4L3 8m0-5v5h5"/>',
  chevron: '<path d="m9 18 6-6-6-6"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  bolt: '<path d="m13 2-10 12h8l-1 8 11-12h-8z"/>',
  plot: '<path d="M4 19h16M6 17V9m6 8V5m6 12v-6"/>',
  book: '<path d="M4 19.5V5a2 2 0 0 1 2-2h14v18H6a2 2 0 0 1 0-4h14M8 7h8m-8 4h5"/>',
  handshake: '<path d="m2 9 4-4 6 1 3-1 7 5-4 7-4 2-6-3-6-7zm6-3 2 3h2l2-1 5 6m-7-1 4 4m-7-2 4 3"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 1 1 8 0v4m-4 4v2"/>',
  plus: '<path d="M12 5v14m-7-7h14"/>',
  minus: '<path d="M5 12h14"/>',
  hospital: '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M9 4V2h6v2M9 13h6m-3-3v6"/>',
  shield: '<path d="M12 22s7-3.4 7-10V5l-7-3-7 3v7c0 6.6 7 10 7 10zM9 12l2 2 4-4"/>',
  cards: '<rect x="7" y="3" width="12" height="16" rx="2"/><path d="M4 7v12a2 2 0 0 0 2 2h9m-4-10 2-3 2 3-2 3z"/>',
  chat: '<path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8z"/>',
  expand: '<path d="M8 3H5a2 2 0 0 0-2 2v3m13-5h3a2 2 0 0 1 2 2v3M3 16v3a2 2 0 0 0 2 2h3m13-5v3a2 2 0 0 1-2 2h-3"/>'
};

export function icon(name, size = 18) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name] || icons.spark}</svg>`;
}

export function die(value) {
  const pips = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
  if (value && !pips[value]) return `<span class="die die-total" aria-label="${value} 点">${value}</span>`;
  return `<span class="die${value ? '' : ' die-hidden'}" aria-label="${value ? `${value} 点` : '盖住的骰子'}">${value
    ? Array.from({ length: 9 }, (_, index) => `<i${pips[value].includes(index) ? ' class="pip"' : ''}></i>`).join('')
    : icon('lock', 25)}</span>`;
}

export function tumblingDie(elapsed,duration) {
  return `<span class="toss" aria-hidden="true" style="--toss-offset:${-elapsed}ms;--toss-duration:${duration}ms">
    <span class="toss-faces">${[2,5,3,6,1,4].map(die).join('')}</span>
  </span>`;
}
