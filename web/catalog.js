export const LEGACY_LAST_ROUND = 12;
export const lastRound = state => state?.ended&&state.maxRounds!==null ? state.maxRounds??LEGACY_LAST_ROUND : null;
export const PLAYER = 'player';
export const START_TILE = 0;
export const START_CASH = 400;
export const START_BONUS = 120;
export const LOAN = { advanceRate: 0.5, feeRate: 0.2 };
export const HOSPITAL_FEE = 65;
export const REPORT_FEE = 35;
export const STUDIO = 13;
export const OWN_ROOM = 14;
export const FIXED_TILES = [START_TILE, 10, 20, 30];
export const PUBLIC_SURCHARGE = 35;
export const PHOTO_NOTE_VERSION = 1;
export const PHOTO_TRAINING_POINTS = 10;
export const validPhotoNote = note => typeof note==='string'&&note.length<=100&&note.includes('解锁');
export const PHOTO_TIERS = {
  glamour:{label:'写真',price:30},
  boudoir:{label:'轻装写真',price:60},
  uncovered:{label:'裸身写真',price:100},
};

const coinFormat = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
export const money = amount => (amount < 0 ? '−' : '') + '$' + coinFormat.format(Math.abs(amount));

export const CAST = {
  player: { name: '你', color: '#f2ca79', reserve: 0 },
  lan: { name: '岚', color: '#fb829d', reserve: 95 },
  fei: { name: '绯', color: '#82d5c0', reserve: 55 },
  rin: { name: '凛', color: '#a9b5ec', reserve: 115 }
};

