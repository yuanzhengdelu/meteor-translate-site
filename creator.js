// 流星翻译官网 · 创作者中心逻辑模块（登录态维护、邀请码管理、规则包/术语包发布、举报与广场预览）
const COMMUNITY_API = 'https://meteor-api.773829.xyz/mt-community-api';
const SESSION_KEY = 'meteor_creator_session_v1';
const CLIENT_ID_KEY = 'meteor_web_client_id_v1';

const $ = id => document.getElementById(id);

let curType = 'rule_pack';
let session = loadSession();

function loadSession() {
  try { return JSON.parse(localStorage.getItem(SESSION_KEY) || 'null'); } catch { return null; }
}
function saveSession(next) {
  session = next || null;
  if (session) localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  else localStorage.removeItem(SESSION_KEY);
}
function getWebClientId() {
  let id = localStorage.getItem(CLIENT_ID_KEY);
  if (!id) {
    const arr = new Uint8Array(8);
    crypto.getRandomValues(arr);
    id = 'mtw-' + [...arr].map(b => b.toString(16).padStart(2, '0')).join('');
    localStorage.setItem(CLIENT_ID_KEY, id);
  }
  return id;
}
function genPackId(type) {
  const arr = new Uint8Array(6);
  crypto.getRandomValues(arr);
  return (type === 'glossary_pack' ? 'gp_' : 'rp_') + [...arr].map(b => b.toString(16).padStart(2, '0')).join('');
}
function splitList(s, fallback = []) {
  const arr = String(s || '').split(/[,，\s]+/).map(x => x.trim()).filter(Boolean);
  return arr.length ? [...new Set(arr)] : fallback;
}
function showMsg(id, text, kind = 'ok') {
  const box = $(id);
  box.textContent = text || '';
  box.className = `msg ${kind}`;
  box.hidden = !text;
}

async function apiPost(body, allowRefresh = true) {
  const headers = { 'Content-Type': 'application/json' };
  if (session?.accessToken) headers.Authorization = `Bearer ${session.accessToken}`;
  const r = await fetch(COMMUNITY_API, { method: 'POST', headers, body: JSON.stringify(body) });
  const data = await r.json().catch(() => ({}));
  if (r.status === 401 && allowRefresh && data?.code === 'TOKEN_EXPIRED' && session?.refreshToken) {
    const ok = await refreshSession();
    if (ok) return apiPost(body, false);
  }
  if (!r.ok || data?.ok === false) throw new Error(data?.error || `HTTP ${r.status}`);
  return data;
}

async function refreshSession() {
  if (!session?.refreshToken) return false;
  try {
    const r = await fetch(COMMUNITY_API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'refresh_token', refresh_token: session.refreshToken }),
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok || !d?.ok || !d.accessToken) return false;
    saveSession({ ...session, ...d.creator, accessToken: d.accessToken, refreshToken: d.refreshToken || session.refreshToken });
    return true;
  } catch { return false; }
}

function trustBadge(level = 0, source = 'community') {
  if (source === 'official' || level >= 3) return ['官方认证', 'gold'];
  if (level >= 2) return ['受邀认证', 'ok'];
  if (level === 1) return ['注册作者', 'accent'];
  return ['访客', ''];
}

