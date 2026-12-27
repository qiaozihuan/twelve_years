/* ============================================================
 * 学途十二载 · 洛谷云剪贴板绑定 / 云存档
 * 仅调用公开只读接口（洛谷保存站 api.luogu.me）：
 *   GET /paste/query/{id}  读取公开云剪贴板正文与作者
 *   GET /user/query/{uid}  读取公开用户资料
 * 页面不会索取洛谷密码，也不会修改你的洛谷账号。
 * ============================================================ */
(function () {
  'use strict';

  const API_BASE = 'https://api.luogu.me';
  const BIND_PREFIX = 'XUETU12-BIND';
  const ARCHIVE_MARK = 'XUETU12-ARCHIVE-V1';
  const USER_ICON = 'https://cdn.luogu.com.cn/upload/usericon/';
  const PASTE_NEW_URL = 'https://www.luogu.com.cn/paste/new';

  function randomCode(len) {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let out = '';
    for (let i = 0; i < len; i++) out += chars[Math.floor(Math.random() * chars.length)];
    return out;
  }

  function normalizeUid(uid) {
    return String(uid == null ? '' : uid).trim();
  }

  function makeBindCode(uid) {
    return BIND_PREFIX + '-' + normalizeUid(uid) + '-' + randomCode(6);
  }

  function buildBindText(uid, code) {
    return [
      '学途十二载 · 洛谷账号绑定',
      'UID: ' + normalizeUid(uid),
      '验证码: ' + code,
      '',
      '（公开剪贴板即可；仅用于验证这个洛谷账号属于你。请勿放入密码等隐私信息。）'
    ].join('\n');
  }

  function extractPasteId(input) {
    const raw = String(input || '').trim();
    if (!raw) return '';
    const m = raw.match(/paste\/([A-Za-z0-9]+)/i);
    if (m) return m[1].toLowerCase();
    if (/^[A-Za-z0-9]{5,16}$/.test(raw)) return raw.toLowerCase();
    return '';
  }

  async function fetchJson(path, timeoutMs) {
    const controller = new AbortController();
    const timer = setTimeout(function () { controller.abort(); }, timeoutMs || 12000);
    try {
      const res = await fetch(API_BASE + path, {
        method: 'GET',
        headers: { 'Accept': 'application/json' },
        signal: controller.signal,
        cache: 'no-store'
      });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const json = await res.json();
      return json;
    } catch (err) {
      if (err && err.name === 'AbortError') throw new Error('请求超时，请检查网络后重试，或使用「手动粘贴正文」验证');
      throw new Error('无法连接公开读取接口（' + (err && err.message ? err.message : '网络错误') + '），可稍后重试或使用「手动粘贴正文」验证');
    } finally {
      clearTimeout(timer);
    }
  }

  async function fetchPaste(pasteId) {
    const json = await fetchJson('/paste/query/' + encodeURIComponent(pasteId));
    if (!json || json.code !== 200 || !json.data) {
      throw new Error(json && json.code === 404 ? '没有找到这条云剪贴板，请确认已公开发布，并检查链接或 ID 是否完整' : (json && json.message) || '剪贴板读取失败');
    }
    return json.data;
  }

  async function fetchUser(uid) {
    try {
      const json = await fetchJson('/user/query/' + encodeURIComponent(normalizeUid(uid)), 10000);
      if (json && json.code === 200 && json.data) return json.data;
    } catch (e) { /* 用户资料是锦上添花，失败不影响绑定 */ }
    return null;
  }

  function safeAuthorName(pasteData) {
    return pasteData && pasteData.author && pasteData.author.name ? pasteData.author.name : '';
  }

  /* 返回 { ok, paste?, author?, error?, needManual? } */
  async function verifyBind(uid, pasteId, code) {
    const u = normalizeUid(uid);
    const c = String(code || '').toUpperCase();
    let data;
    try {
      data = await fetchPaste(pasteId);
    } catch (err) {
      return { ok: false, error: err.message, needManual: true };
    }
    return checkBindPaste(u, c, data);
  }

  function checkBindPaste(uid, code, data) {
    if (data.deleted) return { ok: false, error: '这条云剪贴板已被删除或仅管理员可见，请确认发布时选择「公开」' };
    if (String(data.authorId) !== String(uid)) {
      return { ok: false, error: '这条剪贴板的作者 UID 是 ' + data.authorId + '，与你填写的 UID ' + uid + ' 不一致，请确认剪贴板是你本人发布的' };
    }
    const content = String(data.content || '');
    if (content.toUpperCase().indexOf(String(code).toUpperCase()) === -1) {
      return { ok: false, error: '剪贴板里没有找到当前的验证码，请把生成的全部验证文本粘贴进去后再发布' };
    }
    return { ok: true, paste: data, author: data.author || null, authorName: safeAuthorName(data) };
  }

  /* 手动模式：用户把公开剪贴板正文复制到本地验证 */
  function verifyBindManual(uid, code, rawText) {
    const text = String(rawText || '');
    if (!text.trim()) return { ok: false, error: '请先粘贴云剪贴板里的正文' };
    const codeOk = text.toUpperCase().indexOf(String(code).toUpperCase()) !== -1;
    const uidOk = text.indexOf('UID: ' + normalizeUid(uid)) !== -1 || text.indexOf(normalizeUid(uid)) !== -1;
    if (!codeOk) return { ok: false, error: '正文中没有包含当前验证码，请确认复制完整' };
    if (!uidOk) return { ok: false, error: '正文中没有找到 UID，请确认复制的是完整验证文本' };
    return { ok: true, manual: true };
  }

  /* ---------------- 云存档 ---------------- */

  function utf8ToB64(str) {
    const bytes = new TextEncoder().encode(str);
    let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000) {
      bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    }
    return btoa(bin);
  }

  function b64ToUtf8(b64) {
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }

  function compactExams(exams) {
    return (exams || []).slice(-8).map(function (e) {
      return {
        g: e.grade, t: e.term, k: e.kind, tt: e.total, fu: e.full,
        p: Math.round(e.pct * 1000) / 1000,
        sc: e.scores, lv: e.level, cm: String(e.comment || '').slice(0, 60),
        d: e.dateLabel || '',
        md: e.mode || '', sf: e.subFull || 0, tf: e.trackFirst || '',
        fs: (e.kind === 'zhongkao' || e.kind === 'gaokao') ? e.fulls : undefined
      };
    });
  }

  /* 从完整 state 生成紧凑、可放进云剪贴板的存档对象 */
  function compactState(state) {
    return {
      v: 1,
      n: state.profile.name,
      u: state.cloud && state.cloud.uid ? String(state.cloud.uid) : null,
      un: state.cloud && state.cloud.name ? state.cloud.name : '',
      g: state.grade, t: state.term, w: state.week, ap: state.ap,
      en: state.energy, mo: state.mood,
      st: state.stats,
      ms: state.mastery,
      co: state.coins,
      tr: state.track, tc: state.trackChosen ? 1 : 0,
      pv: state.province || 'jiangsu', df: state.difficulty || 'standard',
      hi: state.highSchoolTier || null,
      ex: compactExams(state.exams),
      lg: (state.log || []).slice(-14).map(function (l) { return String(l.text || '').slice(0, 56); }),
      ac: state.achievements || [],
      gr: state.graduated ? 1 : 0,
      cnt: state.counters,
      se: (state.seenEvents || []).slice(-24),
      pa: state.profile.palette || 0
    };
  }

  function buildArchiveText(state) {
    const payload = utf8ToB64(JSON.stringify(compactState(state)));
    return [
      '【学途十二载 · 云存档】',
      ARCHIVE_MARK,
      payload,
      '',
      '说明：这是成长档案备份码。请新建一条公开的洛谷云剪贴板并粘贴以上全部内容（不要覆盖账号绑定验证剪贴板），',
      '然后在「学途十二载 → 洛谷云档 → 读取云存档」中输入该剪贴板链接即可恢复。',
      '存档不含密码或隐私信息；若要让新设备同时恢复洛谷绑定，请用同一洛谷账号发布。'
    ].join('\n');
  }

  function parseArchiveText(rawText) {
    const text = String(rawText || '');
    const idx = text.indexOf(ARCHIVE_MARK);
    if (idx === -1) return { ok: false, error: '这段文字不是「学途十二载」的云存档码（缺少存档标记）' };
    const rest = text.slice(idx + ARCHIVE_MARK.length);
    const m = rest.match(/[A-Za-z0-9+/=]{40,}/);
    if (!m) return { ok: false, error: '云存档码不完整，请确认复制了完整的存档文本' };
    try {
      const json = b64ToUtf8(m[0]);
      const obj = JSON.parse(json);
      if (!obj || obj.v !== 1 || !obj.n || !obj.g) return { ok: false, error: '云存档内容无法识别，可能已损坏' };
      return { ok: true, pack: obj };
    } catch (err) {
      return { ok: false, error: '云存档解码失败，可能复制时缺少或多出了字符' };
    }
  }

  /* 读取云存档剪贴板，返回 { ok, pack, paste, error } */
  async function fetchArchive(pasteId) {
    let data;
    try {
      data = await fetchPaste(pasteId);
    } catch (err) {
      return { ok: false, error: err.message };
    }
    if (data.deleted) return { ok: false, error: '这条云剪贴板已被删除，无法读取存档' };
    const parsed = parseArchiveText(data.content);
    if (!parsed.ok) return { ok: false, error: parsed.error };
    if (parsed.pack.u && String(data.authorId) !== String(parsed.pack.u)) {
      return { ok: false, error: '这条云存档属于洛谷 UID ' + parsed.pack.u + '，当前剪贴板作者是 ' + data.authorId + '，无法恢复' };
    }
    return { ok: true, pack: parsed.pack, paste: data };
  }

  window.LuoguCloud = {
    API_BASE, BIND_PREFIX, ARCHIVE_MARK, USER_ICON, PASTE_NEW_URL,
    randomCode, normalizeUid, makeBindCode, buildBindText, extractPasteId,
    fetchPaste, fetchUser, verifyBind, verifyBindManual, checkBindPaste,
    buildArchiveText, parseArchiveText, fetchArchive, compactState
  };
})();