export const BOARD = [
  { name: '霓虹入口', type: 'start', icon: 'door', hint: '经过领 '+money(START_BONUS), description: '刷过门口的铜牌，街区的一晚正式开场。绕街一圈回来，可以领新一轮的营业金。' },
  { name: '冰吻吧台', type: 'property', icon: 'glass', price: 145, rent: 32, street: 'teal', description: '绿玻璃吧台留着一排高脚凳，冰镇薄荷酒上桌时，杯沿总搁着一粒冰。' },
  { name: '机会', type: 'chance', icon: 'spark', hint: '抽机会卡', description: '信箱上别着一封写着你名字的手递便笺。拆开看看是哪位邻居有事相邀。' },
  { name: '夜浴旅馆', type: 'property', icon: 'bed', price: 290, rent: 80, street: 'rose', description: '客房的暖灯整夜亮着，浴室出来便是挂着软帘的矮床。' },
  { name: '银行', type: 'bank', icon: 'landmark', hint: '抵押、还款和赎衣', description: '柜台按地契估值的一半放款。经过或停到这里时，先结清到期借款，也可赎回转存银行的衣物。' },
  { name: '赤焰艳舞厅', type: 'property', icon: 'music', price: 190, rent: 45, street: 'gold', description: '红灯沿着舞杆一遍遍扫过，台沿只留够观众站一排的位置。' },
  { name: '试趣玩具屋', type: 'property', icon: 'bag', price: 180, rent: 42, street: 'rose', description: '磨砂玻璃后的试用区摆着小件玩具，柜台边留了一处可以试用的角落。' },
  { name: '机会', type: 'chance', icon: 'spark', hint: '抽机会卡', description: '后台工作人员递来一张临时通行证，背后还写了一件今晚能做的差事。' },
  { name: '丝纱更衣室', type: 'property', icon: 'shirt', price: 155, rent: 37, street: 'rose', description: '暖灯照着试衣镜，帘后挂着系腰带的丝衣和供客人挑选的轻纱。' },
  { name: '湿滑路段', type: 'incident', fate: 'injury', icon: 'bolt', hint: '跌倒后前往护理室', description: '空调滴水积在石阶拐角，偏偏是最容易走快的那一段。' },
  { name: '后台护理室', type: 'hospital', icon: 'hospital', hint: '休养期间停掷、停租，也可补衣', description: '演出后台留了一排折叠床和一只针线箱。伤着的人在这里休息，撕坏的衣服也能修补。' },
  { name: '缠身藤房', type: 'property', icon: 'diamond', price: 185, rent: 41, street: 'teal', description: '玻璃顶下挂着花藤秋千，藤蔓沿着绳索垂下，时不时绕过座板。' },
  { name: '命运', type: 'fate', icon: 'cards', hint: '抽命运卡', description: '街角的翻牌机刚响了一声。翻开以后，今晚的好运或麻烦就要落到你头上。' },
  { name: '绛幕写真馆', type: 'property', icon: 'camera', price: 280, rent: 60, street: 'rose', description: '酒红色哑光幕布前只放一张矮凳，一盏柔光灯从左侧照进取景区。' },
  { name: '绒榻私室', type: 'property', icon: 'key', price: 230, rent: 52, street: 'gold', description: '厚帘里面是一张红绒软榻。伸手就能拨低桌上的灯，流苏垂到软榻边。' },
  { name: '后台夜摊', type: 'shop', icon: 'tickets', hint: '经过或停留可购买道具', description: '散场后才支起的小摊，卖拆机关券、浴袍和临时能派上用场的小道具。' },
  { name: '机会', type: 'chance', icon: 'spark', hint: '抽机会卡', description: '经纪人靠在门后等人，手里那张节目单上还有一个没填的名字。' },
  { name: '耳语会所', type: 'property', icon: 'diamond', price: 240, rent: 55, street: 'teal', description: '二楼小座靠近话筒，只需贴着麦说话，最靠前的听众就能听得见。' },
  { name: '奶油吻咖啡馆', type: 'property', icon: 'glass', price: 145, rent: 32, street: 'gold', description: '窗边桌子挨得很近，招牌咖啡上盖着一层厚厚的鲜奶油。' },
  { name: '夜场巡查', type: 'incident', fate: 'patrol', icon: 'shield', hint: '被叫住后前往风纪室', description: '路口临时设了两道检查牌。风纪员正在挨个核对当晚的通行记录。' },
  { name: '公开舞台', type: 'stage', icon: 'mic', hint: '参加押衣盲骰', description: '台下围了一圈看客。上台的两人各押一件衣物，亮骰后点数低的一方脱下一件。' },
  { name: '蜜糖深夜餐车', type: 'property', icon: 'glass', price: 125, rent: 28, street: 'gold', description: '开着侧窗的餐车卖浇糖浆的热食，客人喜欢坐在车门踏板上等出餐。' },
  { name: '机会', type: 'chance', icon: 'spark', hint: '抽机会卡', description: '一名跑场熟客朝你招手，说有一桩短生意正缺个人接手。' },
  { name: '幕后艳戏场', type: 'property', icon: 'mic', price: 210, rent: 48, street: 'rose', description: '侧幕后的窄道摆着换场道具。幕布一开，聚光就照到演员脚边。' },
  { name: '风撩天台', type: 'property', icon: 'moon', price: 240, rent: 54, street: 'teal', description: '铁梯尽头是迎风的天台。靠着栏杆时，街灯仿佛就在脚下。' },
  { name: '命运', type: 'fate', icon: 'cards', hint: '抽命运卡', description: '一份盖了章的单子塞在门缝里。是催缴还是结余，得翻过来才看得清。' },
  { name: '夜场票房', type: 'payout', icon: 'coins', hint: '停留领 '+money(45), description: '收银员盘完了上一场的票，把留给今晚跑场人的分账装进小信封。' },
  { name: '红绒活像橱窗', type: 'property', icon: 'eye', price: 160, rent: 36, street: 'rose', description: '窄橱窗里铺了红绒地毯，模特可以贴近玻璃摆姿势，隔着一层红光看街上。' },
  { name: '机会', type: 'chance', icon: 'spark', hint: '抽机会卡', description: '空桌压着一枚夹票的筹码，有人给先坐下的人留了一个提议。' },
  { name: '赌吻台球厅', type: 'property', icon: 'eye', price: 180, rent: 43, street: 'gold', description: '低垂的陶灯只照亮台呢。等开球的人常站在球桌边看对手瞄准。' },
  { name: '会所风纪室', type: 'police', icon: 'shield', hint: '留置期间停掷、停租，访客可查拆机关', description: '值夜的人照章查记过，也收对街区机关的举报。被带来留置的人得等解禁。' },
  { name: '唇印酒窖', type: 'property', icon: 'wine', price: 200, rent: 48, street: 'teal', description: '沿木梯下到酒窖才能尝到桶里刚舀出的红酒，酒桶之间留着两处坐席。' },
  { name: '慢拍唱片室', type: 'property', icon: 'music', price: 145, rent: 35, street: 'gold', description: '唱机放在临街窗边，试音架上的耳机连着一长截线，可以戴着走到空地随音乐摇摆。' },
  { name: '命运', type: 'fate', icon: 'cards', hint: '抽命运卡', description: '传单背面印着一次临时抽签，签筒已经递到你面前。' },
  { name: '雾吻浴廊', type: 'property', icon: 'glass', price: 165, rent: 38, street: 'teal', description: '穿过一列浴帘才到热浴区，水汽常把帘后的灯罩熏得朦胧。' },
  { name: '机会', type: 'chance', icon: 'spark', hint: '抽机会卡', description: '侧门的留言板新贴了张手写单，熟客先看见就有机会接下。' },
  { name: '透幕艳影台', type: 'property', icon: 'mic', price: 250, rent: 58, street: 'gold', description: '半透舞幕横在台前，灯从侧面亮起时，台下能看到动作映出的轮廓。' },
  { name: '深夜公园', type: 'park', icon: 'moon', hint: '免费休息', description: '长椅离舞厅和车声都很远。停在这里可以歇脚，这一格没有额外花费。' },
  { name: '通宵商店', type: 'shop', icon: 'tickets', hint: '经过或停留可购买道具', description: '冷柜旁的小货架每晚补货，跑场的人常来这里补拆机关券和备用道具。' },
  { name: '花浴情室', type: 'property', icon: 'spark', price: 135, rent: 30, street: 'teal', description: '浴池四周堆着鲜花，守场人会在水面铺一层花瓣，池沿宽得能坐下。' }
];

