/* ============================================================
 * 学途十二载 · 数据层
 * 科目 / 课标知识点 / 题库 / 课余活动 / 成长事件 / 升学结局
 * 全部为原创整理，仅用于成长模拟，不替代真实教材与考试大纲
 * ============================================================ */
(function () {
  'use strict';

  const SUBJECTS = {
    chinese:   { name: '语文', icon: '语', color: '#e76f51', soft: '#fdebe4' },
    math:      { name: '数学', icon: '数', color: '#238b82', soft: '#e0f3ef' },
    english:   { name: '英语', icon: '英', color: '#3d72d9', soft: '#e7eefc' },
    science:   { name: '科学', icon: '科', color: '#4f9d5d', soft: '#e8f5ea' },
    morality:  { name: '道法', icon: '德', color: '#a45cb0', soft: '#f3e8f6' },
    pe:        { name: '体育', icon: '体', color: '#e08a00', soft: '#fff1d9' },
    physics:   { name: '物理', icon: '物', color: '#4361ee', soft: '#e8ecfd' },
    chemistry: { name: '化学', icon: '化', color: '#dd5c1c', soft: '#fdeee4' },
    biology:   { name: '生物', icon: '生', color: '#2f9e44', soft: '#e6f4e9' },
    history:   { name: '历史', icon: '史', color: '#9c6644', soft: '#f3eae3' },
    geography: { name: '地理', icon: '地', color: '#1971c2', soft: '#e4f0fb' },
    politics:  { name: '政治', icon: '政', color: '#c2255c', soft: '#fbe7ef' }
  };

  const GRADE_LABEL = ['', '一年级', '二年级', '三年级', '四年级', '五年级', '六年级',
    '初一', '初二', '初三', '高一', '高二', '高三'];
  const GRADE_SHORT = ['', '小一', '小二', '小三', '小四', '小五', '小六',
    '初一', '初二', '初三', '高一', '高二', '高三'];
  const SEMESTER = { 1: '上学期', 2: '下学期' };
  const WEEKS_PER_TERM = 4;

  const STAGES = {
    primary: { id: 'primary', name: '小学', sub: '六年 · 打基础', icon: '🎒', color: '#f08c00' },
    junior:  { id: 'junior',  name: '初中', sub: '三年 · 迎中考', icon: '📘', color: '#2a9d8f' },
    senior:  { id: 'senior',  name: '高中', sub: '三年 · 战高考', icon: '🎓', color: '#4361ee' }
  };

  function stageOf(grade) {
    if (grade <= 6) return 'primary';
    if (grade <= 9) return 'junior';
    return 'senior';
  }

  /* 各年级学习科目（高中 10-12 由选科动态生成） */
  const GRADE_SUBJECTS = {
    1:  ['chinese', 'math', 'science', 'morality', 'pe'],
    2:  ['chinese', 'math', 'science', 'morality', 'pe'],
    3:  ['chinese', 'math', 'english', 'science', 'morality', 'pe'],
    4:  ['chinese', 'math', 'english', 'science', 'morality', 'pe'],
    5:  ['chinese', 'math', 'english', 'science', 'morality', 'pe'],
    6:  ['chinese', 'math', 'english', 'science', 'morality', 'pe'],
    7:  ['chinese', 'math', 'english', 'biology', 'history', 'geography', 'morality', 'pe'],
    8:  ['chinese', 'math', 'english', 'physics', 'biology', 'history', 'geography', 'morality', 'pe'],
    9:  ['chinese', 'math', 'english', 'physics', 'chemistry', 'history', 'morality', 'pe'],
    10: ['chinese', 'math', 'english', 'physics', 'history', 'chemistry', 'biology', 'politics', 'geography'],
    11: ['chinese', 'math', 'english', 'physics', 'history', 'chemistry', 'biology', 'politics', 'geography'],
    12: ['chinese', 'math', 'english', 'physics', 'history', 'chemistry', 'biology', 'politics', 'geography']
  };

  const HIGH_SUBJECT_POOL = ['physics', 'history', 'chemistry', 'biology', 'politics', 'geography'];

  /* 考试分值表 */
  const EXAM_SCHEMES = {
    primary: { type: 'full100' },
    junior:  { type: 'full100' },
    zhongkao: [
      { id: 'chinese', full: 120 }, { id: 'math', full: 120 }, { id: 'english', full: 120 },
      { id: 'physics', full: 80 }, { id: 'chemistry', full: 60 },
      { id: 'morality', full: 60 }, { id: 'history', full: 60 }, { id: 'pe', full: 80 }
    ],
    gaokao: [
      { id: 'chinese', full: 150 }, { id: 'math', full: 150 }, { id: 'english', full: 150 },
      { id: 'first', full: 100 }, { id: 'e1', full: 100 }, { id: 'e2', full: 100 }
    ]
  };

  /* ============================================================
   * 考区（省份）与难度
   * 高考模式按 2026 年前后主流方案归纳为三类：
   *   '312' 新高考 3+1+2 · '33' 新高考 3+3 · 'old' 传统文理分科
   * 说明：各省高考参考线、中考总分与分值均为「示意值」，仅用于游戏内的
   * 成长模拟，不是官方数据；实际政策与分数线请以各省教育考试院当年公布为准。
   * ============================================================ */
  const GAOKAO_MODES = {
    '312': { id: '312', name: '新高考 3+1+2', short: '3+1+2', desc: '语文、数学、英语各 150 分；首选科目（物理 / 历史）100 分；再选两科各 100 分；总分 750。' },
    '33': { id: '33', name: '新高考 3+3', short: '3+3', desc: '语文、数学、英语各 150 分；从 6 科中任选 3 科（每科 100 分；上海每科 70 分）；总分 750（上海 660）。' },
    'old': { id: 'old', name: '传统文理分科', short: '文理分科', desc: '语文、数学、英语各 150 分；文科考文综（政史地 300 分），理科考理综（物化生 300 分）；总分 750。' }
  };

  const ZK_SUBJECT_IDS = ['chinese', 'math', 'english', 'physics', 'chemistry', 'morality', 'history', 'pe'];
  const ZK_WEIGHTS = [0.16, 0.16, 0.16, 0.12, 0.09, 0.10, 0.10, 0.11];

  /* 按「中考总分」把分值示意分配到 8 个计分科目（语数英为主，理化道历体为辅） */
  function buildZkScheme(total) {
    let used = 0;
    return ZK_SUBJECT_IDS.map(function (id, i) {
      if (i === ZK_SUBJECT_IDS.length - 1) return { id: id, full: total - used };
      const full = Math.round(total * ZK_WEIGHTS[i]);
      used += full;
      return { id: id, full: full };
    });
  }

  /* 各省考区
   * mode：高考模式；lines：高考参考线 [特招/一本线, 本科线, 专科线]
   *   3+1+2 与传统文理：lines.p 为物理类 / 理科，lines.h 为历史类 / 文科
   *   3+3：lines.a 为综合
   * zk：中考总分（各科按 ZK_WEIGHTS 示意分配）；subFull：3+3 选考单科满分（默认 100）
   */
  const PROVINCES = [
    /* ---- 新高考 3+3 ---- */
    { id: 'beijing', name: '北京', mode: '33', zk: 660, lines: { a: [519, 430, 120] }, note: '选考 6 选 3，不分文理。' },
    { id: 'tianjin', name: '天津', mode: '33', zk: 800, lines: { a: [562, 475, 160] }, note: '选考 6 选 3，不分文理。' },
    { id: 'shanghai', name: '上海', mode: '33', zk: 750, subFull: 70, lines: { a: [503, 403, 100] }, note: '上海选考科目每科 70 分，高考总分 660。' },
    { id: 'zhejiang', name: '浙江', mode: '33', zk: 650, lines: { a: [592, 492, 275] }, note: '浙江 7 选 3 中的「技术」科目在本作中简化省略。' },
    { id: 'shandong', name: '山东', mode: '33', zk: 750, lines: { a: [521, 444, 150] }, note: '选考 6 选 3，不分文理。' },
    { id: 'hainan', name: '海南', mode: '33', zk: 910, lines: { a: [473, 402, 208] }, note: '海南实际采用标准分 900 分制，本作简化为 750 分制，参考线已按比例折算。' },
    /* ---- 新高考 3+1+2 ---- */
    { id: 'hebei', name: '河北', mode: '312', zk: 650, lines: { p: [506, 448, 200], h: [521, 449, 200] } },
    { id: 'shanxi', name: '山西', mode: '312', zk: 730, lines: { p: [507, 419, 150], h: [519, 446, 150] } },
    { id: 'neimenggu', name: '内蒙古', mode: '312', zk: 650, lines: { p: [490, 375, 160], h: [515, 418, 160] } },
    { id: 'liaoning', name: '辽宁', mode: '312', zk: 760, lines: { p: [510, 368, 150], h: [510, 400, 150] } },
    { id: 'jilin', name: '吉林', mode: '312', zk: 650, lines: { p: [488, 345, 150], h: [488, 369, 150] } },
    { id: 'heilongjiang', name: '黑龙江', mode: '312', zk: 660, lines: { p: [480, 360, 160], h: [486, 410, 160] } },
    { id: 'jiangsu', name: '江苏', mode: '312', zk: 740, lines: { p: [520, 462, 220], h: [530, 478, 220] } },
    { id: 'anhui', name: '安徽', mode: '312', zk: 750, lines: { p: [514, 465, 200], h: [512, 462, 200] } },
    { id: 'fujian', name: '福建', mode: '312', zk: 800, lines: { p: [518, 449, 220], h: [519, 431, 220] } },
    { id: 'jiangxi', name: '江西', mode: '312', zk: 740, lines: { p: [520, 448, 240], h: [532, 463, 240] } },
    { id: 'henan', name: '河南', mode: '312', zk: 700, lines: { p: [535, 427, 185], h: [545, 471, 185] } },
    { id: 'hubei', name: '湖北', mode: '312', zk: 680, lines: { p: [525, 437, 200], h: [530, 432, 200] } },
    { id: 'hunan', name: '湖南', mode: '312', zk: 720, lines: { p: [481, 422, 200], h: [496, 438, 200] } },
    { id: 'guangdong', name: '广东', mode: '312', zk: 830, lines: { p: [539, 442, 160], h: [539, 428, 160] } },
    { id: 'guangxi', name: '广西', mode: '312', zk: 750, lines: { p: [475, 371, 180], h: [510, 400, 180] } },
    { id: 'chongqing', name: '重庆', mode: '312', zk: 750, lines: { p: [499, 427, 180], h: [506, 428, 180] } },
    { id: 'sichuan', name: '四川', mode: '312', zk: 710, lines: { p: [520, 438, 150], h: [533, 458, 150] } },
    { id: 'guizhou', name: '贵州', mode: '312', zk: 750, lines: { p: [482, 380, 180], h: [505, 442, 180] } },
    { id: 'yunnan', name: '云南', mode: '312', zk: 700, lines: { p: [505, 415, 200], h: [535, 465, 200] } },
    { id: 'shaanxi', name: '陕西', mode: '312', zk: 700, lines: { p: [505, 422, 150], h: [520, 449, 150] } },
    { id: 'gansu', name: '甘肃', mode: '312', zk: 740, lines: { p: [488, 370, 160], h: [502, 421, 160] } },
    { id: 'qinghai', name: '青海', mode: '312', zk: 730, lines: { p: [425, 340, 150], h: [470, 400, 150] } },
    { id: 'ningxia', name: '宁夏', mode: '312', zk: 730, lines: { p: [455, 385, 150], h: [505, 430, 150] } },
    /* ---- 传统文理分科 ---- */
    { id: 'xinjiang', name: '新疆', mode: 'old', zk: 800, lines: { p: [405, 310, 140], h: [445, 340, 140] }, note: '传统文理分科：文科考文综，理科考理综。' },
    { id: 'xizang', name: '西藏', mode: 'old', zk: 750, lines: { p: [400, 310, 140], h: [440, 330, 140] }, note: '传统文理分科：文科考文综，理科考理综。' }
  ];

  const DEFAULT_PROVINCE = 'jiangsu';
  const DEFAULT_DIFFICULTY = 'standard';

  function provinceById(id) {
    return PROVINCES.filter(function (p) { return p.id === id; })[0] || PROVINCES.filter(function (p) { return p.id === DEFAULT_PROVINCE; })[0];
  }

  function zkSchemeOf(prov) { return buildZkScheme(prov.zk); }

  /* 3+3 选考单科满分（上海 70，其余 100） */
  function subFullOf(prov) { return prov.mode === '33' ? (prov.subFull || 100) : 100; }

  /* 高考总分：3+3 为 450 + 3×选考单科满分（上海 660），其余 750 */
  function gaokaoFull(prov) { return prov.mode === '33' ? 450 + 3 * subFullOf(prov) : 750; }

  /* 取对应科类的高考参考线 [特招/一本线, 本科线, 专科线] */
  function gaokaoLinesFor(prov, first) {
    if (prov.mode === '33') return prov.lines.a;
    if (prov.mode === 'old') return first === 'arts' ? prov.lines.h : prov.lines.p;
    return first === 'history' ? prov.lines.h : prov.lines.p;
  }

  function lineLabelFor(prov, first) {
    if (prov.mode === '33') return '综合';
    if (prov.mode === 'old') return first === 'arts' ? '文科' : '理科';
    return first === 'history' ? '历史类' : '物理类';
  }

  function defaultTrackFor(mode) {
    if (mode === '33') return { first: null, electives: ['physics', 'chemistry', 'biology'] };
    if (mode === 'old') return { first: 'science', electives: [] };
    return { first: 'physics', electives: ['chemistry', 'biology'] };
  }

  /* 把任意选科记录清洗成当前高考模式下合法的组合 */
  function sanitizeTrack(mode, tr) {
    tr = tr || {};
    const pool = HIGH_SUBJECT_POOL;
    const candidates = [];
    [tr.first].concat(Array.isArray(tr.electives) ? tr.electives : []).forEach(function (x) {
      if (pool.indexOf(x) !== -1 && candidates.indexOf(x) === -1) candidates.push(x);
    });
    if (mode === '312') {
      let first = 'physics';
      if (tr.first === 'history') first = 'history';
      else if (tr.first !== 'physics') first = candidates.indexOf('physics') !== -1 ? 'physics' : (candidates.indexOf('history') !== -1 ? 'history' : 'physics');
      const els = candidates.filter(function (x) { return x !== first && x !== 'physics' && x !== 'history'; }).slice(0, 2);
      ['chemistry', 'biology'].forEach(function (x) { if (els.length < 2 && els.indexOf(x) === -1) els.push(x); });
      return { first: first, electives: els };
    }
    if (mode === '33') {
      const els = candidates.slice(0, 3);
      ['physics', 'chemistry', 'biology'].forEach(function (x) { if (els.length < 3 && els.indexOf(x) === -1) els.push(x); });
      return { first: null, electives: els };
    }
    const first = (tr.first === 'arts' || tr.first === 'history' || tr.first === 'politics') ? 'arts' : 'science';
    return { first: first, electives: [] };
  }

  /* 三档难度：影响掌握度增长、精力消耗、考试发挥与随机波动 */
  const DIFFICULTIES = {
    easy: {
      id: 'easy', name: '轻松', icon: '🌱', color: '#2f9e6e',
      desc: '掌握度 ×1.25 · 考试发挥 +3 · 精力消耗 ×0.85 · 波动更小',
      tag: '想轻松读完 12 年、看完全部剧情',
      studyGain: 1.25, examBias: 3, variance: 2.6, energyCost: 0.85,
      activityGain: 1.12, activityCost: 0.85, recharge: 1.15, autoCorrect: 1.08
    },
    standard: {
      id: 'standard', name: '标准', icon: '⚖️', color: '#238b82',
      desc: '掌握度与考试发挥按常规计算 · 波动 ±3.5',
      tag: '平衡的成长体验（推荐）',
      studyGain: 1, examBias: 0, variance: 3.5, energyCost: 1,
      activityGain: 1, activityCost: 1, recharge: 1, autoCorrect: 1
    },
    hard: {
      id: 'hard', name: '硬核', icon: '🔥', color: '#d2593b',
      desc: '掌握度 ×0.82 · 考试发挥 −2 · 精力消耗 ×1.15 · 波动更大',
      tag: '挑战：每一分都靠规划与坚持',
      studyGain: 0.82, examBias: -2, variance: 4.8, energyCost: 1.15,
      activityGain: 0.9, activityCost: 1.15, recharge: 0.85, autoCorrect: 0.9
    }
  };
  const DIFFICULTY_ORDER = ['easy', 'standard', 'hard'];

  /* ============================================================
   * 课标知识点（按学段划分，用于「课堂」弹窗的知识卡）
   * ============================================================ */
  const TOPIC_CARDS = {
    chinese: [
      { min: 1, max: 2, name: '汉语拼音', points: '声母 23 个、韵母 24 个、整体认读音节 16 个；标调口诀：有 a 找 a，没 a 找 o、e，i、u 并列标在后。' },
      { min: 1, max: 2, name: '识字写字', points: '先看笔顺再动笔：从上到下、从左到右、先外后内；偏旁表义，形声字「形旁管意思、声旁提示音」。' },
      { min: 1, max: 2, name: '看图写话', points: '写清四要素：时间、地点、人物、事情；再补一句「心里怎么想」，一句话就生动了。' },
      { min: 1, max: 2, name: '朗读与背诵', points: '长句子注意停顿，不添字、不漏字；背古诗先想画面，再记诗句，会轻松很多。' },
      { min: 3, max: 4, name: '阅读理解', points: '中心句常在段首或段尾；概括段意用「谁 + 做什么 + 结果怎样」最稳妥。' },
      { min: 3, max: 4, name: '习作起步', points: '观察日记要调动五感；写事按「起因—经过—结果」展开，重点部分多写两步。' },
      { min: 3, max: 4, name: '修辞手法', points: '比喻找「本体 + 喻词 + 喻体」；拟人把物当人写；排比至少三个结构相似的句子。' },
      { min: 3, max: 4, name: '古诗积累', points: '读诗先看题目和作者，再抓意象（月、柳、雁…），最后体会情感。' },
      { min: 5, max: 6, name: '说明文阅读', points: '常见说明方法：举例子、列数字、作比较、打比方；作用是「具体、准确、突出地说明某特点」。' },
      { min: 5, max: 6, name: '记叙文写作', points: '六要素要全；用细节代替「很好」「很开心」；结尾点题，升华要自然。' },
      { min: 5, max: 6, name: '文言启蒙', points: '先借助注释读通，再联系上下文猜词义；「之、其、而、以」是高频虚词。' },
      { min: 5, max: 6, name: '名著阅读', points: '《西游记》重人物与情节；《水浒传》记人物绰号与典型事件；《三国演义》理清势力与战役。' },
      { min: 7, max: 9, name: '现代文阅读', points: '赏析题公式：手法 + 内容 + 效果 + 情感；作用题从内容和结构两方面答。' },
      { min: 7, max: 9, name: '文言文阅读', points: '翻译坚持「留、删、补、换、调」；先判断句式（判断、被动、倒装、省略），再逐词落实。' },
      { min: 7, max: 9, name: '议论文写作', points: '论点是灵魂，论据要典型，论证讲逻辑；分论点之间最好并列或递进，不交叉重复。' },
      { min: 7, max: 9, name: '古诗赏析', points: '意象 → 画面 → 手法 → 情感；注意诗眼、典故和虚实结合。' },
      { min: 10, max: 12, name: '论述类文本', points: '先看选项再回文定位；警惕「偷换概念、无中生有、因果倒置、以偏概全」四类陷阱。' },
      { min: 10, max: 12, name: '文学类文本', points: '小说看人物、情节、环境三要素；散文抓「形散神聚」的线索与主旨。' },
      { min: 10, max: 12, name: '古诗文', points: '断句先看主谓宾和虚词；翻译做到字字落实、语句通顺；情感题要结合注释与背景。' },
      { min: 10, max: 12, name: '高考作文', points: '审题抓关键词与任务指令；立意求准求深；结构可用「引—议—联—结」，标题要亮。' }
    ],
    math: [
      { min: 1, max: 2, name: '20 以内加减法', points: '凑十法：看大数、拆小数；退位减用「破十法」。进位加、退位减都要从个位算起。' },
      { min: 1, max: 2, name: '认识图形与时间', points: '长方形对边相等，正方形四边相等；时针走一大格是 1 小时，分针走一小格是 1 分钟。' },
      { min: 1, max: 2, name: '表内乘法', points: '乘法是求「几个相同加数的和」。一句口诀能写两道乘法算式。' },
      { min: 3, max: 4, name: '多位数乘除', points: '笔算乘法从个位乘起，满几十就向前一位进几；除法从高位除起，余数一定比除数小。' },
      { min: 3, max: 4, name: '面积与周长', points: '周长是「一周的长度」；面积是「面的大小」。长方形面积 = 长 × 宽，周长 =（长 + 宽）× 2。' },
      { min: 3, max: 4, name: '分数初步', points: '分数表示「整体平均分」；同分母分数相加减，分母不变，只算分子。' },
      { min: 5, max: 6, name: '简易方程', points: '等式两边同时加、减、乘、除同一个数（除数不为 0），等式仍成立；解完记得代入检验。' },
      { min: 5, max: 6, name: '分数与百分数', points: '分数乘除法先约分；百分数 = 分数 × 100%，「比谁多百分之几」要找准单位「1」。' },
      { min: 5, max: 6, name: '圆与圆柱', points: '圆周长 C = 2πr，面积 S = πr²；圆柱体积 = 底面积 × 高，侧面积 = 底面周长 × 高。' },
      { min: 7, max: 9, name: '有理数与整式', points: '同号相加取同号，异号相加取绝对值大的符号；去括号注意括号前的负号会让各项变号。' },
      { min: 7, max: 9, name: '方程与不等式', points: '解一元一次方程五步：去分母、去括号、移项、合并同类项、系数化为 1；不等式两边乘负数要变号。' },
      { min: 7, max: 9, name: '三角形与全等', points: '全等判定：SSS、SAS、ASA、AAS、HL（仅直角三角形）；三角形内角和 180°，外角等于不相邻两内角和。' },
      { min: 7, max: 9, name: '二次函数', points: 'y = ax² + bx + c 的顶点横坐标是 −b/(2a)；a > 0 开口向上，a < 0 开口向下。' },
      { min: 7, max: 9, name: '圆的性质', points: '垂径定理：垂直于弦的直径平分弦及弦所对的弧；同弧所对的圆周角等于圆心角的一半。' },
      { min: 7, max: 9, name: '相似与三角函数', points: 'sin A = 对边/斜边，cos A = 邻边/斜边，tan A = 对边/邻边；相似三角形对应边成比例。' },
      { min: 10, max: 12, name: '集合与函数', points: '交集取公共、并集取全部；函数三要素是定义域、对应关系、值域，先定义域后化简。' },
      { min: 10, max: 12, name: '三角函数', points: '同角关系 sin²α + cos²α = 1；和差角公式、二倍角公式要会正用与逆用。' },
      { min: 10, max: 12, name: '数列', points: '等差：aₙ = a₁ + (n−1)d，Sₙ = n(a₁+aₙ)/2；等比注意公比 q = 1 时要单独讨论。' },
      { min: 10, max: 12, name: '立体几何', points: '线面平行判定：平面外一条直线与平面内一条直线平行；法向量求二面角时注意角的范围。' },
      { min: 10, max: 12, name: '导数', points: 'f′(x₀) 是切线斜率；极值点先满足 f′(x₀) = 0，再判断两侧导数是否变号；恒成立问题常分离参数。' },
      { min: 10, max: 12, name: '概率统计', points: '互斥事件用加法，独立事件用乘法；二项分布期望 np，方差 np(1−p)；统计先看图再选题。' }
    ],
    english: [
      { min: 3, max: 4, name: '字母与拼读', points: '26 个字母分元音与辅音；常见字母组合 sh、ch、th、ee、oo 要整体记音。' },
      { min: 3, max: 4, name: '日常问候', points: 'How are you? — I’m fine, thank you. What’s your name? — My name is…' },
      { min: 3, max: 4, name: '一般现在时', points: '主语是第三人称单数时，动词要加 -s/-es；否定用 doesn’t + 动词原形。' },
      { min: 5, max: 6, name: '一般过去时', points: '规则动词加 -ed；不规则动词要背表。疑问句用 Did + 主语 + 动词原形。' },
      { min: 5, max: 6, name: '一般将来时', points: 'will + 动词原形表示预测或决定；be going to + 动词原形表示计划或有迹象要发生。' },
      { min: 5, max: 6, name: '阅读与写作', points: '阅读先读题干圈关键词，再回文定位；作文用连接词 first、then、finally 让顺序更清楚。' },
      { min: 7, max: 9, name: '时态体系', points: '现在完成时 have/has + done，强调过去对现在的影响；过去进行时 was/were + doing，强调某时正在进行。' },
      { min: 7, max: 9, name: '宾语与定语从句', points: '宾语从句用陈述语序；定语从句先行词指人用 who/that，指物用 which/that，关系词在从句中要充当成分。' },
      { min: 7, max: 9, name: '被动语态', points: '结构 be + 过去分词；注意时态和主谓一致，只有及物动词才有被动语态。' },
      { min: 7, max: 9, name: '完形与阅读', points: '完形先通读全文抓主旨，再结合上下文和固定搭配；阅读题按「细节—推断—主旨」顺序处理。' },
      { min: 10, max: 12, name: '复合从句', points: '名词性从句缺什么补什么；定语从句看先行词和从句成分；状语从句记连词含义与主将从现。' },
      { min: 10, max: 12, name: '非谓语动词', points: '不定式表目的或将来，动名词表习惯或抽象动作，分词表主动/被动或伴随状态。' },
      { min: 10, max: 12, name: '阅读理解', points: '主旨题看首尾段和反复出现的关键词；推断题要基于原文，不选「看似正确但文中没说」的选项。' },
      { min: 10, max: 12, name: '读后续写', points: '读懂原文人物、冲突和结尾句；续写两段要衔接，动作、心理、环境描写交替推进，结尾回扣主题。' }
    ],
    science: [
      { min: 1, max: 2, name: '认识植物与动物', points: '植物需要阳光、水和空气；动物的分类可以看生活环境、身体结构和吃的东西。' },
      { min: 1, max: 2, name: '天气与感官', points: '观察天气看云量、气温、风和降水；用眼、耳、鼻、手多角度观察并记录。' },
      { min: 3, max: 4, name: '水与空气', points: '水有三种状态，会随温度变化相互转化；空气占据空间、有质量，热空气会上升。' },
      { min: 3, max: 4, name: '声音与电路', points: '声音由物体振动产生；简单电路要形成闭合回路，电池、导线、开关、灯泡缺一不可。' },
      { min: 5, max: 6, name: '光与影', points: '光沿直线传播，遇到不透明物体形成影子；平面镜成像左右相反，光从空气斜射入水中会发生折射。' },
      { min: 5, max: 6, name: '力与运动', points: '力有大小和方向；摩擦力与接触面粗糙程度、压力有关；地球上物体都受重力。' },
      { min: 5, max: 6, name: '生态系统', points: '食物链从生产者开始；生态系统由生物部分和非生物部分组成，能量沿食物链逐级递减。' }
    ],
    morality: [
      { min: 1, max: 2, name: '校园与家庭礼仪', points: '见到老师问好，借东西先征得同意，用完及时归还；在家主动分担家务，出门告诉家人。' },
      { min: 1, max: 2, name: '规则与安全', points: '过马路走斑马线、看红绿灯；上下楼梯靠右慢行；不跟陌生人走。' },
      { min: 3, max: 4, name: '责任与诚实', points: '答应别人的事要尽力做到；做错事主动承认并弥补；班级事务人人有责。' },
      { min: 3, max: 4, name: '友谊与尊重', points: '朋友之间要互相尊重、懂得分享；遇到矛盾先冷静，再好好沟通。' },
      { min: 5, max: 6, name: '公共秩序', points: '公共场所排队、不大声喧哗；爱护公共设施和花草树木；遵守交通规则。' },
      { min: 5, max: 6, name: '法律常识', points: '法律由国家制定并强制执行；未成年人也受法律保护，遇到侵害要及时告诉家长、老师或报警。' },
      { min: 7, max: 9, name: '宪法与权利', points: '宪法是国家的根本法，具有最高法律效力；公民权利与义务相统一，行使权利不损害他人和社会利益。' },
      { min: 7, max: 9, name: '法治与责任', points: '违法要承担相应责任；未成年人犯罪也要依法承担后果；遇到欺凌不做旁观者，及时求助。' }
    ],
    pe: [
      { min: 1, max: 2, name: '队列与跳绳', points: '站立时挺胸抬头，听口令行动；跳绳手腕发力、前脚掌着地，先练节奏再加速度。' },
      { min: 3, max: 6, name: '田径与球类基础', points: '跑步用鼻吸口呼、两步一呼两步一吸；篮球运球注意抬头，用指腹控球而不是掌心拍球。' },
      { min: 3, max: 6, name: '国家学生体质健康标准', points: '常见项目：50 米跑、坐位体前屈、1 分钟跳绳、仰卧起坐；坚持每天锻炼比考前突击有效。' },
      { min: 7, max: 9, name: '中考体育项目', points: '耐久跑重在匀速和呼吸；立定跳远起跳时摆臂蹬地要协调；考前充分热身，避免拉伤。' },
      { min: 7, max: 9, name: '体能与恢复', points: '有氧运动提升心肺，力量练习增强肌肉；运动后拉伸 5–10 分钟，及时补水和休息。' },
      { min: 10, max: 12, name: '运动计划', points: '每周至少 3 次、每次 30 分钟中等强度运动；把跑步、球类、拉伸搭配起来，避免久坐。' },
      { min: 10, max: 12, name: '团队球类', points: '篮球多传球、少粘球；足球注意无球跑位；运动前热身、运动后放松，安全第一。' }
    ],
    physics: [
      { min: 8, max: 9, name: '声光热', points: '声音音调由频率决定、响度由振幅决定；光在真空速度约 3×10⁸ m/s；晶体熔化时吸热但温度不变。' },
      { min: 8, max: 9, name: '力学基础', points: '速度 v = s/t；密度 ρ = m/V；二力平衡条件：同体、等大、反向、共线；压强 p = F/S。' },
      { min: 8, max: 9, name: '电学基础', points: '串联电流处处相等、电压相加；并联电压相等、电流相加；欧姆定律 I = U/R。' },
      { min: 8, max: 9, name: '功与能', points: '功 W = Fs（力与距离同向）；功率 P = W/t；机械效率 = 有用功 / 总功。' },
      { min: 10, max: 12, name: '运动与牛顿定律', points: '匀变速公式 v = v₀ + at，x = v₀t + ½at²；牛顿第二定律 F合 = ma，受力分析先重力再弹力、摩擦力。' },
      { min: 10, max: 12, name: '曲线运动与能量', points: '平抛分解为水平匀速与竖直自由落体；向心力指向圆心；机械能守恒条件：只有重力或弹力做功。' },
      { min: 10, max: 12, name: '电场与电路', points: '电场线越密场强越大；闭合电路欧姆定律 I = E/(R+r)；电功率 P = UI，纯电阻 P = I²R = U²/R。' },
      { min: 10, max: 12, name: '磁场与电磁感应', points: '安培力 F = BIL（B⊥I）；洛伦兹力不做功；磁通量变化产生感应电动势，楞次定律判断感应电流方向。' }
    ],
    chemistry: [
      { min: 9, max: 9, name: '物质构成', points: '分子是保持物质化学性质的最小粒子，原子是化学变化中的最小粒子；元素周期表按原子序数排列。' },
      { min: 9, max: 9, name: '化学方程式', points: '书写原则：以客观事实为基础、遵守质量守恒定律；配平后注明条件、气体「↑」和沉淀「↓」。' },
      { min: 9, max: 9, name: '酸碱盐', points: '酸指电离出的阳离子全部是 H⁺ 的化合物；中和反应生成盐和水；复分解反应条件：气体、沉淀或水。' },
      { min: 9, max: 9, name: '常见气体制取', points: '氧气可用加热高锰酸钾或过氧化氢分解制取；二氧化碳用大理石和稀盐酸，向上排空气法收集并验满。' },
      { min: 10, max: 12, name: '物质的量', points: 'n = m/M = N/Nₐ = V/Vm（标准状况 Vm ≈ 22.4 L/mol）；溶液浓度 c = n/V。' },
      { min: 10, max: 12, name: '氧化还原反应', points: '升失氧、降得还；化合价升高 → 失电子 → 被氧化 → 作还原剂；得失电子守恒用于配平和计算。' },
      { min: 10, max: 12, name: '元素周期律', points: '同周期从左到右原子半径减小、非金属性增强；同主族从上到下金属性增强、非金属性减弱。' },
      { min: 10, max: 12, name: '有机化学', points: '官能团决定性质：碳碳双键能加成，羟基能酯化，羧基有酸性；同分异构体先看碳链异构，再看位置和官能团异构。' }
    ],
    biology: [
      { min: 7, max: 8, name: '细胞与显微镜', points: '植物细胞有细胞壁、叶绿体和液泡，动物细胞没有；显微镜放大倍数 = 目镜 × 物镜，物像移动方向与玻片相反。' },
      { min: 7, max: 8, name: '人体生理', points: '体循环：左心室 → 主动脉 → 全身 → 右心房；肺循环：右心室 → 肺动脉 → 肺 → 左心房；小肠是消化吸收的主要场所。' },
      { min: 7, max: 8, name: '遗传与变异', points: '基因是有遗传效应的 DNA 片段；显性基因用大写字母表示；生男生女取决于卵细胞与哪种精子结合。' },
      { min: 7, max: 8, name: '生态系统', points: '食物链起点是生产者，不包括分解者和非生物部分；生态系统具有一定的自动调节能力，但有一定限度。' },
      { min: 10, max: 12, name: '分子与细胞', points: '细胞膜控制物质进出；线粒体是有氧呼吸的主要场所，叶绿体是光合作用场所；有丝分裂后期着丝点分裂、染色体数目加倍。' },
      { min: 10, max: 12, name: '遗传与进化', points: 'DNA 复制半保留复制；转录以 DNA 一条链为模板、翻译以 mRNA 为模板；自然选择使种群基因频率定向改变。' },
      { min: 10, max: 12, name: '稳态与调节', points: '神经调节靠反射弧，体液调节靠激素；胰岛素降血糖、胰高血糖素升血糖；免疫系统分非特异性免疫和特异性免疫。' },
      { min: 10, max: 12, name: '生物与环境', points: '种群密度调查常用样方法和标志重捕法；能量流动逐级递减；负反馈调节是生态系统自我调节的基础。' }
    ],
    history: [
      { min: 7, max: 8, name: '中国古代史', points: '秦朝建立中央集权制；汉武帝大一统；隋唐科举制和三省六部制；明清君主专制强化但农耕经济仍占主导。' },
      { min: 7, max: 8, name: '中国近代史', points: '鸦片战争是中国近代史开端；洋务运动自强求富但未改变封建制度；辛亥革命推翻君主专制；五四运动是新民主主义革命开端。' },
      { min: 7, max: 8, name: '中国现代史', points: '1949 年新中国成立；1956 年三大改造完成，社会主义制度基本建立；1978 年十一届三中全会开启改革开放。' },
      { min: 7, max: 8, name: '世界史', points: '新航路开辟使世界连为整体；工业革命极大提高生产力；俄国十月革命诞生第一个社会主义国家；二战后形成两极格局。' },
      { min: 10, max: 12, name: '中国古代政治与民生', points: '关注制度创新（分封、郡县、科举、行省）与经济重心南移；史料题先分层概括，再提炼观点。' },
      { min: 10, max: 12, name: '近代化与民族复兴', points: '从器物（洋务）到制度（戊戌、辛亥）再到思想（新文化）；中国共产党领导新民主主义革命取得胜利。' },
      { min: 10, max: 12, name: '世界近现代史', points: '文艺复兴、启蒙运动解放思想；资产阶级革命确立代议制；两次工业革命、两次世界大战改变世界格局。' },
      { min: 10, max: 12, name: '史料实证', points: '区分一手史料和二手史料；孤证不立；论述题按「观点—史实—论证—结论」组织，史论结合。' }
    ],
    geography: [
      { min: 7, max: 8, name: '地球与地图', points: '地球自转产生昼夜更替和时间差异，公转产生四季和五带；等高线密集坡陡，稀疏坡缓。' },
      { min: 7, max: 8, name: '气候与降水', points: '热带雨林全年高温多雨；地中海气候夏干冬雨；影响气候的因素有纬度、海陆、地形和洋流。' },
      { min: 7, max: 8, name: '大洲与地区', points: '亚洲地势中部高四周低；非洲以高原为主、热带面积广；欧洲西部温带海洋性气候显著。' },
      { min: 7, max: 8, name: '中国地理', points: '我国地势西高东低、呈三级阶梯；秦岭—淮河是南方与北方分界线；季风气候显著，雨热同期。' },
      { min: 10, max: 12, name: '自然地理', points: '热力环流：地面冷热不均 → 垂直运动 → 水平气压差 → 风；气压带风带随太阳直射点移动；洋流暖增温增湿、寒降温减湿。' },
      { min: 10, max: 12, name: '人文地理', points: '农业区位看自然（气候、地形、水源、土壤）和社会经济（市场、交通、劳动力、政策、科技）；城市功能区受地租和交通影响。' },
      { min: 10, max: 12, name: '区域发展', points: '区域差异分析从位置、资源、产业、生态入手；产业转移和资源跨区域调配要辩证评价利弊。' },
      { min: 10, max: 12, name: '地图与图表判读', points: '等值线「凸高为低、凸低为高」；统计图先看坐标和单位；综合题按分值分点作答，先写关键词再解释。' }
    ],
    politics: [
      { min: 10, max: 12, name: '中国特色社会主义', points: '中国特色社会主义进入新时代，社会主要矛盾转化为人民日益增长的美好生活需要和不平衡不充分的发展之间的矛盾。' },
      { min: 10, max: 12, name: '经济与社会', points: '市场在资源配置中起决定性作用，更好发挥政府作用；新发展理念：创新、协调、绿色、开放、共享。' },
      { min: 10, max: 12, name: '政治与法治', points: '坚持党的领导、人民当家作主、依法治国有机统一；人民代表大会制度是我国的根本政治制度。' },
      { min: 10, max: 12, name: '哲学与文化', points: '物质决定意识，意识具有能动作用；矛盾具有普遍性和特殊性；实践是认识的基础；文化自信是更基本更深沉更持久的力量。' }
    ]
  };

  /* ============================================================
   * 题库（数学由程序按年级生成，其余为原创选择题）
   * ============================================================ */
  const QUIZ_BANK = {
    chinese: [
      { min: 1, max: 2, topic: '汉语拼音', q: '「霜」的正确拼音是哪一个？', opts: ['shuāng', 'shāng', 'suāng', 'shuān'], a: 0, exp: '「霜」是翘舌音 sh，韵母是 uang，读 shuāng。' },
      { min: 1, max: 2, topic: '识字写字', q: '「林」字的偏旁「木」表示什么？', opts: ['声音', '树木', '颜色', '动作'], a: 1, exp: '形声字形旁表义，「林」由两个「木」组成，表示树木多。' },
      { min: 1, max: 2, topic: '朗读与背诵', q: '《静夜思》的作者是谁？', opts: ['杜甫', '白居易', '李白', '王维'], a: 2, exp: '《静夜思》是唐代诗人李白的作品。' },
      { min: 1, max: 2, topic: '看图写话', q: '写话时，最重要的是先把什么写清楚？', opts: ['字数越多越好', '时间、地点、人物、事情', '用很多生僻字', '只写心情'], a: 1, exp: '写话先写清四要素，再补充细节和感受。' },
      { min: 3, max: 4, topic: '修辞手法', q: '「弯弯的月亮像一条小船」用了什么修辞？', opts: ['拟人', '比喻', '排比', '反问'], a: 1, exp: '把月亮比作小船，有本体、喻词和喻体，是比喻。' },
      { min: 3, max: 4, topic: '习作起步', q: '写一件事，通常按什么顺序来写？', opts: ['起因—经过—结果', '结果—起因—经过', '随意想到哪写到哪', '只写结果'], a: 0, exp: '按事情发展的顺序写，条理最清楚。' },
      { min: 3, max: 4, topic: '古诗积累', q: '「春眠不觉晓，处处闻啼鸟」出自哪首诗？', opts: ['《咏柳》', '《春晓》', '《登鹳雀楼》', '《望庐山瀑布》'], a: 1, exp: '出自孟浩然的《春晓》。' },
      { min: 3, max: 4, topic: '阅读理解', q: '中心句通常出现在段落的什么地方？', opts: ['只能段首', '段首或段尾', '只能在中间', '不可能出现'], a: 1, exp: '中心句常在段首总起或段尾总结。' },
      { min: 5, max: 6, topic: '说明文阅读', q: '「赵州桥长 50 多米，宽 9 米多」用了哪种说明方法？', opts: ['打比方', '列数字', '作比较', '举例子'], a: 1, exp: '用具体数字说明桥的规模，是列数字。' },
      { min: 5, max: 6, topic: '文言启蒙', q: '「温故而知新」中「故」的意思最接近？', opts: ['故事', '旧的知识', '所以', '故意'], a: 1, exp: '「故」这里指学过的旧知识。' },
      { min: 5, max: 6, topic: '名著阅读', q: '《西游记》中孙悟空的师父是？', opts: ['唐僧', '菩提祖师', '太上老君', '观音菩萨'], a: 1, exp: '教孙悟空七十二变和筋斗云的是菩提祖师。' },
      { min: 5, max: 6, topic: '记叙文写作', q: '写「我很紧张」时，下面哪种写法更生动？', opts: ['直接说我很紧张', '手心冒汗，笔尖在纸上抖了一下', '紧张得不得了', '我非常非常紧张'], a: 1, exp: '用动作和细节表现情绪，比直接贴标签更生动。' },
      { min: 7, max: 9, topic: '现代文阅读', q: '赏析句子「风像一把刀割在脸上」，答题第一步应指出？', opts: ['作者是谁', '修辞手法', '文章字数', '写作时间'], a: 1, exp: '赏析先判断手法（比喻），再分析内容、效果和情感。' },
      { min: 7, max: 9, topic: '文言文阅读', q: '「学而时习之」中「之」的用法是？', opts: ['代词，指学过的知识', '助词，的', '动词，去', '疑问代词'], a: 0, exp: '「之」在这里作代词，指代所学的内容。' },
      { min: 7, max: 9, topic: '议论文写作', q: '议论文中，用来证明论点的材料叫什么？', opts: ['论据', '论点', '结论', '标题'], a: 0, exp: '论据包括事实论据和道理论据。' },
      { min: 7, max: 9, topic: '古诗赏析', q: '「大漠孤烟直，长河落日圆」主要描绘了怎样的画面？', opts: ['江南水乡的柔美', '塞外大漠的雄浑壮阔', '海边日出的绚丽', '山林清晨的幽静'], a: 1, exp: '诗句用「大漠」「长河」写出边塞的雄浑壮阔。' },
      { min: 10, max: 12, topic: '论述类文本', q: '下列哪一项不属于论述类文本常见的设误方式？', opts: ['偷换概念', '无中生有', '因果倒置', '补充注释'], a: 3, exp: '补充注释是正常的行文方式，不是设误。' },
      { min: 10, max: 12, topic: '文学类文本', q: '小说三要素是指？', opts: ['人物、情节、环境', '时间、地点、人物', '论点、论据、论证', '开端、发展、结局'], a: 0, exp: '人物、情节、环境是小说的三要素。' },
      { min: 10, max: 12, topic: '古诗文', q: '「先天下之忧而忧，后天下之乐而乐」体现了怎样的情怀？', opts: ['寄情山水的闲适', '以天下为己任的担当', '远离尘世的隐逸', '怀才不遇的怨愤'], a: 1, exp: '出自《岳阳楼记》，体现忧国忧民、以天下为己任的担当。' },
      { min: 10, max: 12, topic: '高考作文', q: '任务驱动型作文审题，首先要抓住什么？', opts: ['修辞手法', '任务指令和核心关键词', '文章字数', '格式模板'], a: 1, exp: '先明确写作任务和核心概念，再确定立意与结构。' }
    ],
    english: [
      { min: 3, max: 4, topic: '字母与拼读', q: 'Which letter is a vowel?', opts: ['b', 'e', 'k', 't'], a: 1, exp: 'a、e、i、o、u 是五个元音字母。' },
      { min: 3, max: 4, topic: '日常问候', q: '— How are you? — ______', opts: ['I’m fine, thank you.', 'I’m twelve.', 'It’s Monday.', 'Yes, I do.'], a: 0, exp: 'How are you? 是问候近况，答 I’m fine, thank you.' },
      { min: 3, max: 4, topic: '一般现在时', q: 'She ______ to school by bike every day.', opts: ['go', 'goes', 'going', 'went'], a: 1, exp: 'every day 表示一般现在时，主语 She 是第三人称单数，动词加 -es。' },
      { min: 3, max: 4, topic: '颜色数字', q: 'What colour is the sky on a sunny day?', opts: ['Blue.', 'Red.', 'Black.', 'Brown.'], a: 0, exp: '晴天的天空是蓝色的，blue。' },
      { min: 5, max: 6, topic: '一般过去时', q: 'I ______ my homework yesterday evening.', opts: ['do', 'does', 'did', 'doing'], a: 2, exp: 'yesterday evening 提示一般过去时，do 的过去式是 did。' },
      { min: 5, max: 6, topic: '一般将来时', q: 'Look at the clouds! It ______ rain soon.', opts: ['is going to', 'was', 'did', 'has'], a: 0, exp: '有迹象表明即将发生，用 be going to。' },
      { min: 5, max: 6, topic: '阅读与写作', q: 'Which word can make a story clearer in order?', opts: ['Because', 'First', 'Although', 'However'], a: 1, exp: 'First / Then / Finally 用来表示顺序。' },
      { min: 5, max: 6, topic: '方位与问路', q: '— Where is the library? — It’s ______ the school gate.', opts: ['next to', 'very', 'because', 'yesterday'], a: 0, exp: 'next to 表示「在……旁边」。' },
      { min: 7, max: 9, topic: '时态体系', q: 'He ______ in this city since 2020.', opts: ['lives', 'lived', 'has lived', 'is living'], a: 2, exp: 'since + 过去时间点，主句用现在完成时。' },
      { min: 7, max: 9, topic: '宾语与定语从句', q: 'The book ______ I bought yesterday is very interesting.', opts: ['who', 'which', 'where', 'when'], a: 1, exp: '先行词 book 指物，关系词在从句中作宾语，用 which/that。' },
      { min: 7, max: 9, topic: '被动语态', q: 'The classroom ______ every day.', opts: ['cleans', 'is cleaned', 'cleaned', 'is cleaning'], a: 1, exp: '教室每天被打扫，用一般现在时的被动语态 is cleaned。' },
      { min: 7, max: 9, topic: '完形与阅读', q: 'The underlined word “it” in a passage usually refers to ______.', opts: ['the word after it', 'something mentioned before', 'the title', 'the writer'], a: 1, exp: '代词 it 通常指代前文提到过的人或事物。' },
      { min: 10, max: 12, topic: '复合从句', q: '______ he said at the meeting surprised everyone.', opts: ['That', 'What', 'Which', 'Whether'], a: 1, exp: '主语从句中 said 缺宾语，用 what 引导，表示「他说的话」。' },
      { min: 10, max: 12, topic: '非谓语动词', q: '______ from the top of the hill, the city looks beautiful.', opts: ['Seeing', 'Seen', 'To see', 'See'], a: 1, exp: 'city 与 see 是被动关系，用过去分词 Seen 作状语。' },
      { min: 10, max: 12, topic: '阅读理解', q: 'The main idea of a passage is usually found ______.', opts: ['only in the last sentence', 'in the first/last paragraph and repeated key words', 'in a random detail', 'outside the text'], a: 1, exp: '主旨常在首尾段和反复出现的关键词中。' },
      { min: 10, max: 12, topic: '读后续写', q: 'Which is the most important when writing a continuation?', opts: ['Using long words', 'Keeping characters and plot consistent with the original', 'Writing as many events as possible', 'Copying the first paragraph'], a: 1, exp: '续写要衔接原文的人物、冲突和结尾两句，情节合理。' }
    ],
    science: [
      { min: 1, max: 2, topic: '认识植物与动物', q: '植物生长最需要下面哪一组条件？', opts: ['阳光、水和空气', '玩具和零食', '黑暗和冰块', '只有泥土'], a: 0, exp: '植物生长需要阳光、水、空气和适宜的温度。' },
      { min: 1, max: 2, topic: '天气与感官', q: '下面哪种工具最适合测量气温？', opts: ['尺子', '温度计', '天平', '放大镜'], a: 1, exp: '温度计用来测量温度。' },
      { min: 1, max: 2, topic: '认识植物与动物', q: '下列动物中，属于昆虫的是？', opts: ['蜘蛛', '蚂蚁', '蜗牛', '蚯蚓'], a: 1, exp: '昆虫身体分头、胸、腹三部分，有三对足，蚂蚁符合。' },
      { min: 1, max: 2, topic: '天气与感官', q: '水在冰箱冷冻室里会变成？', opts: ['水蒸气', '冰', '空气', '沙子'], a: 1, exp: '水遇冷会凝固成冰。' },
      { min: 3, max: 4, topic: '水与空气', q: '热空气和冷空气相比，热空气会？', opts: ['下沉', '上升', '不动', '消失'], a: 1, exp: '热空气密度较小，会上升。' },
      { min: 3, max: 4, topic: '声音与电路', q: '要让小灯泡亮起来，电路必须是？', opts: ['断开的', '闭合的', '只有电池', '只有导线'], a: 1, exp: '电流需要形成闭合回路，小灯泡才会亮。' },
      { min: 3, max: 4, topic: '水与空气', q: '下列做法中，属于节约用水的是？', opts: ['洗完手不关水龙头', '用淘米水浇花', '长时间开着水龙头冲碗', '玩水枪'], a: 1, exp: '一水多用是节约用水的好办法。' },
      { min: 3, max: 4, topic: '声音与电路', q: '声音是由物体的什么产生的？', opts: ['振动', '发光', '发热', '变色'], a: 0, exp: '声音由物体振动产生，振动停止，发声也停止。' },
      { min: 5, max: 6, topic: '光与影', q: '光在同种均匀介质中沿什么传播？', opts: ['曲线', '直线', '折线', '随意传播'], a: 1, exp: '光在同种均匀介质中沿直线传播，所以会形成影子。' },
      { min: 5, max: 6, topic: '力与运动', q: '用 5N 的力推箱子没推动，此时箱子受到的摩擦力？', opts: ['等于 5N', '大于 5N', '等于 0', '无法判断'], a: 0, exp: '箱子静止，水平方向受力平衡，静摩擦力等于推力 5N。' },
      { min: 5, max: 6, topic: '生态系统', q: '食物链「草 → 兔 → 鹰」中，生产者是？', opts: ['草', '兔', '鹰', '阳光'], a: 0, exp: '绿色植物能进行光合作用制造有机物，是生产者。' },
      { min: 5, max: 6, topic: '光与影', q: '把筷子斜插入水中，看起来像折断了，这是因为？', opts: ['光的反射', '光的折射', '光的直线传播', '筷子真的断了'], a: 1, exp: '光从水中斜射入空气时发生折射，看到的是筷子的虚像。' }
    ],
    morality: [
      { min: 1, max: 2, topic: '校园与家庭礼仪', q: '想借同桌的橡皮，最合适的做法是？', opts: ['直接拿走', '先问一声「可以借我用一下吗」', '偷偷用', '让别人去拿'], a: 1, exp: '借东西先征得同意，是尊重他人的表现。' },
      { min: 1, max: 2, topic: '规则与安全', q: '过马路时，下面哪种做法最安全？', opts: ['看绿灯、走斑马线', '边看手机边跑', '翻越护栏', '跟着别人闯红灯'], a: 0, exp: '遵守交通信号、走斑马线最安全。' },
      { min: 1, max: 2, topic: '校园与家庭礼仪', q: '上课想发言时，应该？', opts: ['直接大声插话', '先举手，等老师同意', '拍桌子', '和同桌一直聊'], a: 1, exp: '举手发言是课堂规则，也是对他人的尊重。' },
      { min: 1, max: 2, topic: '规则与安全', q: '陌生人说「你妈妈让我来接你」，你应该？', opts: ['马上跟他走', '不跟陌生人走，先告诉老师或给家人打电话', '收下他的玩具再走', '自己跑开不告诉任何人'], a: 1, exp: '遇到这种情况要留在人多的地方，立即向老师或家人核实。' },
      { min: 3, max: 4, topic: '责任与诚实', q: '不小心弄坏了同学的文具，应该？', opts: ['藏起来不承认', '主动道歉并想办法赔偿', '假装没看见', '怪别人'], a: 1, exp: '做错事主动承认、承担责任，是诚实的表现。' },
      { min: 3, max: 4, topic: '友谊与尊重', q: '和好朋友意见不同时，最好的办法是？', opts: ['吵架', '冷战', '认真听对方说完，再表达自己的想法', '让别人都听我的'], a: 2, exp: '尊重彼此、好好沟通，才能真正解决问题。' },
      { min: 3, max: 4, topic: '责任与诚实', q: '班级要打扫卫生，但你想先玩，你会？', opts: ['溜走', '先完成自己的值日任务，再玩', '让同学替你做', '假装生病'], a: 1, exp: '集体的事人人有责，先完成任务再休息更踏实。' },
      { min: 3, max: 4, topic: '友谊与尊重', q: '看到同学被起外号取笑，你会？', opts: ['跟着一起笑', '劝阻，并告诉老师', '拍下来发给别人', '事不关己'], a: 1, exp: '起侮辱性外号会伤害同学，要及时劝阻并求助老师。' },
      { min: 5, max: 6, topic: '公共秩序', q: '在图书馆或地铁上，下面哪种行为合适？', opts: ['大声外放视频', '保持安静、排队礼让', '占多个座位', '乱扔垃圾'], a: 1, exp: '公共场所要遵守秩序、控制音量、文明礼让。' },
      { min: 5, max: 6, topic: '法律常识', q: '未成年人遇到不法侵害，最正确的做法是？', opts: ['自己硬拼', '及时告诉家长、老师或报警', '忍着不说', '找朋友去报复'], a: 1, exp: '保护自己最重要，及时向可信的成年人或警方求助。' },
      { min: 5, max: 6, topic: '公共秩序', q: '在网上看到一条未经证实的「某地出事」消息，你会？', opts: ['马上转发', '先核实来源，不信谣不传谣', '添油加醋再发', '发到所有群里'], a: 1, exp: '网络不是法外之地，不信谣、不传谣是基本素养。' },
      { min: 7, max: 9, topic: '宪法与权利', q: '我国宪法在国家法律体系中的地位是？', opts: ['普通法律之一', '国家的根本法，具有最高法律效力', '行政法规', '只在法院使用'], a: 1, exp: '宪法是国家的根本法，是治国安邦的总章程。' },
      { min: 7, max: 9, topic: '法治与责任', q: '未成年人违法是否需要承担责任？', opts: ['完全不用', '依法承担相应责任，并从轻或减轻处罚', '只有满 18 岁才用', '只要道歉就行'], a: 1, exp: '未成年人不等于「法外之人」，违法要依法承担相应责任。' },
      { min: 7, max: 9, topic: '宪法与权利', q: '公民在行使自由和权利时，正确的做法是？', opts: ['想怎么做就怎么做', '不得损害国家、社会、集体利益和其他公民的合法权利', '只要不被发现就行', '可以随意泄露他人隐私'], a: 1, exp: '权利与义务相统一，行使权利有边界。' }
    ],
    pe: [
      { min: 1, max: 2, topic: '队列与跳绳', q: '跳绳时，哪种落地方式更安全？', opts: ['全脚掌重重跺地', '前脚掌轻轻落地、膝盖微屈缓冲', '脚后跟先落地', '单脚硬碰地'], a: 1, exp: '前脚掌落地并屈膝缓冲，能减少对膝盖的冲击。' },
      { min: 1, max: 2, topic: '队列与跳绳', q: '上体育课前，应该先做什么？', opts: ['直接冲刺跑', '认真做热身活动', '坐着不动', '大量喝水'], a: 1, exp: '热身能让身体进入运动状态，减少拉伤。' },
      { min: 3, max: 6, topic: '田径与球类基础', q: '中长跑时，比较合理的呼吸节奏是？', opts: ['屏住呼吸', '两步一呼、两步一吸，鼻吸口呼', '只用嘴大口喘', '越快越不用呼吸'], a: 1, exp: '有节奏地呼吸能供氧更充分，跑起来更省力。' },
      { min: 3, max: 6, topic: '田径与球类基础', q: '篮球运球时，应该用身体哪个部位控球？', opts: ['掌心用力拍', '手指和指腹控制球', '拳头砸', '脚踢'], a: 1, exp: '用手指和指腹控球更灵活，运球时还要抬头观察。' },
      { min: 3, max: 6, topic: '国家学生体质健康标准', q: '坐位体前屈主要测试身体的哪项素质？', opts: ['柔韧性', '爆发力', '心肺耐力', '平衡感'], a: 0, exp: '坐位体前屈测试躯干和腿后侧韧带的柔韧性。' },
      { min: 7, max: 9, topic: '中考体育项目', q: '立定跳远起跳时，下面哪种动作最合理？', opts: ['两臂后摆、屈膝蹬地，同时两臂向前上摆', '直腿跳', '低头看地', '起跳前脚掌不动'], a: 0, exp: '摆臂与蹬伸协调配合，才能跳得更远。' },
      { min: 7, max: 9, topic: '体能与恢复', q: '剧烈运动后，下面哪种做法是正确的？', opts: ['立刻躺下不动', '慢走几分钟并做拉伸', '马上喝大量冰水', '立刻冲冷水澡'], a: 1, exp: '运动后慢走、拉伸有助于身体恢复，避免立即静止或猛喝冰水。' },
      { min: 10, max: 12, topic: '运动计划', q: '世界卫生组织建议青少年每天至少进行多长时间的中等强度身体活动？', opts: ['10 分钟', '30 分钟', '60 分钟', '5 小时'], a: 2, exp: '建议每天至少 60 分钟中等到高强度身体活动。' },
      { min: 10, max: 12, topic: '团队球类', q: '足球比赛中，进攻时无球队员最应该？', opts: ['站着看球', '跑位拉开空当、接应队友', '都挤在球旁边', '一直原地不动'], a: 1, exp: '无球跑动能创造空间和传球选择。' }
    ],
    physics: [
      { min: 8, max: 9, topic: '声光热', q: '声音的音调高低由什么决定？', opts: ['振幅', '频率', '音色', '传播距离'], a: 1, exp: '音调由振动频率决定，频率越高音调越高。' },
      { min: 8, max: 9, topic: '力学基础', q: '密度公式 ρ = m/V 中，若质量单位是 kg、体积是 m³，则密度单位是？', opts: ['kg/m³', 'N/kg', 'Pa', 'J'], a: 0, exp: '密度单位由质量单位除以体积单位得到。' },
      { min: 8, max: 9, topic: '电学基础', q: '两个 10Ω 的电阻并联，总电阻是？', opts: ['20Ω', '10Ω', '5Ω', '0Ω'], a: 2, exp: '并联总电阻 1/R = 1/10 + 1/10 = 1/5，所以 R = 5Ω。' },
      { min: 8, max: 9, topic: '功与能', q: '用 10N 的力沿水平方向推物体移动 2m，推力做的功是？', opts: ['5J', '12J', '20J', '80J'], a: 2, exp: 'W = Fs = 10N × 2m = 20J。' },
      { min: 10, max: 12, topic: '运动与牛顿定律', q: '物体做匀加速直线运动，初速度 2m/s，加速度 3m/s²，2s 末速度是？', opts: ['6m/s', '8m/s', '10m/s', '12m/s'], a: 1, exp: 'v = v₀ + at = 2 + 3×2 = 8 m/s。' },
      { min: 10, max: 12, topic: '电场与电路', q: '闭合电路中，外电阻增大时，路端电压通常？', opts: ['增大', '减小', '不变', '变为零'], a: 0, exp: '总电流减小，内电压 Ir 减小，路端电压 U = E − Ir 增大。' },
      { min: 10, max: 12, topic: '磁场与电磁感应', q: '通电导线在磁场中所受安培力的方向，可以用什么定则判断？', opts: ['右手螺旋定则', '左手定则', '右手定则', '欧姆定律'], a: 1, exp: '安培力用左手定则：磁感线穿入手心，四指指电流，拇指指受力。' },
      { min: 10, max: 12, topic: '曲线运动与能量', q: '物体做匀速圆周运动时，向心力的作用是？', opts: ['改变速度大小', '只改变速度方向', '既改变大小又改变方向', '不做功也不改变方向'], a: 1, exp: '向心力始终指向圆心、与速度垂直，只改变速度方向。' }
    ],
    chemistry: [
      { min: 9, max: 9, topic: '物质构成', q: '保持物质化学性质的最小粒子是？', opts: ['原子核', '分子', '质子', '中子'], a: 1, exp: '由分子构成的物质，分子是保持其化学性质的最小粒子。' },
      { min: 9, max: 9, topic: '化学方程式', q: '下列化学方程式书写正确的是？', opts: ['H₂ + O₂ → H₂O', '2H₂ + O₂ 点燃 2H₂O', 'H₂ + O₂ 点燃 H₂O₂', '2H₂O → 2H₂ + O₂'], a: 1, exp: 'B 选项配平且条件正确；A、C 未配平或产物错误，D 缺少条件。' },
      { min: 9, max: 9, topic: '酸碱盐', q: '下列物质中，属于酸的是？', opts: ['NaOH', 'H₂SO₄', 'NaCl', 'CaO'], a: 1, exp: 'H₂SO₄ 电离出的阳离子全部是 H⁺，属于酸。' },
      { min: 9, max: 9, topic: '常见气体制取', q: '实验室制取二氧化碳常用的一组药品是？', opts: ['大理石和稀盐酸', '大理石和稀硫酸', '碳酸钠和浓盐酸', '高锰酸钾'], a: 0, exp: '大理石与稀盐酸反应速率适中，便于收集；稀硫酸会生成微溶的硫酸钙阻碍反应。' },
      { min: 10, max: 12, topic: '物质的量', q: '标准状况下，11.2 L CO₂ 的物质的量是？', opts: ['0.25 mol', '0.5 mol', '1 mol', '2 mol'], a: 1, exp: 'n = V/Vm = 11.2/22.4 = 0.5 mol。' },
      { min: 10, max: 12, topic: '氧化还原反应', q: '在反应 Fe + CuSO₄ → FeSO₄ + Cu 中，还原剂是？', opts: ['Fe', 'CuSO₄', 'FeSO₄', 'Cu'], a: 0, exp: 'Fe 化合价升高、失电子，作还原剂。' },
      { min: 10, max: 12, topic: '元素周期律', q: '同周期元素从左到右，原子半径的变化趋势是？', opts: ['逐渐增大', '逐渐减小', '先增大后减小', '不变'], a: 1, exp: '同周期从左到右核电荷数增大，对电子吸引力增强，原子半径逐渐减小。' },
      { min: 10, max: 12, topic: '有机化学', q: '乙醇和乙酸在浓硫酸、加热条件下反应生成乙酸乙酯，该反应属于？', opts: ['加成反应', '酯化反应', '取代反应中的水解', '氧化反应'], a: 1, exp: '酸和醇生成酯和水的反应叫酯化反应（也属于取代反应）。' }
    ],
    biology: [
      { min: 7, max: 8, topic: '细胞与显微镜', q: '植物细胞与动物细胞相比，特有的结构是？', opts: ['细胞膜', '细胞质', '细胞壁和液泡', '细胞核'], a: 2, exp: '植物细胞有细胞壁、液泡，绿色部分还有叶绿体，动物细胞没有。' },
      { min: 7, max: 8, topic: '人体生理', q: '体循环的起点是？', opts: ['左心室', '右心室', '左心房', '右心房'], a: 0, exp: '体循环由左心室出发，经主动脉流向全身。' },
      { min: 7, max: 8, topic: '遗传与变异', q: '一对夫妇都是双眼皮（Aa），孩子是单眼皮（aa）的概率是？', opts: ['0', '25%', '50%', '75%'], a: 1, exp: 'Aa × Aa 后代基因型比例为 1AA : 2Aa : 1aa，aa 占 25%。' },
      { min: 7, max: 8, topic: '生态系统', q: '在「草 → 鼠 → 蛇 → 鹰」这条食物链中，蛇属于？', opts: ['生产者', '初级消费者', '次级消费者', '分解者'], a: 2, exp: '草是生产者，鼠是初级消费者，蛇吃鼠，是次级消费者。' },
      { min: 10, max: 12, topic: '分子与细胞', q: '有氧呼吸的主要场所是？', opts: ['叶绿体', '线粒体', '核糖体', '高尔基体'], a: 1, exp: '线粒体是有氧呼吸的主要场所，被称为「动力车间」。' },
      { min: 10, max: 12, topic: '遗传与进化', q: 'DNA 复制的特点是？', opts: ['全保留复制', '半保留复制', '半不保留复制', '随机复制'], a: 1, exp: 'DNA 复制是半保留复制，每个子代 DNA 保留一条母链。' },
      { min: 10, max: 12, topic: '稳态与调节', q: '人体血糖浓度升高时，分泌量增加的激素是？', opts: ['胰高血糖素', '胰岛素', '肾上腺素', '甲状腺激素'], a: 1, exp: '胰岛素能促进组织细胞摄取、利用和储存葡萄糖，降低血糖。' },
      { min: 10, max: 12, topic: '生物与环境', q: '调查草地中某种双子叶植物的种群密度，常用方法是？', opts: ['标志重捕法', '样方法', '抽样检测法', '显微计数法'], a: 1, exp: '植物种群密度常用样方法；活动能力强的动物常用标志重捕法。' }
    ],
    history: [
      { min: 7, max: 8, topic: '中国古代史', q: '秦始皇为加强中央集权，在地方推行什么制度？', opts: ['分封制', '郡县制', '行省制', '科举制'], a: 1, exp: '秦朝在地方推行郡县制，郡县长官由朝廷直接任免。' },
      { min: 7, max: 8, topic: '中国近代史', q: '中国近代史的开端是哪一事件？', opts: ['甲午中日战争', '鸦片战争', '辛亥革命', '五四运动'], a: 1, exp: '1840 年鸦片战争后中国开始沦为半殖民地半封建社会，是中国近代史开端。' },
      { min: 7, max: 8, topic: '中国现代史', q: '我国进入改革开放新时期的标志性会议是？', opts: ['中共八大', '十一届三中全会', '中共十四大', '遵义会议'], a: 1, exp: '1978 年中共十一届三中全会作出把党和国家工作中心转移到经济建设上来、实行改革开放的历史性决策。' },
      { min: 7, max: 8, topic: '世界史', q: '新航路开辟中，首次完成环球航行的船队由谁率领？', opts: ['哥伦布', '麦哲伦', '达·伽马', '迪亚士'], a: 1, exp: '麦哲伦船队完成了人类首次环球航行。' },
      { min: 10, max: 12, topic: '中国古代政治与民生', q: '中国古代选官制度中，以考试成绩为主要标准的是？', opts: ['世官制', '察举制', '九品中正制', '科举制'], a: 3, exp: '科举制以考试成绩选拔官员，打破了门第限制。' },
      { min: 10, max: 12, topic: '近代化与民族复兴', q: '新文化运动高举的两面大旗是？', opts: ['自强与求富', '民主与科学', '三民主义与共和', '实业与教育'], a: 1, exp: '新文化运动提倡民主与科学，反对旧道德旧文化。' },
      { min: 10, max: 12, topic: '世界近现代史', q: '工业革命首先开始于哪个国家的哪个行业？', opts: ['英国·棉纺织业', '法国·钢铁业', '美国·汽车业', '德国·化工业'], a: 0, exp: '18 世纪 60 年代工业革命首先从英国棉纺织业开始。' },
      { min: 10, max: 12, topic: '史料实证', q: '历史研究中最具说服力的证据通常是？', opts: ['小说中的情节', '当时留下的一手史料', '网络传言', '影视剧台词'], a: 1, exp: '一手史料（实物、档案、当时文献）更接近历史现场，史料价值更高。' }
    ],
    geography: [
      { min: 7, max: 8, topic: '地球与地图', q: '地球自转产生的现象是？', opts: ['四季变化', '昼夜更替', '五带划分', '极昼极夜'], a: 1, exp: '地球自转产生昼夜更替和时间差异；公转产生四季和五带。' },
      { min: 7, max: 8, topic: '气候与降水', q: '地中海气候的显著特征是？', opts: ['全年高温多雨', '夏季炎热干燥，冬季温和多雨', '全年寒冷干燥', '夏季高温多雨，冬季寒冷干燥'], a: 1, exp: '地中海气候受副高和西风带交替控制，夏干冬雨。' },
      { min: 7, max: 8, topic: '大洲与地区', q: '亚洲的地势特点是？', opts: ['中部高、四周低', '四周高、中部低', '西高东低', '南高北低'], a: 0, exp: '亚洲地势中部高、四周低，河流呈放射状流向周边海洋。' },
      { min: 7, max: 8, topic: '中国地理', q: '我国南方地区与北方地区的重要分界线是？', opts: ['长城', '秦岭—淮河一线', '长江', '大兴安岭'], a: 1, exp: '秦岭—淮河一线是我国南方与北方的重要地理分界线。' },
      { min: 10, max: 12, topic: '自然地理', q: '暖流对沿岸气候的影响通常是？', opts: ['降温减湿', '增温增湿', '降温增湿', '增温减湿'], a: 1, exp: '暖流相对水温高，对沿岸气候有增温增湿作用。' },
      { min: 10, max: 12, topic: '人文地理', q: '影响农业生产的自然区位因素不包括？', opts: ['气候', '地形', '市场需求', '水源'], a: 2, exp: '市场需求属于社会经济因素，不是自然因素。' },
      { min: 10, max: 12, topic: '区域发展', q: '资源跨区域调配（如西气东输）对输出地的主要意义是？', opts: ['将资源优势转化为经济优势', '加重环境污染且无收益', '减少就业机会', '完全替代当地产业'], a: 0, exp: '资源跨区域调配可把输出地的资源优势转化为经济优势，并带动相关产业。' },
      { min: 10, max: 12, topic: '地图与图表判读', q: '在等高线地形图上，等高线越密集表示坡度？', opts: ['越缓', '越陡', '不变', '与高度无关'], a: 1, exp: '等高线越密集，单位水平距离高差越大，坡度越陡。' }
    ],
    politics: [
      { min: 10, max: 12, topic: '中国特色社会主义', q: '新时代我国社会主要矛盾是？', opts: ['人民日益增长的物质文化需要同落后的社会生产之间的矛盾', '人民日益增长的美好生活需要和不平衡不充分的发展之间的矛盾', '阶级矛盾', '人口与资源矛盾'], a: 1, exp: '党的十九大指出，我国社会主要矛盾已经转化为人民日益增长的美好生活需要和不平衡不充分的发展之间的矛盾。' },
      { min: 10, max: 12, topic: '经济与社会', q: '在社会主义市场经济中，市场在资源配置中起什么作用？', opts: ['基础性作用', '决定性作用', '辅助作用', '没有作用'], a: 1, exp: '市场在资源配置中起决定性作用，同时更好发挥政府作用。' },
      { min: 10, max: 12, topic: '政治与法治', q: '我国的根本政治制度是？', opts: ['中国共产党领导的多党合作和政治协商制度', '人民代表大会制度', '民族区域自治制度', '基层群众自治制度'], a: 1, exp: '人民代表大会制度是我国的根本政治制度。' },
      { min: 10, max: 12, topic: '哲学与文化', q: '「量体裁衣」「因地制宜」体现的哲学道理是？', opts: ['一切从实际出发，具体问题具体分析', '意识决定物质', '联系是随意的', '发展是循环的'], a: 0, exp: '从实际出发、具体问题具体分析是矛盾特殊性的要求。' }
    ]
  };

  /* ============================================================
   * 课余活动
   * ============================================================ */
  const ACTIVITIES = [
    { id: 'run', name: '晨跑 / 跳绳', icon: '🏃', group: '运动', stages: ['primary', 'junior', 'senior'], desc: '在操场上追着风跑两圈，体测成绩悄悄变好。', effects: { physique: 4, mood: 2, energy: -8 } },
    { id: 'ball', name: '足球 / 篮球', icon: '⚽', group: '运动', stages: ['primary', 'junior', 'senior'], desc: '组一场球赛，汗水、配合和进球一起到来。', effects: { physique: 3, social: 2, mood: 4, energy: -9 } },
    { id: 'bike', name: '骑行 / 游泳', icon: '🚴', group: '运动', stages: ['primary', 'junior', 'senior'], desc: '周末去绿道骑行或泳池畅游，耐力在悄悄增长。', effects: { physique: 3, mood: 3, energy: -8 } },
    { id: 'racket', name: '羽毛球 / 乒乓球', icon: '🏸', group: '运动', stages: ['primary', 'junior'], desc: '课间十分钟也要来一局，眼睛和身体都得到放松。', effects: { physique: 2, social: 2, mood: 3, energy: -6 } },
    { id: 'draw', name: '画画 / 书法', icon: '🎨', group: '艺术', stages: ['primary', 'junior', 'senior'], desc: '把看到的风景留在纸上，心也慢慢静下来。', effects: { art: 4, mood: 2, energy: -4 } },
    { id: 'piano', name: '钢琴 / 吉他', icon: '🎹', group: '艺术', stages: ['primary', 'junior', 'senior'], desc: '从生涩的音阶到完整的一首曲子，坚持真好听。', effects: { art: 4, mood: 3, energy: -5 } },
    { id: 'dance', name: '舞蹈 / 戏剧', icon: '💃', group: '艺术', stages: ['primary', 'junior', 'senior'], desc: '站上舞台，把紧张变成聚光灯下的自信。', effects: { art: 3, social: 2, mood: 3, energy: -6 } },
    { id: 'photo', name: '摄影 / 手工', icon: '📷', group: '艺术', stages: ['junior', 'senior'], desc: '用镜头和双手记录生活里的小确幸。', effects: { art: 3, tech: 1, mood: 2, energy: -4 } },
    { id: 'coding', name: '编程 / 机器人', icon: '🤖', group: '科创', stages: ['primary', 'junior', 'senior'], desc: '把大问题拆成小步骤，让程序替你跑起来。', effects: { tech: 4, mood: 1, energy: -5 }, mastery: { math: 1.6 } },
    { id: 'lab', name: '科学小实验', icon: '🔬', group: '科创', stages: ['primary', 'junior'], desc: '在家也能做的有趣实验，失败也是数据。', effects: { tech: 3, mood: 2, energy: -4 }, mastery: { science: 1.5 } },
    { id: 'model', name: '航模 / 创客', icon: '🚀', group: '科创', stages: ['junior', 'senior'], desc: '设计、组装、试飞，在一次次调试里学会解决问题。', effects: { tech: 4, social: 1, energy: -6 }, mastery: { physics: 1.2 } },
    { id: 'read', name: '课外阅读', icon: '📖', group: '阅读', stages: ['primary', 'junior', 'senior'], desc: '在图书馆角落翻开一本书，去经历另一种人生。', effects: { mood: 2, energy: -3 }, mastery: { chinese: 2.0 } },
    { id: 'poem', name: '朗诵 / 诗词大会', icon: '📜', group: '阅读', stages: ['primary', 'junior', 'senior'], desc: '把诗读出声来，平仄之间自有山河。', effects: { art: 1.5, mood: 2, energy: -3 }, mastery: { chinese: 1.2 } },
    { id: 'english', name: '英语角 / 原版阅读', icon: '🗣️', group: '阅读', stages: ['primary', 'junior', 'senior'], minGrade: 3, desc: '用另一门语言看世界，开口就是第一步。', effects: { social: 1.5, mood: 1.5, energy: -4 }, mastery: { english: 2.0 } },
    { id: 'club', name: '社团 / 学生会', icon: '🎭', group: '社交', stages: ['junior', 'senior'], desc: '和一群志同道合的人，把想法变成一场活动。', effects: { social: 4, art: 1, mood: 3, energy: -5 } },
    { id: 'volunteer', name: '志愿服务', icon: '🤝', group: '社交', stages: ['junior', 'senior'], desc: '去社区、图书馆做一次志愿者，被需要的感觉很好。', effects: { social: 3, mood: 2, energy: -5 }, mastery: { morality: 1.5 } },
    { id: 'debate', name: '辩论 / 模联', icon: '🎤', group: '社交', stages: ['senior'], desc: '查资料、立论、质询，在思辨中学会倾听与表达。', effects: { social: 3, mood: 1, energy: -5 }, mastery: { chinese: 1.2, politics: 1.2 } },
    { id: 'trip', name: '春游 / 研学', icon: '🚌', group: '社交', stages: ['primary', 'junior', 'senior'], desc: '走出教室，去博物馆、山野或博物馆里上一堂行走的课。', effects: { social: 2, mood: 5, energy: -5 }, mastery: { science: 1.0, geography: 0.8, history: 0.8 } },
    { id: 'sleep', name: '午睡 / 发呆', icon: '😴', group: '休息', stages: ['primary', 'junior', 'senior'], desc: '关掉闹钟补个觉，让大脑把今天学的东西整理好。', effects: { energy: 18, mood: 3 } },
    { id: 'music', name: '听歌 / 散步', icon: '🎧', group: '休息', stages: ['primary', 'junior', 'senior'], desc: '戴上耳机绕小区走一圈，烦恼被晚风吹散。', effects: { mood: 6, energy: 5 } },
    { id: 'family', name: '陪家人聊天', icon: '🍲', group: '休息', stages: ['primary', 'junior', 'senior'], desc: '饭桌上说说学校的事，家永远是最安心的充电站。', effects: { mood: 5, social: 1, energy: 4 } },
    { id: 'game', name: '适度游戏', icon: '🎮', group: '休息', stages: ['primary', 'junior', 'senior'], desc: '和朋友开一局，定好闹钟，快乐也要有节制。', effects: { mood: 7, social: 1, energy: -3 } }
  ];

  /* ============================================================
   * 成长事件（结束非考试周时随机触发）
   * ============================================================ */
  const EVENTS = [
    { id: 'p_deskmate', stage: 'primary', icon: '✏️', title: '同桌忘带橡皮', text: '数学小测前，同桌红着脸小声问你借橡皮。你会——',
      choices: [
        { label: '把自己的橡皮掰一半给他', effects: { stats: { social: 2 }, mood: 1 }, log: '把橡皮掰了一半给同桌，收获了一份友谊。' },
        { label: '把自己的橡皮借给他，自己用铅笔擦', effects: { stats: { social: 3 }, mood: 2 }, log: '把橡皮借给同桌，自己用铅笔头凑合，心里暖暖的。' },
        { label: '假装没听见', effects: { stats: { social: -1 }, mood: -1 }, log: '没有借橡皮给同桌，心里有点别扭。' }
      ] },
    { id: 'p_sports', stage: 'primary', icon: '🏅', title: '运动会报名表', text: '秋季运动会开始报名了，体育委员把表格递到你面前。',
      choices: [
        { label: '报名跳绳比赛，每天放学练十分钟', effects: { stats: { physique: 4 }, mood: 2, energy: -6 }, log: '报名了跳绳比赛，每天放学后都坚持练习。' },
        { label: '报名当啦啦队，给同学加油', effects: { stats: { social: 2, art: 1 }, mood: 2 }, log: '当了一回啦啦队，嗓子都喊哑了。' },
        { label: '悄悄溜去图书馆看书', effects: { mastery: { chinese: 1.2 }, mood: -1 }, log: '运动会时躲在图书馆看了一下午书。' }
      ] },
    { id: 'p_focus', stage: 'primary', icon: '🪟', title: '窗外的麻雀', text: '上课时，一只麻雀落在窗台上，你的思绪也跟着飞了出去。',
      choices: [
        { label: '深吸一口气，把注意力拉回黑板', effects: { mastery: { math: 1.4 }, mood: 1 }, log: '把飘走的注意力拉回了课堂，认真听完了一道应用题。' },
        { label: '在课本空白处画一只麻雀', effects: { stats: { art: 2 }, mastery: { math: -0.5 } }, log: '在课本空白处画了一只胖麻雀，被老师发现了。' },
        { label: '举手问老师问题，赶走困意', effects: { mastery: { chinese: 1.2 }, mood: 1 }, log: '主动举手提问，把困意赶跑了。' }
      ] },
    { id: 'p_lost', stage: 'primary', icon: '🪙', title: '操场边的小钱包', text: '放学路上，你在操场边捡到一个装着十元钱的小钱包。',
      choices: [
        { label: '交给老师，帮忙找失主', effects: { stats: { social: 1 }, mood: 3 }, mastery: { morality: 2 } , log: '把钱包交给了老师，第二天失主向你鞠躬道谢。' },
        { label: '在原地等一会儿，看看有没有人回来找', effects: { stats: { social: 1 }, mood: 2, energy: -2 }, log: '在原地等了二十分钟，终于等到了焦急的失主。' },
        { label: '放进自己口袋买零食', effects: { mood: 1, stats: { social: -1 } }, mastery: { morality: -0.8 }, log: '把捡到的钱买了零食，吃起来却不太香。' }
      ] },
    { id: 'p_art', stage: 'primary', icon: '🖼️', title: '校园艺术节', text: '艺术节要布置一面「我的家乡」主题墙，美术老师问谁愿意参加。',
      choices: [
        { label: '报名画一幅家乡的桥', effects: { stats: { art: 3 }, mood: 2, energy: -4 }, log: '画了家乡的小桥，作品被贴在了走廊上。' },
        { label: '帮老师剪纸、布置展板', effects: { stats: { social: 2, art: 1 }, mood: 2 }, log: '帮老师布置展板，学会了剪窗花。' },
        { label: '只负责鼓掌', effects: { mood: 1 }, log: '给艺术节鼓掌，看得眼睛亮晶晶。' }
      ] },
    { id: 'p_read', stage: 'primary', icon: '📚', title: '读书节分享会', text: '读书节上，老师请一位同学上台分享最近读的一本书。',
      choices: [
        { label: '上台分享《西游记》里最喜欢的一回', effects: { stats: { social: 2 }, mood: 2 }, mastery: { chinese: 1.5 }, log: '上台讲了「三打白骨精」，台下笑声不断。' },
        { label: '在座位上认真听，记下想读的书', effects: { mood: 1 }, mastery: { chinese: 1.2 }, log: '在读书节上记下了三本想读的书。' }
      ] },
    { id: 'j_club', stage: 'junior', icon: '🎪', title: '社团招新日', text: '教学楼前摆满了社团摊位，学长学姐热情地递来报名表。',
      choices: [
        { label: '加入机器人社', effects: { stats: { tech: 3, social: 1 }, mood: 2, energy: -4 }, log: '加入了机器人社，第一次焊了一块小板子。' },
        { label: '加入篮球社', effects: { stats: { physique: 3, social: 2 }, mood: 3, energy: -5 }, log: '加入了篮球社，放学后的球场多了你的身影。' },
        { label: '加入文学社', effects: { stats: { social: 1, art: 1 }, mood: 2 }, mastery: { chinese: 1.2 }, log: '加入了文学社，在校刊上发表了第一篇小短文。' }
      ] },
    { id: 'j_fail', stage: 'junior', icon: '📉', title: '月考失利', text: '月考成绩发下来，最拿手的那一科这次却考砸了。',
      choices: [
        { label: '把错题一题一题整理进错题本', effects: { mood: 1, energy: -4 }, mastery: { lowest: 2.2 }, log: '把月考错题认真整理进了错题本。' },
        { label: '找老师聊聊，分析失分原因', effects: { mood: 3, energy: -2 }, mastery: { lowest: 1.4 }, log: '去找老师分析了试卷，心里踏实多了。' },
        { label: '一个人闷头难过，不想说话', effects: { mood: -3, energy: 3 }, log: '因为月考失利难过了一阵，后来还是决定重新出发。' }
      ] },
    { id: 'j_phone', stage: 'junior', icon: '📱', title: '手机与作业', text: '晚上写作业时，手机屏幕亮了一下，群里正在讨论新出的游戏。',
      choices: [
        { label: '定一个 20 分钟闹钟，写完作业再看', effects: { mood: 2, energy: -2 }, mastery: { math: 1.2, chinese: 0.6 }, log: '把手机扣在桌上，定好闹钟，专心写完了作业。' },
        { label: '先玩两把再说', effects: { mood: 2, energy: -6 }, mastery: { math: -0.5 }, log: '没忍住先玩了两把游戏，作业写到很晚。' },
        { label: '把手机交给家长保管', effects: { mood: -1, energy: 1 }, mastery: { math: 1.0, chinese: 0.8 }, log: '主动把手机交给家长保管，学习效率高了不少。' }
      ] },
    { id: 'j_volunteer', stage: 'junior', icon: '🤝', title: '社区志愿服务', text: '社区招募周末志愿者，去敬老院陪老人聊天、打扫活动室。',
      choices: [
        { label: '报名参加', effects: { stats: { social: 3, art: 1 }, mood: 3, energy: -5 }, mastery: { morality: 1.5 }, log: '去敬老院做志愿者，听爷爷讲了很多过去的故事。' },
        { label: '留在家里复习功课', effects: { mood: -1, energy: 1 }, mastery: { math: 1.2, chinese: 0.6 }, log: '周末在家复习，把落下的功课补了补。' }
      ] },
    { id: 'j_sports_test', stage: 'junior', icon: '⏱️', title: '体育中考模拟测试', text: '体育老师公布了模拟测试成绩，你的耐久跑离满分还差一点。',
      choices: [
        { label: '每天放学后加练两圈', effects: { stats: { physique: 4 }, mood: 1, energy: -7 }, log: '每天放学后加练耐久跑，腿酸但很充实。' },
        { label: '按老师给的节奏正常训练', effects: { stats: { physique: 2 }, mood: 2, energy: -4 }, log: '按计划正常训练，找到了自己的跑步节奏。' },
        { label: '反正只是模拟，先不管', effects: { mood: 2 }, mastery: { pe: -0.6 }, log: '没把模拟体测放在心上。' }
      ] },
    { id: 'j_contest', stage: 'junior', icon: '💡', title: '青少年科创赛', text: '信息老师推荐你参加区里的青少年科技创新比赛。',
      choices: [
        { label: '接下挑战，做一个「校园节水提醒器」', effects: { stats: { tech: 4 }, mood: 2, energy: -7 }, log: '花了两周做出「校园节水提醒器」，闯进了区赛。' },
        { label: '去现场观赛，长长见识', effects: { stats: { tech: 1 }, mood: 2 }, log: '去看了科创赛展评，记下了好几个有趣的点子。' }
      ] },
    { id: 's_late', stage: 'senior', icon: '🌙', title: '晚自习的三小时', text: '晚自习铃声响起，桌上摞着没写完的卷子，你决定——',
      choices: [
        { label: '先限时刷一套数学卷', effects: { energy: -8, mood: -1 }, mastery: { math: 1.8 }, log: '晚自习限时刷了一套数学卷，手感回来了。' },
        { label: '整理今天的错题，弄懂最薄弱的点', effects: { mood: 1, energy: -4 }, mastery: { lowest: 2.0 }, log: '晚自习整理错题，把最薄弱的知识点啃了下来。' },
        { label: '去操场跑两圈，回来再学', effects: { stats: { physique: 2 }, mood: 3, energy: -3 }, mastery: { chinese: 0.8 }, log: '晚自习前去操场跑了两圈，回来头脑清醒了不少。' }
      ] },
    { id: 's_stress', stage: 'senior', icon: '🍃', title: '模考焦虑', text: '模考临近，你躺在床上翻来覆去，脑子里全是还没复习完的内容。',
      choices: [
        { label: '找朋友聊聊天，互相打打气', effects: { stats: { social: 1 }, mood: 4, energy: 2 }, log: '和朋友聊了很久，发现大家都一样紧张，反而轻松了。' },
        { label: '戴上耳机听几首歌，早点睡', effects: { mood: 4, energy: 6 }, log: '听了几首喜欢的歌，睡了一个好觉。' },
        { label: '爬起来再刷一套题', effects: { mood: -3, energy: -8 }, mastery: { math: 1.5, chinese: 0.8 }, log: '焦虑得睡不着，干脆爬起来又刷了一套题。' }
      ] },
    { id: 's_contest', stage: 'senior', icon: '🏆', title: '学科竞赛选拔', text: '竞赛教练找你谈话，希望你参加省赛集训，但这会占用不少课内时间。',
      choices: [
        { label: '冲一把，参加集训', effects: { stats: { tech: 4 }, mood: 2, energy: -8 }, mastery: { math: 1.8, physics: 1.2 }, log: '参加了竞赛集训，在草稿纸上和难题较劲。' },
        { label: '稳住课内，把基础打牢', effects: { mood: 1 }, mastery: { chinese: 1.0, math: 1.0, english: 1.0 }, log: '选择稳住课内节奏，把各科基础又过了一遍。' },
        { label: '先试听一周再决定', effects: { stats: { tech: 2 }, mood: 1, energy: -3 }, mastery: { math: 0.8 }, log: '试听了一周竞赛课，对思维很有启发。' }
      ] },
    { id: 's_goal', stage: 'senior', icon: '🎯', title: '百日誓师', text: '高考百日誓师大会上，老师发下一张目标卡，让你写下想去的方向。',
      choices: [
        { label: '认真写下目标大学和专业，贴在书桌前', effects: { mood: 3, energy: 2 }, mastery: { lowest: 1.2 }, log: '在目标卡上写下了想去的大学，贴在了书桌前。' },
        { label: '给爸爸妈妈写一封感谢信', effects: { stats: { social: 2 }, mood: 4 }, log: '给父母写了一封信，妈妈看哭了。' },
        { label: '把目标藏在心里，默默努力', effects: { mood: 2, energy: 2 }, log: '把目标藏在心里，低头把脚下的路走稳。' }
      ] },
    { id: 's_canteen', stage: 'senior', icon: '🍜', title: '食堂新窗口', text: '食堂新开了一个面档，排队的同学从窗口一直排到了门口。',
      choices: [
        { label: '排一次队，尝尝鲜', effects: { mood: 3, energy: 3 }, log: '排了十分钟队，吃到了热腾腾的牛肉面，很满足。' },
        { label: '去常吃的窗口，速战速决', effects: { energy: 2, mood: 1 }, log: '照常吃了熟悉的套餐，把时间留给午休。' }
      ] },
    { id: 's_graduation', stage: 'senior', icon: '📸', title: '毕业照', text: '毕业照拍摄那天，阳光很好，班主任说：「都笑一笑，这是你们的高三。」',
      choices: [
        { label: '拉着好朋友和老师拍一张合影', effects: { stats: { social: 2 }, mood: 4 }, log: '和好朋友、班主任拍了一张合影，笑得眯起了眼。' },
        { label: '在同学录上写下祝福', effects: { stats: { social: 1, art: 1 }, mood: 3 }, log: '在同学录上写满了祝福，也收到了很多句「前程似锦」。' }
      ] }
  ];

  /* 高考结局分段 */
  const GAOKAO_TIERS = [
    { min: 690, label: '清北 / 顶尖名校', icon: '🏆', color: '#f0a500', text: '你的名字出现在最顶尖学府的门前。十二年伏案，终于化作录取通知书上那个熠熠生辉的校徽。' },
    { min: 650, label: '985 名校', icon: '🥇', color: '#e76f51', text: '你叩开了 985 高校的大门。这里有更广阔的课堂、更优秀的同伴，也有一个更笃定的你。' },
    { min: 600, label: '211 / 双一流', icon: '🥈', color: '#3d72d9', text: '你考入了 211 / 双一流高校。那些早读的书声和晚自习的灯光，都没有被辜负。' },
    { min: 550, label: '一本院校', icon: '🥉', color: '#2a9d8f', text: '你稳稳站上了一本线。新的城市、新的校园，正等着你去探索。' },
    { min: 480, label: '本科院校', icon: '🎓', color: '#6b7aa1', text: '你被本科院校录取。高考只是人生的一站，真正的成长才刚刚开始。' },
    { min: 380, label: '专科院校', icon: '🌱', color: '#7a8f6b', text: '你进入专科院校继续深造。选一门热爱的技术，把一件事做到极致，同样能走得很远。' },
    { min: 0, label: '再战 / 职教高考', icon: '🌤️', color: '#9b8aa6', text: '这一次的分数没有达到预期，但人生从不只有一张答卷。你可以选择再来一年，也可以换一条赛道继续发光。' }
  ];

  const ZHONGKAO_TIERS = [
    { min: 620, label: '省示范 / 重点高中', icon: '🏫', color: '#f0a500', text: '你考出了漂亮的中考成绩，被省示范高中录取。' },
    { min: 540, label: '普通高中', icon: '📘', color: '#3d72d9', text: '你顺利升入普通高中，新的三年正式开启。' },
    { min: 450, label: '综合高中', icon: '🌱', color: '#2a9d8f', text: '你进入综合高中，可以继续参加普通高考，也可以探索职业技能。' },
    { min: 0, label: '中职（高考班）', icon: '🛠️', color: '#9b8aa6', text: '你选择中职高考班，换一条赛道，同样可以考大学。' }
  ];

  const STAGE_QUOTES = {
    primary: [
      '小学六年，是把「好奇」变成「习惯」的六年。',
      '今天认真写下的每一个字，都会成为未来的底气。',
      '成绩不是唯一，但认真是一种很酷的习惯。'
    ],
    junior: [
      '初中三年，你开始知道自己喜欢什么、擅长什么。',
      '青春期的烦恼很多，但它们都会变成成长的年轮。',
      '中考很重要，但比分数更重要的是你学会了为自己负责。'
    ],
    senior: [
      '高中三年，把「想去的远方」拆成每一天的行动。',
      '熬过的夜、刷过的题、流过的汗，都有它们的名字。',
      '愿你合上笔盖的那一刻，有侠客收剑入鞘的骄傲。'
    ]
  };

  window.XT_DATA = {
    SUBJECTS, GRADE_LABEL, GRADE_SHORT, SEMESTER, WEEKS_PER_TERM, STAGES,
    stageOf, GRADE_SUBJECTS, HIGH_SUBJECT_POOL, EXAM_SCHEMES, TOPIC_CARDS, QUIZ_BANK,
    ACTIVITIES, EVENTS, GAOKAO_TIERS, ZHONGKAO_TIERS, STAGE_QUOTES,
    GAOKAO_MODES, PROVINCES, DIFFICULTIES, DIFFICULTY_ORDER, DEFAULT_PROVINCE, DEFAULT_DIFFICULTY,
    ZK_SUBJECT_IDS, provinceById, zkSchemeOf, buildZkScheme, subFullOf, gaokaoFull,
    gaokaoLinesFor, lineLabelFor, defaultTrackFor, sanitizeTrack
  };
})();