function renderAuthBar() {
  const logged = !!(session && session.accessToken);
  $('authGuestBtns').hidden = logged;
  $('authUserBtns').hidden = !logged;
  $('authExtraBox').hidden = !logged;

  const loginUrl = new URL('auth.html', location.href);
  if (location.search) loginUrl.searchParams.set('next', 'creator.html' + location.search);
  $('btnGoLogin').href = loginUrl.pathname.replace(/^\//, '') + loginUrl.search;

  if (!logged) return;
  const [label, cls] = trustBadge(session.trustLevel, 'community');
  $('uBadge').textContent = label;
  $('uBadge').className = `pill ${cls}`;
  $('uName').textContent = session.displayName || session.email;
  $('uEmail').textContent = session.email || '';
  if (!$('pAuthor').value.trim()) $('pAuthor').value = session.displayName || '';

  const isInvited = (session.trustLevel || 0) >= 2;
  $('redeemRow').hidden = isInvited;
  $('myInviteBox').hidden = !isInvited;
  if (isInvited) {
    $('myInviteCode').textContent = session.activeInviteCode || '暂不可用';
    $('btnCopyInvite').disabled = !session.activeInviteCode;
    if (session.inviteNote) $('myInviteNote').textContent = session.inviteNote;
  }
}

function switchType(type) {
  curType = type === 'glossary_pack' ? 'glossary_pack' : 'rule_pack';
  $('tabRule').classList.toggle('on', curType === 'rule_pack');
  $('tabGlossary').classList.toggle('on', curType === 'glossary_pack');
  $('secRule').hidden = curType !== 'rule_pack';
  $('secGlossary').hidden = curType !== 'glossary_pack';
  $('skillDocLink').href = curType === 'glossary_pack'
    ? 'skills/meteor-glossary-pack/SKILL.md'
    : 'skills/meteor-rule-pack/SKILL.md';
}

function parseEntriesText(raw) {
  const s = String(raw || '').trim();
  if (!s) return [];
  if (s.startsWith('[')) {
    const arr = JSON.parse(s);
    if (!Array.isArray(arr)) throw new Error('JSON 术语列表必须是数组');
    return arr.map(e => ({
      src: String(e?.src || '').trim(),
      dst: String(e?.dst || '').trim(),
      note: String(e?.note || '').trim(),
      wholeWord: e?.wholeWord !== false,
    })).filter(e => e.src);
  }
  const out = [];
  for (const line of s.split(/\r?\n/)) {
    const t = line.trim();
    if (!t || t.startsWith('#')) continue;
    let parts;
    if (t.includes('\t')) {
      parts = t.split('\t').map(x => x.replace(/^"|"$/g, '').trim());
    } else {
      parts = [];
      let cur = '';
      let inQ = false;
      for (let i = 0; i < t.length; i++) {
        const ch = t[i];
        if (ch === '"') {
          if (inQ && t[i + 1] === '"') { cur += '"'; i++; }
          else inQ = !inQ;
        } else if (ch === ',' && !inQ) {
          parts.push(cur.trim());
          cur = '';
        } else {
          cur += ch;
        }
      }
      parts.push(cur.trim());
    }
    const src = (parts[0] || '').trim();
    if (!src) continue;
    out.push({
      src,
      dst: (parts[1] || '').trim(),
      note: parts.slice(2).join(',').trim(),
      wholeWord: true,
    });
  }
  return out;
}

function buildPackObject() {
  const name = $('pName').value.trim();
  const version = $('pVersion').value.trim() || '1.0.0';
  const summary = $('pSummary').value.trim();
  if (!name) throw new Error('请填写包名称');
  if (!summary) throw new Error('请填写一句话简介');

  const today = new Date().toISOString().slice(0, 10);
  const id = $('pId').value.trim() || genPackId(curType);
  const base = {
    schemaVersion: 1,
    id,
    type: curType,
    name,
    summary,
    version,
    createdAt: today,
    updatedAt: today,
    author: {
      name: $('pAuthor').value.trim() || session?.displayName || '社区作者',
      homepage: $('pHomepage').value.trim(),
    },
    regions: splitList($('pRegions').value, ['global']),
    languages: {
      from: splitList($('pFromLang').value, ['*']),
      to: splitList($('pToLang').value, ['*']),
    },
    tags: splitList($('pTags').value, []),
    license: $('pLicense').value || 'MIT',
  };

  if (curType === 'rule_pack') {
    let rules;
    try { rules = JSON.parse($('pRulesJson').value.trim() || '[]'); } catch {
      throw new Error('站点规则 JSON 格式有误，请检查括号与引号');
    }
    if (!Array.isArray(rules) || !rules.length) throw new Error('请至少提供 1 条站点规则');
    base.rules = rules;
  } else {
    const entries = parseEntriesText($('pEntriesText').value);
    if (!entries.length) throw new Error('请至少提供 1 条有效术语');
    base.scope = {
      domains: splitList($('pDomains').value, []),
      caseSensitive: $('pCaseSensitive').checked,
    };
    base.entries = entries;
  }
  return base;
}

function fillFormFromPack(obj) {
  const t = obj.type === 'glossary_pack' || Array.isArray(obj.entries) ? 'glossary_pack' : 'rule_pack';
  switchType(t);
  $('pId').value = obj.id || '';
  $('pName').value = obj.name || '';
  $('pVersion').value = obj.version || '1.0.0';
  $('pSummary').value = obj.summary || '';
  $('pAuthor').value = obj.author?.name || session?.displayName || '';
  $('pHomepage').value = obj.author?.homepage || '';
  $('pLicense').value = obj.license || 'MIT';
  $('pRegions').value = (obj.regions || ['global']).join(', ');
  $('pFromLang').value = (obj.languages?.from || ['*']).join(', ');
  $('pToLang').value = (obj.languages?.to || ['*']).join(', ');
  $('pTags').value = (obj.tags || []).join(', ');
  if (t === 'rule_pack') {
    $('pRulesJson').value = JSON.stringify(obj.rules || [], null, 2);
  } else {
    $('pDomains').value = (obj.scope?.domains || []).join(', ');
    $('pCaseSensitive').checked = !!obj.scope?.caseSensitive;
    $('pEntriesText').value = (obj.entries || []).map(e => `${e.src},${e.dst || ''},${e.note || ''}`).join('\n');
  }
}

async function loadPlaza() {
  const listEl = $('plazaList');
  try {
    const r = await fetch(`${COMMUNITY_API}?action=list&limit=24&sort=newest`, { cache: 'no-store' });
    const d = await r.json();
    const items = d.items || [];
    $('plazaCount').textContent = `共 ${d.total ?? items.length} 个`;
    if (!items.length) {
      listEl.textContent = '暂无已发布的包';
      return;
    }
    listEl.replaceChildren(...items.map(it => {
      const card = document.createElement('div');
      card.className = 'p-card';
      const top = document.createElement('div');
      top.className = 'row';
      const badges = document.createElement('div');
      badges.className = 'btn-row';
      const typePill = document.createElement('span');
      typePill.className = `pill ${it.type === 'glossary_pack' ? 'ok' : 'accent'}`;
      typePill.textContent = it.type === 'glossary_pack' ? '术语包' : '规则包';
      const [tLbl, tCls] = trustBadge(it.trust_level, it.source);
      const trPill = document.createElement('span');
      trPill.className = `pill ${tCls}`;
      trPill.textContent = tLbl;
      badges.append(typePill, trPill);
      const ver = document.createElement('span');
      ver.className = 'muted';
      ver.textContent = `v${it.version}`;
      top.append(badges, ver);

      const h3 = document.createElement('h3');
      h3.textContent = it.name;
      const p = document.createElement('p');
      p.textContent = it.summary || '';
      const foot = document.createElement('div');
      foot.className = 'row muted';
      foot.textContent = `${it.author_name || '匿名'} · ⬇ ${it.installs || 0} · 👍 ${it.likes || 0}`;
      card.append(top, h3, p, foot);
      return card;
    }));
  } catch {
    listEl.textContent = '广场加载失败，请稍后刷新';
  }
}

// 绑定事件
$('tabRule').onclick = () => switchType('rule_pack');
$('tabGlossary').onclick = () => switchType('glossary_pack');

$('btnLogout').onclick = () => {
  saveSession(null);
  renderAuthBar();
  showMsg('authMsg', '已退出登录', 'ok');
};

$('btnRedeem').onclick = async () => {
  const code = $('inRedeem').value.trim();
  if (!code) return;
  $('btnRedeem').disabled = true;
  try {
    const res = await apiPost({ action: 'redeem_invite', invite_code: code });
    saveSession({ ...session, ...res.creator });
    $('inRedeem').value = '';
    renderAuthBar();
    showMsg('authMsg', '邀请码兑换成功！已升级为受邀认证创作者', 'ok');
  } catch (err) {
    showMsg('authMsg', err?.message || '兑换失败', 'err');
  } finally {
    $('btnRedeem').disabled = false;
  }
};

$('btnCopyInvite').onclick = async () => {
  const code = session?.activeInviteCode;
  if (!code) return;
  await navigator.clipboard.writeText(code).catch(() => {});
  showMsg('authMsg', `已复制专属邀请码：${code}`, 'ok');
};

$('btnImportJson').onclick = () => $('fileJson').click();
$('fileJson').onchange = async e => {
  const f = e.target.files?.[0];
  e.target.value = '';
  if (!f) return;
  try {
    const obj = JSON.parse(await f.text());
    fillFormFromPack(obj);
    showMsg('pubMsg', `已载入 JSON：${obj.name || f.name}，核对无误后点击「发布到社区广场」即可`, 'ok');
  } catch {
    showMsg('pubMsg', 'JSON 文件格式无效，请检查后重试', 'err');
  }
};

$('btnLoadSample').onclick = () => {
  if (curType === 'rule_pack') {
    fillFormFromPack({
      type: 'rule_pack',
      name: '示例站点规则包',
      version: '1.0.0',
      summary: '保护代码区与导航用户名，仅翻译正文与评论',
      regions: ['global', 'CN'],
      languages: { from: ['en'], to: ['zh-CN', 'zh-TW'] },
      tags: ['开发', '效率'],
      license: 'MIT',
      rules: [{
        id: 'docs-example',
        match: 'docs.example.com',
        name: 'Example Docs',
        desc: '保护代码块与命令行片段',
        mode: 'blacklist',
        skip: ['pre', 'code', '.hljs', '.notranslate'],
      }],
    });
  } else {
    fillFormFromPack({
      type: 'glossary_pack',
      name: '示例领域术语包',
      version: '1.0.0',
      summary: '保护高频英文专有名词并统一中文译法',
      regions: ['global', 'CN', 'TW'],
      languages: { from: ['en'], to: ['zh-CN', 'zh-TW'] },
      tags: ['AI', '学术'],
      license: 'CC-BY-4.0',
      scope: { domains: [], caseSensitive: false },
      entries: [
        { src: 'Transformer', dst: '', note: '保持原词' },
        { src: 'Fine-tuning', dst: '微调', note: '大模型训练常用' },
        { src: 'RAG', dst: '', note: '检索增强生成缩写' },
      ],
    });
  }
  showMsg('pubMsg', '已填入标准范本，可直接修改后发布', 'ok');
};

$('btnCopyAiPrompt').onclick = async () => {
  const skillUrl = `${location.origin}/${curType === 'glossary_pack' ? 'skills/meteor-glossary-pack/SKILL.md' : 'skills/meteor-rule-pack/SKILL.md'}`;
  const prompt = curType === 'glossary_pack'
    ? `请先阅读流星翻译开放技能文档：${skillUrl}\n严格按文档规范为我生成一个「术语包 JSON」，领域/场景为：【在这里填你的领域】，直接输出合法 JSON 代码块。`
    : `请先阅读流星翻译开放技能文档：${skillUrl}\n严格按文档规范为我生成一个「规则包 JSON」，目标网站为：【在这里填目标网址】，直接输出合法 JSON 代码块。`;
  await navigator.clipboard.writeText(prompt).catch(() => {});
  showMsg('pubMsg', '已复制 AI 生成提示词，直接发给 Claude / Cursor / ChatGPT 即可', 'ok');
};

$('btnDownloadJson').onclick = () => {
  try {
    const pack = buildPackObject();
    const blob = new Blob([JSON.stringify(pack, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${pack.id}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  } catch (err) {
    showMsg('pubMsg', err?.message || '导出失败', 'err');
  }
};

$('btnPublish').onclick = async () => {
  showMsg('pubMsg', '');
  $('btnPublish').disabled = true;
  try {
    const pack = buildPackObject();
    const res = await apiPost({ action: 'publish', client_id: getWebClientId(), pack });
    $('pId').value = pack.id;
    showMsg('pubMsg', res.updated ? `✓ 已更新社区发布：${pack.name}（编号 ${pack.id}）` : `✓ 已成功发布到社区广场：${pack.name}（编号 ${pack.id}）`, 'ok');
    loadPlaza();
  } catch (err) {
    showMsg('pubMsg', err?.message || '发布失败', 'err');
  } finally {
    $('btnPublish').disabled = false;
  }
};

$('btnRefresh').onclick = loadPlaza;

// 处理从插件点小旗子跳转过来的 ?report=<pack_id>&name=<name>
const qs = new URLSearchParams(location.search);
const reportPackId = qs.get('report') || '';
const reportPackName = qs.get('name') || reportPackId;
if (reportPackId) {
  $('reportPanel').hidden = false;
  $('reportTargetDesc').textContent = `待举报内容：${reportPackName}（ID: ${reportPackId}）`;
}
$('btnDismissReport').onclick = () => { $('reportPanel').hidden = true; };
$('btnSubmitReport').onclick = async () => {
  if (!session?.accessToken) {
    showMsg('reportMsg', '请先点击上方「Google 账号登录」后再提交举报', 'err');
    return;
  }
  $('btnSubmitReport').disabled = true;
  try {
    await apiPost({
      action: 'report',
      pack_id: reportPackId,
      client_id: getWebClientId(),
      reason: $('inReportReason').value.trim(),
    });
    showMsg('reportMsg', '✓ 已收到举报，感谢共同维护社区质量', 'ok');
  } catch (err) {
    showMsg('reportMsg', err?.message || '举报提交失败', 'err');
  } finally {
    $('btnSubmitReport').disabled = false;
  }
};

// 初始化：若已有登录会话，后台静默同步最新档案与邀请码状态
renderAuthBar();
if (session?.accessToken) {
  apiPost({ action: 'me' }).then(d => {
    if (d?.creator) {
      saveSession({ ...session, ...d.creator });
      renderAuthBar();
    }
  }).catch(() => {});
}
loadPlaza();