const propertyPhotography = {
  1:[
    '角色侧坐在绿玻璃吧台边，将冰块从唇边滑到锁骨。冰水顺着胸口向下，她缩了一下肩，抬眼冲镜头笑。',
    '沿吧台侧拍，取脸、手和水珠落下的位置。',
  ],
  3:[
    '角色跪坐在床沿，解开缠在腰间的浴巾。她探身去拉床帘，拨开湿发回望，床头暖灯照出肩背上的水珠。',
    '从床尾斜拍，取回望的脸、腰间浴巾和跪姿。',
  ],
  5:[
    '角色握住舞杆转过半圈，抬起一条腿勾住杆身，腰背后仰。她笑着垂眼看向台下，红灯扫过身体。',
    '从台沿仰拍全身，拍到握杆的手与双脚。',
  ],
  6:[
    '角色靠在磨砂玻璃上试用小型震动玩具。玩具碰到大腿内侧时，她膝盖一缩，另一只手撑住柜台，咬着嘴唇偷看镜头。',
    '从柜台一端取侧面中景，保留表情和双手。',
  ],
  8:[
    '角色站在试衣镜前，慢慢抽开腰间的丝带。她拢着滑下的衣料侧身看镜子，脸比试衣灯映出的红帘还红。',
    '从半开的帘边平视，取镜中侧身和拉带动作。',
  ],
  11:[
    '角色坐上花藤秋千，藤蔓绕住腰侧，轻轻抬起她的一边膝盖。她攥紧绳索，低头看花藤沿腿移动，露出惊讶的表情。',
    '从花架间斜上方取景，拍到脸、腰和被托起的腿。',
  ],
  13:[
    '角色坐在矮凳边缘，双膝微分，一手扶住凳沿，另一手沿大腿内侧缓缓上移。她略微前倾，直视镜头，嘴角带笑。暖色柔光从左侧照来，身后垂着一幅哑光酒红幕布。',
    '从正面偏左平拍，从头顶取到膝盖，双手和表情都清晰入镜。',
  ],
  14:[
    '角色半躺在红绒软榻上，将一截流苏从颈侧拖过胸口。她笑着收拢一边膝盖，伸手拨低桌边的灯。',
    '从软榻侧面横拍，取脸、流苏和曲起的膝。',
  ],
  17:[
    '角色把话筒拉到唇边，俯身向镜头低语，空着的手沿项圈滑到颈侧。她说完停下来，眯起眼等对方回应。',
    '话筒旁近景，取眼睛、嘴唇和颈侧的手。',
  ],
  18:[
    '角色舀起一匙奶油送到嘴边，故意在唇角留下一点。她一手撑着窗边桌面，俯身舔掉奶油，眼睛始终看着镜头。',
    '从窗边桌面平拍，取脸、肩和持匙的手。',
  ],
  21:[
    '糖浆从角色的指尖滴到大腿上。她坐在餐车踏板上弯腰擦拭，抬眼发现镜头，笑着将另一根沾了糖浆的手指含进嘴里。',
    '从踏板外侧斜拍，取手指、表情和大腿。',
  ],
  23:[
    '角色站在幕边将披纱从肩头放下，迈一步跨进聚光里。她回头看落下的纱，嘴角带笑，一只手还搭在绳扣上。',
    '从侧幕拍斜向全身，收进披纱落地的瞬间。',
  ],
  24:[
    '夜风掀起角色腰间的轻纱。她扶住栏杆，急忙回手按住布料，随后红着脸回望，街灯映亮她的侧脸。',
    '从栏杆内侧拍三分之四背面，取回望和按布动作。',
  ],
  27:[
    '角色主动贴近橱窗摆出展示姿势，曲膝压近玻璃。她在玻璃上呵出一团雾，指尖划过雾气，隔着红光直视镜头。',
    '从橱窗外正面取景，保留玻璃上的手和曲膝。',
  ],
  29:[
    '角色俯身贴近球桌，握杆瞄准时故意抬高一侧胯。她在出杆前停住，抬眼挑眉，露出邀请对方靠近的笑。',
    '沿台呢侧拍，取持杆、贴桌姿势和抬眼。',
  ],
  31:[
    '红酒洒到角色的锁骨下方。她坐在酒桶边，仰起下巴用指腹抹去酒迹，再把染红的指尖送到唇边。',
    '从酒桶旁取半身，拍到唇、湿痕和手。',
  ],
  32:[
    '角色戴着耳机随鼓点慢慢转胯，顺手将垂落的耳机线从胸前拨开。她闭眼轻喘，窗外霓虹在唱片上转动。',
    '从唱机一端侧拍，取上身、手和转胯动作。',
  ],
  34:[
    '角色拨开浴帘走进热雾，抬手绞起湿发。她侧身将水珠从腿上拂去，再回头抿嘴一笑。',
    '从浴帘内侧拍中景，取回望、抬手和腿部动作。',
  ],
  36:[
    '角色背身举起双手，贴着透光幕慢慢伸展身体。她从肩上回望，舞台灯沿背部移动，她抬起一只脚尖。',
    '从幕侧横拍全身，让轮廓和回望的侧脸同时可见。',
  ],
  39:[
    '角色坐在铺满花瓣的浴池边，捏起一片花瓣沿肩头向下滑。她收起一条腿，脸颊微红，仰头对着镜头笑。',
    '从池沿斜俯拍，取仰起的脸、拿花瓣的手和膝。',
  ],
};

