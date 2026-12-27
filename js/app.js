/* ============================================================
 * 学途十二载 · 主逻辑
 * 学制 / 行动点 / 课堂小测 / 课余生活 / 考试 / 高考结局
 * 洛谷云剪贴板绑定 / 云存档 / 本地存档 / 3D 联动
 * ============================================================ */
(function () {
  'use strict';

  const D = window.XT_DATA;
  const LC = window.LuoguCloud;
  const SAVE_KEY = 'xuetu12_save_v2';
  const TABS = [
    { id: 'study', label: '学习计划', icon: '📚' },
    { id: 'life', label: '课余生活', icon: '🎨' },
    { id: 'exams', label: '考试升学', icon: '🏆' },
    { id: 'portfolio', label: '成长档案', icon: '📊' },
    { id: 'cloud', label: '洛谷云档', icon: '☁️' }
  ];
  const PALETTES = [
    { bg: '#ffe0cf', hair: '#3b2a24' },
    { bg: '#d9efe8', hair: '#2f2b2a' },
    { bg: '#e1e9ff', hair: '#4a2f25' },
    { bg: '#fff0c4', hair: '#3a2a24' },
    { bg: '#f0e2ff', hair: '#332622' },
    { bg: '#d8f0f6', hair: '#3d2b23' }
  ];
  const GROUPS = ['全部', '运动', '艺术', '科创', '阅读', '社交', '休息'];
  const GROUP_STYLE = {
    '运动': { color: '#e26755', soft: '#fdebe5', zone: 'playground' },
    '艺术': { color: '#b06ab3', soft: '#f4e8f6', zone: 'art' },
    '科创': { color: '#2b8ca6', soft: '#e3f3f7', zone: 'library' },
    '阅读': { color: '#b7791f', soft: '#fbf0dc', zone: 'library' },
    '社交': { color: '#2f9e6e', soft: '#e4f4ec', zone: 'art' },
    '休息': { color: '#6574a8', soft: '#eceffa', zone: 'home' }
  };
  const STAT_META = [
    { key: 'physique', name: '体魄', icon: '💪' },
    { key: 'art', name: '艺术', icon: '🎨' },
    { key: 'tech', name: '科创', icon: '🤖' },
    { key: 'social', name: '社交', icon: '🤝' }
  ];
  const ACHIEVEMENTS = [
    { id: 'first_class', icon: '📖', name: '第一堂课', desc: '完成第一次课堂学习', test: function (s) { return s.counters.study >= 1; } },
    { id: 'first_activity', icon: '🎈', name: '课外出发', desc: '参加第一次课余活动', test: function (s) { return s.counters.activities >= 1; } },
    { id: 'quiz_10', icon: '✅', name: '答题小能手', desc: '随堂小测累计答对 10 题', test: function (s) { return s.counters.quizCorrect >= 10; } },
    { id: 'top_exam', icon: '🏅', name: '一鸣惊人', desc: '任意一次考试得分率达到 90%', test: function (s) { return (s.exams || []).some(function (e) { return e.pct >= 0.9; }); } },
    { id: 'sport_star', icon: '💪', name: '运动健将', desc: '体魄达到 60', test: function (s) { return s.stats.physique >= 60; } },
    { id: 'art_star', icon: '🎨', name: '才艺达人', desc: '艺术达到 60', test: function (s) { return s.stats.art >= 60; } },
    { id: 'tech_geek', icon: '🤖', name: '科创极客', desc: '科创达到 60', test: function (s) { return s.stats.tech >= 60; } },
    { id: 'social_star', icon: '🤝', name: '校园人气王', desc: '社交达到 60', test: function (s) { return s.stats.social >= 60; } },
    { id: 'well_rounder', icon: '🌈', name: '六边形战士', desc: '学识 70+，体魄/艺术/科创/社交均 50+', test: function (s) { return avgMastery(s) >= 70 && s.stats.physique >= 50 && s.stats.art >= 50 && s.stats.tech >= 50 && s.stats.social >= 50; } },
    { id: 'zhongkao', icon: '🎯', name: '跨过中考', desc: '完成中考，升入高中', test: function (s) { return (s.exams || []).some(function (e) { return e.kind === 'zhongkao'; }) && s.grade >= 10; } },
    { id: 'senior_ready', icon: '🧭', name: '选科定方向', desc: '完成高一选科', test: function (s) { return s.grade >= 10 && s.trackChosen; } },
    { id: 'gaokao_done', icon: '🎓', name: '十二年圆满', desc: '完成高考，为十二年画上句号', test: function (s) { return s.graduated; } }
  ];

  let state = null;
  let hasSave = false;
  let sceneOK = false;
  let sceneInitTried = false;
  let audioCtx = null;
  let toastTimer = 0;
  const ui = {
    tab: 'study',
    lifeFilter: '全部',
    modalStack: [],
    bind: null,
    archiveText: '',
    rotate: true,
    obPalette: 0,
    bubbleTimer: null
  };

  /* ============================================================
   * 基础工具
   * ============================================================ */
  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }
  function round1(n) { return Math.round(n * 10) / 10; }
  function randInt(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function fmt(n) { return Math.round(n); }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function subjectName(id) { return D.SUBJECTS[id] ? D.SUBJECTS[id].name : id; }
  function stageOf(st) { return D.STAGES[D.stageOf(st.grade)]; }

  function timeLabel(ts) {
    if (!ts) return '';
    const d = new Date(ts);
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return mm + '-' + dd;
  }

  /* ============================================================
   * 状态
   * ============================================================ */
  function baseState() {
    return {
      version: 2,
      profile: { name: '林小满', palette: 0, createdAt: Date.now() },
      province: D.DEFAULT_PROVINCE,
      difficulty: D.DEFAULT_DIFFICULTY,
      grade: 1, term: 1, week: 1, ap: 4,
      energy: 88, mood: 76,
      stats: { physique: 12, art: 10, tech: 10, social: 12 },
      mastery: {},
      coins: 0,
      track: D.defaultTrackFor(D.provinceById(D.DEFAULT_PROVINCE).mode),
      trackChosen: false,
      highSchoolTier: null,
      exams: [], log: [], achievements: [], seenEvents: [],
      graduated: false,
      counters: { study: 0, apSpent: 0, quizTotal: 0, quizCorrect: 0, activities: 0, auto: 0 },
      cloud: { bound: false },
      lastQ: {},
      sound: true,
      onboardingSeen: false
    };
  }

  /* ============================================================
   * 考区（省份）与难度 —— 小工具
   * ============================================================ */
  function provinceOf(st) { return D.provinceById((st || state).province); }
  function difficultyOf(st) { return D.DIFFICULTIES[(st || state).difficulty] || D.DIFFICULTIES.standard; }
  function modeOf(st) { return provinceOf(st).mode; }
  function modeInfoOf(st) { return D.GAOKAO_MODES[modeOf(st)]; }

  function getSubjectIds(st) {
    st = st || state;
    if (st.grade <= 9) return D.GRADE_SUBJECTS[st.grade].slice();
    const mode = modeOf(st);
    if (mode === '33') return ['chinese', 'math', 'english'].concat((st.track.electives || []).slice(0, 3));
    if (mode === 'old') {
      const grp = st.track.first === 'arts' ? ['politics', 'history', 'geography'] : ['physics', 'chemistry', 'biology'];
      return ['chinese', 'math', 'english'].concat(grp);
    }
    return ['chinese', 'math', 'english', st.track.first].concat((st.track.electives || []).slice(0, 2));
  }

  function initMasteryFor(st, initial) {
    const ids = getSubjectIds(st).slice();
    if (st.grade >= 10) {
      D.HIGH_SUBJECT_POOL.forEach(function (id) { if (ids.indexOf(id) === -1) ids.push(id); });
    }
    ids.forEach(function (id) {
      if (st.mastery[id] == null) {
        let base = initial ? (8 + Math.random() * 5) : (6 + Math.random() * 4);
        if ((id === 'physics' || id === 'chemistry') && st.stats.tech) base += Math.min(4, st.stats.tech * 0.06);
        if (id === 'pe' && st.stats.physique) base += Math.min(4, st.stats.physique * 0.08);
        st.mastery[id] = round1(base);
      }
    });
  }

  function ensureSeniorMasteries() {
    const ids = D.HIGH_SUBJECT_POOL.concat(['chinese', 'math', 'english']);
    ids.forEach(function (id) {
      if (state.mastery[id] == null) state.mastery[id] = round1(8 + Math.random() * 5);
    });
  }

  function newState() {
    const st = baseState();
    initMasteryFor(st, true);
    addLog(st, '🎒 开学啦！欢迎来到「学途十二载」。', 'system');
    return st;
  }

  function normalizeState(obj) {
    const base = baseState();
    const st = Object.assign(base, obj);
    st.version = 2;
    st.profile = Object.assign({}, base.profile, obj.profile || {});
    st.stats = Object.assign({}, base.stats, obj.stats || {});
    st.province = D.PROVINCES.some(function (p) { return p.id === obj.province; }) ? obj.province : D.DEFAULT_PROVINCE;
    st.difficulty = D.DIFFICULTIES[obj.difficulty] ? obj.difficulty : D.DEFAULT_DIFFICULTY;
    st.track = D.sanitizeTrack(D.provinceById(st.province).mode, obj.track || base.track);
    st.counters = Object.assign({}, base.counters, obj.counters || {});
    st.cloud = Object.assign({ bound: false }, obj.cloud || {});
    st.mastery = Object.assign({}, obj.mastery || {});
    st.exams = Array.isArray(obj.exams) ? obj.exams : [];
    st.log = Array.isArray(obj.log) ? obj.log : [];
    st.achievements = Array.isArray(obj.achievements) ? obj.achievements : [];
    st.seenEvents = Array.isArray(obj.seenEvents) ? obj.seenEvents : [];
    st.lastQ = obj.lastQ || {};
    st.grade = clamp(parseInt(st.grade, 10) || 1, 1, 12);
    st.term = st.term === 2 ? 2 : 1;
    st.week = clamp(parseInt(st.week, 10) || 1, 1, D.WEEKS_PER_TERM);
    st.ap = clamp(parseInt(st.ap, 10), 0, 4);
    if (isNaN(st.ap)) st.ap = 4;
    st.energy = clamp(Number(st.energy) || 0, 0, 100);
    st.mood = clamp(Number(st.mood) || 0, 0, 100);
    st.onboardingSeen = true;
    initMasteryFor(st, false);
    return st;
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      const obj = JSON.parse(raw);
      if (!obj || !obj.grade || !obj.profile) return null;
      return normalizeState(obj);
    } catch (e) { return null; }
  }

  function saveState() {
    if (!state || !state.onboardingSeen) return;
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch (e) { /* 隐私模式或空间不足时静默 */ }
  }

  function addLog(st, text, type) {
    st = st || state;
    if (!st) return;
    st.log.unshift({ text: text, type: type || 'log', ts: Date.now() });
    if (st.log.length > 80) st.log.length = 80;
  }

  function avgMastery(st) {
    st = st || state;
    const ids = getSubjectIds(st);
    if (!ids.length) return 0;
    let sum = 0;
    ids.forEach(function (id) { sum += (st.mastery[id] == null ? 8 : st.mastery[id]); });
    return sum / ids.length;
  }

  function remainTerms(st) {
    st = st || state;
    return (12 - st.grade) * 2 + (2 - st.term) + 1;
  }

  function finalKind(st) {
    st = st || state;
    if (st.grade === 9 && st.term === 2) return 'zhongkao';
    if (st.grade === 12 && st.term === 2) return 'gaokao';
    return 'final';
  }

  function examScheme(st, kind) {
    const prov = provinceOf(st);
    if (kind === 'zhongkao') {
      return D.zkSchemeOf(prov).map(function (x) { return { id: x.id, full: x.full }; });
    }
    if (kind === 'gaokao' || st.grade >= 10) {
      const base = [{ id: 'chinese', full: 150 }, { id: 'math', full: 150 }, { id: 'english', full: 150 }];
      if (prov.mode === '33') {
        const sf = D.subFullOf(prov);
        (st.track.electives || []).slice(0, 3).forEach(function (id) { base.push({ id: id, full: sf }); });
        return base;
      }
      if (prov.mode === 'old') {
        if (st.track.first === 'arts') {
          base.push({ id: 'politics', full: 100 }, { id: 'history', full: 100 }, { id: 'geography', full: 100 });
        } else {
          base.push({ id: 'physics', full: 110 }, { id: 'chemistry', full: 100 }, { id: 'biology', full: 90 });
        }
        return base;
      }
      base.push({ id: st.track.first, full: 100 }, { id: st.track.electives[0], full: 100 }, { id: st.track.electives[1], full: 100 });
      return base;
    }
    return getSubjectIds(st).map(function (id) { return { id: id, full: 100 }; });
  }

  function subjectFullNow(id, st) {
    st = st || state;
    if (st.grade < 10) return 100;
    const hit = examScheme(st, 'final').filter(function (x) { return x.id === id; })[0];
    return hit ? hit.full : 100;
  }

  function subjectFullFor(report, id) {
    if (report.fulls && report.fulls[id]) return report.fulls[id];
    if (report.kind === 'gaokao' || (report.grade >= 10 && report.kind !== 'zhongkao')) {
      const mode = report.mode || '312';
      if (mode === '33') return ['chinese', 'math', 'english'].indexOf(id) !== -1 ? 150 : (report.subFull || 100);
      if (mode === 'old') {
        if (['chinese', 'math', 'english'].indexOf(id) !== -1) return 150;
        if (id === 'physics') return 110;
        if (id === 'biology') return 90;
        return 100;
      }
      return ['chinese', 'math', 'english'].indexOf(id) !== -1 ? 150 : 100;
    }
    if (report.kind === 'zhongkao') {
      const m = { chinese: 120, math: 120, english: 120, physics: 80, chemistry: 60, morality: 60, history: 60, pe: 80 };
      return m[id] || 100;
    }
    return 100;
  }

  /* 中考分段：按得分率折算到满分 700 的基准线（620 / 540 / 450） */
  function zhongkaoTierFor(total, full) {
    const scaled = full ? (total / full) * 700 : total;
    return D.ZHONGKAO_TIERS.filter(function (t) { return scaled >= t.min; })[0] || D.ZHONGKAO_TIERS[D.ZHONGKAO_TIERS.length - 1];
  }

  /* 高考分段：按考区、科类的参考线换算录取层次（名校线 = 特招线 + 线差） */
  function gaokaoTierFor(prov, first, total) {
    const ln = D.gaokaoLinesFor(prov, first);
    const s = ln[0], b = ln[1], j = ln[2];
    let idx = 6;
    if (total >= s + 150) idx = 0;
    else if (total >= s + 110) idx = 1;
    else if (total >= s + 60) idx = 2;
    else if (total >= s + 10) idx = 3;
    else if (total >= b) idx = 4;
    else if (total >= j) idx = 5;
    const tier = D.GAOKAO_TIERS[idx] || D.GAOKAO_TIERS[D.GAOKAO_TIERS.length - 1];
    return { tier: tier, lines: ln };
  }

  function gaokaoLineText(prov, first) {
    const ln = D.gaokaoLinesFor(prov, first);
    return '特招线 ' + ln[0] + ' / 本科线 ' + ln[1] + ' / 专科线 ' + ln[2];
  }

  /* 当前选科 / 文理的一句话描述 */
  function trackSummary(st) {
    st = st || state;
    const prov = provinceOf(st);
    if (prov.mode === '33') return '选考 ' + (st.track.electives || []).map(subjectName).join('、');
    if (prov.mode === 'old') return st.track.first === 'arts' ? '文科（政治 · 历史 · 地理）' : '理科（物理 · 化学 · 生物）';
    return '首选 ' + subjectName(st.track.first) + ' · 再选 ' + (st.track.electives || []).map(subjectName).join('、');
  }

  function trackModeHint(mode) {
    if (mode === '33') return '高一入学时从 6 科中「6 选 3」';
    if (mode === 'old') return '高一入学时进行文理分科';
    return '高一入学时进行「3+1+2」选科';
  }

  /* ============================================================
   * 音效
   * ============================================================ */
  function ensureAudio() {
    if (audioCtx) return audioCtx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      audioCtx = new AC();
    } catch (e) { audioCtx = null; }
    return audioCtx;
  }

  function tone(freq, dur, delay, type, vol) {
    if (state && state.sound === false) return;
    const ctx = ensureAudio();
    if (!ctx) return;
    if (ctx.state === 'suspended') { try { ctx.resume(); } catch (e) {} }
    const t0 = ctx.currentTime + (delay || 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol || 0.045, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain); gain.connect(ctx.destination);
    osc.start(t0); osc.stop(t0 + dur + 0.02);
  }

  function chime(kind) {
    if (!state || state.sound === false) return;
    if (kind === 'correct') { tone(660, 0.16, 0, 'sine', 0.05); tone(880, 0.22, 0.11, 'sine', 0.045); }
    else if (kind === 'wrong') { tone(300, 0.2, 0, 'triangle', 0.04); tone(230, 0.25, 0.13, 'triangle', 0.035); }
    else if (kind === 'achievement') { tone(523, 0.15, 0, 'sine', 0.05); tone(659, 0.15, 0.1, 'sine', 0.05); tone(784, 0.28, 0.2, 'sine', 0.05); }
    else if (kind === 'win') { tone(523, 0.2, 0, 'sine', 0.055); tone(659, 0.2, 0.14, 'sine', 0.055); tone(784, 0.2, 0.28, 'sine', 0.055); tone(1047, 0.5, 0.42, 'sine', 0.06); }
    else if (kind === 'start') { tone(440, 0.14, 0, 'sine', 0.045); tone(660, 0.24, 0.1, 'sine', 0.045); }
    else { tone(520, 0.07, 0, 'sine', 0.03); }
  }

  /* ============================================================
   * 效果与成长
   * ============================================================ */
  function applyEffects(eff) {
    if (!eff) return;
    const map = { stats: 'stats' };
    Object.keys(eff).forEach(function (k) {
      const v = Number(eff[k]) || 0;
      if (k === 'energy') state.energy = clamp(state.energy + v, 0, 100);
      else if (k === 'mood') state.mood = clamp(state.mood + v, 0, 100);
      else if (k === 'stats' && eff.stats) {
        Object.keys(eff.stats).forEach(function (sk) {
          if (state.stats[sk] != null) state.stats[sk] = clamp(state.stats[sk] + (Number(eff.stats[sk]) || 0), 0, 100);
        });
      } else if (state.stats[k] != null) {
        state.stats[k] = clamp(state.stats[k] + v, 0, 100);
      }
    });
  }

  function effectChips(eff, mastery) {
    const chips = [];
    const EFF_LABEL = { energy: ['精力', '⚡'], mood: ['心情', '🌈'], physique: ['体魄', '💪'], art: ['艺术', '🎨'], tech: ['科创', '🤖'], social: ['社交', '🤝'] };
    function add(k, v) {
      if (!EFF_LABEL[k]) return;
      const c = v >= 0 ? 'pos' : 'neg';
      chips.push('<span class="fx ' + c + '">' + EFF_LABEL[k][0] + ' ' + (v > 0 ? '+' : '') + Math.round(v * 10) / 10 + '</span>');
    }
    if (eff) {
      Object.keys(eff).forEach(function (k) {
        if (k === 'stats' && eff.stats) Object.keys(eff.stats).forEach(function (sk) { add(sk, eff.stats[sk]); });
        else add(k, eff[k]);
      });
    }
    if (mastery) {
      Object.keys(mastery).forEach(function (k) {
        if (k === 'lowest') chips.push('<span class="fx pos">最弱科目 +' + mastery[k] + '%</span>');
        else if (D.SUBJECTS[k]) chips.push('<span class="fx pos">' + D.SUBJECTS[k].name + ' +' + mastery[k] + '%</span>');
      });
    }
    return chips.join('');
  }

  function effectSummaryText(eff, mastery) {
    const parts = [];
    const L = { energy: '精力', mood: '心情', physique: '体魄', art: '艺术', tech: '科创', social: '社交' };
    function add(k, v) { if (L[k]) parts.push(L[k] + ' ' + (v > 0 ? '+' : '') + (Math.round(v * 10) / 10)); }
    if (eff) {
      Object.keys(eff).forEach(function (k) {
        if (k === 'stats' && eff.stats) Object.keys(eff.stats).forEach(function (sk) { add(sk, eff.stats[sk]); });
        else add(k, eff[k]);
      });
    }
    if (mastery) {
      Object.keys(mastery).forEach(function (k) {
        if (k === 'lowest') parts.push('最弱科目 +' + mastery[k] + '%');
        else if (D.SUBJECTS[k]) parts.push(D.SUBJECTS[k].name + ' +' + mastery[k] + '%');
      });
    }
    return parts.join('，');
  }

  function checkAchievements(showToast) {
    const newly = [];
    ACHIEVEMENTS.forEach(function (a) {
      if (state.achievements.indexOf(a.id) === -1 && a.test(state)) {
        state.achievements.push(a.id);
        newly.push(a);
      }
    });
    if (newly.length && showToast !== false) {
      newly.forEach(function (a) {
        toast('🏅 解锁成就：' + a.icon + ' ' + a.name, 'ok', 3600);
      });
      chime('achievement');
    }
    return newly;
  }

  function computeTitle(st) {
    st = st || state;
    const acad = avgMastery(st);
    const vals = [
      { k: 'acad', v: acad, title: '全能学霸' },
      { k: 'physique', v: st.stats.physique, title: '运动健将' },
      { k: 'art', v: st.stats.art, title: '文艺青年' },
      { k: 'tech', v: st.stats.tech, title: '科创极客' },
      { k: 'social', v: st.stats.social, title: '校园人气王' },
      { k: 'mood', v: st.mood, title: '快乐成长家' }
    ];
    const min = Math.min(acad, st.stats.physique, st.stats.art, st.stats.tech, st.stats.social);
    if (min >= 55) return '六边形战士';
    vals.sort(function (a, b) { return b.v - a.v; });
    if (vals[0].k === 'acad' && st.stats.art >= 50) return '文理兼修';
    return vals[0].title;
  }

  /* ============================================================
   * 题库
   * ============================================================ */
  function numericQuestion(q, correct, deltas, exp) {
    const set = {}; const opts = [];
    function push(v) {
      const s = String(v);
      if (!set[s] && opts.length < 4) { set[s] = true; opts.push(s); }
    }
    push(correct);
    deltas.forEach(function (d) { if (opts.length < 4) push(Math.round((correct + d) * 100) / 100); });
    let k = 1;
    while (opts.length < 4) { push(Math.round((correct + (k % 2 ? k : -k)) * 100) / 100); k++; }
    const shuffled = shuffle(opts);
    return { topic: '数学小测', q: q, opts: shuffled, a: shuffled.indexOf(String(correct)), exp: exp };
  }

  function explicitQuestion(q, correct, wrongs, exp) {
    const opts = shuffle([correct].concat(wrongs));
    return { topic: '数学小测', q: q, opts: opts, a: opts.indexOf(correct), exp: exp };
  }

  function generateMathQuestion(grade) {
    const r = randInt;
    if (grade <= 2) {
      if (grade === 1 || Math.random() < 0.55) {
        const a = r(3, 12), b = r(2, 20 - a);
        return numericQuestion(a + ' + ' + b + ' = ?', a + b, [-1, 1, 2, -2, 10], '先算个位相加，再算十位；满十要向十位进一。');
      }
      const a = r(2, 9), b = r(2, 9);
      return numericQuestion(a + ' × ' + b + ' = ?', a * b, [-a, a, 1, -1, 2], '想一想乘法口诀：' + a + ' × ' + b + ' = ' + a * b + '。');
    }
    if (grade <= 4) {
      if (Math.random() < 0.5) {
        const a = r(11, 39), b = r(2, 9);
        return numericQuestion(a + ' × ' + b + ' = ?', a * b, [-b, b, 10, -10], '两位数乘一位数：从个位乘起，个位满几十就向十位进几。');
      }
      const b = r(2, 9), q = r(3, 12), a = b * q;
      return numericQuestion(a + ' ÷ ' + b + ' = ?', q, [-1, 1, 2, -2], '除法是乘法的逆运算：想「' + b + ' × 几 = ' + a + '」。');
    }
    if (grade <= 6) {
      if (Math.random() < 0.5) {
        const x = r(2, 12), a = r(2, 6), b = r(1, 15);
        return numericQuestion('解方程：' + a + 'x + ' + b + ' = ' + (a * x + b) + '，x = ?', x, [-1, 1, 2, -2, 3], '先把常数项移到等号右边，再两边同时除以 x 的系数。');
      }
      const total = r(4, 12) * 10;
      const pct = [10, 20, 25, 50][r(0, 3)];
      return numericQuestion(total + ' 的 ' + pct + '% 是多少？', Math.round(total * pct / 100), [-5, 5, -10, 10], '把百分数化成分数：' + pct + '% = ' + pct + '/100，再与 ' + total + ' 相乘。');
    }
    if (grade === 7) {
      if (Math.random() < 0.5) {
        const x = r(2, 10), a = r(2, 5), b = r(1, 12);
        return numericQuestion('若 ' + a + 'x − ' + b + ' = ' + (a * x - b) + '，则 x = ?', x, [-1, 1, 2, -2], '移项要变号：' + a + 'x = ' + (a * x - b) + ' + ' + b + '，再系数化为 1。');
      }
      const x = r(2, 8), y = r(1, 7);
      return numericQuestion('当 x = ' + x + ' 时，代数式 2x + ' + y + ' 的值是？', 2 * x + y, [-2, 2, -1, 4], '把 x 的值代入，先算乘法，再算加法。');
    }
    if (grade === 8) {
      if (Math.random() < 0.5) {
        const a = r(2, 9);
        return explicitQuestion('因式分解：x² − ' + (a * a) + ' = ?', '(x+' + a + ')(x−' + a + ')', ['(x+' + a + ')²', '(x−' + a + ')²', 'x(x−' + a + ')'], '平方差公式：a² − b² = (a + b)(a − b)。');
      }
      const a = r(3, 6), b = r(4, 8);
      return numericQuestion('直角三角形两条直角边分别是 ' + a + ' 和 ' + b + '，斜边长是？', Math.round(Math.sqrt(a * a + b * b) * 100) / 100, [-1, 1, 2, -2], '勾股定理：a² + b² = c²。');
    }
    if (grade === 9) {
      if (Math.random() < 0.5) {
        const a = r(1, 4), b = r(a + 1, 6);
        return explicitQuestion('方程 x² − ' + (a + b) + 'x + ' + (a * b) + ' = 0 的两根是？', 'x₁ = ' + a + '，x₂ = ' + b, ['x₁ = ' + (a + 1) + '，x₂ = ' + b, 'x₁ = −' + a + '，x₂ = −' + b, 'x₁ = 1，x₂ = ' + (a * b)], '因式分解得 (x − ' + a + ')(x − ' + b + ') = 0，所以两根为 ' + a + ' 和 ' + b + '。');
      }
      const opts = [
        { q: 'sin 30° 的值是？', c: '0.5', w: ['1', '√3/2', '√2/2'], e: '特殊角三角函数值：sin 30° = 1/2。' },
        { q: 'cos 60° 的值是？', c: '0.5', w: ['1', '√3/2', '√2/2'], e: 'cos 60° = 1/2。' }
      ];
      const o = pick(opts);
      return explicitQuestion(o.q, o.c, o.w, o.e);
    }
    if (grade === 10) {
      const cases = [
        function () { const x = randInt(2, 5); return numericQuestion('已知 f(x) = x² + 2x，则 f(' + x + ') = ?', x * x + 2 * x, [-2, 2, 4, -4], '把 x 的值代入解析式：f(' + x + ') = ' + x + '² + 2×' + x + ' = ' + (x * x + 2 * x) + '。'); },
        function () { return numericQuestion('log₂ 8 = ?', 3, [-1, 1, 2], '因为 2³ = 8，所以 log₂ 8 = 3。'); },
        function () { const a = randInt(2, 5); return numericQuestion('若 sin α = ' + a + '/5，且 α 为锐角，则 cos α = ?', Math.round(Math.sqrt(25 - a * a) / 5 * 100) / 100, [-0.2, 0.2, 0.4], '由 sin²α + cos²α = 1，且锐角 cos α > 0。'); }
      ];
      return pick(cases)();
    }
    if (grade === 11) {
      const cases = [
        function () { const a1 = randInt(1, 5), d = randInt(2, 4); return numericQuestion('等差数列中，a₁ = ' + a1 + '，公差 d = ' + d + '，则 a₅ = ?', a1 + 4 * d, [-d, d, 2, -2], 'a₅ = a₁ + 4d = ' + a1 + ' + 4×' + d + ' = ' + (a1 + 4 * d) + '。'); },
        function () { const x = randInt(2, 4); return numericQuestion('已知 f(x) = x³，则 f′(' + x + ') = ?', 3 * x * x, [-2, 2, -4, 4], 'f′(x) = 3x²，代入 x = ' + x + ' 得 ' + 3 * x * x + '。'); },
        function () { const n = randInt(4, 6); return numericQuestion('从 ' + n + ' 个不同元素中任取 2 个，组合数 C(' + n + ',2) = ?', n * (n - 1) / 2, [-2, 2, -3, 3], 'C(n,2) = n(n−1)/2 = ' + n + '×' + (n - 1) + '/2 = ' + n * (n - 1) / 2 + '。'); }
      ];
      return pick(cases)();
    }
    const cases = [
      function () { return explicitQuestion('定积分 ∫₀¹ 2x dx = ?', '1', ['2', '0.5', '0'], '∫ 2x dx = x²，代入 0 到 1 得 1 − 0 = 1。'); },
      function () { return numericQuestion('已知 f(x) = eˣ，则 f′(0) = ?', 1, [-1, 2, 0], '(eˣ)′ = eˣ，所以 f′(0) = e⁰ = 1。'); },
      function () { const n = randInt(4, 6); return numericQuestion('从 ' + n + ' 个不同元素中任取 2 个，组合数 C(' + n + ',2) = ?', n * (n - 1) / 2, [-2, 2, -3, 3], 'C(n,2) = n(n−1)/2 = ' + n * (n - 1) / 2 + '。'); }
    ];
    return pick(cases)();
  }

  function topicFor(subjectId, grade, preferName) {
    const list = (D.TOPIC_CARDS[subjectId] || []).filter(function (t) { return grade >= t.min && grade <= t.max; });
    if (!list.length) return { name: '综合复习', points: '把本学期的知识点串成思维导图，找到它们之间的联系。' };
    if (preferName) {
      const found = list.filter(function (t) { return t.name === preferName; })[0];
      if (found) return found;
    }
    return pick(list);
  }

  function buildQuestion(subjectId, st) {
    st = st || state;
    const grade = st.grade;
    let q, card;
    if (subjectId === 'math') {
      const gen = generateMathQuestion(grade);
      q = gen;
      card = pick((D.TOPIC_CARDS.math || []).filter(function (t) { return grade >= t.min && grade <= t.max; }));
      if (!card) card = { name: '计算小测', points: '先看清运算顺序，再动笔计算，最后记得检查。' };
    } else {
      let bank = (D.QUIZ_BANK[subjectId] || []).filter(function (x) { return grade >= x.min && grade <= x.max; });
      if (!bank.length) {
        const all = D.QUIZ_BANK[subjectId] || [];
        all.slice().sort(function (a, b) { return Math.abs(a.min - grade) - Math.abs(b.min - grade); });
        bank = all.slice(0, 1);
      }
      let idx = Math.floor(Math.random() * bank.length);
      if (bank.length > 1 && st.lastQ && st.lastQ[subjectId] === idx) idx = (idx + 1 + Math.floor(Math.random() * (bank.length - 1))) % bank.length;
      if (st.lastQ) st.lastQ[subjectId] = idx;
      q = Object.assign({}, bank[idx]);
      card = topicFor(subjectId, grade, q.topic);
    }
    return {
      topic: card ? card.name : (q.topic || '随堂小测'),
      points: card ? card.points : '',
      q: q.q, opts: q.opts.slice(), a: q.a, exp: q.exp
    };
  }

  function applyStudy(subjectId, opt) {
    opt = opt || {};
    if (state.ap <= 0 || state.graduated) return { gain: 0, coins: 0, correct: false };
    const auto = !!opt.auto;
    const correct = opt.correct !== false;
    const mastery = state.mastery[subjectId] == null ? 8 : state.mastery[subjectId];
    const diff = difficultyOf(state);
    const gradeFactor = Math.max(0.72, 1.06 - (state.grade - 1) * 0.02);
    const moodFactor = state.mood < 30 ? 0.82 : (state.mood > 75 ? 1.08 : 1.0);
    const energyFactor = state.energy < 20 ? 0.72 : 1.0;
    const quality = auto ? (0.86 + Math.random() * 0.14) * (correct ? 1.02 : 0.92) : (correct ? 1.18 : 0.88);
    const dim = 1 - Math.max(0, mastery - 62) / 150;
    let gain = Math.max(0.6, 3.9 * gradeFactor * moodFactor * energyFactor * quality * dim * diff.studyGain);
    if (subjectId === 'pe') {
      gain *= 0.9;
      state.stats.physique = clamp(state.stats.physique + 1.0 * diff.activityGain, 0, 100);
    }
    gain = round1(gain);
    state.mastery[subjectId] = clamp(mastery + gain, 0, 100);
    const cost = round1((subjectId === 'pe' ? 11 : Math.max(5, 7 - Math.floor(state.stats.physique / 40))) * diff.energyCost);
    state.energy = clamp(state.energy - cost, 0, 100);
    state.mood = clamp(state.mood + (correct ? 1 : (auto ? 0 : -1)) + (subjectId === 'pe' ? 2 : 0), 0, 100);
    let coins = 0;
    if (correct) { state.counters.quizCorrect++; coins = auto ? 1 : 2; state.coins += coins; }
    state.counters.quizTotal++;
    state.counters.study++;
    state.counters.apSpent++;
    if (auto) state.counters.auto++;
    state.ap--;
    const sub = D.SUBJECTS[subjectId];
    addLog(state, sub.icon + ' ' + (auto ? '自动学习' : '课堂') + ' · ' + sub.name + '：掌握度 +' + gain + '%' + (correct ? '，随堂小测答对' : '，随堂小测答错'), auto ? 'auto' : 'study');
    checkAchievements(!auto);
    return { gain: gain, coins: coins, correct: correct };
  }

  /* 按难度缩放课余活动的效果：正向收益 ×activityGain，耗精力 ×activityCost，恢复精力 ×recharge */
  function scaleEffectsForDifficulty(eff, diff) {
    if (!eff) return eff;
    const out = {};
    Object.keys(eff).forEach(function (k) {
      if (k === 'stats' && eff.stats) {
        out.stats = {};
        Object.keys(eff.stats).forEach(function (sk) {
          const v = Number(eff.stats[sk]) || 0;
          out.stats[sk] = round1(v > 0 ? v * diff.activityGain : v);
        });
      } else {
        const v = Number(eff[k]) || 0;
        if (k === 'energy') out[k] = round1(v >= 0 ? v * diff.recharge : v * diff.activityCost);
        else out[k] = round1(v > 0 ? v * diff.activityGain : v);
      }
    });
    return out;
  }

  function applyActivity(id, opt) {
    opt = opt || {};
    if (state.ap <= 0 || state.graduated) return null;
    const act = D.ACTIVITIES.filter(function (a) { return a.id === id; })[0];
    if (!act) return null;
    const diff = difficultyOf(state);
    applyEffects(scaleEffectsForDifficulty(act.effects || {}, diff));
    const ids = getSubjectIds(state);
    const boosted = [];
    if (act.mastery) {
      Object.keys(act.mastery).forEach(function (k) {
        if (ids.indexOf(k) !== -1) {
          const g = round1(act.mastery[k] * (0.9 + Math.random() * 0.2) * diff.activityGain);
          state.mastery[k] = clamp((state.mastery[k] == null ? 8 : state.mastery[k]) + g, 0, 100);
          boosted.push(D.SUBJECTS[k].name + ' +' + g + '%');
        }
      });
    }
    state.ap--;
    state.counters.activities++;
    state.counters.apSpent++;
    if (opt.auto) state.counters.auto++;
    addLog(state, act.icon + ' 课余 · ' + act.name + '：' + effectSummaryText(act.effects, act.mastery), 'life');
    checkAchievements(!opt.auto);
    return { act: act, boosted: boosted };
  }

  function eligibleActivities() {
    const stage = D.stageOf(state.grade);
    return D.ACTIVITIES.filter(function (a) {
      if (a.stages.indexOf(stage) === -1) return false;
      if (a.minGrade && state.grade < a.minGrade) return false;
      return true;
    });
  }

  /* ============================================================
   * 自动安排 / 快进
   * ============================================================ */
  function chooseStudyTarget(subs) {
    const sorted = subs.slice().sort(function (a, b) { return (state.mastery[a] || 8) - (state.mastery[b] || 8); });
    const pool = Math.max(1, Math.ceil(sorted.length * 0.68));
    const idx = Math.min(sorted.length - 1, Math.floor(Math.pow(Math.random(), 1.7) * pool));
    return sorted[idx];
  }

  function autoSpendAP(strategy) {
    const counts = { study: 0, activity: 0, rest: 0 };
    const diff = difficultyOf(state);
    const autoRate = function (base) { return clamp(base * diff.autoCorrect, 0.05, 0.97); };
    let guard = 0;
    while (state.ap > 0 && !state.graduated && guard++ < 12) {
      const subs = getSubjectIds(state);
      if (state.energy < 24) {
        applyActivity('sleep', { auto: true }); counts.rest++; continue;
      }
      const r = Math.random();
      const lifeList = eligibleActivities().filter(function (a) { return a.group !== '休息'; });
      if (strategy === 'exam') {
        if (r < 0.86 || state.ap === 1) {
          const target = chooseStudyTarget(subs);
          const correct = Math.random() < autoRate(0.74);
          applyStudy(target, { auto: true, correct: correct });
          counts.study++;
        } else {
          if (state.energy < 45) { applyActivity('sleep', { auto: true }); counts.rest++; }
          else { applyActivity('music', { auto: true }); counts.rest++; }
        }
      } else if (strategy === 'happy') {
        if (r < 0.46) {
          const act = pick(lifeList);
          applyActivity(act.id, { auto: true }); counts.activity++;
        } else if (r < 0.84) {
          const target = chooseStudyTarget(subs);
          applyStudy(target, { auto: true, correct: Math.random() < autoRate(0.7) }); counts.study++;
        } else {
          applyActivity(state.energy < 55 ? 'sleep' : 'music', { auto: true }); counts.rest++;
        }
      } else {
        if (r < 0.58) {
          const target = chooseStudyTarget(subs);
          applyStudy(target, { auto: true, correct: Math.random() < autoRate(0.72) }); counts.study++;
        } else if (r < 0.86) {
          const act = pick(lifeList);
          applyActivity(act.id, { auto: true }); counts.activity++;
        } else {
          applyActivity(state.energy < 55 ? 'sleep' : 'music', { auto: true }); counts.rest++;
        }
      }
    }
    return counts;
  }

  function advanceWeek() {
    if (state.week < D.WEEKS_PER_TERM) state.week++;
    const rc = difficultyOf(state).recharge;
    state.ap = 4;
    state.energy = clamp(state.energy + round1(22 * rc), 0, 100);
    state.mood = clamp(state.mood + round1(5 * rc), 0, 100);
  }

  function advanceTerm() {
    const old = { grade: state.grade, term: state.term };
    const rc = difficultyOf(state).recharge;
    if (state.term === 1) {
      state.term = 2; state.week = 1; state.ap = 4;
      state.energy = clamp(state.energy + round1(35 * rc), 0, 100);
      state.mood = clamp(state.mood + round1(8 * rc), 0, 100);
      addLog(state, '❄️ 寒假结束，' + D.GRADE_LABEL[state.grade] + '下学期开始。', 'system');
    } else if (state.grade < 12) {
      state.grade++; state.term = 1; state.week = 1; state.ap = 4;
      state.energy = clamp(state.energy + round1(40 * rc), 0, 100);
      state.mood = clamp(state.mood + round1(10 * rc), 0, 100);
      if (state.grade === 10) state.trackChosen = false;
      initMasteryFor(state, false);
      addLog(state, '🎒 新学年开始：' + D.GRADE_LABEL[state.grade] + '上学期。', 'system');
      if (state.grade === 7) addLog(state, '🌱 升入初中，课程表变丰富了。', 'system');
      if (state.grade === 10) addLog(state, '🏫 升入高中，新的三年开始了。', 'system');
    }
    return old;
  }

  function levelInfo(pct) {
    if (pct >= 0.9) return { level: 'A+ · 出类拔萃', comment: '这一仗打得漂亮，基础扎实、状态在线。' };
    if (pct >= 0.82) return { level: 'A · 优秀', comment: '发挥出色，继续保持这份专注。' };
    if (pct >= 0.72) return { level: 'B+ · 良好', comment: '大部分知识点都掌握得不错，再补一补薄弱项。' };
    if (pct >= 0.62) return { level: 'B · 稳步向上', comment: '节奏稳定，把错题弄懂就能再上一个台阶。' };
    if (pct >= 0.5) return { level: 'C · 仍需努力', comment: '基础还在，但漏洞不少，接下来要针对性复习。' };
    return { level: 'D · 加把劲', comment: '这次不太理想，别灰心——先补最基础的部分。' };
  }

  function runExam(kind, opts) {
    opts = opts || {};
    const prov = provinceOf(state);
    const diff = difficultyOf(state);
    const scheme = examScheme(state, kind);
    const scores = {}; const fulls = {};
    let total = 0, full = 0;
    scheme.forEach(function (item) {
      let m = state.mastery[item.id] == null ? 8 : state.mastery[item.id];
      if (item.id === 'pe') m = m * 0.45 + state.stats.physique * 0.55;
      let raw = m + (state.mood - 65) * 0.045 + (state.energy - 60) * 0.02 + (Math.random() * diff.variance * 2 - diff.variance) + diff.examBias;
      if (kind === 'gaokao') raw += (state.mood >= 60 ? 0.6 : -1.8) * (diff.id === 'hard' ? 1.5 : diff.id === 'easy' ? 0.6 : 1);
      if (state.energy < 20) raw -= 2 * (diff.id === 'hard' ? 1.25 : 1);
      raw = clamp(raw, 0, 100);
      const sc = Math.round(item.full * (0.06 + 0.94 * raw / 100));
      scores[item.id] = sc; fulls[item.id] = item.full;
      total += sc; full += item.full;
    });
    const pct = total / full;
    const lv = levelInfo(pct);
    const highExam = kind === 'gaokao' || state.grade >= 10;
    const trackFirst = highExam && prov.mode !== '33' ? state.track.first : '';
    let tier = null;
    let regionNote = '';
    if (kind === 'zhongkao') {
      tier = zhongkaoTierFor(total, full);
      state.highSchoolTier = tier.label;
      regionNote = '📍 ' + prov.name + '中考 · 满分 ' + full + ' 分';
    }
    if (kind === 'gaokao') {
      tier = gaokaoTierFor(prov, trackFirst, total).tier;
      regionNote = '📍 ' + prov.name + '高考 · ' + (prov.mode === '33' ? '综合' : D.lineLabelFor(prov, trackFirst)) + ' · ' + gaokaoLineText(prov, trackFirst);
    }
    const labelMap = { mid: '期中考试', final: '期末考试', zhongkao: '中考', gaokao: '高考' };
    const report = {
      id: 'e' + Date.now() + randInt(100, 999),
      grade: state.grade, term: state.term, week: state.week, kind: kind, kindLabel: labelMap[kind],
      total: total, full: full, pct: pct, scores: scores, fulls: fulls,
      level: lv.level, comment: lv.comment,
      dateLabel: D.GRADE_LABEL[state.grade] + ' ' + D.SEMESTER[state.term],
      provinceName: prov.name, mode: prov.mode, subFull: prov.subFull || 0, trackFirst: trackFirst, regionNote: regionNote,
      tier: tier ? { label: tier.label, icon: tier.icon, color: tier.color, text: tier.text } : null
    };
    state.exams.push(report);
    if (state.exams.length > 40) state.exams = state.exams.slice(-40);
    state.coins += Math.max(2, Math.round(pct * 10));
    state.energy = clamp(state.energy - 10, 0, 100);
    state.mood = clamp(state.mood + (pct >= 0.8 ? 4 : (pct < 0.5 ? -4 : 0)), 0, 100);
    addLog(state, (kind === 'gaokao' ? '🏆 ' : kind === 'zhongkao' ? '🎯 ' : '📝 ') + labelMap[kind] + '：' + total + ' / ' + full + '（' + lv.level + '）', 'exam');
    checkAchievements(!opts.silent);
    saveState();
    return report;
  }

  /* ============================================================
   * 考试 / 学期 / 结局流程
   * ============================================================ */
  function requestFinishWeek() {
    if (state.graduated) { toast('高考已经结束啦，去「成长档案」看看吧'); return; }
    if (state.ap > 0) {
      confirmModal({
        title: '还没用完行动点',
        text: '本周还有 ' + state.ap + ' 个行动点。确定现在结束本周吗？',
        okText: '结束本周', cancelText: '再安排一下',
        onOk: function () { doFinishWeek('manual'); }
      });
    } else {
      doFinishWeek('manual');
    }
  }

  function doFinishWeek(mode) {
    if (state.graduated) return;
    const w = state.week;
    if (w === 2) {
      const rep = runExam('mid', { silent: mode === 'auto' });
      if (mode === 'auto') {
        advanceWeek(); checkAchievements(true); renderAll(); saveState();
        toast('期中考试完成：' + rep.total + ' / ' + rep.full + '（' + rep.level + '）', 'ok', 4200);
      } else {
        showExamReport(rep, {
          isFinal: false,
          onClose: function () { advanceWeek(); renderAll(); saveState(); maybeEvent(); }
        });
      }
      return;
    }
    if (w === 4) {
      const kind = finalKind();
      const rep = runExam(kind, { silent: false });
      showExamReport(rep, {
        isFinal: true,
        onClose: function () { onFinalClosed(rep); }
      });
      return;
    }
    // 第 1 / 3 周
    advanceWeek(); renderAll(); saveState();
    if (mode === 'manual') maybeEvent();
  }

  function onFinalClosed(report) {
    if (state.grade === 12 && state.term === 2) {
      state.graduated = true;
      state.week = 4; state.ap = 0;
      addLog(state, '🎓 高考结束，十二年学籍正式归档。', 'system');
      checkAchievements(true);
      saveState(); renderAll();
      showEndingModal(report);
      return;
    }
    const old = { grade: state.grade, term: state.term };
    advanceTerm();
    renderAll(); saveState();
    showTermModal(old, report);
  }

  function showTermModal(old, report) {
    const enteringJunior = old.grade === 6 && old.term === 2;
    const enteringSenior = old.grade === 9 && old.term === 2;
    let icon = '🍃', kicker = '新学年 · 开学', title = D.GRADE_LABEL[state.grade] + '，开学啦';
    let text = '新学年、新课本、新同学，继续出发。';
    let btn = '进入新学期';
    if (enteringJunior) {
      icon = '🌱'; kicker = '小升初 · 新学段'; title = '初中，你好！';
      text = '告别小学六年，你走进初中校园。课程变多了，社团更丰富了，也要学会自己安排时间。';
      btn = '进入初中';
    } else if (enteringSenior) {
      icon = '🎓'; kicker = '中考放榜 · 新学段'; title = '高中，你好！';
      const tier = report.tier ? report.tier.label : (state.highSchoolTier || '普通高中');
      text = '中考录取方向：' + tier + '。' + (report.tier ? report.tier.text : '') + ' 新的三年，从选科开始。';
      btn = '进入高一 · 选择选科';
    } else if (old.term === 1) {
      icon = '❄️'; kicker = '学期结束 · 寒假'; title = D.GRADE_LABEL[state.grade] + '上学期 · 告一段落';
      text = '假期里好好休息，也别忘了读两本喜欢的书。新学期，精力与心情已经恢复。';
      btn = '进入下学期';
    } else if (state.grade === 12) {
      icon = '🔥'; kicker = '高三 · 决战之年'; title = '高三来了';
      text = '高三来了。把目标拆成每一天，稳稳走好——你比自己想象的更有力量。';
    }
    const totalStudy = state.counters.study, totalAct = state.counters.activities;
    const ctx = openModal({
      eyebrow: kicker, title: title, size: 'md', className: 'term-modal', dismissible: false,
      body: '<div class="term-hero"><div class="term-icon">' + icon + '</div><div class="term-kicker">' + esc(kicker) + '</div><h2>' + esc(title) + '</h2><p class="term-text">' + esc(text) + '</p>'
        + '<div class="term-stats"><span>已上课 <b>' + totalStudy + '</b> 次</span><span>课余活动 <b>' + totalAct + '</b> 次</span><span>知识星 <b>' + state.coins + '</b></span></div></div>',
      footer: '<button class="btn primary lg" data-term-go>' + btn + ' →</button>',
      onClose: function () {
        renderAll(); saveState();
        if (enteringSenior) openSubjectSelectionModal();
      }
    });
    ctx.foot.querySelector('[data-term-go]').addEventListener('click', function () { ctx.close(); });
  }

  function showExamReport(report, ctxOpts) {
    ctxOpts = ctxOpts || {};
    const pctPct = Math.round(report.pct * 100);
    let rows = '';
    Object.keys(report.scores).forEach(function (id) {
      const sub = D.SUBJECTS[id] || { name: id, color: '#888', soft: '#eee', icon: '·' };
      const sc = report.scores[id], fm = subjectFullFor(report, id);
      rows += '<div class="score-row"><span class="score-sub"><i style="background:' + sub.soft + ';color:' + sub.color + '">' + sub.icon + '</i>' + sub.name + '</span>'
        + '<span class="score-bar"><i style="width:' + Math.round(sc / fm * 100) + '%;background:' + sub.color + '"></i></span>'
        + '<span class="score-num"><b>' + sc + '</b> / ' + fm + '</span></div>';
    });
    let tierHTML = '';
    if (report.tier) {
      tierHTML = '<div class="report-tier" style="--tc:' + report.tier.color + '"><span class="tier-ic">' + report.tier.icon + '</span><div><b>' + esc(report.tier.label) + '</b><p>' + esc(report.tier.text) + '</p></div></div>';
    }
    const isGaokao = report.kind === 'gaokao';
    const body = '<div class="report-hero" style="--pc:' + (report.pct >= 0.72 ? '#2a9d8f' : report.pct >= 0.5 ? '#e08a00' : '#e26755') + '">'
      + '<div class="report-ring" style="--p:' + pctPct + '"><div><b>' + pctPct + '<small>%</small></b><span>得分率</span></div></div>'
      + '<div class="report-main"><span class="report-kicker">' + esc(report.dateLabel) + ' · 第 ' + report.week + ' 周</span>'
      + (report.regionNote ? '<span class="report-region">' + esc(report.regionNote) + '</span>' : '')
      + '<h3>' + esc(report.kindLabel) + '成绩单</h3>'
      + '<div class="report-total"><b>' + report.total + '</b><span>/ ' + report.full + ' 分</span></div>'
      + '<span class="report-level">' + esc(report.level) + '</span></div></div>'
      + tierHTML
      + '<div class="score-list">' + rows + '</div>'
      + '<div class="report-comment"><span>📝 成长评语</span><p>' + esc(report.comment) + '</p></div>';
    const footer = '<button class="btn primary lg" data-report-go>' + (isGaokao ? '查看高考结局 →' : '继续 →') + '</button>';
    const modal = openModal({
      eyebrow: isGaokao ? 'GAOKAO REPORT' : report.kind === 'zhongkao' ? 'ZHONGKAO REPORT' : 'EXAM REPORT',
      title: '', size: 'md', className: 'report-modal', body: body, footer: footer, dismissible: false,
      onClose: ctxOpts.onClose
    });
    modal.foot.querySelector('[data-report-go]').addEventListener('click', function () { modal.close(); });
  }

  function showEndingModal(report) {
    const prov = D.provinceById(report.province || state.province);
    const firstForLine = report.trackFirst || (prov.mode === '33' ? '' : state.track.first);
    const tier = report.tier || gaokaoTierFor(prov, firstForLine, report.total).tier;
    const lineNote = '📍 ' + prov.name + '考生 · ' + (prov.mode === '33' ? '综合' : D.lineLabelFor(prov, firstForLine)) + ' · ' + gaokaoLineText(prov, firstForLine);
    const archetype = computeTitle();
    let topId = null, topPct = -1;
    Object.keys(report.scores).forEach(function (id) {
      const p = report.scores[id] / subjectFullFor(report, id);
      if (p > topPct) { topPct = p; topId = id; }
    });
    const correctRate = state.counters.quizTotal ? Math.round(state.counters.quizCorrect / state.counters.quizTotal * 100) : 0;
    const body = '<div class="ending">'
      + '<div class="ending-rays"></div>'
      + '<div class="ending-badge" style="--tc:' + tier.color + '">' + tier.icon + '</div>'
      + '<div class="ending-kicker">' + new Date().getFullYear() + ' · 高考放榜 · 十二年圆满</div>'
      + '<h2 class="ending-title">' + esc(tier.label) + '</h2>'
      + '<div class="ending-score"><b>' + report.total + '</b><span>/ ' + report.full + '</span></div>'
      + '<p class="ending-text">' + esc(tier.text) + '</p>'
      + '<div class="ending-tags"><span>' + esc(lineNote) + '</span><span>🏅 成长称号：' + esc(archetype) + '</span><span>📚 最高科目：' + esc(topId ? subjectName(topId) : '—') + ' ' + (topId ? report.scores[topId] : 0) + ' 分</span></div>'
      + '<div class="ending-mini"><div><b>' + state.counters.study + '</b><span>节课堂</span></div><div><b>' + state.counters.activities + '</b><span>次课余活动</span></div><div><b>' + correctRate + '%</b><span>小测正确率</span></div><div><b>' + state.exams.length + '</b><span>场考试</span></div></div>'
      + '<div class="ending-actions"><button class="btn primary lg" data-ending="portfolio">📊 查看成长档案</button><button class="btn ghost lg" data-ending="again">🔄 再读一次</button><button class="btn ghost lg" data-ending="stay">🎓 再逛逛校园</button></div>'
      + '</div>';
    const ctx = openModal({ title: '', size: 'xl', className: 'ending-overlay-modal', body: body, dismissible: true });
    confettiDOM(); chime('win');
    if (sceneOK && window.Campus3D) window.Campus3D.celebrate();
    ctx.el.querySelectorAll('[data-ending]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const act = btn.getAttribute('data-ending');
        ctx.close();
        if (act === 'portfolio') {
          ui.tab = 'portfolio'; renderAll();
          setTimeout(function () { const v = $('#view'); if (v) v.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 80);
        } else if (act === 'again') {
          confirmModal({
            title: '重新开始十二年？', text: '将清空当前浏览器里的本地存档（已生成的云存档码不受影响）。', okText: '重新开始', danger: true,
            onOk: function () {
              try { localStorage.removeItem(SAVE_KEY); } catch (e) {}
              state = newState(); state.onboardingSeen = false; hasSave = false;
              ui.tab = 'study'; ui.lifeFilter = '全部';
              renderAll(); showOnboarding(false);
            }
          });
        }
      });
    });
  }

  const ELECT_INFO = {
    physics: { icon: '⚡', desc: '工科、计算机、医学、航天等专业方向更宽' },
    history: { icon: '📜', desc: '人文社科、法学、语言、新闻等方向更有优势' },
    chemistry: { icon: '⚗️', desc: '与物理搭配专业覆盖面广，重记忆与推理' },
    biology: { icon: '🌿', desc: '医学、生命科学、环境等方向的好搭档' },
    politics: { icon: '⚖️', desc: '法学、公共管理、新闻等方向常选，重理解与表达' },
    geography: { icon: '🗺️', desc: '文理兼收，重图表判读与逻辑分析' }
  };

  /* 按考区的高考模式打开对应的选科 / 文理分科弹窗 */
  function openSubjectSelectionModal() {
    if (state.grade < 10) return;
    if (state.trackChosen) return;
    const prov = provinceOf(state);
    if (prov.mode === '33') return openTrack33Modal(prov);
    if (prov.mode === 'old') return openTrackOldModal(prov);
    openTrack312Modal(prov);
  }

  function openTrack312Modal(prov) {
    let selFirst = state.track.first === 'history' ? 'history' : 'physics';
    let selElectives = (state.track.electives || []).filter(function (x) { return ['chemistry', 'biology', 'politics', 'geography'].indexOf(x) !== -1; }).slice(0, 2);
    function firstCard(id) {
      return '<button type="button" class="sel-card ' + (selFirst === id ? 'active' : '') + '" data-first="' + id + '"><span class="sel-ic">' + ELECT_INFO[id].icon + '</span><b>' + subjectName(id) + '</b><small>' + ELECT_INFO[id].desc + '</small></button>';
    }
    function elecCard(id) {
      return '<button type="button" class="sel-card ' + (selElectives.indexOf(id) !== -1 ? 'active' : '') + '" data-elec="' + id + '"><span class="sel-ic">' + ELECT_INFO[id].icon + '</span><b>' + subjectName(id) + '</b><small>' + ELECT_INFO[id].desc + '</small><span class="sel-check">✓</span></button>';
    }
    const body = '<div class="select-intro"><p>新高考「3+1+2」（' + esc(prov.name) + '）：语文、数学、英语各 150 分；<b>首选科目</b>（物理 / 历史）100 分；<b>再选两科</b>（化学、生物、政治、地理中选 2 科）各 100 分，总分 <b>750</b>。</p><p class="sel-note">首选物理 → 可报专业更广；首选历史 → 人文社科更对口。选科确定后，高中三年将按这套组合学习与高考。</p></div>'
      + '<div class="select-step"><h4>① 首选科目 <small>二选一</small></h4><div class="sel-grid two">' + firstCard('physics') + firstCard('history') + '</div></div>'
      + '<div class="select-step"><h4>② 再选科目 <small>四选二</small></h4><div class="sel-grid four">' + ['chemistry', 'biology', 'politics', 'geography'].map(elecCard).join('') + '</div></div>'
      + '<div class="form-msg" id="selMsg"></div>';
    const ctx = openModal({
      eyebrow: 'SENIOR HIGH · 3+1+2 · ' + prov.name, title: '高一选科 · 定下方向', size: 'lg', className: 'select-modal', body: body, dismissible: false,
      footer: '<span class="foot-hint">已选：<b data-sel-summary></b></span><button class="btn primary lg" data-sel-confirm disabled>确认选科，开始高一 →</button>'
    });
    function sync() {
      $all('.sel-card[data-first]', ctx.el).forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-first') === selFirst); });
      $all('.sel-card[data-elec]', ctx.el).forEach(function (b) { b.classList.toggle('active', selElectives.indexOf(b.getAttribute('data-elec')) !== -1); });
      const sum = ctx.foot.querySelector('[data-sel-summary]');
      const confirm = ctx.foot.querySelector('[data-sel-confirm]');
      sum.textContent = subjectName(selFirst) + (selElectives.length ? ' + ' + selElectives.map(subjectName).join(' + ') : '（再选还差 ' + (2 - selElectives.length) + ' 科）');
      confirm.disabled = selElectives.length !== 2;
    }
    $all('.sel-card[data-first]', ctx.el).forEach(function (b) {
      b.addEventListener('click', function () { selFirst = b.getAttribute('data-first'); sync(); chime('click'); });
    });
    $all('.sel-card[data-elec]', ctx.el).forEach(function (b) {
      b.addEventListener('click', function () {
        const id = b.getAttribute('data-elec');
        const i = selElectives.indexOf(id);
        if (i !== -1) selElectives.splice(i, 1);
        else if (selElectives.length < 2) selElectives.push(id);
        else {
          const msg = $('#selMsg', ctx.el); if (msg) msg.textContent = '再选科目最多选 2 科，先取消一科再选。';
          return;
        }
        sync(); chime('click');
      });
    });
    sync();
    ctx.foot.querySelector('[data-sel-confirm]').addEventListener('click', function () {
      if (selElectives.length !== 2) return;
      state.track = { first: selFirst, electives: selElectives.slice() };
      state.trackChosen = true;
      ensureSeniorMasteries();
      addLog(state, '🧭 高中选科（' + prov.name + ' · 3+1+2）：首选 ' + subjectName(selFirst) + '，再选 ' + selElectives.map(subjectName).join('、') + '。', 'system');
      saveState(); ctx.close(); renderAll();
      toast('选科已确定：' + subjectName(selFirst) + ' + ' + selElectives.map(subjectName).join(' + ') + '，新的课表已更新', 'ok', 3800);
      chime('start');
    });
  }

  function openTrack33Modal(prov) {
    const sf = D.subFullOf(prov);
    const total = 450 + sf * 3;
    let sel = state.trackChosen ? (state.track.electives || []).filter(function (x) { return D.HIGH_SUBJECT_POOL.indexOf(x) !== -1; }).slice(0, 3) : [];
    function card(id) {
      return '<button type="button" class="sel-card ' + (sel.indexOf(id) !== -1 ? 'active' : '') + '" data-elec="' + id + '"><span class="sel-ic">' + ELECT_INFO[id].icon + '</span><b>' + subjectName(id) + '</b><small>' + ELECT_INFO[id].desc + '</small><span class="sel-check">✓</span></button>';
    }
    const body = '<div class="select-intro"><p>新高考「3+3」（' + esc(prov.name) + '）：语文、数学、英语各 150 分；从 物理、化学、生物、政治、历史、地理 中<b>任选 3 科</b>，每科 <b>' + sf + '</b> 分，总分 <b>' + total + '</b>。</p><p class="sel-note">' + esc(prov.note || '选考 6 选 3，不分文理。') + ' 选科确定后，高中三年将按这 3 科学习与高考。</p></div>'
      + '<div class="select-step"><h4>选考科目 <small>六选三</small></h4><div class="sel-grid three">' + D.HIGH_SUBJECT_POOL.map(card).join('') + '</div></div>'
      + '<div class="form-msg" id="selMsg"></div>';
    const ctx = openModal({
      eyebrow: 'SENIOR HIGH · 3+3 · ' + prov.name, title: '高一选科 · 六选三', size: 'lg', className: 'select-modal', body: body, dismissible: false,
      footer: '<span class="foot-hint">已选：<b data-sel-summary></b></span><button class="btn primary lg" data-sel-confirm disabled>确认选科，开始高一 →</button>'
    });
    function sync() {
      $all('.sel-card[data-elec]', ctx.el).forEach(function (b) { b.classList.toggle('active', sel.indexOf(b.getAttribute('data-elec')) !== -1); });
      const sum = ctx.foot.querySelector('[data-sel-summary]');
      const confirm = ctx.foot.querySelector('[data-sel-confirm]');
      sum.textContent = sel.length ? sel.map(subjectName).join(' + ') + (sel.length < 3 ? '（还差 ' + (3 - sel.length) + ' 科）' : '') : '（6 选 3，还差 3 科）';
      confirm.disabled = sel.length !== 3;
    }
    $all('.sel-card[data-elec]', ctx.el).forEach(function (b) {
      b.addEventListener('click', function () {
        const id = b.getAttribute('data-elec');
        const i = sel.indexOf(id);
        const msg = $('#selMsg', ctx.el);
        if (i !== -1) sel.splice(i, 1);
        else if (sel.length < 3) sel.push(id);
        else { if (msg) msg.textContent = '选考科目最多选 3 科，先取消一科再选。'; return; }
        if (msg) msg.textContent = '';
        sync(); chime('click');
      });
    });
    sync();
    ctx.foot.querySelector('[data-sel-confirm]').addEventListener('click', function () {
      if (sel.length !== 3) return;
      state.track = { first: null, electives: sel.slice() };
      state.trackChosen = true;
      ensureSeniorMasteries();
      addLog(state, '🧭 高中选科（' + prov.name + ' · 3+3）：' + sel.map(subjectName).join('、') + '。', 'system');
      saveState(); ctx.close(); renderAll();
      toast('选科已确定：' + sel.map(subjectName).join(' + ') + '，总分 ' + total + '，新的课表已更新', 'ok', 3800);
      chime('start');
    });
  }

  function openTrackOldModal(prov) {
    let sel = state.track.first === 'arts' ? 'arts' : 'science';
    const opts = [
      { id: 'arts', icon: '🏛️', name: '文科', sub: '政治 100 · 历史 100 · 地理 100', desc: '文综 300 分：人文社科、法学、语言、新闻等方向' },
      { id: 'science', icon: '🔬', name: '理科', sub: '物理 110 · 化学 100 · 生物 90', desc: '理综 300 分：工科、医学、计算机、航天等方向' }
    ];
    function card(o) {
      return '<button type="button" class="sel-card old-card ' + (sel === o.id ? 'active' : '') + '" data-old="' + o.id + '"><span class="sel-ic">' + o.icon + '</span><b>' + o.name + '</b><em class="sel-sub">' + o.sub + '</em><small>' + o.desc + '</small><span class="sel-check">✓</span></button>';
    }
    const body = '<div class="select-intro"><p>传统文理分科（' + esc(prov.name) + '）：语文、数学、英语各 150 分；<b>文科</b>考文综（政治、历史、地理各 100 分），<b>理科</b>考理综（物理 110、化学 100、生物 90），总分 <b>750</b>。</p><p class="sel-note">' + esc(prov.note || '') + ' 分科后高中三年按文科或理科的 6 科学习与高考；之后若在「编辑学籍」里更改考区，会按新的高考模式重新选科。</p></div>'
      + '<div class="select-step"><h4>文理分科 <small>二选一</small></h4><div class="sel-grid two">' + opts.map(card).join('') + '</div></div>'
      + '<div class="form-msg" id="selMsg"></div>';
    const ctx = openModal({
      eyebrow: 'SENIOR HIGH · 文理分科 · ' + prov.name, title: '高一文理分科 · 定下方向', size: 'lg', className: 'select-modal', body: body, dismissible: false,
      footer: '<span class="foot-hint">已选：<b data-sel-summary></b></span><button class="btn primary lg" data-sel-confirm>确认分科，开始高一 →</button>'
    });
    function sync() {
      $all('.sel-card[data-old]', ctx.el).forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-old') === sel); });
      ctx.foot.querySelector('[data-sel-summary]').textContent = sel === 'arts' ? '文科（政治 + 历史 + 地理）' : '理科（物理 + 化学 + 生物）';
    }
    $all('.sel-card[data-old]', ctx.el).forEach(function (b) {
      b.addEventListener('click', function () { sel = b.getAttribute('data-old'); sync(); chime('click'); });
    });
    sync();
    ctx.foot.querySelector('[data-sel-confirm]').addEventListener('click', function () {
      state.track = { first: sel, electives: [] };
      state.trackChosen = true;
      ensureSeniorMasteries();
      addLog(state, '🧭 文理分科（' + prov.name + '）：' + (sel === 'arts' ? '文科（政治、历史、地理）' : '理科（物理、化学、生物）') + '。', 'system');
      saveState(); ctx.close(); renderAll();
      toast('分科已确定：' + (sel === 'arts' ? '文科 · 政治 + 历史 + 地理' : '理科 · 物理 + 化学 + 生物') + '，新的课表已更新', 'ok', 3800);
      chime('start');
    });
  }

  /* ============================================================
   * 课堂弹窗
   * ============================================================ */
  function openStudyModal(subjectId) {
    const st = state;
    if (st.graduated) { toast('已经毕业啦，去成长档案看看吧'); return; }
    if (st.ap <= 0) { toast('本周行动点用完啦，结束本周或点击「自动过本周」', 'warn'); return; }
    const sub = D.SUBJECTS[subjectId];
    const q = buildQuestion(subjectId, st);
    const full = (subjectId === 'pe') ? 100 : null;
    const body = '<div class="study-modal" style="--sc:' + sub.color + ';--ss:' + sub.soft + '">'
      + '<div class="sm-top"><div class="sm-icon">' + sub.icon + '</div><div><span class="sm-grade">' + D.GRADE_LABEL[st.grade] + ' · ' + D.SEMESTER[st.term] + ' · 第 ' + st.week + ' 周</span><h3>' + sub.name + '课堂</h3></div><span class="sm-ap">−1 行动点</span></div>'
      + '<div class="sm-topic"><span>📌 知识点</span><b>' + esc(q.topic) + '</b><p>' + esc(q.points) + '</p></div>'
      + '<div class="sm-quiz"><span class="sm-q-label">随堂小测 · 答对额外 +掌握度</span><h4>' + esc(q.q) + '</h4><div class="sm-opts" role="group">'
      + q.opts.map(function (o, i) { return '<button type="button" class="sm-opt" data-opt="' + i + '"><span>' + 'ABCD'[i] + '</span><em>' + esc(o) + '</em></button>'; }).join('')
      + '</div></div><div class="sm-result" hidden></div></div>';
    const ctx = openModal({ title: '', size: 'md', className: 'study-overlay-modal', body: body, footer: '<button class="btn primary lg" data-sm-continue disabled>答完小测继续 →</button>', dismissible: true });
    let answered = false;
    const resultEl = $('.sm-result', ctx.el);
    const contBtn = ctx.foot.querySelector('[data-sm-continue]');
    function finish(correct) {
      if (answered) return;
      answered = true;
      const res = applyStudy(subjectId, { correct: correct, auto: false });
      $all('.sm-opt', ctx.el).forEach(function (btn) {
        const i = Number(btn.getAttribute('data-opt'));
        btn.disabled = true;
        if (i === q.a) btn.classList.add('right');
        if (i === chosenIndex && !correct) btn.classList.add('wrong');
      });
      resultEl.hidden = false;
      resultEl.className = 'sm-result ' + (correct ? 'ok' : 'bad');
      resultEl.innerHTML = '<div class="sm-verdict">' + (correct ? '🎉 答对了！' : '💡 差一点点，记住这个知识点') + '</div>'
        + '<p class="sm-exp"><b>解析：</b>' + esc(q.exp) + '</p>'
        + '<div class="sm-reward"><span>掌握度 <b>+' + res.gain + '%</b></span>' + (res.coins ? '<span>知识星 <b>+' + res.coins + '</b></span>' : '') + '</div>';
      contBtn.disabled = false;
      contBtn.textContent = '收下成长，继续 →';
      chime(correct ? 'correct' : 'wrong');
      if (sceneOK && window.Campus3D) window.Campus3D.focusZone('classroom', subjectId === 'pe' ? '体育课，动起来！' : sub.name + '课进行中…');
      syncScene();
      renderAll();
    }
    let chosenIndex = -1;
    $all('.sm-opt', ctx.el).forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (answered) return;
        chosenIndex = Number(btn.getAttribute('data-opt'));
        finish(chosenIndex === q.a);
      });
    });
    contBtn.addEventListener('click', function () { ctx.close(); });
    if (sceneOK && window.Campus3D) window.Campus3D.setBubble(sub.name + '课，认真听讲…');
  }

  function doActivity(id) {
    if (state.graduated) { toast('已经毕业啦，去成长档案看看吧'); return; }
    if (state.ap <= 0) { toast('本周行动点用完啦，结束本周继续', 'warn'); return; }
    const res = applyActivity(id, { auto: false });
    if (!res) return;
    const act = res.act;
    const gs = GROUP_STYLE[act.group] || GROUP_STYLE['休息'];
    const zone = gs.zone;
    const summary = effectSummaryText(act.effects, act.mastery);
    if (sceneOK && window.Campus3D) {
      const bubbleMap = { '运动': '运动一下，活力满满！', '艺术': '在艺术里放松一下～', '科创': '动手做点好玩的！', '阅读': '安静地读一会儿书…', '社交': '和伙伴们在一起！', '休息': '好好休息，充充电。' };
      window.Campus3D.focusZone(zone, bubbleMap[act.group] || '课余时间！');
    }
    toast(act.icon + ' ' + act.name + '：' + summary, 'ok', 3300);
    chime('click');
    saveState(); renderAll();
    if (res.boosted && res.boosted.length) { /* 已包含在摘要中，不重复提示 */ }
  }

  /* ============================================================
   * 随机事件
   * ============================================================ */
  function maybeEvent() {
    if (state.graduated) return;
    const stage = D.stageOf(state.grade);
    const pool = D.EVENTS.filter(function (e) { return e.stage === stage && state.seenEvents.indexOf(e.id) === -1; });
    if (!pool.length) return;
    if (Math.random() > 0.7) return;
    triggerEvent(pick(pool));
  }

  function triggerEvent(ev) {
    const ctx = openModal({
      eyebrow: 'CAMPUS STORY · 校园小剧场', title: '', size: 'md', className: 'event-modal', dismissible: false,
      body: '<div class="event-box"><div class="event-icon">' + ev.icon + '</div><h3>' + esc(ev.title) + '</h3><p>' + esc(ev.text) + '</p></div>',
      footer: '<div class="choice-list">' + ev.choices.map(function (c, i) { return '<button type="button" class="choice-btn" data-choice="' + i + '"><span>' + String.fromCharCode(65 + i) + '</span>' + esc(c.label) + '</button>'; }).join('') + '</div>'
    });
    ctx.foot.querySelectorAll('[data-choice]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const ch = ev.choices[Number(btn.getAttribute('data-choice'))];
        applyEffects(ch.effects || {});
        if (ch.mastery) {
          Object.keys(ch.mastery).forEach(function (k) {
            let target = k;
            if (k === 'lowest') {
              const ids = getSubjectIds(state).slice().sort(function (a, b) { return (state.mastery[a] || 0) - (state.mastery[b] || 0); });
              target = ids[0];
            }
            if (state.mastery[target] != null) state.mastery[target] = clamp(state.mastery[target] + ch.mastery[k], 0, 100);
          });
        }
        state.seenEvents.push(ev.id);
        if (state.seenEvents.length > 40) state.seenEvents = state.seenEvents.slice(-40);
        addLog(state, ev.icon + ' ' + ch.log, 'event');
        checkAchievements(true);
        saveState();
        ctx.body.innerHTML = '<div class="event-result"><div class="event-icon">' + ev.icon + '</div><h3>' + esc(ch.log) + '</h3><div class="event-rewards">' + effectChips(ch.effects, ch.mastery) + '</div></div>';
        ctx.foot.innerHTML = '<button class="btn primary lg" data-event-ok>继续 →</button>';
        ctx.foot.querySelector('[data-event-ok]').addEventListener('click', function () { ctx.close(); });
        chime('click');
        renderAll();
      });
    });
  }

  /* ============================================================
   * 模态框 / toast / 彩带
   * ============================================================ */
  function openModal(opts) {
    opts = opts || {};
    const root = document.getElementById('modalRoot');
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    const dismissible = opts.dismissible !== false;
    overlay.innerHTML = '<div class="modal modal-' + (opts.size || 'md') + ' ' + (opts.className || '') + '" role="dialog" aria-modal="true" aria-label="' + esc(opts.title || '对话框') + '">'
      + (dismissible ? '<button class="modal-x" type="button" aria-label="关闭">✕</button>' : '')
      + '<div class="modal-head">' + (opts.eyebrow ? '<div class="modal-eyebrow">' + esc(opts.eyebrow) + '</div>' : '') + (opts.title ? '<h2>' + esc(opts.title) + '</h2>' : '') + (opts.subtitle ? '<p class="modal-sub">' + opts.subtitle + '</p>' : '') + '</div>'
      + '<div class="modal-body">' + (opts.body || '') + '</div>'
      + (opts.footer ? '<div class="modal-foot">' + opts.footer + '</div>' : '')
      + '</div>';
    root.appendChild(overlay);
    const ctx = {
      el: overlay, modal: overlay.querySelector('.modal'), body: overlay.querySelector('.modal-body'),
      foot: overlay.querySelector('.modal-foot'), opts: opts, closed: false,
      close: function () { closeModal(ctx); }
    };
    const x = overlay.querySelector('.modal-x');
    if (x) x.addEventListener('click', function () { ctx.close(); });
    overlay.addEventListener('mousedown', function (ev) { if (ev.target === overlay && dismissible) ctx.close(); });
    ui.modalStack.push(ctx);
    document.body.classList.add('modal-open');
    requestAnimationFrame(function () { overlay.classList.add('open'); });
    if (typeof opts.onMount === 'function') opts.onMount(ctx);
    return ctx;
  }

  function closeModal(ctx) {
    if (!ctx || ctx.closed) return;
    ctx.closed = true;
    ctx.el.classList.remove('open');
    setTimeout(function () { if (ctx.el.parentNode) ctx.el.parentNode.removeChild(ctx.el); }, 180);
    ui.modalStack = ui.modalStack.filter(function (m) { return m !== ctx; });
    if (!ui.modalStack.length) document.body.classList.remove('modal-open');
    if (typeof ctx.opts.onClose === 'function') ctx.opts.onClose();
  }

  function confirmModal(opts) {
    const body = '<p class="confirm-text">' + (opts.text || '') + '</p>';
    const footer = '<button class="btn ghost" data-cancel>取消</button><button class="btn ' + (opts.danger ? 'danger' : 'primary') + '" data-ok>' + esc(opts.okText || '确定') + '</button>';
    const ctx = openModal({ title: opts.title || '请确认', size: 'sm', body: body, footer: footer, dismissible: true });
    ctx.foot.querySelector('[data-cancel]').addEventListener('click', function () { ctx.close(); });
    ctx.foot.querySelector('[data-ok]').addEventListener('click', function () {
      ctx.close();
      if (typeof opts.onOk === 'function') opts.onOk();
    });
    return ctx;
  }

  function toast(msg, type, duration) {
    const root = document.getElementById('toastRoot');
    if (!root) return;
    const el = document.createElement('div');
    el.className = 'toast ' + (type || 'info');
    el.textContent = msg;
    root.appendChild(el);
    while (root.children.length > 4) root.removeChild(root.firstChild);
    requestAnimationFrame(function () { el.classList.add('show'); });
    setTimeout(function () {
      el.classList.remove('show');
      setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 260);
    }, duration || 3000);
  }

  function confettiDOM() {
    const root = document.getElementById('confettiRoot');
    if (!root) return;
    root.innerHTML = '';
    const colors = ['#ff8fab', '#ffd166', '#54b6a7', '#5b8def', '#f08c2e', '#c7a6ff', '#e76f51'];
    for (let i = 0; i < 70; i++) {
      const bit = document.createElement('i');
      bit.className = 'confetti-bit';
      bit.style.left = (Math.random() * 100) + '%';
      bit.style.background = colors[i % colors.length];
      bit.style.animationDelay = (Math.random() * 0.7) + 's';
      bit.style.animationDuration = (2.4 + Math.random() * 2.2) + 's';
      bit.style.width = (6 + Math.random() * 8) + 'px';
      bit.style.height = (9 + Math.random() * 10) + 'px';
      bit.style.transform = 'rotate(' + (Math.random() * 180) + 'deg)';
      root.appendChild(bit);
    }
    setTimeout(function () { root.innerHTML = ''; }, 5200);
  }

  /* ============================================================
   * 渲染：顶栏 / 学籍卡 / 时间轴 / 标签
   * ============================================================ */
  function avatarSvgAt(grade, palIdx, graduated) {
    const p = PALETTES[(palIdx || 0) % PALETTES.length];
    const stage = D.stageOf(grade);
    const univ = stage === 'primary' ? '#f8f3e6' : stage === 'junior' ? '#8ab6e0' : '#506fa6';
    const scarf = stage === 'primary' && !graduated;
    return '<svg class="avatar-svg" viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">'
      + '<rect width="80" height="80" rx="24" fill="' + p.bg + '"/>'
      + '<circle cx="62" cy="16" r="11" fill="#ffffff" opacity=".35"/>'
      + '<path d="M6 80c1-15 11-24 24-26h20c13 2 23 11 24 26z" fill="' + univ + '"/>'
      + (scarf ? '<path d="M29 55l11 9 11-9 4 5-10 7 2 8-7-6-7 6 2-8-10-7z" fill="#e63f3f"/>' : '')
      + '<rect x="35" y="47" width="10" height="10" rx="4" fill="#f6c9a8"/>'
      + '<circle cx="40" cy="34" r="16" fill="#f6c9a8"/>'
      + '<path d="M24 34c-1-13 8-20 17-20 10 0 18 7 16 20-4-6-7-8-12-9-6 4-13 6-21 9z" fill="' + p.hair + '"/>'
      + '<circle cx="34" cy="36" r="1.8" fill="#2c2522"/><circle cx="46" cy="36" r="1.8" fill="#2c2522"/>'
      + '<path d="M36 42q4 3 8 0" fill="none" stroke="#b65c52" stroke-width="1.8" stroke-linecap="round"/>'
      + '<circle cx="30" cy="40" r="2.4" fill="#f5a39a" opacity=".6"/><circle cx="50" cy="40" r="2.4" fill="#f5a39a" opacity=".6"/>'
      + (graduated ? '<path d="M22 22l18-8 18 8-18 8z" fill="#2f3550"/><rect x="37" y="13" width="6" height="10" fill="#2f3550"/><path d="M56 24v9" stroke="#f2c66d" stroke-width="2.4" stroke-linecap="round"/>' : '')
      + '</svg>';
  }

  function renderHeader() {
    const stage = stageOf(state);
    const hs = document.getElementById('headerStatus');
    if (hs) {
      hs.innerHTML = '<span class="status-chip" style="--sc:' + stage.color + '"><span class="status-dot"></span>' + stage.icon + ' ' + stage.name + ' · ' + (state.graduated ? '已毕业' : D.GRADE_LABEL[state.grade] + ' · ' + D.SEMESTER[state.term] + '第 ' + state.week + ' 周') + '</span>';
    }
    const lb = document.getElementById('luoguBtn');
    if (lb) {
      if (state.cloud && state.cloud.bound) {
        lb.innerHTML = '<span class="luo-mini-avatar"><img src="' + LC.USER_ICON + encodeURIComponent(state.cloud.uid) + '.png" alt="" referrerpolicy="no-referrer" onerror="this.style.display=\'none\';this.nextElementSibling.style.display=\'flex\'"><span class="luo-fallback">' + esc((state.cloud.name || '洛').slice(0, 1)) + '</span></span><span class="luo-btn-text"><b>' + esc(state.cloud.name || ('UID ' + state.cloud.uid)) + '</b><i>已绑定洛谷</i></span>';
        lb.classList.add('bound');
      } else {
        lb.innerHTML = '<span class="luo-ic">◈</span><span class="luo-btn-text"><b>绑定洛谷</b><i>云剪贴板</i></span>';
        lb.classList.remove('bound');
      }
    }
    const sb = document.getElementById('soundBtn');
    if (sb) { sb.textContent = state.sound === false ? '🔇' : '🔊'; sb.setAttribute('aria-label', state.sound === false ? '打开音效' : '关闭音效'); }
  }

  function apDotsHTML(small) {
    let s = '';
    for (let i = 0; i < 4; i++) s += '<i class="' + (i < state.ap ? 'on' : '') + '"></i>';
    return '<span class="ap-dots' + (small ? ' sm' : '') + '">' + s + '</span>';
  }

  function apCapsule() {
    return '<div class="ap-capsule" title="每周 4 个行动点"><span>行动点</span><b>' + state.ap + '/4</b>' + apDotsHTML(true) + '</div>';
  }

  function renderStudentPanel() {
    const el = document.getElementById('studentPanel');
    if (!el) return;
    const stage = stageOf(state);
    const prov = provinceOf(state);
    const diff = difficultyOf(state);
    const quotes = D.STAGE_QUOTES[D.stageOf(state.grade)] || [''];
    const quote = quotes[(state.grade + state.term + state.week) % quotes.length];
    const academic = avgMastery(state);
    const age = state.grade + 5;
    function meter(label, val, ico, cls) {
      const v = Math.round(clamp(val, 0, 100));
      return '<div class="meter ' + cls + '"><div class="meter-top"><span>' + ico + ' ' + label + '</span><b>' + v + '</b></div><div class="meter-bar"><i style="width:' + v + '%"></i></div></div>';
    }
    function statRow(label, val, ico) {
      const v = Math.round(clamp(val, 0, 100));
      return '<div class="sp-stat"><span class="sp-stat-name">' + ico + ' ' + label + '</span><span class="sp-stat-val">' + v + '</span><span class="sp-stat-bar"><i style="width:' + v + '%"></i></span></div>';
    }
    el.innerHTML = '<div class="sp-head">'
      + '<div class="sp-avatar">' + avatarSvgAt(state.grade, state.profile.palette, state.graduated) + '</div>'
      + '<div class="sp-id"><span class="sp-kicker">' + stage.icon + ' ' + stage.name + ' · ' + age + ' 岁</span><h2>' + esc(state.profile.name) + '</h2><p class="sp-meta">' + esc(state.highSchoolTier || stage.sub) + '</p></div>'
      + '<button class="icon-btn" id="editProfileBtn" title="修改学籍 · 省份 · 难度" aria-label="编辑学籍">✎</button>'
      + '</div>'
      + '<div class="sp-grade" style="--sc:' + stage.color + '">'
      + '<div class="sp-grade-main">' + (state.graduated ? '已毕业' : D.GRADE_LABEL[state.grade]) + '</div>'
      + '<div class="sp-grade-sub">' + (state.graduated ? '高考已结束 · 十二年圆满' : D.SEMESTER[state.term] + ' · 第 ' + state.week + ' 周') + '</div>'
      + (state.graduated ? '' : '<div class="sp-countdown">' + (state.grade === 12 && state.term === 2 ? '高考就在这个学期，稳住节奏！' : '距离高考还有 <b>' + remainTerms() + '</b> 个学期') + '</div>')
      + '</div>'
      + '<div class="sp-quote">“' + quote + '”</div>'
      + '<div class="sp-region"><span class="sp-region-chip" title="高考考区">📍 ' + esc(prov.name + ' · ' + D.GAOKAO_MODES[prov.mode].short) + '</span><span class="sp-region-chip" style="--dc:' + diff.color + '" title="当前难度">' + diff.icon + ' ' + esc(diff.name) + ' 难度</span></div>'
      + '<div class="sp-meters">'
      + meter('精力', state.energy, '⚡', 'energy') + meter('心情', state.mood, '🌈', 'mood')
      + '<div class="ap-meter"><div class="meter-top"><span>📌 行动点</span><b>' + state.ap + ' / 4</b></div>' + apDotsHTML() + '</div>'
      + '</div>'
      + '<div class="sp-stats">'
      + statRow('学识', academic, '📖') + statRow('体魄', state.stats.physique, '💪')
      + statRow('艺术', state.stats.art, '🎨') + statRow('科创', state.stats.tech, '🤖')
      + statRow('社交', state.stats.social, '🤝') + statRow('心态', state.mood, '🌈')
      + '</div>'
      + '<div class="sp-coins"><span>⭐ 知识星</span><b>' + state.coins + '</b><span class="sp-title">称号：' + esc(computeTitle()) + '</span></div>';
    const editBtn = $('#editProfileBtn', el);
    if (editBtn) editBtn.addEventListener('click', openProfileModal);
  }

  function renderGradeTrack() {
    const el = document.getElementById('gradeTrack');
    if (!el) return;
    let html = '<div class="gt-inner">';
    for (let g = 1; g <= 12; g++) {
      const st = D.STAGES[D.stageOf(g)];
      const done = g < state.grade || (g === state.grade && state.graduated);
      const cur = g === state.grade && !state.graduated;
      html += '<div class="gt-item ' + (cur ? 'current ' : '') + (done ? 'done' : '') + '" style="--c:' + st.color + '" data-grade="' + g + '" title="' + D.GRADE_LABEL[g] + ' · ' + st.name + '">'
        + '<span class="gt-dot">' + (done ? '✓' : g) + '</span><span class="gt-name">' + D.GRADE_SHORT[g] + '</span></div>';
    }
    html += '</div><div class="gt-legend"><span style="--c:' + D.STAGES.primary.color + '">🎒 小学 1–6</span><span style="--c:' + D.STAGES.junior.color + '">📘 初中 7–9</span><span style="--c:' + D.STAGES.senior.color + '">🎓 高中 10–12</span></div>';
    el.innerHTML = html;
    $all('.gt-item', el).forEach(function (item) {
      item.addEventListener('click', function () {
        const g = Number(item.getAttribute('data-grade'));
        const st = D.STAGES[D.stageOf(g)];
        toast(D.GRADE_LABEL[g] + ' · ' + st.name + '：' + st.sub, 'info', 2400);
      });
    });
  }

  function renderTabs() {
    const el = document.getElementById('tabs');
    if (!el) return;
    el.innerHTML = TABS.map(function (t) {
      return '<button type="button" class="tab ' + (ui.tab === t.id ? 'active' : '') + '" data-tab="' + t.id + '" role="tab" aria-selected="' + (ui.tab === t.id) + '"><span class="tab-ic">' + t.icon + '</span><span>' + t.label + '</span>' + (t.id === 'cloud' && state.cloud.bound ? '<i class="tab-dot"></i>' : '') + '</button>';
    }).join('');
    $all('.tab', el).forEach(function (b) {
      b.addEventListener('click', function () {
        const tab = b.getAttribute('data-tab');
        if (ui.tab === tab) return;
        ui.tab = tab; chime('click'); renderTabs(); renderView();
        const v = document.getElementById('view'); if (v) v.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
    });
  }

  function syncScene() {
    if (!sceneOK || !window.Campus3D) return;
    window.Campus3D.setState({ grade: state.grade, term: state.term, week: state.week, stage: D.stageOf(state.grade), mood: state.mood, graduated: state.graduated });
  }

  function renderSceneOverlays() {
    const sceneEl = document.getElementById('scene3d');
    const stage = stageOf(state);
    const season = state.term === 1 ? 'autumn' : (state.grade === 12 && state.term === 2 && state.week >= 4 ? 'summer' : 'spring');
    if (sceneEl) sceneEl.setAttribute('data-season', season);
    const sc = document.getElementById('stageChip');
    if (sc) sc.innerHTML = stage.icon + ' ' + stage.name + ' · ' + (state.graduated ? '毕业' : D.GRADE_LABEL[state.grade]);
    const sea = document.getElementById('seasonChip');
    if (sea) sea.textContent = season === 'autumn' ? '🍂 秋日开学' : season === 'summer' ? '☀️ 盛夏高考' : '🌸 春日学期';
    const rb = document.getElementById('rotateToggle');
    if (rb) { rb.textContent = ui.rotate ? '⟳ 自动旋转' : '⟳ 已暂停'; rb.classList.toggle('active', ui.rotate); }
  }

  function renderAll() {
    renderHeader();
    renderStudentPanel();
    renderGradeTrack();
    renderTabs();
    renderView();
    syncScene();
    renderSceneOverlays();
  }

  /* ============================================================
   * 渲染：各标签页
   * ============================================================ */
  function renderView() {
    const v = document.getElementById('view');
    if (!v) return;
    if (ui.tab === 'study') v.innerHTML = studyHTML();
    else if (ui.tab === 'life') v.innerHTML = lifeHTML();
    else if (ui.tab === 'exams') v.innerHTML = examsHTML();
    else if (ui.tab === 'portfolio') v.innerHTML = portfolioHTML();
    else if (ui.tab === 'cloud') v.innerHTML = cloudHTML();
    bindViewEvents();
  }

  function headActionsHTML(showFast) {
    return '<div class="head-actions">' + apCapsule()
      + '<button class="btn ghost" id="autoWeekBtn" type="button">⚡ 自动过本周</button>'
      + (showFast && state.week < 4 && !state.graduated ? '<button class="btn ghost" id="fastForwardBtn" type="button">⏩ 冲刺到期末</button>' : '')
      + (state.graduated ? '' : '<button class="btn primary" id="endWeekBtn" type="button">' + endWeekLabel() + '</button>')
      + '</div>';
  }

  function endWeekLabel() {
    if (state.week === 2) return '结束本周 · 期中考';
    if (state.week === 4) {
      const k = finalKind();
      return k === 'gaokao' ? '结束本周 · 高考' : k === 'zhongkao' ? '结束本周 · 中考' : '结束本周 · 期末考';
    }
    return '结束本周 →';
  }

  function studyHTML() {
    const stage = stageOf(state);
    const subs = getSubjectIds(state);
    const hint = state.energy < 25
      ? '精力有点低了：先休息一下，学习效率会更高。'
      : state.graduated ? '十二年已经读完，这里保留着你的课表与成长足迹。'
        : state.week === 2 ? '本周有期中考试，合理安排复习与休息。'
          : state.week === 4 ? '本周是考试周，' + (finalKind() === 'gaokao' ? '即将走进高考考场。' : finalKind() === 'zhongkao' ? '即将迎来中考。' : '准备迎接期末考试。')
            : '每周 4 个行动点：听课会提升科目掌握度，随堂小测答对还有额外奖励。';
    let html = '<div class="view-head"><div><div class="eyebrow">STUDY PLAN · ' + D.GRADE_LABEL[state.grade] + D.SEMESTER[state.term] + '</div><h2>本周学习计划</h2><p class="view-sub">' + hint + '</p></div>' + headActionsHTML(true) + '</div>';
    if (state.graduated) {
      html += '<div class="graduated-banner">🎓 高考已经结束，你的十二年学籍已归档。可以到「成长档案」回看，或在「洛谷云档」保存、分享你的成长记录。</div>';
    }
    if (state.energy < 25 && !state.graduated) {
      html += '<div class="study-banner low">⚡ 精力低于 25：现在上课只能获得 72% 的掌握度。去「课余生活」选择「午睡 / 发呆」或「听歌 / 散步」恢复一下。</div>';
    } else if (!state.graduated) {
      html += '<div class="study-banner">📌 本周重点是「' + (state.week === 2 || state.week === 4 ? '考前查漏补缺' : '课堂输入 + 及时小测') + '」。不知道先学什么？点「冲刺到期末」，系统会优先补最薄弱的科目。</div>';
    }
    html += '<div class="subject-grid">' + subs.map(subjectCardHTML).join('') + '</div>';
    html += '<div class="study-footnote">💡 每次上课消耗 1 行动点与 5–7 点精力；答对随堂小测额外 +掌握度并得 2 颗知识星。' + difficultyOf(state).icon + ' 当前难度「' + esc(difficultyOf(state).name) + '」：' + esc(difficultyOf(state).desc) + '。所有题目为原创示例，不替代真实教材与考试大纲。</div>';
    return html;
  }

  function subjectCardHTML(id) {
    const s = D.SUBJECTS[id];
    const m = Math.round(state.mastery[id] == null ? 8 : state.mastery[id]);
    const topics = (D.TOPIC_CARDS[id] || []).filter(function (t) { return state.grade >= t.min && state.grade <= t.max; }).map(function (t) { return t.name; });
    const focus = topics.slice(0, 2).join(' · ') || '综合复习';
    const full = subjectFullNow(id, state);
    const disabled = state.ap <= 0 || state.graduated;
    return '<article class="subject-card" style="--sc:' + s.color + ';--ss:' + s.soft + '">'
      + '<div class="subj-head"><div class="subj-icon">' + s.icon + '</div><div class="subj-title"><h3>' + s.name + '</h3><span>满分 ' + full + ' 分</span></div><div class="subj-mastery"><b>' + m + '<i>%</i></b><span>掌握度</span></div></div>'
      + '<div class="bar"><i style="width:' + m + '%"></i></div>'
      + '<div class="subj-foot"><span class="subj-topic" title="本学段知识点">📌 ' + focus + '</span><button type="button" class="btn-subj" data-subject="' + id + '"' + (disabled ? ' disabled' : '') + '>' + (id === 'pe' ? '上体育课' : '去上课') + ' <em>−1 AP</em></button></div>'
      + '</article>';
  }

  function lifeHTML() {
    const list = eligibleActivities().filter(function (a) { return ui.lifeFilter === '全部' || a.group === ui.lifeFilter; });
    const disabled = state.ap <= 0 || state.graduated;
    let html = '<div class="view-head"><div><div class="eyebrow">AFTER SCHOOL · 课余生活</div><h2>课余生活</h2><p class="view-sub">' + (state.graduated ? '这些是你在十二年里参加过的课余活动。' : '运动、艺术、科创、阅读、社交、休息——每周留 1–2 个行动点给热爱，成长会更完整。') + '</p></div>' + headActionsHTML(true) + '</div>';
    if (state.ap <= 0 && !state.graduated) html += '<div class="study-banner low">📌 本周行动点已经用完啦。点击右上角「结束本周」继续，或者先看看下一周想做什么。</div>';
    else if (state.energy < 25 && !state.graduated) html += '<div class="study-banner low">⚡ 精力偏低：先选「休息」类活动充充电，再回去学习。</div>';
    html += '<div class="life-filter" role="tablist">' + GROUPS.map(function (g) { return '<button type="button" class="chip ' + (ui.lifeFilter === g ? 'active' : '') + '" data-filter="' + g + '">' + g + '</button>'; }).join('') + '</div>';
    html += '<div class="activity-grid">' + list.map(function (act) {
      const gs = GROUP_STYLE[act.group] || GROUP_STYLE['休息'];
      return '<article class="activity-card" style="--ac:' + gs.color + ';--as:' + gs.soft + '">'
        + '<div class="act-top"><div class="act-icon">' + act.icon + '</div><div class="act-title"><h3>' + act.name + '</h3><span class="act-group">' + act.group + '</span></div></div>'
        + '<p class="act-desc">' + act.desc + '</p>'
        + '<div class="act-tags">' + effectChips(act.effects, act.mastery) + '</div>'
        + '<button type="button" class="btn-act" data-activity="' + act.id + '"' + (disabled ? ' disabled' : '') + '>参加 <em>−1 AP</em></button>'
        + '</article>';
    }).join('') + '</div>';
    if (!list.length) html += '<div class="empty-state">这个分类在当前学段还没有活动，换一个分类看看吧。</div>';
    return html;
  }

  function upcomingExam() {
    const w = state.week;
    if (w === 2) return { week: true, kind: 'mid', label: '期中考试', when: '本周 · 第 2 周', desc: '检验上半学期学习成果，占总评的重要一步。' };
    if (w === 4) {
      const k = finalKind();
      return { week: true, kind: k, label: k === 'gaokao' ? '高考' : k === 'zhongkao' ? '中考' : '期末考试', when: '本周 · 第 4 周', desc: k === 'gaokao' ? '十二年学业的最后一战。深呼吸，把会的都写对。' : k === 'zhongkao' ? '初中三年的总检验，决定你升入哪所高中。' : '本学期最后一次大考，把错题本再翻一遍。' };
    }
    if (w === 1) return { week: false, kind: null, label: '期中考试', when: '第 2 周', desc: '还有 1 周准备时间：先补薄弱科目，再刷题巩固。' };
    return { week: false, kind: null, label: finalKind() === 'gaokao' ? '高考' : finalKind() === 'zhongkao' ? '中考' : '期末考试', when: '第 4 周', desc: '还有 1 周准备时间：用「冲刺到期末」可以自动完成剩余安排。' };
  }

  function examChartSVG(exams) {
    const list = exams.slice(-10);
    if (!list.length) return '<div class="empty-chart">还没有考试记录。结束第 2 周或第 4 周后，这里会出现你的成绩走势。</div>';
    const W = 640, H = 190, L = 58, R = 58, T = 20, B = 34;
    const minV = 0.3, maxV = 1.0;
    const pts = list.map(function (e, i) {
      const x = list.length === 1 ? (L + (W - L - R) / 2) : L + i * (W - L - R) / (list.length - 1);
      const v = clamp(e.pct, minV, maxV);
      const y = T + (maxV - v) / (maxV - minV) * (H - T - B);
      return { x: x, y: y, pct: Math.round(e.pct * 100), label: (e.kind === 'zhongkao' ? '中考' : e.kind === 'gaokao' ? '高考' : e.kind === 'mid' ? '期中' : '期末') + ' ' + e.total, e: e };
    });
    let grid = '';
    [1, 0.8, 0.6, 0.4].forEach(function (g) {
      const y = T + (maxV - g) / (maxV - minV) * (H - T - B);
      grid += '<line x1="' + L + '" y1="' + y + '" x2="' + (W - R) + '" y2="' + y + '" stroke="#e7ddcc" stroke-dasharray="4 5"/><text x="' + (L - 8) + '" y="' + (y + 4) + '" text-anchor="end" class="chart-tick">' + Math.round(g * 100) + '%</text>';
    });
    const path = pts.map(function (p, i) { return (i ? 'L' : 'M') + p.x.toFixed(1) + ' ' + p.y.toFixed(1); }).join(' ');
    const area = path + ' L' + pts[pts.length - 1].x.toFixed(1) + ' ' + (H - B) + ' L' + pts[0].x.toFixed(1) + ' ' + (H - B) + ' Z';
    const dots = pts.map(function (p, i) {
      const cls = p.pct >= 82 ? '#2a9d8f' : p.pct >= 60 ? '#e08a00' : '#e26755';
      const showText = i === pts.length - 1 || i === 0 || pts.length <= 5;
      return '<circle cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="5" fill="#fff" stroke="' + cls + '" stroke-width="3"/>' + (showText ? '<text x="' + p.x.toFixed(1) + '" y="' + (p.y - 11).toFixed(1) + '" text-anchor="middle" class="chart-val">' + p.pct + '%</text>' : '') + '<text x="' + p.x.toFixed(1) + '" y="' + (H - 10) + '" text-anchor="middle" class="chart-tick">' + p.label + '</text>';
    }).join('');
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" class="exam-chart" role="img" aria-label="考试成绩走势">'
      + '<defs><linearGradient id="examFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#2a9d8f" stop-opacity=".24"/><stop offset="100%" stop-color="#2a9d8f" stop-opacity="0"/></linearGradient></defs>'
      + grid + '<path d="' + area + '" fill="url(#examFill)"/><path d="' + path + '" fill="none" stroke="#2a9d8f" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>' + dots + '</svg>';
  }

  function examsHTML() {
    const up = upcomingExam();
    const prov = provinceOf(state);
    const mInfo = D.GAOKAO_MODES[prov.mode];
    const heroKind = up.kind || (state.week === 1 ? 'mid' : finalKind());
    const scheme = examScheme(state, heroKind);
    const fullTotal = scheme.reduce(function (s, x) { return s + x.full; }, 0);
    const examWeek = state.week === 2 || state.week === 4;
    let html = '<div class="view-head"><div><div class="eyebrow">EXAMS & MILESTONES · 考试升学</div><h2>考试与升学</h2><p class="view-sub">每一次考试都是成长的刻度。认真准备，也允许自己有起伏。</p></div>' + headActionsHTML(true) + '</div>';
    html += '<div class="exam-hero ' + (examWeek ? 'urgent' : '') + '">'
      + '<div class="exam-hero-left"><div class="exam-kicker">' + D.GRADE_LABEL[state.grade] + ' · ' + D.SEMESTER[state.term] + ' · ' + up.when + '</div>'
      + '<div class="exam-region">📍 ' + esc(prov.name) + '考区 · ' + esc(mInfo.name) + (state.grade >= 10 && state.trackChosen ? ' · ' + esc(trackSummary(state)) : '') + '</div>'
      + '<h3>' + up.label + '</h3><p>' + up.desc + '</p>'
      + '<div class="exam-chips">' + scheme.map(function (s) { return '<span>' + subjectName(s.id) + ' ' + s.full + '</span>'; }).join('') + '<span class="total">总分 ' + fullTotal + '</span></div></div>'
      + '<div class="exam-hero-right"><div class="exam-bigweek">' + (examWeek ? '第 ' + state.week + ' 周' : '还有 1 周') + '</div>'
      + (state.graduated ? '<span class="exam-done-tag">高考已结束</span>' : examWeek ? '<button type="button" class="btn primary lg" id="takeExamBtn">' + (finalKind() === 'gaokao' && state.week === 4 ? '走进高考考场' : '参加考试') + '</button>' : '<button type="button" class="btn primary lg" id="fastForwardBtn2">一键冲刺到期末</button>')
      + '</div></div>';
    // 历史走势
    const last = state.exams[state.exams.length - 1];
    html += '<section class="card trend-card"><div class="card-head"><div><h3>📈 成绩走势</h3><span class="card-sub">' + (last ? '最近一次：' + last.kindLabel + ' ' + last.total + ' / ' + last.full + '（' + Math.round(last.pct * 100) + '%）' : '共 0 次考试') + '</span></div><span class="pill">共 ' + state.exams.length + ' 场</span></div>' + examChartSVG(state.exams) + '</section>';
    // 历史成绩
    html += '<section class="card history-card"><div class="card-head"><div><h3>🗂️ 历次成绩单</h3><span class="card-sub">点开可查看各科分数</span></div></div>';
    if (!state.exams.length) html += '<div class="empty-state">还没有考试记录。第一次期中考试会在第 2 周结束时到来。</div>';
    else {
      html += '<div class="exam-list">';
      state.exams.slice(-8).reverse().forEach(function (e) {
        const subs = Object.keys(e.scores).map(function (id) { return '<span>' + subjectName(id) + ' <b>' + e.scores[id] + '</b>/' + subjectFullFor(e, id) + '</span>'; }).join('');
        html += '<details class="exam-item"><summary><span class="exam-badge ' + e.kind + '">' + (e.kind === 'gaokao' ? '高考' : e.kind === 'zhongkao' ? '中考' : e.kind === 'mid' ? '期中' : '期末') + '</span><span class="exam-item-main"><b>' + e.dateLabel + ' · ' + e.kindLabel + '</b><small>' + esc(e.level) + (e.tier ? ' · ' + esc(e.tier.label) : '') + '</small></span><span class="exam-item-score"><b>' + e.total + '</b><small>/ ' + e.full + '</small></span><span class="exam-pct">' + Math.round(e.pct * 100) + '%</span></summary><div class="exam-detail"><div class="exam-detail-scores">' + subs + '</div><p class="exam-comment">' + esc(e.comment) + '</p></div></details>';
      });
      html += '</div>';
    }
    html += '</section>';
    // 升学里程碑
    const zkDone = state.exams.some(function (e) { return e.kind === 'zhongkao'; });
    const gkDone = state.graduated;
    const isSenior = state.grade >= 10;
    const zkLine = D.zkSchemeOf(prov).map(function (x) { return subjectName(x.id) + ' ' + x.full; }).join(' · ');
    const gkFull = D.gaokaoFull(prov);
    let gkSchemeDesc = '';
    if (prov.mode === '33') {
      gkSchemeDesc = '语文 150 · 数学 150 · 英语 150 · 选考三科各 ' + D.subFullOf(prov) + '（六选三，总分 ' + gkFull + '）。';
    } else if (prov.mode === 'old') {
      gkSchemeDesc = '语文 150 · 数学 150 · 英语 150 · 文综 300（政治 100 · 历史 100 · 地理 100）/ 理综 300（物理 110 · 化学 100 · 生物 90）。';
    } else {
      gkSchemeDesc = '语文 150 · 数学 150 · 英语 150 · 首选 100 · 再选两科各 100（总分 750）。';
    }
    const trackText = isSenior && state.trackChosen ? trackSummary(state) : trackModeHint(prov.mode);
    let gkLines;
    if (prov.mode === '33') gkLines = '参考线（综合）：' + gaokaoLineText(prov, '');
    else if (prov.mode === 'old') gkLines = '参考线（' + D.lineLabelFor(prov, 'arts') + '）：' + gaokaoLineText(prov, 'arts') + '；' + D.lineLabelFor(prov, 'science') + '：' + gaokaoLineText(prov, 'science');
    else gkLines = '参考线（' + D.lineLabelFor(prov, 'physics') + '）：' + gaokaoLineText(prov, 'physics') + '；' + D.lineLabelFor(prov, 'history') + '：' + gaokaoLineText(prov, 'history');
    html += '<div class="milestone-grid">'
      + '<section class="card milestone-card"><div class="ms-head"><span class="ms-ic">🎯</span><div><h3>中考</h3><small>' + esc(prov.name) + '考区 · 满分 ' + prov.zk + '（示意）</small></div>' + (zkDone ? '<span class="ms-done">已完成</span>' : '<span class="ms-todo">待启程</span>') + '</div>'
      + '<p>' + esc(zkLine) + '。</p><div class="ms-lines">📏 各科分值按本省中考总分示意分配</div>'
      + '<div class="ms-result">' + (zkDone ? '录取方向：<b>' + esc(state.highSchoolTier || '普通高中') + '</b>' : '目前还没有到中考周，先把初中的每一步走稳。') + '</div></section>'
      + '<section class="card milestone-card"><div class="ms-head"><span class="ms-ic">🎓</span><div><h3>高考</h3><small>' + esc(prov.name) + '考区 · ' + esc(mInfo.name) + ' · 满分 ' + gkFull + '</small></div>' + (gkDone ? '<span class="ms-done">已完成</span>' : '<span class="ms-todo">' + (state.grade >= 10 ? '高中进行中' : '未来可期') + '</span>') + '</div>'
      + '<p>' + esc(gkSchemeDesc) + '<b>' + esc(trackText) + '</b>。</p>'
      + '<div class="ms-lines">📏 ' + esc(gkLines) + '</div>'
      + '<div class="ms-result">' + (gkDone ? '十二年圆满，去「成长档案」回看你的旅程。' : isSenior ? (state.trackChosen ? '当前选科 / 文理：' + esc(trackSummary(state)) + '。' : '尚未选科：升入高一后按「' + esc(mInfo.name) + '」的规则选择。') : '小学、初中的积累，都会成为高中的底气。') + '</div></section>'
      + '</div>';
    if (state.grade < 10 && state.grade >= 7) {
      html += '<div class="exam-note">💡 生物、地理在初二结业；初三集中学习语文、数学、英语、物理、化学、历史、道法与体育。</div>';
    }
    html += '<div class="exam-note">📏 省份决定你的高考模式（3+3 / 3+1+2 / 文理分科）、中考与高考分值方案和录取参考线；难度决定成长速度与考试波动。各省参考线、中考总分均为示意值，非官方数据，可在学籍卡右上角 ✎ 修改考区与难度。</div>';
    return html;
  }

  function radarSvg(vals) {
    const cx = 150, cy = 150, R = 98;
    const axes = ['学识', '体魄', '艺术', '科创', '社交', '心态'];
    const n = 6;
    function pt(i, r) {
      const ang = (-90 + i * 60) * Math.PI / 180;
      return [cx + Math.cos(ang) * r, cy + Math.sin(ang) * r];
    }
    let grid = '';
    [0.25, 0.5, 0.75, 1].forEach(function (k) {
      const ps = [];
      for (let i = 0; i < n; i++) { const p = pt(i, R * k); ps.push(p[0].toFixed(1) + ',' + p[1].toFixed(1)); }
      grid += '<polygon points="' + ps.join(' ') + '" fill="' + (k === 1 ? '#fffdf8' : 'none') + '" stroke="#e4d8c4" stroke-width="1.2"/>';
    });
    let spokes = '', labels = '';
    for (let i = 0; i < n; i++) {
      const p = pt(i, R); spokes += '<line x1="' + cx + '" y1="' + cy + '" x2="' + p[0].toFixed(1) + '" y2="' + p[1].toFixed(1) + '" stroke="#e4d8c4" stroke-width="1.2"/>';
      const lp = pt(i, R + 26); labels += '<text x="' + lp[0].toFixed(1) + '" y="' + (lp[1] + 4).toFixed(1) + '" text-anchor="middle" class="radar-label">' + axes[i] + ' <tspan>' + Math.round(vals[i]) + '</tspan></text>';
    }
    const pts = vals.map(function (v, i) { const p = pt(i, R * clamp(v, 0, 100) / 100); return p[0].toFixed(1) + ',' + p[1].toFixed(1); });
    return '<svg viewBox="-30 -12 360 318" class="radar-svg" role="img" aria-label="六维成长雷达图">' + grid + spokes
      + '<polygon points="' + pts.join(' ') + '" fill="rgba(42,157,143,.26)" stroke="#2a9d8f" stroke-width="2.6" stroke-linejoin="round"/>'
      + vals.map(function (v, i) { const p = pt(i, R * clamp(v, 0, 100) / 100); return '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="4" fill="#fff" stroke="#2a9d8f" stroke-width="2.4"/>'; }).join('')
      + labels + '</svg>';
  }

  function portfolioHTML() {
    const acad = avgMastery(state);
    const title = computeTitle();
    const vals = [acad, state.stats.physique, state.stats.art, state.stats.tech, state.stats.social, state.mood];
    const correctRate = state.counters.quizTotal ? Math.round(state.counters.quizCorrect / state.counters.quizTotal * 100) : 0;
    const subs = getSubjectIds(state);
    const earned = state.achievements.length;
    let html = '<div class="view-head"><div><div class="eyebrow">GROWTH ARCHIVE · 成长档案</div><h2>我的成长档案</h2><p class="view-sub">把十二年读成一张看得见的成长地图：六维能力、科目掌握、考试曲线与每一步足迹。</p></div><div class="head-actions"><button type="button" class="btn ghost" id="exportJsonBtn">⬇ 下载 JSON 备份</button></div></div>';
    html += '<div class="pf-stats">'
      + '<div class="pf-stat"><span>🎒 已走过</span><b>' + ((state.grade - 1) * 2 + (state.graduated ? 2 : state.term - 1)) + '<i>个学期</i></b></div>'
      + '<div class="pf-stat"><span>📖 课堂</span><b>' + state.counters.study + '<i>节</i></b></div>'
      + '<div class="pf-stat"><span>🎨 课余活动</span><b>' + state.counters.activities + '<i>次</i></b></div>'
      + '<div class="pf-stat"><span>✅ 小测正确率</span><b>' + correctRate + '<i>%</i></b></div>'
      + '<div class="pf-stat"><span>🏅 成长称号</span><b class="small">' + esc(title) + '</b></div>'
      + '</div>';
    html += '<div class="pf-grid">';
    html += '<section class="card radar-card"><div class="card-head"><div><h3>🕸️ 六维成长雷达</h3><span class="card-sub">每次选择，都在改变你的形状</span></div><span class="pill">' + esc(title) + '</span></div><div class="radar-wrap">' + radarSvg(vals) + '</div><div class="radar-legend">学识按当前科目平均掌握度计算；体魄、艺术、科创、社交来自课余投入；心态对应心情。</div></section>';
    html += '<section class="card mastery-card"><div class="card-head"><div><h3>📚 科目掌握度</h3><span class="card-sub">' + D.GRADE_LABEL[state.grade] + (state.graduated ? ' · 已毕业' : ' · ' + D.SEMESTER[state.term]) + '</span></div><span class="pill">平均 ' + Math.round(acad) + '%</span></div><div class="mastery-list">'
      + subs.map(function (id) {
        const s = D.SUBJECTS[id]; const m = Math.round(state.mastery[id] == null ? 8 : state.mastery[id]);
        return '<div class="mastery-row" style="--sc:' + s.color + '"><span class="mr-name"><i style="background:' + s.soft + ';color:' + s.color + '">' + s.icon + '</i>' + s.name + '</span><span class="mr-bar"><i style="width:' + m + '%"></i></span><b>' + m + '%</b></div>';
      }).join('') + '</div>'
      + (state.grade >= 10 ? '<div class="track-note">🧭 ' + esc(trackSummary(state)) + ' · 📍 ' + esc(provinceOf(state).name) + '（' + esc(modeInfoOf(state).name) + '） · ' + difficultyOf(state).icon + ' ' + esc(difficultyOf(state).name) + '难度</div>' : '<div class="track-note">📍 考区：' + esc(provinceOf(state).name) + '（' + esc(modeInfoOf(state).name) + '） · ' + difficultyOf(state).icon + ' ' + esc(difficultyOf(state).name) + '难度 · 高一入学时按本省高考模式选科</div>')
      + '</section>';
    html += '<section class="card trend-card pf-wide"><div class="card-head"><div><h3>📈 考试走势</h3><span class="card-sub">按得分率展示，不同年级满分不同也能放在一起比较</span></div></div>' + examChartSVG(state.exams) + '</section>';
    html += '<section class="card ach-card"><div class="card-head"><div><h3>🏅 成就徽章</h3><span class="card-sub">已解锁 ' + earned + ' / ' + ACHIEVEMENTS.length + '</span></div></div><div class="ach-grid">'
      + ACHIEVEMENTS.map(function (a) {
        const on = state.achievements.indexOf(a.id) !== -1;
        return '<div class="ach ' + (on ? 'on' : 'off') + '" title="' + esc(a.desc) + '"><span class="ach-ic">' + a.icon + '</span><div><b>' + a.name + '</b><small>' + a.desc + '</small></div></div>';
      }).join('') + '</div></section>';
    html += '<section class="card log-card"><div class="card-head"><div><h3>🧭 成长足迹</h3><span class="card-sub">最近 ' + Math.min(state.log.length, 24) + ' 条记录</span></div></div><div class="log-list">'
      + (state.log.length ? state.log.slice(0, 24).map(function (l) {
        return '<div class="log-item ' + (l.type || 'log') + '"><span class="log-dot"></span><span class="log-text">' + esc(l.text) + '</span><span class="log-time">' + timeLabel(l.ts) + '</span></div>';
      }).join('') : '<div class="empty-state">还没有成长记录。</div>') + '</div></section>';
    html += '</div>';
    return html;
  }

  /* ---------------- 洛谷相关渲染 ---------------- */
  function luoAvatarHTML(uid, name, cls) {
    return '<span class="luo-avatar ' + (cls || '') + '"><img src="' + LC.USER_ICON + encodeURIComponent(uid) + '.png" alt="" referrerpolicy="no-referrer" onerror="this.style.display=\'none\';this.nextElementSibling.style.display=\'flex\'"><span class="luo-fallback">' + esc((name || '洛').slice(0, 1)) + '</span></span>';
  }

  function luoAccountCardHTML(inModal) {
    const c = state.cloud;
    const via = c.via === 'manual' ? '手动正文验证' : c.via === 'archive' ? '由云存档恢复' : '云剪贴板验证';
    return '<div class="luo-profile"><div class="luo-profile-main">' + luoAvatarHTML(c.uid, c.name, 'lg') + '<div><h3>' + esc(c.name || ('洛谷用户 ' + c.uid)) + '</h3><p>洛谷 UID <b>' + esc(c.uid) + '</b>' + (c.ccfLevel ? ' · CCF ' + c.ccfLevel + ' 级' : '') + (c.badge ? ' · ' + esc(c.badge) : '') + '</p><div class="luo-chips"><span class="luo-ok">✓ 已绑定</span><span class="luo-via">' + via + '</span>' + (c.pasteId ? '<span class="luo-paste">剪贴板 ' + esc(c.pasteId) + '</span>' : '') + '</div></div></div>'
      + '<div class="luo-actions"><a class="btn ghost sm" href="https://www.luogu.com.cn/user/' + encodeURIComponent(c.uid) + '" target="_blank" rel="noopener">打开洛谷主页 ↗</a><button type="button" class="btn ghost sm" data-luo-action="copy-archive">📋 生成云存档码</button>' + (inModal ? '<button type="button" class="btn ghost sm" data-luo-action="go-cloud">☁️ 前往云档</button>' : '') + '<button type="button" class="btn ghost sm danger-text" data-luo-action="unbind">解除绑定</button></div>'
      + '<div class="luo-inline-msg" data-luo-msg></div>'
      + '<p class="luo-note">绑定信息只保存在本机浏览器和你的云存档里。静态页面不会索取洛谷密码，也不会修改你的洛谷账号。</p></div>';
  }

  function luoguBindFormHTML() {
    return '<div class="bind-wrap"><div class="bind-intro">用一条<b>公开的洛谷云剪贴板</b>证明这个账号属于你。不需要密码，也不会修改你的洛谷账号。</div>'
      + '<div class="bind-step"><span class="bind-n">1</span><div class="bind-step-body"><label for="bindUid">填写洛谷 UID</label><div class="inline-row"><input id="bindUid" inputmode="numeric" autocomplete="off" placeholder="个人主页网址末尾的数字，如 123456" maxlength="10"><button type="button" class="btn primary sm" id="genCodeBtn">生成验证码</button></div><p class="hint">UID 在洛谷个人主页网址 <code>luogu.com.cn/user/<b>123456</b></code> 的末尾。</p></div></div>'
      + '<div class="bind-step" id="bindStep2" ' + (ui.bind ? '' : 'hidden') + '><span class="bind-n">2</span><div class="bind-step-body"><label>把验证文本发布到公开云剪贴板</label><div class="code-box"><pre id="bindCodeText">' + esc(ui.bind ? ui.bind.text : '') + '</pre><button type="button" class="btn ghost sm" id="copyBindBtn">📋 复制验证文本</button></div>'
      + '<div class="inline-row wrap"><a class="btn ghost sm" href="' + LC.PASTE_NEW_URL + '" target="_blank" rel="noopener">① 打开洛谷「新建云剪贴板」 ↗</a><span class="hint inline-hint">标题随意（如「学途十二载绑定」）→ 粘贴文本 → 可见性选「公开 / Public」→ 发布。</span></div>'
      + '<label for="bindPaste">③ 粘贴你发布的云剪贴板链接或 ID</label><div class="inline-row"><input id="bindPaste" autocomplete="off" placeholder="https://www.luogu.com.cn/paste/xxxxxxxx"><button type="button" class="btn primary sm" id="verifyBindBtn">验证并绑定</button></div>'
      + '<div class="form-msg" id="bindMsg" role="status"></div>'
      + '<details class="manual-fallback"><summary>接口打不开？手动粘贴剪贴板正文验证</summary><p class="hint">打开你发布的公开剪贴板，复制页面里的正文，粘贴到下面。</p><textarea id="bindManualText" rows="4" placeholder="学途十二载 · 洛谷账号绑定&#10;UID: 123456&#10;验证码: XUETU12-BIND-..."></textarea><button type="button" class="btn ghost sm" id="verifyManualBtn">手动验证并绑定</button></details>'
      + '</div></div>'
      + '<div class="bind-foot-note">🔒 验证文本只包含 UID 与随机验证码，请不要把密码等隐私信息放进剪贴板。读取使用公开只读接口 <code>api.luogu.me</code>（洛谷保存站），页面不会自动发剪贴板。</div></div>';
  }

  function cloudHTML() {
    const c = state.cloud;
    let html = '<div class="view-head"><div><div class="eyebrow">LUOGU CLOUD · 洛谷云档</div><h2>洛谷云档</h2><p class="view-sub">用一条公开的洛谷云剪贴板绑定账号；再用云存档码把十二年成长带到任何设备。</p></div><div class="head-actions">' + (c.bound ? '<button type="button" class="btn ghost" id="openBindModalBtn">账号与绑定</button>' : '<button type="button" class="btn primary" id="openBindModalBtn">🔗 绑定洛谷账号</button>') + '</div></div>';
    html += '<div class="cloud-grid">';
    html += '<section class="card cloud-account-card"><div class="card-head"><div><h3>🔗 洛谷账号</h3><span class="card-sub">' + (c.bound ? '已通过云剪贴板验证' : '尚未绑定') + '</span></div>' + (c.bound ? '<span class="pill ok">已绑定</span>' : '<span class="pill">未绑定</span>') + '</div>'
      + (c.bound ? luoAccountCardHTML(false) : '<div class="cloud-empty"><div class="cloud-empty-ic">◈</div><h3>绑定你的洛谷账号</h3><p>生成一段验证文本 → 发布到洛谷云剪贴板（公开）→ 把剪贴板链接填回来。整个过程无需密码。</p><button type="button" class="btn primary" id="openBindModalBtn2">开始绑定 →</button></div>')
      + '</section>';
    html += '<section class="card cloud-archive-card"><div class="card-head"><div><h3>☁️ 成长云存档</h3><span class="card-sub">把当前进度打包成一段文本，存进你的洛谷云剪贴板</span></div></div>'
      + '<div class="archive-actions"><button type="button" class="btn primary sm" id="genArchiveBtn">📋 生成云存档码并复制</button><button type="button" class="btn ghost sm" id="exportJsonBtn2">⬇ 下载 JSON 备份</button><label class="btn ghost sm file-btn">⬆ 导入 JSON 备份<input type="file" id="importJsonInput" accept="application/json,.json" hidden></label></div>'
      + '<textarea id="archiveOut" class="archive-out" readonly rows="5" placeholder="点击「生成云存档码并复制」，这里会出现云存档文本…">' + esc(ui.archiveText) + '</textarea>'
      + '<label for="archivePasteInput" class="archive-label">读取云存档：粘贴你发布的云存档剪贴板链接或 ID</label><div class="inline-row"><input id="archivePasteInput" autocomplete="off" placeholder="https://www.luogu.com.cn/paste/xxxxxxxx"><button type="button" class="btn primary sm" id="readArchiveBtn">读取并恢复</button></div>'
      + '<div class="form-msg" id="archiveMsg" role="status"></div>'
      + '<p class="hint">云存档码包含进度、成绩、称号与绑定 UID，不含密码。请新建一条公开剪贴板粘贴存档码，不要覆盖账号绑定的验证剪贴板。</p></section>';
    html += '</div>';
    html += '<section class="card cloud-guide"><h3>三步使用洛谷云档</h3><div class="guide-grid">'
      + '<div class="guide-step"><span>1</span><h4>绑定账号</h4><p>填 UID → 生成验证码 → 把验证文本贴到洛谷云剪贴板并设为「公开」→ 回填剪贴板链接。页面会读取剪贴板正文，核对作者 UID 与验证码。</p></div>'
      + '<div class="guide-step"><span>2</span><h4>生成云存档</h4><p>点击「生成云存档码并复制」→ 到洛谷新建一条公开云剪贴板 → 粘贴存档文本并发布 → 复制这条剪贴板的链接。</p></div>'
      + '<div class="guide-step"><span>3</span><h4>换设备恢复</h4><p>在新浏览器打开本页 →「洛谷云档」→ 粘贴云存档剪贴板链接 → 读取并恢复。若用同一洛谷账号发布，会同时恢复账号绑定。</p></div>'
      + '</div>'
      + '<div class="cloud-note">ℹ️ 本页是<b>纯静态网页</b>，不能代替你登录洛谷或自动创建剪贴板；读取通过公开只读接口 <code>https://api.luogu.me</code>（洛谷保存站）完成。若接口暂时不可用，可展开绑定窗口里的「手动粘贴正文验证」。存档同时保存在当前浏览器的 localStorage。</div></section>';
    return html;
  }

  /* ============================================================
   * 视图事件
   * ============================================================ */
  function onAutoWeekClick() {
    if (state.graduated) { toast('已经毕业啦，去「成长档案」看看吧', 'info'); return; }
    if (state.week === 4) { onFastForwardClick(); return; }
    const counts = autoSpendAP('balanced');
    const parts = [];
    if (counts.study) parts.push('上课 ' + counts.study + ' 次');
    if (counts.activity) parts.push('课余活动 ' + counts.activity + ' 次');
    if (counts.rest) parts.push('休息 ' + counts.rest + ' 次');
    if (state.week === 2) {
      const rep = runExam('mid', { silent: true });
      advanceWeek();
      checkAchievements(true);
      renderAll(); saveState();
      toast('自动过本周：' + (parts.join('、') || '轻松度过') + '；期中考试 ' + rep.total + ' / ' + rep.full + '（' + rep.level + '）', 'ok', 4600);
      return;
    }
    advanceWeek();
    checkAchievements(true);
    renderAll(); saveState();
    toast('自动过本周：' + (parts.join('、') || '轻松度过') + '，已进入第 ' + state.week + ' 周', 'ok', 3600);
    if (Math.random() < 0.45) maybeEvent();
  }

  function onFastForwardClick() {
    if (state.graduated) { toast('已经毕业啦，去「成长档案」看看吧', 'info'); return; }
    let guard = 0;
    const mids = [];
    while (state.week !== 4 && !state.graduated && guard++ < 6) {
      if (state.week === 1 || state.week === 3) {
        autoSpendAP('balanced');
        advanceWeek();
      } else if (state.week === 2) {
        autoSpendAP('exam');
        const r = runExam('mid', { silent: true });
        mids.push(r.total + '/' + r.full);
        advanceWeek();
      }
    }
    autoSpendAP('exam');
    saveState();
    const kind = finalKind();
    const rep = runExam(kind, { silent: false });
    showExamReport(rep, {
      isFinal: true,
      onClose: function () { onFinalClosed(rep); }
    });
    if (mids.length) toast('已自动完成本周安排与期中考试（' + mids.join('、') + '）', 'ok', 3600);
  }

  function bindPlanningEvents(root) {
    const endBtn = $('#endWeekBtn', root);
    if (endBtn) endBtn.addEventListener('click', requestFinishWeek);
    const autoBtn = $('#autoWeekBtn', root);
    if (autoBtn) autoBtn.addEventListener('click', onAutoWeekClick);
    const fast = $('#fastForwardBtn', root);
    if (fast) fast.addEventListener('click', onFastForwardClick);
    const fast2 = $('#fastForwardBtn2', root);
    if (fast2) fast2.addEventListener('click', onFastForwardClick);
    const take = $('#takeExamBtn', root);
    if (take) take.addEventListener('click', requestFinishWeek);
  }

  function bindViewEvents() {
    const root = document.getElementById('view');
    if (!root) return;
    bindPlanningEvents(root);
    $all('[data-subject]', root).forEach(function (btn) {
      btn.addEventListener('click', function () { openStudyModal(btn.getAttribute('data-subject')); });
    });
    $all('[data-activity]', root).forEach(function (btn) {
      btn.addEventListener('click', function () { doActivity(btn.getAttribute('data-activity')); });
    });
    $all('[data-filter]', root).forEach(function (btn) {
      btn.addEventListener('click', function () {
        ui.lifeFilter = btn.getAttribute('data-filter');
        chime('click'); renderView();
      });
    });
    const exp1 = $('#exportJsonBtn', root);
    if (exp1) exp1.addEventListener('click', downloadJson);
    if (ui.tab === 'cloud') bindCloudEvents(root);
  }

  function bindCloudEvents(root) {
    const open1 = $('#openBindModalBtn', root);
    if (open1) open1.addEventListener('click', openLuoguModal);
    const open2 = $('#openBindModalBtn2', root);
    if (open2) open2.addEventListener('click', openLuoguModal);
    bindLuoAccountActions(root, null);
    const gen = $('#genArchiveBtn', root);
    if (gen) gen.addEventListener('click', function () { copyArchiveText(); });
    const exp2 = $('#exportJsonBtn2', root);
    if (exp2) exp2.addEventListener('click', downloadJson);
    const read = $('#readArchiveBtn', root);
    if (read) read.addEventListener('click', function () { readArchiveFromInput($('#archivePasteInput', root), $('#archiveMsg', root), read); });
    const imp = $('#importJsonInput', root);
    if (imp) imp.addEventListener('change', function () { if (imp.files && imp.files[0]) importJsonFile(imp.files[0]); imp.value = ''; });
  }

  /* ============================================================
   * 学籍编辑 / 存档导入导出
   * ============================================================ */
  /* ---------------- 考区 / 难度 选择控件 ---------------- */
  function provinceOptionsHTML(selectedId) {
    const groups = [['33', '新高考 3+3（不分文理，6 选 3）'], ['312', '新高考 3+1+2（物理 / 历史 + 再选 2 科）'], ['old', '传统文理分科']];
    return groups.map(function (g) {
      const list = D.PROVINCES.filter(function (p) { return p.mode === g[0]; });
      if (!list.length) return '';
      return '<optgroup label="' + g[1] + '">' + list.map(function (p) {
        return '<option value="' + p.id + '"' + (p.id === selectedId ? ' selected' : '') + '>' + p.name + '（' + D.GAOKAO_MODES[p.mode].short + ' · 中考 ' + p.zk + '）</option>';
      }).join('') + '</optgroup>';
    }).join('');
  }

  function difficultyButtonsHTML(attr, selectedId) {
    return D.DIFFICULTY_ORDER.map(function (id) {
      const d = D.DIFFICULTIES[id];
      return '<button type="button" class="diff-btn ' + (id === selectedId ? 'active' : '') + '" data-' + attr + '="' + id + '" style="--dc:' + d.color + '" title="' + esc(d.desc) + '">' + d.icon + ' ' + d.name + '</button>';
    }).join('');
  }

  /* 考区摘要卡：开局与编辑学籍共用，数值与真实考试规则一致 */
  function provinceInfoHTML(provId, diffId) {
    const prov = D.provinceById(provId);
    const diff = D.DIFFICULTIES[diffId] || D.DIFFICULTIES.standard;
    const m = D.GAOKAO_MODES[prov.mode];
    const gkFull = D.gaokaoFull(prov);
    let lineHTML;
    if (prov.mode === '33') {
      lineHTML = '<span>高考参考线 · 综合</span><b>' + esc(gaokaoLineText(prov, '')) + '</b>';
    } else if (prov.mode === 'old') {
      lineHTML = '<span>高考参考线 · ' + esc(D.lineLabelFor(prov, 'arts')) + '</span><b>' + esc(gaokaoLineText(prov, 'arts')) + '</b>'
        + '<span>高考参考线 · ' + esc(D.lineLabelFor(prov, 'science')) + '</span><b>' + esc(gaokaoLineText(prov, 'science')) + '</b>';
    } else {
      lineHTML = '<span>高考参考线 · ' + esc(D.lineLabelFor(prov, 'physics')) + '</span><b>' + esc(gaokaoLineText(prov, 'physics')) + '</b>'
        + '<span>高考参考线 · ' + esc(D.lineLabelFor(prov, 'history')) + '</span><b>' + esc(gaokaoLineText(prov, 'history')) + '</b>';
    }
    return '<div class="prov-info">'
      + '<div class="pi-head"><b>📍 ' + esc(prov.name) + '考区</b><span class="pi-tag">' + esc(m.name) + '</span><span class="pi-tag soft">高考总分 ' + gkFull + '</span><span class="pi-tag soft">中考总分 ' + prov.zk + '</span></div>'
      + '<div class="pi-rows">' + lineHTML
      + '<span>中考分值</span><b>' + esc(D.zkSchemeOf(prov).map(function (x) { return subjectName(x.id) + ' ' + x.full; }).join(' · ')) + '</b></div>'
      + '<div class="pi-note">' + esc(prov.note || m.desc) + ' 中考各科分值与高考参考线为示意值，非官方数据。</div>'
      + '<div class="pi-diff" style="--dc:' + diff.color + '"><b>' + diff.icon + ' 难度 · ' + esc(diff.name) + '</b><span>' + esc(diff.desc) + '</span><em>' + esc(diff.tag) + '</em></div>'
      + '</div>';
  }

  function openProfileModal() {
    let pal = state.profile.palette || 0;
    let provId = state.province;
    let diffId = state.difficulty;
    const body = '<div class="profile-edit"><label for="peName">名字</label><input id="peName" class="text-input" maxlength="12" value="' + esc(state.profile.name) + '"><label>头像底色</label><div class="pal-row" id="pePalette">'
      + PALETTES.map(function (p, i) { return '<button type="button" class="pal-dot ' + (i === pal ? 'active' : '') + '" data-pal="' + i + '" style="--bg:' + p.bg + '" aria-label="头像底色 ' + (i + 1) + '">' + avatarSvgAt(state.grade, i, state.graduated) + '</button>'; }).join('') + '</div>'
      + '<div class="pe-grid"><div><label for="peProvince">高考考区（省份）</label><select id="peProvince" class="text-input pe-select">' + provinceOptionsHTML(provId) + '</select></div>'
      + '<div><label>难度</label><div class="diff-row" id="peDiff">' + difficultyButtonsHTML('diff', diffId) + '</div></div></div>'
      + '<div id="peProvInfo">' + provinceInfoHTML(provId, diffId) + '</div>'
      + '<p class="hint">名字与头像只影响显示。修改省份会改变高考模式、选科方式、中考 / 高考分值方案与录取参考线；高中阶段若切换了高考模式，需要重新选科 / 文理分科，已出的成绩单不受影响。</p></div>';
    const ctx = openModal({ title: '编辑学籍 · 考区 · 难度', eyebrow: 'PROFILE', size: 'md', body: body, footer: '<button type="button" class="btn ghost" data-pe-cancel>取消</button><button type="button" class="btn primary" data-pe-save>保存</button>' });
    function refreshInfo() {
      const box = $('#peProvInfo', ctx.el);
      if (box) box.innerHTML = provinceInfoHTML(provId, diffId);
    }
    $all('.pal-dot', ctx.el).forEach(function (b) {
      b.addEventListener('click', function () {
        pal = Number(b.getAttribute('data-pal'));
        $all('.pal-dot', ctx.el).forEach(function (x) { x.classList.toggle('active', x === b); });
      });
    });
    const sel = $('#peProvince', ctx.el);
    sel.addEventListener('change', function () { provId = sel.value; refreshInfo(); chime('click'); });
    $all('.diff-btn', ctx.el).forEach(function (b) {
      b.addEventListener('click', function () {
        diffId = b.getAttribute('data-diff');
        $all('.diff-btn', ctx.el).forEach(function (x) { x.classList.toggle('active', x === b); });
        refreshInfo(); chime('click');
      });
    });
    ctx.foot.querySelector('[data-pe-cancel]').addEventListener('click', function () { ctx.close(); });
    ctx.foot.querySelector('[data-pe-save]').addEventListener('click', function () {
      const name = ($('#peName', ctx.el).value || '').trim().slice(0, 12) || state.profile.name;
      state.profile.name = name; state.profile.palette = pal;
      const newProv = D.provinceById(provId);
      const newDiff = D.DIFFICULTIES[diffId] || D.DIFFICULTIES.standard;
      const oldMode = modeOf(state);
      const modeChanged = newProv.mode !== oldMode;
      const provChanged = state.province !== newProv.id;
      const diffChanged = state.difficulty !== newDiff.id;
      let needReselect = false;
      if (provChanged || modeChanged) {
        state.province = newProv.id;
        state.track = D.sanitizeTrack(newProv.mode, state.track);
        if (modeChanged && state.grade >= 10 && !state.graduated) { state.trackChosen = false; needReselect = true; }
      }
      if (diffChanged) state.difficulty = newDiff.id;
      const parts = [];
      if (provChanged) parts.push('考区 → ' + newProv.name + '（' + D.GAOKAO_MODES[newProv.mode].short + '）');
      if (diffChanged) parts.push('难度 → ' + newDiff.name);
      if (parts.length) addLog(state, '📍 学籍更新：' + parts.join('，') + '。', 'system');
      saveState(); ctx.close(); renderAll();
      toast(parts.length ? '已更新：' + parts.join('，') : '学籍信息已更新', 'ok', 2600);
      if (needReselect) {
        setTimeout(function () {
          toast('高考模式已切换为「' + D.GAOKAO_MODES[newProv.mode].name + '」，请重新' + (newProv.mode === 'old' ? '文理分科' : '选科'), 'info', 3600);
          openSubjectSelectionModal();
        }, 320);
      }
      chime('click');
    });
  }

  async function copyText(text) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(text); return true; }
    } catch (e) {}
    try {
      const ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.top = '-1000px'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.focus(); ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (e) { return false; }
  }

  function downloadJson() {
    try {
      const data = JSON.stringify(state, null, 2);
      const blob = new Blob([data], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = '学途十二载-' + state.profile.name + '-' + D.GRADE_LABEL[state.grade] + '.json';
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      toast('JSON 备份已开始下载', 'ok', 2500);
    } catch (e) { toast('下载失败：' + e.message, 'err'); }
  }

  function importJsonFile(file) {
    const reader = new FileReader();
    reader.onload = function () {
      try {
        const obj = JSON.parse(String(reader.result || ''));
        if (!obj || !obj.profile || !obj.grade || !obj.mastery) throw new Error('文件不是「学途十二载」的存档');
        const next = normalizeState(obj);
        confirmModal({
          title: '导入本地备份？',
          text: '将用「' + esc(next.profile.name) + ' · ' + D.GRADE_LABEL[next.grade] + '」的存档覆盖当前浏览器里的本地进度。',
          okText: '导入并覆盖', danger: true,
          onOk: function () {
            state = next; saveState(); renderAll();
            toast('本地备份已导入', 'ok', 2800);
            if (state.grade >= 10 && !state.trackChosen) setTimeout(openSubjectSelectionModal, 300);
          }
        });
      } catch (err) { toast('导入失败：' + err.message, 'err', 3600); }
    };
    reader.readAsText(file, 'utf-8');
  }

  /* ============================================================
   * 洛谷绑定
   * ============================================================ */
  function openLuoguModal() {
    const body = state.cloud.bound ? luoAccountCardHTML(true) : luoguBindFormHTML();
    const ctx = openModal({ eyebrow: 'LUOGU CLOUD CLIPBOARD', title: '洛谷账号绑定', size: 'lg', className: 'luogu-modal', body: body });
    bindLuoguModalEvents(ctx);
  }

  function bindLuoguModalEvents(ctx) {
    bindLuoAccountActions(ctx.el, ctx);
    const genBtn = $('#genCodeBtn', ctx.el);
    if (genBtn) {
      genBtn.addEventListener('click', function () {
        const uidInput = $('#bindUid', ctx.el);
        const uid = LC.normalizeUid(uidInput.value);
        const msg = $('#bindMsg', ctx.el);
        if (!/^\d{1,10}$/.test(uid)) {
          if (msg) { msg.textContent = '请输入纯数字的洛谷 UID（在个人主页网址末尾，如 123456）'; msg.className = 'form-msg err'; }
          uidInput.focus(); return;
        }
        const code = LC.makeBindCode(uid);
        const text = LC.buildBindText(uid, code);
        ui.bind = { uid: uid, code: code, text: text };
        const step2 = $('#bindStep2', ctx.el);
        if (step2) { step2.hidden = false; const pre = $('#bindCodeText', ctx.el); if (pre) pre.textContent = text; step2.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }
        genBtn.textContent = '重新生成';
        if (msg) { msg.textContent = '验证码已生成（每次生成都会替换旧码）。请按下面 3 步发布到公开云剪贴板。'; msg.className = 'form-msg ok'; }
        chime('click');
      });
    }
    const copyBtn = $('#copyBindBtn', ctx.el);
    if (copyBtn) {
      copyBtn.addEventListener('click', async function () {
        if (!ui.bind) return;
        const ok = await copyText(ui.bind.text);
        const msg = $('#bindMsg', ctx.el);
        if (msg) { msg.textContent = ok ? '✓ 验证文本已复制，去洛谷云剪贴板粘贴发布吧。' : '浏览器没有允许自动复制，请手动选中上面的文本复制。'; msg.className = 'form-msg ' + (ok ? 'ok' : 'warn'); }
        if (ok) toast('验证文本已复制', 'ok', 2200);
      });
    }
    const verifyBtn = $('#verifyBindBtn', ctx.el);
    if (verifyBtn) {
      verifyBtn.addEventListener('click', async function () {
        if (!ui.bind) return;
        const msg = $('#bindMsg', ctx.el);
        const input = $('#bindPaste', ctx.el);
        const id = LC.extractPasteId(input.value);
        if (!id) { if (msg) { msg.textContent = '请粘贴完整的云剪贴板链接，或直接填剪贴板 ID。'; msg.className = 'form-msg err'; } return; }
        verifyBtn.disabled = true; const oldLabel = verifyBtn.textContent; verifyBtn.textContent = '验证中…';
        if (msg) { msg.textContent = '正在读取公开云剪贴板并核对作者与验证码…'; msg.className = 'form-msg'; }
        const res = await LC.verifyBind(ui.bind.uid, id, ui.bind.code);
        verifyBtn.disabled = false; verifyBtn.textContent = oldLabel;
        if (!res.ok) {
          if (msg) {
            msg.innerHTML = '✗ ' + esc(res.error) + (res.needManual ? '<br><span class="hint">也可以展开下面的「手动粘贴剪贴板正文验证」。</span>' : '');
            msg.className = 'form-msg err';
          }
          chime('wrong'); return;
        }
        const user = await LC.fetchUser(ui.bind.uid);
        finalizeBind({ uid: ui.bind.uid, pasteId: id, author: res.author, user: user, via: 'api' });
        showBindSuccessInModal(ctx, user);
      });
    }
    const manualBtn = $('#verifyManualBtn', ctx.el);
    if (manualBtn) {
      manualBtn.addEventListener('click', async function () {
        if (!ui.bind) return;
        const text = $('#bindManualText', ctx.el).value;
        const msg = $('#bindMsg', ctx.el);
        const res = LC.verifyBindManual(ui.bind.uid, ui.bind.code, text);
        if (!res.ok) { if (msg) { msg.textContent = '✗ ' + res.error; msg.className = 'form-msg err'; } return; }
        manualBtn.disabled = true; manualBtn.textContent = '绑定中…';
        const user = await LC.fetchUser(ui.bind.uid);
        manualBtn.disabled = false; manualBtn.textContent = '手动验证并绑定';
        finalizeBind({ uid: ui.bind.uid, pasteId: '', author: null, user: user, via: 'manual' });
        showBindSuccessInModal(ctx, user);
      });
    }
  }

  function finalizeBind(info) {
    const uid = String(info.uid);
    const name = (info.user && info.user.name) || (info.author && info.author.name) || ('洛谷用户 ' + uid);
    state.cloud = {
      bound: true, uid: uid, name: name,
      color: (info.user && info.user.color) || (info.author && info.author.color) || '',
      ccfLevel: (info.user && info.user.ccfLevel) || 0,
      badge: (info.user && info.user.badge) || '',
      pasteId: info.pasteId || '',
      boundAt: Date.now(), via: info.via || 'api'
    };
    ui.bind = null;
    saveState(); renderHeader();
    if (ui.tab === 'cloud') renderView();
    chime('achievement');
  }

  function showBindSuccessInModal(ctx, user) {
    const c = state.cloud;
    ctx.el.querySelector('.modal-body').innerHTML = '<div class="bind-success"><div class="bind-success-ic">✓</div><h3>绑定成功！</h3><p>' + esc(c.name) + '（UID ' + esc(c.uid) + '）已绑定到「学途十二载」。</p>'
      + '<div class="luo-profile-main center">' + luoAvatarHTML(c.uid, c.name, 'lg') + '<div><h3>' + esc(c.name) + '</h3><p>洛谷 UID ' + esc(c.uid) + (c.ccfLevel ? ' · CCF ' + c.ccfLevel + ' 级' : '') + '</p></div></div>'
      + (c.via === 'manual' ? '<p class="hint">本次通过手动粘贴正文完成验证，未在线核对剪贴板作者。</p>' : '<p class="hint">已验证：公开云剪贴板的作者 UID 与验证码一致。</p>')
      + '<div class="bind-success-actions"><button type="button" class="btn primary" data-luo-action="copy-archive">📋 生成云存档码</button><button type="button" class="btn ghost" data-luo-action="go-cloud">☁️ 前往洛谷云档</button></div><div class="luo-inline-msg" data-luo-msg></div></div>';
    bindLuoAccountActions(ctx.el, ctx);
    toast('已绑定洛谷账号：' + c.name, 'ok', 3200);
  }

  function bindLuoAccountActions(root, modalCtx) {
    $all('[data-luo-action]', root).forEach(function (btn) {
      if (btn.dataset.boundLuo) return;
      btn.dataset.boundLuo = '1';
      btn.addEventListener('click', async function () {
        const act = btn.getAttribute('data-luo-action');
        let msgEl = $('[data-luo-msg]', root);
        if (!msgEl) msgEl = $('#archiveMsg');
        if (act === 'copy-archive') {
          const text = LC.buildArchiveText(state);
          ui.archiveText = text;
          const ok = await copyText(text);
          const out = $('#archiveOut');
          if (out) out.value = text;
          if (msgEl) { msgEl.textContent = ok ? '✓ 云存档码已复制！到洛谷新建一条公开云剪贴板，粘贴并发布，然后回到「洛谷云档」输入链接即可读取。' : '云存档码已生成到「洛谷云档」页面，请手动全选复制。'; msgEl.className = 'luo-inline-msg ' + (ok ? 'ok' : 'warn'); }
          toast(ok ? '云存档码已复制' : '云存档码已生成', 'ok', 3000);
        } else if (act === 'go-cloud') {
          if (modalCtx) modalCtx.close();
          ui.tab = 'cloud'; renderAll();
          setTimeout(function () { const v = $('#view'); if (v) v.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 80);
        } else if (act === 'unbind') {
          confirmModal({
            title: '解除洛谷绑定？', text: '解除后本机不再显示洛谷账号信息；你的云剪贴板和洛谷账号不受影响。', okText: '解除绑定', danger: true,
            onOk: function () {
              state.cloud = { bound: false };
              saveState();
              if (modalCtx) modalCtx.close();
              renderAll();
              toast('已解除洛谷绑定', 'info', 2600);
            }
          });
        }
      });
    });
  }

  /* ---------------- 云存档 ---------------- */
  function updateArchiveUI(msg, type) {
    const out = $('#archiveOut');
    if (out && ui.archiveText) out.value = ui.archiveText;
    const m = $('#archiveMsg');
    if (m && msg) { m.innerHTML = msg; m.className = 'form-msg ' + (type || ''); }
  }

  async function copyArchiveText() {
    const text = LC.buildArchiveText(state);
    ui.archiveText = text;
    const ok = await copyText(text);
    const out = $('#archiveOut');
    if (out) out.value = text;
    updateArchiveUI(ok ? '✓ 云存档码已复制。请到洛谷新建一条<b>公开</b>云剪贴板，粘贴并发布（不要覆盖绑定验证那条），再把新剪贴板链接填到下面。' : '云存档码已生成在上方文本框中，请手动全选复制。', ok ? 'ok' : 'warn');
    toast(ok ? '云存档码已复制' : '云存档码已生成', 'ok', 3000);
    return text;
  }

  async function readArchiveFromInput(inputEl, msgEl, btn) {
    if (!inputEl) return;
    function setMsg(text, cls) { if (msgEl) { msgEl.innerHTML = text; msgEl.className = 'form-msg ' + (cls || ''); } }
    const id = LC.extractPasteId(inputEl.value);
    if (!id) { setMsg('请输入完整的云剪贴板链接，或直接填剪贴板 ID。', 'err'); return; }
    if (btn) { btn.disabled = true; btn.textContent = '读取中…'; }
    setMsg('正在读取云剪贴板并解析存档…', '');
    const res = await LC.fetchArchive(id);
    if (btn) { btn.disabled = false; btn.textContent = '读取并恢复'; }
    if (!res.ok) { setMsg('✗ ' + esc(res.error), 'err'); chime('wrong'); return; }
    setMsg('✓ 已找到云存档，等待确认恢复。', 'ok');
    const pack = res.pack;
    confirmModal({
      title: '恢复云存档？',
      text: '将读取「' + esc(pack.n || '同学') + ' · ' + D.GRADE_LABEL[pack.g] + '」的成长档案，并覆盖当前浏览器里的本地进度。',
      okText: '恢复存档',
      onOk: function () {
        restoreFromPack(pack, res.paste);
        setMsg('✓ 云存档已恢复。' + (pack.u ? '同时恢复了洛谷账号绑定。' : ''), 'ok');
      }
    });
  }

  function restoreFromPack(pack, paste) {
    const st = baseState();
    st.profile = { name: String(pack.n || '同学').slice(0, 12), palette: Number(pack.pa) || 0, createdAt: Date.now() };
    st.province = D.PROVINCES.some(function (p) { return p.id === pack.pv; }) ? pack.pv : D.DEFAULT_PROVINCE;
    st.difficulty = D.DIFFICULTIES[pack.df] ? pack.df : D.DEFAULT_DIFFICULTY;
    st.grade = clamp(Number(pack.g) || 1, 1, 12);
    st.term = pack.t === 2 ? 2 : 1;
    st.week = clamp(Number(pack.w) || 1, 1, 4);
    st.ap = clamp(Number(pack.ap), 0, 4);
    st.energy = clamp(Number(pack.en), 0, 100);
    st.mood = clamp(Number(pack.mo), 0, 100);
    st.stats = Object.assign({}, st.stats, pack.st || {});
    st.mastery = Object.assign({}, pack.ms || {});
    st.coins = Number(pack.co) || 0;
    if (pack.tr && Array.isArray(pack.tr.electives)) st.track = { first: pack.tr.first || null, electives: pack.tr.electives.slice(0, 3) };
    st.track = D.sanitizeTrack(D.provinceById(st.province).mode, st.track);
    st.trackChosen = !!pack.tc;
    st.highSchoolTier = pack.hi || null;
    st.exams = (pack.ex || []).map(function (e) {
      return { id: 'e' + Math.random().toString(36).slice(2, 8), grade: e.g, term: e.t, week: e.k === 'mid' ? 2 : 4, kind: e.k, kindLabel: e.k === 'mid' ? '期中考试' : e.k === 'zhongkao' ? '中考' : e.k === 'gaokao' ? '高考' : '期末考试', total: e.tt, full: e.fu, pct: e.p, scores: e.sc || {}, fulls: e.fs || null, level: e.lv || '', comment: e.cm || '', dateLabel: e.d || (D.GRADE_LABEL[e.g] || ''), mode: e.md || '', subFull: e.sf || 0, trackFirst: e.tf || '' };
    });
    st.log = (pack.lg || []).map(function (t) { return { text: String(t), type: 'log', ts: 0 }; });
    st.achievements = Array.isArray(pack.ac) ? pack.ac.slice() : [];
    st.graduated = !!pack.gr;
    st.counters = Object.assign(st.counters, pack.cnt || {});
    st.seenEvents = Array.isArray(pack.se) ? pack.se.slice() : [];
    st.cloud = { bound: false };
    if (pack.u) {
      const author = paste && paste.author ? paste.author : null;
      st.cloud = { bound: true, uid: String(pack.u), name: pack.un || (author && author.name) || ('洛谷用户 ' + pack.u), color: (author && author.color) || '', ccfLevel: 0, badge: '', pasteId: paste ? paste.id : '', boundAt: Date.now(), via: 'archive' };
    }
    st.onboardingSeen = true;
    initMasteryFor(st, false);
    state = normalizeState(st);
    addLog(state, '☁️ 已从洛谷云剪贴板恢复成长档案。', 'system');
    saveState();
    renderAll();
    toast('云存档已恢复：' + state.profile.name + ' · ' + D.GRADE_LABEL[state.grade], 'ok', 3600);
    chime('start');
    if (state.grade >= 10 && !state.trackChosen) setTimeout(openSubjectSelectionModal, 320);
  }

  /* ============================================================
   * 3D 校园联动
   * ============================================================ */
  function handleZoneSelect(zone) {
    const map = {
      classroom: { tab: 'study', bubble: '去教室学习啦 📚' },
      playground: { tab: 'life', filter: '运动', bubble: '去操场活动一下 🏃' },
      library: { tab: 'life', filter: '阅读', bubble: '去图书馆看看书 📖' },
      art: { tab: 'life', filter: '艺术', bubble: '去艺术角找点灵感 🎨' },
      home: { tab: 'life', filter: '休息', bubble: '回家休息一会儿 🏠' }
    };
    const m = map[zone]; if (!m) return;
    if (sceneOK && window.Campus3D) window.Campus3D.focusZone(zone, m.bubble);
    ui.lifeFilter = m.filter || '全部';
    ui.tab = m.tab;
    chime('click');
    renderTabs(); renderView();
    const v = document.getElementById('view'); if (v) v.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function initScene() {
    if (sceneInitTried) return;
    sceneInitTried = true;
    const el = document.getElementById('scene3d');
    if (!el || !window.Campus3D) return;
    try {
      sceneOK = window.Campus3D.init(el, { onZone: handleZoneSelect });
    } catch (e) { sceneOK = false; }
    if (!sceneOK) el.classList.add('no-webgl');
  }

  /* ============================================================
   * Onboarding
   * ============================================================ */
  function showOnboarding(existingSave) {
    const el = document.getElementById('onboarding');
    if (!el) return;
    ui.obPalette = existingSave ? (state.profile.palette || 0) : 0;
    ui.obProvince = existingSave ? (state.province || D.DEFAULT_PROVINCE) : D.DEFAULT_PROVINCE;
    ui.obDifficulty = existingSave ? (state.difficulty || D.DEFAULT_DIFFICULTY) : D.DEFAULT_DIFFICULTY;
    if (!D.PROVINCES.some(function (p) { return p.id === ui.obProvince; })) ui.obProvince = D.DEFAULT_PROVINCE;
    if (!D.DIFFICULTIES[ui.obDifficulty]) ui.obDifficulty = D.DEFAULT_DIFFICULTY;
    const nameDefault = existingSave ? '' : '林小满';
    let html = '<div class="ob-shade"></div><div class="ob-card">'
      + '<div class="ob-brand"><span class="ob-badge">3D · 静态网页 · 可部署到任何服务器</span><h1>学途<span>十二载</span></h1><p class="ob-tagline">从小学一年级到高考，把十二年读成一场看得见的成长。</p>'
      + '<ul class="ob-features"><li><span>🎒</i></span><div><b>12 年学制 · 24 个学期</b><small>小学 → 初中 → 高中，完整体验每一次开学与升学</small></div></li>'
      + '<li><span>📚</span><div><b>全科课堂 · 随堂小测</b><small>语数英、理化生、政史地、道法、科学、体育，原创题库</small></div></li>'
      + '<li><span>🎨</span><div><b>课余生活 · 社团与运动</b><small>22 种活动、随机校园事件，体魄/艺术/科创/社交全面发展</small></div></li>'
      + '<li><span>🏫</span><div><b>实时 3D 成长校园</b><small>低多边形浮空校园，随年级长高、随学期换季，可拖动旋转点击</small></div></li>'
      + '<li><span>📍</span><div><b>31 个省份考区 · 三档难度</b><small>3+3 / 3+1+2 / 文理分科，分省中考高考方案与录取参考线</small></div></li>'
      + '<li><span>🔗</span><div><b>洛谷云剪贴板绑定 · 云存档</b><small>公开剪贴板验证账号，存档码跨设备恢复</small></div></li></ul>'
      + '<div class="ob-foot">单页应用 · 无需后端 · 离线可玩 · 上传服务器即用</div></div>'
      + '<div class="ob-panel">';
    if (existingSave) {
      html += '<div class="ob-welcome"><span class="ob-kicker">欢迎回来</span><h2>' + esc(state.profile.name) + ' 的成长档案</h2><p>' + D.GRADE_LABEL[state.grade] + ' · ' + (state.graduated ? '已毕业' : D.SEMESTER[state.term] + ' 第 ' + state.week + ' 周') + ' · 已上课 ' + state.counters.study + ' 次 · ' + esc(provinceOf(state).name) + ' · ' + esc(difficultyOf(state).name) + '难度</p><button type="button" class="btn primary lg wide" id="obContinue">继续我的学籍 →</button><div class="ob-divider"><span>或者重新开始</span></div></div>';
    } else {
      html += '<div class="ob-welcome"><span class="ob-kicker">NEW STUDENT · 新生入学</span><h2>开始你的十二年</h2><p>起个名字，选好头像底色、高考考区和难度。</p></div>';
    }
    html += '<label class="ob-label" for="obName">' + (existingSave ? '新学籍的名字' : '你的名字') + '</label>'
      + '<input id="obName" class="ob-input" maxlength="12" autocomplete="off" placeholder="给自己起个名字" value="' + esc(nameDefault) + '">'
      + '<label class="ob-label">头像底色</label><div class="ob-palette" id="obPalette">'
      + PALETTES.map(function (p, i) { return '<button type="button" class="pal-dot ' + (i === ui.obPalette ? 'active' : '') + '" data-pal="' + i + '" style="--bg:' + p.bg + '" aria-label="头像底色 ' + (i + 1) + '">' + avatarSvgAt(1, i, false) + '</button>'; }).join('') + '</div>'
      + '<div class="ob-two"><div><label class="ob-label" for="obProvince">高考考区（省份）</label><select id="obProvince" class="ob-input ob-select">' + provinceOptionsHTML(ui.obProvince) + '</select></div>'
      + '<div><label class="ob-label">难度</label><div class="ob-diff" id="obDiff">' + difficultyButtonsHTML('obdiff', ui.obDifficulty) + '</div></div></div>'
      + '<div class="ob-prov-info" id="obProvInfo">' + provinceInfoHTML(ui.obProvince, ui.obDifficulty) + '</div>'
      + '<button type="button" class="btn primary lg wide" id="obStart">' + (existingSave ? '🔄 重新开始 · 从一年级' : '🎒 从一年级开始') + '</button>'
      + '<div class="ob-quick"><span>想先看看后面？</span><button type="button" class="btn ghost sm" id="obHigh1">⚡ 高一入学</button><button type="button" class="btn ghost sm" id="obGaokao">🎯 高三 · 高考前夕</button></div>'
      + '<p class="ob-note">进度自动保存在本机浏览器；绑定洛谷账号后可用云剪贴板备份。</p></div></div>';
    el.innerHTML = html;
    el.classList.add('show');
    document.body.classList.add('onboarding-open');

    const nameInput = $('#obName', el);
    const provSel = $('#obProvince', el);
    function refreshObInfo() {
      const box = $('#obProvInfo', el);
      if (box) box.innerHTML = provinceInfoHTML(ui.obProvince, ui.obDifficulty);
    }
    if (provSel) provSel.addEventListener('change', function () { ui.obProvince = provSel.value; refreshObInfo(); chime('click'); });
    $all('.diff-btn', el).forEach(function (b) {
      b.addEventListener('click', function () {
        ui.obDifficulty = b.getAttribute('data-obdiff');
        $all('.diff-btn', el).forEach(function (x) { x.classList.toggle('active', x === b); });
        refreshObInfo(); chime('click');
      });
    });
    $all('.pal-dot', el).forEach(function (b) {
      b.addEventListener('click', function () {
        ui.obPalette = Number(b.getAttribute('data-pal'));
        $all('.pal-dot', el).forEach(function (x) { x.classList.toggle('active', x === b); });
        chime('click');
      });
    });
    function getForm() {
      const n = (nameInput.value || '').trim().slice(0, 12);
      return { name: n || '林小满', palette: ui.obPalette, province: ui.obProvince, difficulty: ui.obDifficulty };
    }
    const cont = $('#obContinue', el);
    if (cont) cont.addEventListener('click', function () {
      hideOnboarding();
      renderAll();
      chime('click');
      if (state.grade >= 10 && !state.trackChosen) setTimeout(openSubjectSelectionModal, 320);
    });
    function startNew() {
      const f = getForm();
      const st = newState();
      st.province = D.provinceById(f.province).id;
      st.difficulty = D.DIFFICULTIES[f.difficulty] ? f.difficulty : D.DEFAULT_DIFFICULTY;
      st.track = D.defaultTrackFor(D.provinceById(st.province).mode);
      st.profile.name = f.name; st.profile.palette = f.palette; st.onboardingSeen = true;
      state = st; hasSave = true; saveState();
      hideOnboarding(); syncScene(); renderAll();
      chime('start');
      const prov = provinceOf(state);
      toast('开学啦！' + prov.name + '考区 · ' + D.GAOKAO_MODES[prov.mode].short + ' · ' + difficultyOf(state).name + '难度，本周有 4 个行动点', 'ok', 4200);
    }
    $('#obStart', el).addEventListener('click', function () {
      if (existingSave) {
        confirmModal({ title: '重新开始？', text: '将用新的一年级学籍覆盖当前浏览器里的本地进度（已保存的云存档不受影响）。', okText: '重新开始', danger: true, onOk: startNew });
      } else startNew();
    });
    $('#obHigh1', el).addEventListener('click', function () {
      const f = getForm();
      const st = buildHigh1State(f.name, f.palette, f.province, f.difficulty);
      state = st; hasSave = true; saveState();
      hideOnboarding(); syncScene(); renderAll();
      chime('start');
      setTimeout(openSubjectSelectionModal, 300);
    });
    $('#obGaokao', el).addEventListener('click', function () {
      const f = getForm();
      const st = buildGaokaoEveState(f.name, f.palette, f.province, f.difficulty);
      state = st; hasSave = true; saveState();
      hideOnboarding(); syncScene(); renderAll();
      chime('start');
      toast('已快进到高考周：结束本周，走进高考考场', 'ok', 4000);
    });
  }

  function hideOnboarding() {
    const el = document.getElementById('onboarding');
    if (el) { el.classList.remove('show'); el.innerHTML = ''; }
    document.body.classList.remove('onboarding-open');
  }

  /* 生成一条与当前考区 / 选科 / 难度规则一致的快捷成绩记录（供「高一入学」「高考前夕」使用） */
  function makeQuickExam(st, grade, term, kind, pct, comment) {
    const scheme = examScheme(st, kind);
    const scores = {}; const fulls = {};
    let total = 0, full = 0;
    scheme.forEach(function (item) {
      const sc = Math.round(item.full * (0.05 + 0.95 * pct));
      scores[item.id] = sc; fulls[item.id] = item.full; total += sc; full += item.full;
    });
    const rp = total / full;
    const lv = levelInfo(rp);
    const prov = provinceOf(st);
    const highExam = kind === 'gaokao' || grade >= 10;
    const trackFirst = highExam && prov.mode !== '33' ? st.track.first : '';
    let tier = null;
    let regionNote = '';
    if (kind === 'zhongkao') {
      tier = zhongkaoTierFor(total, full);
      regionNote = '📍 ' + prov.name + '中考 · 满分 ' + full + ' 分';
    }
    if (kind === 'gaokao') {
      tier = gaokaoTierFor(prov, trackFirst, total).tier;
      regionNote = '📍 ' + prov.name + '高考 · ' + (prov.mode === '33' ? '综合' : D.lineLabelFor(prov, trackFirst)) + ' · ' + gaokaoLineText(prov, trackFirst);
    }
    const labelMap = { mid: '期中考试', final: '期末考试', zhongkao: '中考', gaokao: '高考' };
    return {
      id: 'e_quick_' + Math.random().toString(36).slice(2, 8), grade: grade, term: term, week: kind === 'mid' ? 2 : 4, kind: kind, kindLabel: labelMap[kind],
      total: total, full: full, pct: rp, scores: scores, fulls: fulls, level: lv.level, comment: comment || lv.comment,
      dateLabel: D.GRADE_LABEL[grade] + ' ' + D.SEMESTER[term],
      provinceName: prov.name, mode: prov.mode, subFull: prov.subFull || 0, trackFirst: trackFirst, regionNote: regionNote,
      tier: tier ? { label: tier.label, icon: tier.icon, color: tier.color, text: tier.text } : null
    };
  }

  function buildHigh1State(name, palette, provinceId, difficultyId) {
    const st = baseState();
    const prov = D.provinceById(provinceId || st.province);
    st.province = prov.id;
    st.difficulty = D.DIFFICULTIES[difficultyId] ? difficultyId : D.DEFAULT_DIFFICULTY;
    st.track = D.defaultTrackFor(prov.mode);
    st.profile.name = name; st.profile.palette = palette;
    st.grade = 10; st.term = 1; st.week = 1; st.ap = 4;
    st.energy = 90; st.mood = 78;
    st.stats = { physique: 36, art: 30, tech: 36, social: 34 };
    st.mastery = { chinese: 48, math: 46, english: 50, physics: 42, chemistry: 40, biology: 42, history: 36, geography: 34, politics: 34, science: 38, morality: 40, pe: 36 };
    st.coins = 60; st.trackChosen = false;
    st.counters = { study: 86, apSpent: 122, quizTotal: 74, quizCorrect: 48, activities: 36, auto: 0 };
    st.achievements = ['first_class', 'first_activity', 'quiz_10', 'zhongkao'];
    const zk = makeQuickExam(st, 9, 2, 'zhongkao', 0.81, '中考稳定发挥，顺利升入普通高中。');
    st.exams = [zk];
    st.highSchoolTier = zk.tier ? zk.tier.label : '普通高中';
    st.onboardingSeen = true;
    addLog(st, '⚡ 快捷体验：直接升入高一（' + prov.name + '考区 · ' + D.GAOKAO_MODES[prov.mode].short + ' · ' + difficultyOf(st).name + '难度），先完成「' + (prov.mode === 'old' ? '文理分科' : '选科') + '」，再开始高中三年。', 'system');
    return st;
  }

  function buildGaokaoEveState(name, palette, provinceId, difficultyId) {
    const st = baseState();
    const prov = D.provinceById(provinceId || st.province);
    st.province = prov.id;
    st.difficulty = D.DIFFICULTIES[difficultyId] ? difficultyId : D.DEFAULT_DIFFICULTY;
    st.track = D.defaultTrackFor(prov.mode);
    st.profile.name = name; st.profile.palette = palette;
    st.grade = 12; st.term = 2; st.week = 4; st.ap = 4;
    st.energy = 82; st.mood = 74;
    st.stats = { physique: 56, art: 46, tech: 58, social: 52 };
    st.mastery = { chinese: 74, math: 70, english: 73, physics: 67, chemistry: 63, biology: 66, history: 56, geography: 55, politics: 56, science: 60, morality: 62, pe: 58 };
    st.coins = 128; st.trackChosen = true;
    st.counters = { study: 268, apSpent: 342, quizTotal: 214, quizCorrect: 168, activities: 74, auto: 0 };
    st.achievements = ['first_class', 'first_activity', 'quiz_10', 'top_exam', 'sport_star', 'tech_geek', 'social_star', 'zhongkao', 'senior_ready'];
    const zk = makeQuickExam(st, 9, 2, 'zhongkao', 0.89, '中考发挥出色，顺利进入省示范 / 重点高中。');
    const m1 = makeQuickExam(st, 12, 1, 'final', 0.82, '高三上学期期末发挥稳健，继续保持节奏。');
    const m2 = makeQuickExam(st, 12, 2, 'mid', 0.84, '模考状态不错，把错题再过一遍，高考稳住。');
    st.exams = [zk, m1, m2];
    st.highSchoolTier = zk.tier ? zk.tier.label : '省示范 / 重点高中';
    st.onboardingSeen = true;
    addLog(st, '⚡ 快捷体验：已来到高三下学期第 4 周（' + prov.name + '考区 · ' + D.GAOKAO_MODES[prov.mode].short + ' · ' + difficultyOf(st).name + '难度）。', 'system');
    addLog(st, '🏁 高考周：本周结束前还有 4 个行动点，可以再复习一下，或直接结束本周走进考场。', 'system');
    addLog(st, '📝 期中考试：' + m2.total + ' / ' + m2.full + '（' + m2.level + '）', 'exam');
    return st;
  }

  /* ============================================================
   * 启动
   * ============================================================ */
  function bindStaticEvents() {
    const soundBtn = document.getElementById('soundBtn');
    if (soundBtn) soundBtn.addEventListener('click', function () {
      state.sound = state.sound === false;
      if (state.sound) ensureAudio();
      saveState(); renderHeader(); chime('click');
    });
    const luoguBtn = document.getElementById('luoguBtn');
    if (luoguBtn) luoguBtn.addEventListener('click', openLuoguModal);
    const resetBtn = document.getElementById('resetView');
    if (resetBtn) resetBtn.addEventListener('click', function () { if (sceneOK && window.Campus3D) window.Campus3D.resetView(); chime('click'); });
    const rotBtn = document.getElementById('rotateToggle');
    if (rotBtn) rotBtn.addEventListener('click', function () {
      ui.rotate = !ui.rotate;
      if (sceneOK && window.Campus3D) window.Campus3D.setAutoRotate(ui.rotate);
      renderSceneOverlays(); chime('click');
    });
    $all('#sceneZones [data-zone]').forEach(function (btn) {
      btn.addEventListener('click', function () { handleZoneSelect(btn.getAttribute('data-zone')); });
    });
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && ui.modalStack.length) {
        const top = ui.modalStack[ui.modalStack.length - 1];
        if (top.opts.dismissible !== false) top.close();
      }
    });
  }

  function boot() {
    const loaded = loadState();
    hasSave = !!loaded;
    state = hasSave ? loaded : newState();
    bindStaticEvents();
    initScene();
    renderAll();
    syncScene();
    if (hasSave && state.onboardingSeen) {
      hideOnboarding();
      if (state.grade >= 10 && !state.trackChosen) setTimeout(openSubjectSelectionModal, 500);
    } else {
      showOnboarding(false);
    }
    // 首次点击时初始化音频（浏览器自动播放限制）
    document.addEventListener('pointerdown', function once() {
      ensureAudio();
      document.removeEventListener('pointerdown', once);
    }, { once: true });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  // 供调试 / 测试使用
  window.XueTu = {
    getState: function () { return state; },
    setState: function (s) { state = s; renderAll(); },
    render: renderAll,
    openTab: function (t) { ui.tab = t; renderTabs(); renderView(); },
    buildQuestion: buildQuestion,
    runExam: runExam,
    examScheme: examScheme,
    applyStudy: applyStudy,
    applyActivity: applyActivity
  };
})();