export const PROPERTY_CARDS=Object.fromEntries(Object.entries(propertyPhotography).map(([id,[photoPrompt,framing]])=>
  [id,{...BOARD[id],photoPrompt,photoCoverage:{default:framing}}]));
export const isCustomProperty=id=>/^property-[1-9]\d{0,5}$/.test(id);

export function propertyCardAt(settings,id) {
  const card=Object.hasOwn(PROPERTY_CARDS,id)?PROPERTY_CARDS[id]:null;
  const entries=settings?.propertyCards;
  const changes=entries&&Object.hasOwn(entries,id)?entries[id]:null;
  if(!card&&changes&&isCustomProperty(id))return {type:'property',icon:'door',...changes};
  return card&&changes?{...card,...changes,photoCoverage:{...card.photoCoverage,...changes.photoCoverage}}:card;
}

export const tileAt = (state, position) => {
  const index=state.boardOrder?.[position]??position;
  const tile=state.settings?.specialTiles?.[index]??propertyCardAt(state.settings,index)??BOARD[index];
  if(tile?.type==='start'&&state.settings?.startBonus!==undefined&&state.settings.startBonus!==START_BONUS){
    return {...tile,hint:'经过领 '+money(state.settings.startBonus)};
  }
  return tile;
};
export const rentMultiplier = state => lastRound(state)===LEGACY_LAST_ROUND
  ? 1 : 1 + Math.floor((state.round-1)/7);
export const MAX_PROPERTY_LEVEL = 3;
export const propertyLevel = (state, position) => state.parcels[position]?.level??1;
export const upgradePrice = (state, position) => Math.ceil(tileAt(state,position).price/2);
export const propertyValue = (state, position) => tileAt(state,position).price+
  (propertyLevel(state,position)-1)*upgradePrice(state,position);
export const rentAt = (state, position, level = propertyLevel(state,position)) =>
  Math.round((tileAt(state,position)?.rent??0)*(1+(level-1)/2)*rentMultiplier(state));

function shuffle(deck,seed) {
  let random = seed >>> 0;
  for (let i = deck.length - 1; i > 0; i--) {
    random = (Math.imul(random, 1664525) + 1013904223) >>> 0;
    const j = Math.floor(random / 2 ** 32 * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}
export function shuffleBoard(seed,settings) {
  const order = BOARD.map((_, i) => i);
  const movable = order.filter(i => !FIXED_TILES.includes(i));
  const deck=shuffle([...movable],seed);
  movable.forEach((position, i) => { order[position] = deck[i]; });
  const custom=Object.keys(settings?.propertyCards??{}).filter(id=>isCustomProperty(id)&&!settings.disabledProperties?.includes(id));
  if(custom.length){
    const available=movable.filter(position=>Object.hasOwn(PROPERTY_CARDS,order[position])&&!settings.specialTiles?.[order[position]]);
    shuffle(available,seed^0x72c44a69);
    shuffle(custom,seed^0x32bb83a1).slice(0,available.length).forEach((id,index)=>{order[available[index]]=id;});
  }
  return order;
}

export const RIVAL_SEATS = ['lan', 'fei', 'rin'];
export const STATIONS = {
  hospital: { name: '后台护理室', tile: 10, fee: HOSPITAL_FEE, status: '后台休养', release: '提前复工' },
  police: { name: '会所风纪室', tile: 30, fee: 90, status: '暂时留置', release: '付费解禁' }
};
export const stationFor = (state,key) => ({...STATIONS[key],name:tileAt(state,STATIONS[key].tile).name});
export const FATES = {
  injury: { title: '后台滑倒', scene: '搬箱的人刚拖完地。你在拐角滑了一跤，领班扶你去护理室。', station: 'hospital', detail: '前往护理室。下回合可付费复工、休养一轮，或免费掷骰，掷出 6 即可离开。' },
  patrol: { title: '临时核验', scene: '路口的风纪员招了招手，要你到值班室核对通行凭证。', station: 'police', detail: '前往风纪室。下回合可付费解禁、停留一轮，或免费掷骰，掷出 6 即可离开。' },
  reward: { title: '票房结余', scene: '票房清点完最后一批座位，把多收的一份分账拨给了你。', amount: 75 },
  deposit: { title: '押金退回', scene: '器材室点完归还的灯架，把押金装进信封交还。', amount: 50 },
  overtime: { title: '深夜补贴', scene: '你帮忙守到最后一班车，领班补了一笔夜班工钱。', amount: 30 },
  favor: { title: '裁缝的谢礼', scene: '你曾帮裁缝追回一卷布。她见天色冷，从库里给你找了一件备用浴袍。', item: 'robe' },
  fine: { title: '营业罚款', scene: '散场时间记错了半小时，罚单已经递到手里。', amount: -55 },
  breakage: { title: '玻璃杯赔款', scene: '餐车急转弯时，托盘上一排杯子摔了。你的名字写在借用单上。', amount: -35 },
  stallFee: { title: '摊位补缴', scene: '街区调了夜间摊位线，收款员来补收今晚的差额。', amount: -45 },
  lightingFee: { title: '临时检修费', scene: '共用灯带突然熄灭，电工换了线，账单按商户分摊。', amount: -65 },
  exemptionGift: { title:'留档免责', scene:'风纪员把盖章的免责卡递给你。', item:'exemption' },
  medicalGift: { title:'后台补给', scene:'护理员交给你一包应急用品。', item:'medical' },
};
export const LEGACY_TILES = [0, 1, 2, 3, 4, 5, 6, 20, STUDIO, OWN_ROOM, 15, 17, 16, 26, 27, 31];

export const ITEMS = {
  inspect: { name: '拆机关券', price: 50, icon: 'scan', category: 'defense', description: '消耗一张券拆掉此格的一处机关或陷阱，再继续处理落点。' },
  robe: { name: '备用浴袍', price: 45, icon: 'shirt', category: 'defense', description: '付租时挡下一次窃衣机关，也能自动挡下绊衣线。' },
  remote: { name: '遥控震动器', price: 55, icon: 'radio', category: 'defense', description: '双方掷骰后亮骰前使用，直接赢下这场盲骰。同场只生效一次。' },
  clip: { name: '顺手夹', price: 20, icon: 'coins', category: 'nearby', description: '向同格一位对手拿走最多 $35，以对方手头现金为限。' },
  hook: { name: '神之手', price: 28, icon: 'shirt', category: 'nearby', description: '直接取走同格对手最外层的一件衣物。原主可按当票上的价格赎回。' },
  snare: { name: '零钱绊扣', price: 30, icon: 'lock', category: 'trap', description: '放在当前格。下一位停在这里的对手向你转最多 $45，以对方手头现金为限。' },
  tripwire: { name: '绊衣线', price: 28, icon: 'bolt', category: 'trap', description: '放在当前格。下一位停在这里的对手掉落一件外层衣物，由你持有，原主可按基础价赎回。备用浴袍可挡。' },
  pass: { name: '近路通行证', price: 22, icon: 'fast', category: 'self', description: '下次掷骰前进步数加 2，投出 6 点仍然加掷一次。' },
  patch: { name: '补衣包', price: 22, icon: 'hospital', category: 'self', description: '修补一件已损失、仍可修补的衣物。已出当的衣物需要赎回。' },
  coupon: { name: '折租券', price: 25, icon: 'tickets', category: 'self', description: '下次付租时减免当期租金的 25%，减免额向上取整，拒拍费另计。' },
  fixedDie: {name:'遥控骰子',price:65,icon:'dice',category:'self',description:'指定自己下一次移动投掷为 1 至 6 点。'},
  doubleDie: {name:'双持骰子',price:45,icon:'dice',category:'self',description:'下一次移动投两颗骰子，按合计点数前进。'},
  fakeDie: {name:'假骰子',price:65,icon:'dice',category:'target',description:'选一位对手，其接下来两次移动投掷各为 1 至 3 点。被限制的移动骰道具顺延。'},
  exemption: {name:'免责卡',price:35,icon:'shield',category:'defense',description:'因事件即将进入风纪室时自动消耗一张，留在触发格。'},
  medical: {name:'医疗包',price:35,icon:'hospital',category:'defense',description:'因事件即将进入护理室时自动消耗一个，留在触发格。'},
  aphrodisiac: {name:'媚药',price:65,icon:'spark',category:'nearby',description:'对同格对手使用。对方下次常规回合触发自慰事件并跳过行动，相册收录一张照片。'},
  camera: {name:'照相机',price:95,icon:'camera',category:'nearby',description:'给同格对手拍一张走光照，采用当前地块提示词。相机可保留，占用当夜主动道具额度。'},
};
export function fateDetail(card,state,itemCatalog=ITEMS) {
  if(card.station){
    const name=state?stationFor(state,card.station).name:STATIONS[card.station].name;
    if(card.detail&&name===STATIONS[card.station].name)return card.detail;
    return '前往'+name+'。';
  }
  if(card.detail)return card.detail;
  if(card.clothes)return '失去一件外层衣物，可用补衣包修复。';
  if(card.item)return '获得 '+itemCatalog[card.item].name+' ×1。';
  if(card.amount<0)return '应付 '+money(-card.amount)+'，现金不足时先筹款。';
  return '收到 '+money(card.amount)+'。';
}

export const COMMANDS = {
  noir: { name: '换上黑蕾丝', price: 80 },
  rouge: { name: '换上红缎礼服', price: 80 },
  strip: { name: '脱下一件衣装', price: 95 }
};

export const LOOKS = { signature: '角色常服', noir: '黑蕾丝', rouge: '红缎礼服' };
export const TRAPS = {
  strip: { name: '窃衣机关', cost: 45, description:'访客失去一件衣物，由地主持有。拆机关券和备用浴袍可抵挡。' },
  rope: { name: '绳索陷阱', cost: 65, description:'访客停在此格时被囚禁，跳过下次行动。地主经过时可提前进入囚禁事件。拆机关券可拆除。' },
};
export const CONFINEMENT_FEE=200;
export const CONFINEMENT_POSES=['suspended','seated','side-kneel','side-recline','leaning'];

export const EVENT_CHOICES = {
  buyInspect: { label: '花 $50 买拆机关券', detail: '现金 −$50 · 拆机关券 +1', price: 50, item: 'inspect' },
  buyRemote: { label: '花 $55 买遥控震动器', detail: '现金 −$55 · 遥控震动器 +1', price: 55, item: 'remote' },
  gamble: { label: '押一件衣装赢拆机关券', detail: '各掷一颗骰子，比点数。赢得拆机关券 · 平局保留衣装 · 输脱一件', clothes: true },
  show: { label: '接更衣加演', detail: '衣装 −1 · 现金 +$300', clothes: true, income: 300 },
  tip: { label: '收后台红包', detail: '现金 +$35', income: 35 },
  cleanUp: { label: '帮忙收台', detail: '现金 +$20', income: 20 },
  runner: { label: '送交接清单', detail: '现金 +$30', income: 30 },
  boxOffice: { label: '核对票据', detail: '现金 +$45', income: 45 },
  inspectDeal: { label: '买折价拆机关券', detail: '现金 −$30 · 拆机关券 +1', price: 30, item: 'inspect' },
  remoteDeal: { label: '买折价遥控器', detail: '现金 −$35 · 遥控震动器 +1', price: 35, item: 'remote' },
  robeDeal: { label: '买折价浴袍', detail: '现金 −$25 · 备用浴袍 +1', price: 25, item: 'robe' },
  collectClip: { label: '领一枚顺手夹', detail: '顺手夹 +1', item: 'clip' },
  snareDeal: { label: '买折价零钱绊扣', detail: '现金 −$18 · 零钱绊扣 +1', price: 18, item: 'snare' },
  collectPatch: { label: '领一份补衣包', detail: '补衣包 +1', item: 'patch' },
  repairGift: { label: '请裁缝补衣', detail: '免费修补一件未出当的衣物', repair: true },
  collectRobe: { label: '带走备用浴袍', detail: '备用浴袍 +1', item: 'robe' },
  collectExemption: {item:'exemption'},
  collectMedical: {item:'medical'},
};
export const CHANCE_CARDS = {
  coatCheck: { title: '寄衣柜交班', scene: '老领班在清点寄衣牌。柜台上放着一张免责卡，也可以选帮忙领工钱或买一件折价浴袍。', choices: ['cleanUp','robeDeal','collectExemption'] },
  testCounter: { title: '收摊前的拆机关券', scene: '店主正把新到的货搬进库房。一张折价拆机关券和一份搬箱工钱摆在账台上。', choices: ['inspectDeal','cleanUp'] },
  stageCall: { title: '临时加演', scene: '最后一场差一个更衣节目。台前有出场费，台后也有人等你送交接清单。', choices: ['show','runner'] },
  lastTable: { title: '楼下开盅', scene: '楼下只剩一桌骰局，奖品是一张拆机关券。柜台也有同款在售。', choices: ['gamble','inspectDeal'] },
  loadingDock: { title: '后台送单', scene: '送货员要赶末班车。你可以替她交一趟清单，也可以按交接价挑走一件遥控器。', choices: ['runner','remoteDeal'] },
  hemming: { title: '针线箱还开着', scene: '裁缝收工前还能补一件衣服。柜边还备着补衣包、医疗包和给帮手的小费。', choices: ['repairGift','collectPatch','cleanUp','collectMedical'] },
  lostFound: { title: '清点失物柜', scene: '失物柜里留着一件浴袍和一枚顺手夹。领班还缺人把旧寄存票归档。', choices: ['collectRobe','collectClip','cleanUp'] },
  ticketCheck: { title: '票房对账', scene: '收银机和票根差了一行。会对账的可以领工钱，也可以直接买一张折价拆机关券。', choices: ['boxOffice','inspectDeal'] },
  equipment: { title: '道具换箱', scene: '最后一箱道具要腾地方。浴袍、遥控器和零钱绊扣都在打折。', choices: ['robeDeal','remoteDeal','snareDeal'] },
  greenRoom: { title: '谢幕后的休息厅', scene: '领班留下一个后台红包，旁边一群人还想用拆机关券做彩头，再开一局。', choices: ['tip','gamble'] }
};

export function rule(condition, message) {
  if (!condition) throw new Error(message);
}

export const TITLE = '色欲垄断';
export const SEATS = [PLAYER, ...RIVAL_SEATS];
export const LEVELS = ['全穿', '内衬', '内衣', '内裤', '半裸', '全裸'];
export const PIECES = ['上装', '下装', '胸罩', '内裤', '遮身布'];
export const LEVEL_TEXT = ['全套出席服装', '脱去上装，保留下装和内衬', '脱去上下装，保留胸罩与内裤', '仅穿内裤', '仅余几片布遮身', '身上没有衣物'];
const rivalWardrobe = { pieces:PIECES, levels:LEVELS, descriptions:LEVEL_TEXT };
const playerWardrobe = {
  pieces:[PIECES[0],PIECES[1],'内搭背心',...PIECES.slice(3)],
  levels:[...LEVELS.slice(0,2),'背心与内裤',...LEVELS.slice(3)],
  descriptions:[LEVEL_TEXT[0],'脱去上装，保留下装、内搭背心和内裤','脱去上下装，保留内搭背心和内裤',...LEVEL_TEXT.slice(3)],
};
export const wardrobeFor = id => id===PLAYER?playerWardrobe:rivalWardrobe;
export const HOUSE = 'bank';
export const STAFF = {
  lan: { persona: '谨慎、羞涩，重视信誉，说话简短。', appearance: 'adult woman, long dark brown hair, amber eyes', threshold: 45 },
  fei: { persona: '大胆、外向，乐于冒险，喜欢谈生意。', appearance: 'adult woman, wavy auburn hair, green eyes', threshold: 78 },
  rin: { persona: '冷静、矜持，善于计算，先衡量风险。', appearance: 'adult woman, short silver hair, grey eyes', threshold: 55 },
  player: { persona: '会所的独立经营者。', appearance: 'adult club proprietor in formal evening attire', threshold: 60 }
};
export const SERVICES = {
  company: { name: '私密陪侍', price: 90 },
  intimate: { name: '亲密侍奉', price: 145 }
};
export function thresholdFor(persona, fallback) {
  const text = String(persona || '');
  const shy = (text.match(/害羞|羞涩|保守|内向|拘谨|敏感|腼腆|矜持|shy|reserved/gi) || []).length;
  const bold = (text.match(/大胆|外向|开放|热情|放纵|冒险|奔放|自信|bold|outgoing/gi) || []).length;
  if (!text.trim()) return fallback;
  let hash = 0;
  for (const c of text) hash = (Math.imul(hash, 31) + c.charCodeAt(0)) >>> 0;
  return Math.max(22, Math.min(95, 57 + hash % 13 - 6 + (bold - shy) * 10));
}
