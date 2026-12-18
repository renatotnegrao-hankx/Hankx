/* Hankx — controle de gastos. Dados salvos somente no Google Drive do usuário. */
(() => {
'use strict';
const CFG = window.HANKX_CONFIG || {};
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
const pad = n => String(n).padStart(2, '0');
const ds = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const pd = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const today = () => ds(new Date());
const addDays = (s, n) => { const d = pd(s); d.setDate(d.getDate() + n); return ds(d); };
const addMonths = (s, n) => { const d = pd(s), day = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + n); const dim = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); d.setDate(Math.min(day, dim)); return ds(d); };
const r2 = n => Math.round((+n + Number.EPSILON) * 100) / 100;
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const DIAS = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const fmtLong = s => { const d = pd(s); return `${cap(DIAS[d.getDay()])}, ${d.getDate()} ${MESES[d.getMonth()].slice(0, 3)} ${d.getFullYear()}`; };

/* ---------- dados ---------- */
const CAT_EXP = [['Água', '🚰'], ['Alimentação', '🍴'], ['Cartão de crédito', '💳'], ['Combustível', '⛽'], ['Consignado', '🏛️'], ['Empréstimo', '🏷️'], ['Energia elétrica', '💡'], ['Faxina', '🧹'], ['Financiamento', '🤝'], ['Internet', '📶'], ['Investimentos', '🏷️'], ['IPVA', '🚗'], ['Lazer', '🎟️'], ['Móveis e eletrônicos', '🗄️'], ['Moradia', '🏠'], ['Saúde', '🩺'], ['Transporte', '🚌'], ['Outros', '🏷️']];
const CAT_INC = [['13º salário', '🐷'], ['Abono', '🐷'], ['Adiantamento', '🐷'], ['Conta corrente', '🐷'], ['Conta poupança', '🏷️'], ['Férias', '🐷'], ['Gratificação', '🙂'], ['Outros', '🐷'], ['PLR', '🐷'], ['Salário', '🐷']];
const EMOJIS = ['🐷', '🏷️', '💡', '🚰', '🍴', '🛒', '🚗', '⛽', '🚌', '🏠', '💳', '🏛️', '📶', '📱', '🩺', '💊', '🎟️', '🎮', '👕', '🎁', '✈️', '🧹', '🤝', '🙂', '📚', '🐶', '🛠️', '💼'];
function defaults() {
  const acc = uid();
  return {
    v: 1, updatedAt: Date.now(),
    settings: { period: 'mensal', budget: false, carry: false, hideFuture: false, theme: 'auto', currency: 'R$', showNote: true, font: 'giz', iconStyle: 'preenchido', reminders: 'semanal', autoBackup: false, passHash: '', view: 'all', lastBackup: 0, look: 'lousa' },
    accounts: [{ id: acc, name: 'Principal' }],
    categories: [...CAT_EXP.map(([name, icon]) => ({ id: uid(), type: 'despesa', name, icon, budget: 0 })), ...CAT_INC.map(([name, icon]) => ({ id: uid(), type: 'receita', name, icon, budget: 0 }))],
    transactions: []
  };
}
let S = null;
let DEMO = false;
const V = { tab: 'gastos', stack: [], anchor: today(), sort: 'data-desc', edit: false, catType: 'despesa', catSort: 'az', gTab: 'categ', gKind: 'despesa', calDay: null, draft: null, sync: 'off', locked: false };

/* ---------- utilitários de dinheiro ---------- */
const money = n => { const v = r2(n); return `${S.settings.currency} ${Math.abs(v).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`; };
const parseMoney = s => { s = String(s || '').replace(/[^\d.,-]/g, ''); if (!s) return NaN; if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.'); return r2(parseFloat(s)); };
const cat = id => S.categories.find(c => c.id === id);
const acc = id => S.accounts.find(a => a.id === id);

/* ---------- recorrência ---------- */
function occurrences(t, from, to) {
  const out = [];
  if (!t.repeat) { if (t.date >= from && t.date <= to) out.push(t.date); return out; }
  const e = t.repeat.every, end = t.repeat.end || '9999-12-31';
  for (let k = 0; k < 4000; k++) {
    const d = e === 'dia' ? addDays(t.date, k) : e === 'semana' ? addDays(t.date, 7 * k) : e === 'ano' ? addMonths(t.date, 12 * k) : addMonths(t.date, k);
    if (d > to || d > end) break;
    if (d >= from) out.push(d);
  }
  return out;
}
function expand(from, to) {
  const out = [];
  const view = S.settings.view;
  for (const t of S.transactions) {
    if (view !== 'all' && t.accountId !== view) continue;
    for (const d of occurrences(t, from, to)) out.push({ t, date: d, amount: +t.amount, type: t.type, rep: !!t.repeat });
  }
  return out;
}
const sum = (L, ty) => r2(L.filter(x => x.type === ty).reduce((s, x) => s + x.amount, 0));

/* ---------- período ---------- */
function range() {
  const a = V.anchor, p = S.settings.period;
  if (p === 'semanal') { const s = addDays(a, -pd(a).getDay()); return [s, addDays(s, 6)]; }
  if (p === 'anual') return [`${a.slice(0, 4)}-01-01`, `${a.slice(0, 4)}-12-31`];
  const [y, m] = a.split('-').map(Number);
  return [`${y}-${pad(m)}-01`, `${y}-${pad(m)}-${pad(new Date(y, m, 0).getDate())}`];
}
function periodLabel() {
  const p = S.settings.period, [a, b] = range();
  if (p === 'semanal') { const x = pd(a), y = pd(b); return `${x.getDate()}–${y.getDate()} ${MESES[y.getMonth()].slice(0, 3)}`; }
  if (p === 'anual') return a.slice(0, 4);
  return cap(MESES[pd(a).getMonth()]);
}
function shift(n) {
  const p = S.settings.period;
  if (p === 'semanal') V.anchor = addDays(V.anchor, 7 * n);
  else if (p === 'anual') V.anchor = addMonths(V.anchor, 12 * n);
  else V.anchor = addMonths(V.anchor.slice(0, 8) + '01', n);
  render();
}
function periodData() {
  const [a, b] = range();
  let L = expand(a, b);
  const td = today();
  if (S.settings.hideFuture) L = L.filter(x => x.date <= td);
  let carry = null;
  if (S.settings.carry) {
    const prior = expand('0000-01-01', addDays(a, -1)).filter(x => !S.settings.hideFuture || x.date <= td);
    const v = r2(sum(prior, 'receita') - sum(prior, 'despesa'));
    carry = { carry: true, date: a, amount: Math.abs(v), type: v >= 0 ? 'receita' : 'despesa', raw: v };
  }
  const all = carry ? [...L, carry] : L;
  return { a, b, L, all, carry, inc: sum(all, 'receita'), exp: sum(all, 'despesa') };
}

/* ---------- Google Drive ---------- */
const FILE = 'Hankx-dados.json';
const SCOPE = 'https://www.googleapis.com/auth/drive.file openid email';
const GD = { token: '', exp: 0, email: localStorage.getItem('hankx.email') || '', fileId: '', mod: '', was: localStorage.getItem('hankx.gd') === '1' };
const redirectUri = () => location.origin + location.pathname.replace(/index\.html$/, '').replace(/([^/])$/, '$1/');
function authUrl(prompt) {
  const st = Math.random().toString(36).slice(2);
  sessionStorage.setItem('hankx.st', st);
  const p = new URLSearchParams({ client_id: CFG.googleClientId, redirect_uri: redirectUri(), response_type: 'token', scope: SCOPE, state: st, include_granted_scopes: 'true' });
  if (prompt) p.set('prompt', prompt);
  if (GD.email && prompt === 'none') p.set('login_hint', GD.email);
  return 'https://accounts.google.com/o/oauth2/v2/auth?' + p;
}
function readAuthReturn() {
  const h = location.hash;
  if (!h.includes('access_token') && !h.includes('error=')) return null;
  const p = new URLSearchParams(h.slice(1));
  history.replaceState(null, '', location.pathname + location.search);
  if (p.get('state') !== sessionStorage.getItem('hankx.st')) return null;
  if (p.get('access_token')) {
    GD.token = p.get('access_token'); GD.exp = Date.now() + (+p.get('expires_in') - 90) * 1000;
    sessionStorage.setItem('hankx.tok', JSON.stringify({ t: GD.token, e: GD.exp }));
    return 'ok';
  }
  return p.get('error') || 'erro';
}
function restoreToken() {
  try { const o = JSON.parse(sessionStorage.getItem('hankx.tok') || 'null'); if (o && o.e > Date.now()) { GD.token = o.t; GD.exp = o.e; return true; } } catch (e) { }
  return false;
}
async function gd(url, opt = {}) {
  if (!GD.token || Date.now() > GD.exp) throw new Error('expired');
  const r = await fetch(url, { ...opt, headers: { ...(opt.headers || {}), Authorization: 'Bearer ' + GD.token } });
  if (r.status === 401) { GD.exp = 0; throw new Error('expired'); }
  if (!r.ok) throw new Error('drive ' + r.status);
  return r;
}
async function gdFind(name) {
  const q = encodeURIComponent(`name='${name}' and trashed=false`);
  const r = await gd(`https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,modifiedTime)&orderBy=${encodeURIComponent('modifiedTime desc')}&pageSize=1`);
  return (await r.json()).files?.[0] || null;
}
async function gdEmail() {
  try { const r = await gd('https://www.googleapis.com/oauth2/v3/userinfo'); const j = await r.json(); if (j.email) { GD.email = j.email; localStorage.setItem('hankx.email', j.email); } } catch (e) { }
}
async function gdCreate(name, json) {
  const b = 'hx' + Date.now();
  const body = `--${b}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify({ name, mimeType: 'application/json' })}\r\n--${b}\r\nContent-Type: application/json\r\n\r\n${json}\r\n--${b}--`;
  const r = await gd('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,modifiedTime', { method: 'POST', headers: { 'Content-Type': 'multipart/related; boundary=' + b }, body });
  return r.json();
}
async function gdLoad() {
  const f = await gdFind(FILE);
  if (!f) return null;
  GD.fileId = f.id; GD.mod = f.modifiedTime;
  const r = await gd(`https://www.googleapis.com/drive/v3/files/${f.id}?alt=media`);
  return r.json();
}
async function gdSave() {
  const json = JSON.stringify(S);
  if (!GD.fileId) { const f = await gdCreate(FILE, json); GD.fileId = f.id; GD.mod = f.modifiedTime; return; }
  const r = await gd(`https://www.googleapis.com/upload/drive/v3/files/${GD.fileId}?uploadType=media&fields=id,modifiedTime`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: json });
  GD.mod = (await r.json()).modifiedTime;
}
async function gdBackupMaybe() {
  const w = 7 * 864e5;
  if (!S.settings.autoBackup || Date.now() - (S.settings.lastBackup || 0) < w) return;
  try { await gdCreate(`Hankx-backup-${today()}.json`, JSON.stringify(S)); S.settings.lastBackup = Date.now(); dirty = true; } catch (e) { }
}

/* ---------- salvar ---------- */
let dirty = false, saving = false, again = false, timer = 0;
function setSync(s) { V.sync = s; const b = $('#sbanner'); if (b) b.outerHTML = banner(); }
function save() {
  S.updatedAt = Date.now(); dirty = true;
  if (DEMO) return;
  setSync('pending'); clearTimeout(timer); timer = setTimeout(flush, 700);
}
async function flush() {
  if (DEMO || !dirty) return;
  if (saving) { again = true; return; }
  saving = true;
  try { await gdBackupMaybe(); await gdSave(); dirty = false; setSync('ok'); }
  catch (e) { setSync(e.message === 'expired' ? 'expired' : 'error'); if (e.message !== 'expired') { clearTimeout(timer); timer = setTimeout(flush, 15000); } }
  finally { saving = false; if (again) { again = false; if (dirty) flush(); } }
}
function banner() {
  const s = V.sync;
  if (s === 'expired') return `<div id="sbanner" class="banner err"><span>Conexão com o Google expirou. Suas alterações estão guardadas.</span><button data-act="reconnect">Reconectar</button></div>`;
  if (s === 'error') return `<div id="sbanner" class="banner err"><span>Sem conexão com o Drive. Tentando de novo…</span><button data-act="retry">Tentar</button></div>`;
  if (DEMO) return `<div id="sbanner" class="banner"><span>Modo demonstração: nada é salvo.</span></div>`;
  return `<div id="sbanner"></div>`;
}
function reconnect() {
  if (dirty) sessionStorage.setItem('hankx.pending', JSON.stringify(S));
  sessionStorage.removeItem('hankx.tok');
  location.href = authUrl('none');
}
window.addEventListener('beforeunload', e => { if (dirty && !DEMO) { e.preventDefault(); e.returnValue = ''; } });
document.addEventListener('visibilitychange', async () => {
  if (document.visibilityState !== 'visible' || DEMO || !S) return;
  if (GD.exp && Date.now() > GD.exp - 120000 && !dirty) { V.sync = 'expired'; render(); return; }
  if (dirty || !GD.fileId) return;
  try {
    const r = await gd(`https://www.googleapis.com/drive/v3/files/${GD.fileId}?fields=modifiedTime`);
    const m = (await r.json()).modifiedTime;
    if (m && m !== GD.mod) { const d = await gdLoad(); if (d) { S = normalize(d); render(); } }
  } catch (e) { }
});
function normalize(d) {
  const b = defaults();
  d.settings = { ...b.settings, ...(d.settings || {}) };
  d.accounts = d.accounts?.length ? d.accounts : b.accounts;
  d.categories = d.categories?.length ? d.categories : b.categories;
  d.transactions = d.transactions || [];
  return d;
}

/* ---------- ícones ---------- */
const IC = {
  left: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M15 4 7 12l8 8"/></svg>',
  right: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="m9 4 8 8-8 8"/></svg>',
  chev: '<svg class="chev" viewBox="0 0 14 22" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="m3 3 8 8-8 8"/></svg>',
  rep: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12a8 8 0 0 0-14-5.3L4 9"/><path d="M4 4v5h5"/><path d="M4 12a8 8 0 0 0 14 5.3L20 15"/><path d="M20 20v-5h-5"/></svg>',
  tabs: {
    calendario: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="6" width="24" height="22" rx="4"/><path d="M10 3v6M22 3v6M4 13h24"/></svg>',
    graficos: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 4a12 12 0 1 0 12 12H16z"/><path d="M20 3.5A12 12 0 0 1 28.5 12H20z"/></svg>',
    gastos: '<svg viewBox="0 0 32 32" fill="currentColor"><path d="M3 15.5 15 3h12v12L15 27.5Zm19-8.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5Z" opacity=".95"/><text x="13" y="20" font-size="11" font-weight="700" fill="#fff" transform="rotate(-45 13 17)">$</text></svg>',
    transacoes: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><rect x="6" y="6" width="20" height="22" rx="3"/><path d="M10 3v5M14 3v5M18 3v5M22 3v5M10 14h12M10 19h12M10 24h8"/></svg>',
    categorias: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="4" width="22" height="24" rx="2"/><path d="M5 16h22M13 10h6M13 22h6"/></svg>',
    ajustes: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="16" cy="16" r="4.5"/><path d="M16 3v4M16 25v4M3 16h4M25 16h4M6.8 6.8l2.8 2.8M22.4 22.4l2.8 2.8M25.2 6.8l-2.8 2.8M9.6 22.4l-2.8 2.8"/></svg>'
  }
};

/* ---------- opções de ajustes ---------- */
const BOOL = [[false, 'Desligado'], [true, 'Ligado']];
const OPTS = {
  period: { t: 'Período', v: [['mensal', 'Mensal'], ['semanal', 'Semanal'], ['anual', 'Anual']] },
  budget: { t: 'Modo orçamento', v: BOOL, h: 'Define um limite mensal por categoria (em Categorias, toque numa categoria). O resumo mostra gasto / limite.' },
  carry: { t: 'Saldo anterior', v: BOOL, h: 'Soma ao período o saldo que sobrou (ou faltou) dos períodos anteriores, em uma linha amarela no dia 1.' },
  hideFuture: { t: 'Ocultar lançamentos futuros', v: BOOL },
  theme: { t: 'Modo escuro', v: [['off', 'Desligado'], ['on', 'Ligado'], ['auto', 'Automático']] },
  currency: { t: 'Símbolo da moeda', v: [['R$', 'R$'], ['$', '$'], ['€', '€'], ['£', '£']] },
  showNote: { t: 'Mostrar nota da transação', v: BOOL },
  look: { t: 'Visual do app', v: [['lousa', 'Lousa'], ['classico', 'Clássico']], h: 'Lousa: fundo escuro de giz, fonte menor e ícones coloridos.' },
  font: { t: 'Fonte do resumo', v: [['giz', 'Giz'], ['padrao', 'Padrão']] },
  iconStyle: { t: 'Estilo do ícone da categoria', v: [['preenchido', 'Preenchido'], ['contorno', 'Contorno']] },
  reminders: { t: 'Lembretes', v: [['off', 'Desligado'], ['diario', 'Todo dia'], ['semanal', 'Toda semana']], h: 'Ao abrir o app, mostra um aviso se você ficou esse tempo sem registrar nada.' },
  autoBackup: { t: 'Backup automático', v: BOOL, h: 'Uma vez por semana salva uma cópia datada (Hankx-backup-…) no seu Google Drive.' }
};
const optLabel = k => { const o = OPTS[k]; const cur = S.settings[k]; return (o.v.find(([v]) => String(v) === String(cur)) || [0, ''])[1]; };

/* ---------- telas ---------- */
function navbar(l, t, r) { return `<div class="nb"><span class="l">${l}</span><b>${t}</b><span class="r">${r}</span></div>`; }
function tabbar() {
  const T = [['gastos', 'Gastos', 'sky'], ['calendario', 'Calendário', 'yellow'], ['transacoes', 'Transações', 'mint'], ['graficos', 'Gráficos', 'pink'], ['categorias', 'Categorias', 'orange'], ['ajustes', 'Ajustes', 'lilac']];
  return `<nav class="tabbar">${T.map(([k, n, g]) => `<button class="${V.tab === k ? 'on' : ''}" data-act="tab" data-v="${k}" style="--g1:${GR[g][0]};--g2:${GR[g][1]}">${IC.tabs[k]}<span>${n}</span></button>`).join('')}</nav>`;
}
const monthPill = () => `<button class="pill" data-act="monthpick">${esc(periodLabel())}</button>`;

function scrGastos() {
  const P = periodData();
  const tot = P.inc + P.exp, gp = tot ? (P.inc / tot) * 100 : 50;
  const by = {};
  for (const x of P.all.filter(x => x.type === 'despesa')) { const k = x.carry ? '__carry' : x.t.categoryId; by[k] = (by[k] || 0) + x.amount; }
  const rows = Object.entries(by).sort((a, b) => b[1] - a[1]).map(([id, v]) => {
    const c = id === '__carry' ? { name: 'Saldo anterior' } : cat(id) || { name: '—' };
    const bud = S.settings.budget && c.budget > 0 ? c.budget : 0;
    return `<div class="bl cat ${bud && v > bud ? 'over' : ''}"><span>${esc(c.name)}${bud ? `<small>limite ${money(bud)}</small>` : ''}</span><b style="font-weight:400">${money(v)}</b></div>`;
  }).join('');
  const bal = r2(P.inc - P.exp);
  return `<div class="screen">
    <div class="nb"><button class="q" data-act="help">?</button>${monthPill()}<span style="width:40px"></span></div>
    ${banner()}
    <div class="board">
      <div class="pn"><button data-act="prev" aria-label="Anterior">${IC.left}</button><button data-act="next" aria-label="Próximo">${IC.right}</button></div>
      <div class="pbar">${tot ? `<i class="g" style="width:${gp}%"></i><i class="r" style="width:${100 - gp}%"></i>` : ''}</div>
      <div class="bl inc"><span>Receitas</span><b>${money(P.inc)}</b></div>
      <div class="bl exp"><span>Despesas</span><b>${money(P.exp)}</b></div>
      ${rows}
      <div class="dash"></div>
      <div class="bl bal"><span>Saldo</span><b class="${bal >= 0 ? 'p' : 'n'}">${bal >= 0 ? '+' : '−'}${money(bal)}</b></div>
      <div class="btns"><button data-act="new" data-t="despesa">+ Despesa</button><button data-act="new" data-t="receita">+ Receita</button></div>
      <div class="rot">** Gire o aparelho para ver os relatórios **</div>
    </div></div>`;
}

function sortItems(L) {
  const s = V.sort;
  const c = (a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0);
  const out = L.slice();
  if (s === 'data-asc') out.sort(c);
  else if (s === 'valor') out.sort((a, b) => b.amount - a.amount);
  else if (s === 'cat') out.sort((a, b) => (cat(a.t?.categoryId)?.name || '').localeCompare(cat(b.t?.categoryId)?.name || '', 'pt'));
  else out.sort((a, b) => c(b, a));
  return out;
}
function scrTransacoes() {
  const P = periodData();
  const tot = P.inc + P.exp, gp = tot ? Math.min(75, Math.max(25, (P.inc / tot) * 100)) : 50;
  const items = sortItems(P.all);
  const rows = items.map(x => {
    if (x.carry) return `<div class="li carry"><span class="ci">🐷</span><div class="m"><div class="n">Saldo anterior</div><div class="d">${fmtLong(x.date)}</div></div><span class="v car">${money(x.raw)}</span></div>`;
    const c = cat(x.t.categoryId), nm = c?.name || '—';
    return `<div class="li" data-act="open" data-id="${x.t.id}">${V.edit ? `<button class="del" data-act="deltx" data-id="${x.t.id}">−</button>` : ''}${ci(c)}
      <div class="m"><div class="n">${esc(nm)}</div><div class="d">${fmtLong(x.date)}${x.rep ? ' ' + IC.rep : ''}</div>${S.settings.showNote && x.t.note ? `<div class="nt">${esc(x.t.note)}</div>` : ''}</div>
      <span class="v ${x.type === 'receita' ? 'inc' : 'exp'}">${money(x.amount)}</span>${V.edit ? '' : IC.chev}</div>`;
  }).join('');
  return `<div class="screen">
    <div class="nb"><button class="l" data-act="edit">${V.edit ? 'Ok' : 'Editar'}</button>${monthPill()}<button class="r" data-act="new" data-t="despesa" style="font-size:34px;line-height:1">+</button></div>
    <div class="nb2"><button data-act="sort">Ordenar</button><div class="arrows"><button class="arrow" data-act="prev">${IC.left}</button><button class="arrow" data-act="next">${IC.right}</button></div><button data-act="export">Exportar</button></div>
    ${banner()}
    <div class="scroll"><div class="tbar"><div class="g" style="flex:${gp}">${money(P.inc)}</div><div class="rd" style="flex:${100 - gp}">${money(P.exp)}</div></div>
    ${rows ? `<div class="list">${rows}</div>` : '<div class="empty">Nenhuma transação neste período.<br>Toque em + para adicionar.</div>'}</div></div>`;
}

function scrCategorias() {
  let L = S.categories.filter(c => c.type === V.catType);
  if (V.catSort === 'az') L = L.slice().sort((a, b) => a.name.localeCompare(b.name, 'pt'));
  else { const n = {}; S.transactions.forEach(t => n[t.categoryId] = (n[t.categoryId] || 0) + 1); L = L.slice().sort((a, b) => (n[b.id] || 0) - (n[a.id] || 0)); }
  return `<div class="screen">
    <div class="nb"><button class="l" data-act="edit">${V.edit ? 'Ok' : 'Editar'}</button><b>Categorias</b><span class="r"><button data-act="catsort">Ordenar</button><button data-act="newcat" style="font-size:34px;line-height:1">+</button></span></div>
    ${banner()}
    <div class="scroll"><div class="seg"><button class="${V.catType === 'despesa' ? 'on' : ''}" data-act="cattype" data-v="despesa">Despesa</button><button class="${V.catType === 'receita' ? 'on' : ''}" data-act="cattype" data-v="receita">Receita</button></div>
    <div class="list">${L.map(c => `<div class="li" data-act="editcat" data-id="${c.id}">${V.edit ? `<button class="del" data-act="delcat" data-id="${c.id}">−</button>` : ''}${ci(c)}<div class="m"><div class="n">${esc(c.name)}</div>${S.settings.budget && c.type === 'despesa' && c.budget ? `<div class="d">limite ${money(c.budget)}</div>` : ''}</div>${V.edit ? '' : IC.chev}</div>`).join('')}</div></div></div>`;
}

/* ---------- visual lousa: ícones coloridos ---------- */
const GR = { coral: ['#ff9a8b', '#ff5d73'], orange: ['#ffc07a', '#ff8a3d'], yellow: ['#ffe58a', '#ffc83d'], mint: ['#8bf0c0', '#3fd08f'], sky: ['#8ad8ff', '#4aa8ff'], lilac: ['#cdbcff', '#9a82ff'], pink: ['#ffa6d3', '#ff6fb1'] };
const IP = {
  drop: '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>',
  food: '<path d="M7 3v8M4 3v5a3 3 0 0 0 6 0V3M7 11v10M17 3c-2 2-3 5-3 8h3v10"/>',
  card: '<rect x="2.5" y="5" width="19" height="14" rx="3"/><path d="M2.5 10h19M6 15h4"/>',
  fuel: '<path d="M5 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16M3 21h14M7 8h6M15 9h2a2 2 0 0 1 2 2v5a1.5 1.5 0 0 0 3 0V8l-3-3"/>',
  bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
  car: '<path d="m5 16 1.5-5.5A2 2 0 0 1 8.4 9h7.2a2 2 0 0 1 1.9 1.5L19 16"/><rect x="3" y="16" width="18" height="4" rx="1.5"/>',
  home: '<path d="m3 11 9-8 9 8"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
  heart: '<path d="M12 20s-8-5-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 9c0 6-8 11-8 11z"/>',
  ticket: '<path d="M3 7h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4z"/><path d="M13 7v10"/>',
  wifi: '<path d="M2 9a15 15 0 0 1 20 0M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0"/><circle cx="12" cy="19" r=".8"/>',
  coins: '<circle cx="12" cy="12" r="9"/><path d="M14.5 9.2c-.5-1-1.5-1.5-2.7-1.5-1.5 0-2.5.8-2.5 1.9 0 2.7 5.4 1.2 5.4 4 0 1.1-1.1 1.9-2.7 1.9-1.3 0-2.4-.6-2.9-1.7M12 6v1.5M12 16.5V18"/>',
  chart: '<path d="M5 20V10M12 20V4M19 20v-7"/>',
  broom: '<path d="m14 3-4 8M6 11h8l3 10H3z"/>',
  tag: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.3"/>'
};
const svgI = k => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${IP[k]}</svg>`;
const CV = [[/[áa]gua/, 'drop', 'sky'], [/aliment|mercado/, 'food', 'orange'], [/cart[ãa]o/, 'card', 'yellow'], [/combust|gasol/, 'fuel', 'orange'], [/energia|luz/, 'bolt', 'sky'], [/transp|ipva|carro|seguro|[ôo]nix/, 'car', 'lilac'], [/moradia|casa|alug/, 'home', 'mint'], [/sa[úu]de/, 'heart', 'pink'], [/lazer/, 'ticket', 'pink'], [/internet/, 'wifi', 'sky'], [/sal[áa]rio|adiant|13|f[ée]rias|plr|abono|gratif|conta|poupan/, 'coins', 'mint'], [/invest|empr[ée]st|consign|financ/, 'chart', 'lilac'], [/faxina/, 'broom', 'mint']];
function catVis(c) {
  const n = (c?.name || '').toLowerCase();
  const m = CV.find(([re]) => re.test(n));
  if (m) return { k: m[1], g: GR[m[2]] };
  return c?.type === 'receita' ? { k: 'coins', g: GR.mint } : { k: 'tag', g: GR.coral };
}
const ci = c => {
  if (S.settings.look !== 'lousa') return `<span class="ci">${esc(c?.icon || '🏷️')}</span>`;
  const v = catVis(c);
  return `<span class="ci tl" style="--g1:${v.g[0]};--g2:${v.g[1]}">${svgI(v.k)}</span>`;
};

/* ---------- calendário e gráficos ---------- */
const kfmt = v => { const a = Math.abs(v); return (v < 0 ? '−' : '') + (a >= 1000 ? (a / 1000).toFixed(1).replace('.', ',') + 'k' : String(Math.round(a))); };
const sgn = v => (v < 0 ? '−' : '') + money(v);
function monthData() {
  const y = +V.anchor.slice(0, 4), m = +V.anchor.slice(5, 7), dim = new Date(y, m, 0).getDate();
  const a = `${y}-${pad(m)}-01`, b = `${y}-${pad(m)}-${pad(dim)}`;
  const prior = expand('0000-01-01', addDays(a, -1));
  const open = r2(sum(prior, 'receita') - sum(prior, 'despesa'));
  const L = expand(a, b), by = {};
  L.forEach(x => { (by[x.date] = by[x.date] || []).push(x); });
  let run = open; const days = [];
  for (let d = 1; d <= dim; d++) { const k = `${y}-${pad(m)}-${pad(d)}`, it = by[k] || [], inc = sum(it, 'receita'), exp = sum(it, 'despesa'); run = r2(run + inc - exp); days.push({ k, d, it, inc, exp, run }); }
  const inc = sum(L, 'receita'), exp = sum(L, 'despesa');
  return { y, m, dim, a, b, L, open, days, inc, exp, end: r2(open + inc - exp), first: new Date(y, m - 1, 1).getDay() };
}
const monthNav = M => `<div class="nb"><button class="arrow" data-act="cmprev" aria-label="Mês anterior">${IC.left}</button><button class="pill" data-act="monthpick">${cap(MESES[M.m - 1])} ${M.y}</button><button class="arrow" data-act="cmnext" aria-label="Próximo mês">${IC.right}</button></div>`;
const txRow = x => { const c = cat(x.t.categoryId); return `<div class="li" data-act="open" data-id="${x.t.id}">${ci(c)}<div class="m"><div class="n">${esc(c?.name || '—')}</div><div class="d">${fmtLong(x.date)}${x.rep ? ' ' + IC.rep : ''}</div></div><span class="v ${x.type === 'receita' ? 'inc' : 'exp'}">${money(x.amount)}</span>${IC.chev}</div>`; };
function scrCalendario() {
  const M = monthData(), td = today(), sameM = d => d && d.slice(0, 7) === M.a.slice(0, 7);
  const sel = sameM(V.calDay) ? V.calDay : sameM(td) ? td : (M.days.find(x => x.it.length) || M.days[0]).k;
  const wk = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map(w => `<div class="cwk">${w}</div>`).join('');
  const cells = Array(M.first).fill('<i class="cd e"></i>').concat(M.days.map(x => `<button class="cd${x.k === sel ? ' sel' : ''}${x.k === td ? ' today' : ''}" data-act="calday" data-d="${x.k}"><b>${x.d}</b><em class="${x.run < 0 ? 'n' : ''}">${x.it.length || x.k >= td ? kfmt(x.run) : ''}</em><u>${x.inc ? '<s class="g"></s>' : ''}${x.exp ? '<s class="o"></s>' : ''}</u></button>`)).join('');
  const D = M.days.find(x => x.k === sel);
  return `<div class="screen">${monthNav(M)}${banner()}
    <div class="scroll"><div class="gcard cal"><div class="cgrid">${wk}${cells}</div></div>
    <div class="hd">Composição do saldo</div>
    <div class="gcard eq"><div>Saldo inicial<b>${sgn(M.open)}</b></div><i>+</i><div>Receitas<b class="gr1">${money(M.inc)}</b></div><i>−</i><div>Despesas<b class="rd1">${money(M.exp)}</b></div><i>=</i><div>Saldo final<b class="${M.end < 0 ? 'rd1' : 'gr1'}">${sgn(M.end)}</b></div></div>
    <div class="hd">${fmtLong(sel)} · saldo do dia ${sgn(D.run)}</div>
    ${D.it.length ? `<div class="list">${D.it.map(txRow).join('')}</div>` : '<div class="empty" style="padding:26px">Nada lançado neste dia.</div>'}
    <div style="padding:14px"><button class="big" data-act="new" data-t="despesa">+ Nova transação</button></div></div></div>`;
}
function byCat(L, ty) {
  const by = {}; L.filter(x => x.type === ty).forEach(x => { const k = x.t.categoryId; by[k] = (by[k] || 0) + x.amount; });
  const tot = r2(Object.values(by).reduce((s, v) => s + v, 0));
  return { tot, rows: Object.entries(by).sort((a, b) => b[1] - a[1]).map(([id, v]) => ({ c: cat(id), v: r2(v), p: tot ? v / tot : 0 })) };
}
const catRow = (r, pos) => { const v = catVis(r.c), col = v.g[1]; return `<div class="gr">${pos ? `<span class="pos${pos === 1 ? ' p1' : ''}">${pos}º</span>` : ''}${ci(r.c)}<div class="m"><div class="t"><span>${esc(r.c?.name || '—')}</span><span>${money(r.v)}</span></div><div class="bar"><i><b style="width:${Math.max(2, r.p * 100)}%;background:${col}"></b></i><span>${Math.round(r.p * 100)}%</span></div></div></div>`; };
function donutSvg(B, ty) {
  const R = 56, C = 2 * Math.PI * R; let cum = 0;
  const arcs = B.rows.map(r => { const ln = r.p * C, o = `<circle cx="85" cy="85" r="${R}" fill="none" stroke="${catVis(r.c).g[1]}" stroke-width="22" stroke-dasharray="${Math.max(0, ln - 3).toFixed(1)} ${(C - ln + 3).toFixed(1)}" stroke-dashoffset="${(-cum).toFixed(1)}" transform="rotate(-90 85 85)"/>`; cum += ln; return o; }).join('');
  return `<svg viewBox="0 0 170 170" style="width:170px;height:170px;display:block;margin:0 auto" role="img" aria-label="Gráfico por categoria">${arcs || `<circle cx="85" cy="85" r="${R}" fill="none" stroke="rgba(127,127,127,.25)" stroke-width="22"/>`}<text x="85" y="78" text-anchor="middle" font-size="11" fill="currentColor" opacity=".65">Total de ${ty === 'despesa' ? 'despesas' : 'receitas'}</text><text x="85" y="99" text-anchor="middle" font-size="20" fill="${ty === 'despesa' ? '#ff8a80' : '#7ee8b4'}">${S.settings.currency} ${Math.round(B.tot).toLocaleString('pt-BR')}</text><text x="85" y="115" text-anchor="middle" font-size="11" fill="currentColor" opacity=".65">${B.rows.length} categorias</text></svg>`;
}
function projData(M) {
  let run = M.open; const out = [];
  for (let k = 0; k < 12; k++) {
    const s = addMonths(M.a, k), e = `${s.slice(0, 8)}${pad(new Date(+s.slice(0, 4), +s.slice(5, 7), 0).getDate())}`, L = expand(s, e);
    const inc = sum(L, 'receita'), exp = sum(L, 'despesa'); run = r2(run + inc - exp);
    out.push({ s, inc, exp, run });
  }
  return out;
}
function scrGraficos() {
  const M = monthData(), tab = V.gTab, ty = V.gKind;
  const seg = (a, items, cur) => `<div class="seg">${items.map(([v, n]) => `<button class="${cur === v ? 'on' : ''}" data-act="${a}" data-v="${v}">${n}</button>`).join('')}</div>`;
  let body = '';
  if (tab === 'categ') {
    const B = byCat(M.L, ty);
    body = seg('gkind', [['despesa', 'Despesas'], ['receita', 'Receitas']], ty) + `<div class="gcard">${donutSvg(B, ty)}${B.rows.length ? B.rows.map(r => catRow(r, 0)).join('') : '<div class="empty" style="padding:20px">Sem lançamentos neste mês.</div>'}</div>`;
  } else if (tab === 'rank') {
    const E = byCat(M.L, 'despesa'), I = byCat(M.L, 'receita');
    body = `<div class="gcard"><h4>Onde você mais gastou · <span class="rd1">${money(E.tot)}</span></h4>${E.rows.map((r, i) => catRow(r, i + 1)).join('') || '<div class="empty" style="padding:16px">Sem despesas.</div>'}</div>
    <div class="gcard"><h4>De onde veio o dinheiro · <span class="gr1">${money(I.tot)}</span></h4>${I.rows.map((r, i) => catRow(r, i + 1)).join('') || '<div class="empty" style="padding:16px">Sem receitas.</div>'}</div>`;
  } else {
    const P = projData(M), W = 330, H = 110, vals = P.map(x => x.run), lo = Math.min(0, ...vals), hi = Math.max(1, ...vals);
    const pts = P.map((x, i) => [10 + i * ((W - 20) / 11), 8 + H - ((x.run - lo) / (hi - lo || 1)) * H]);
    const line = pts.map(p => p.map(n => n.toFixed(1)).join(',')).join(' ');
    const labs = pts.map((p, i) => (i % 2 === 0 || i === 11) ? `<text x="${Math.min(Math.max(p[0], 16), W - 16).toFixed(1)}" y="${(p[1] - 8).toFixed(1)}" text-anchor="middle" font-size="10.5" fill="#ffe58a">${kfmt(P[i].run)}</text>` : '').join('');
    const mon = pts.map((p, i) => (i % 2 === 0 || i === 11) ? `<text x="${p[0].toFixed(1)}" y="${H + 28}" text-anchor="middle" font-size="10" fill="currentColor" opacity=".65">${cap(MESES[+P[i].s.slice(5, 7) - 1].slice(0, 3))}</text>` : '').join('');
    const mx = Math.max(1, ...P.flatMap(x => [x.inc, x.exp]));
    const tI = r2(P.reduce((s, x) => s + x.inc, 0)), tE = r2(P.reduce((s, x) => s + x.exp, 0));
    body = `<div class="eq"><div>Receitas<b class="gr1">${money(tI)}</b></div><div>Despesas<b class="rd1">${money(tE)}</b></div><div>Saldo em ${cap(MESES[+P[11].s.slice(5, 7) - 1].slice(0, 3))}<b>${sgn(P[11].run)}</b></div></div>
    <div class="gcard"><h4>Evolução do saldo</h4><svg viewBox="0 0 ${W} ${H + 36}" style="width:100%;display:block" role="img" aria-label="Evolução do saldo nos próximos 12 meses"><polyline points="${line}" fill="none" stroke="#5ab8ff" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>${pts.map(p => `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="3.4" fill="#22282a" stroke="#f2eee3" stroke-width="1.8"/>`).join('')}${labs}${mon}</svg></div>
    <div class="gcard"><h4>Receitas × despesas por mês</h4>${P.map(x => `<div class="mr"><div class="t"><span>${cap(MESES[+x.s.slice(5, 7) - 1])} ${x.s.slice(0, 4)}</span><span class="${x.inc - x.exp < 0 ? 'rd1' : 'gr1'}">${x.inc - x.exp < 0 ? 'Falta' : 'Sobra'} ${money(x.inc - x.exp)}</span></div><div class="bar"><small>Receitas</small><i><b style="width:${x.inc / mx * 100}%;background:#3fd08f"></b></i><span>${money(x.inc)}</span></div><div class="bar"><small>Despesas</small><i><b style="width:${x.exp / mx * 100}%;background:#ff6f7d"></b></i><span>${money(x.exp)}</span></div></div>`).join('')}</div>`;
  }
  return `<div class="screen">${monthNav(M)}${banner()}
    <div class="scroll">${seg('gtab', [['categ', 'Categ.'], ['proj', 'Projeção'], ['rank', 'Ranking']], tab)}${body}</div></div>`;
}

const row = (k, v, act, extra = '') => `<button class="row" data-act="${act}" ${extra}><span class="k">${k}</span><span class="vv">${v}</span>${IC.chev}</button>`;
function scrAjustes() {
  const v = S.settings.view, an = v === 'all' ? 'Todas as contas' : acc(v)?.name || 'Todas as contas';
  const gdv = DEMO ? 'Demonstração' : V.sync === 'ok' || V.sync === 'off' ? 'Ligado' : V.sync === 'pending' ? 'Salvando…' : 'Erro';
  return `<div class="screen">
    <div class="nb"><button class="l" data-act="feedback">Feedback</button><b>Ajustes</b><button class="r" data-act="go" data-p="backups">Backups</button></div>
    ${banner()}
    <div class="scroll">
    <div class="sect">Gastos (${esc(an)})</div><div class="grp">
      ${row('Período', optLabel('period'), 'opt', 'data-k="period"')}${row('Modo orçamento', optLabel('budget'), 'opt', 'data-k="budget"')}
      ${row('Saldo anterior', optLabel('carry'), 'opt', 'data-k="carry"')}${row('Ocultar lançamentos futuros', optLabel('hideFuture'), 'opt', 'data-k="hideFuture"')}</div>
    <div class="sect">Gerenciar contas</div><div class="grp">${row('Contas', '', 'go', 'data-p="accounts"')}</div>
    <div class="sect">Sincronização automática</div><div class="grp">${row('Google Drive', gdv, 'go', 'data-p="drive"')}</div>
    <div class="sect">Interface</div><div class="grp">
      ${row('Visual do app', optLabel('look'), 'opt', 'data-k="look"')}${row('Modo escuro', optLabel('theme'), 'opt', 'data-k="theme"')}${row('Símbolo da moeda', optLabel('currency'), 'opt', 'data-k="currency"')}
      ${row('Mostrar nota da transação', optLabel('showNote'), 'opt', 'data-k="showNote"')}${row('Fonte do resumo', optLabel('font'), 'opt', 'data-k="font"')}
      ${row('Estilo do ícone da categoria', optLabel('iconStyle'), 'opt', 'data-k="iconStyle"')}</div>
    <div class="sect">Geral</div><div class="grp">
      ${row('Lembretes', optLabel('reminders'), 'opt', 'data-k="reminders"')}${row('Backup automático', optLabel('autoBackup'), 'opt', 'data-k="autoBackup"')}
      <button class="row" data-act="passtoggle"><span class="k">Senha</span><span class="sw ${S.settings.passHash ? 'on' : ''}"></span></button></div>
    <div class="sect">Sobre</div><div class="grp">${row('Dados e privacidade', '', 'go', 'data-p="privacy"')}</div>
    <div style="height:22px"></div><div class="grp"><button class="row red" data-act="reset"><span class="k">Apagar todos os dados</span>${IC.chev}</button></div>
    </div></div>`;
}

/* ---------- páginas empilhadas ---------- */
function pgOpt(k) {
  const o = OPTS[k];
  return `<div class="screen"><div class="nb"><button class="l" data-act="back">‹ Ajustes</button><b>${esc(o.t)}</b><span class="r"></span></div>
    <div class="scroll"><div class="grp" style="margin-top:34px">${o.v.map(([v, l]) => `<button class="row chk" data-act="setopt" data-k="${k}" data-v="${esc(String(v))}"><span class="k" style="color:var(--text)">${esc(l)}</span>${String(S.settings[k]) === String(v) ? '<span class="ok">✓</span>' : ''}</button>`).join('')}</div>${o.h ? `<div class="hint">${esc(o.h)}</div>` : ''}</div></div>`;
}
function pgTx() {
  const d = V.draft, isNew = !d.id, c = cat(d.categoryId);
  return `<div class="screen"><div class="nb"><button class="l" data-act="back">Cancelar</button><b>Transação</b><button class="r strong" data-act="txsave">Concluir</button></div>
  <div class="scroll"><div class="seg"><button class="${d.type === 'despesa' ? 'on' : ''}" data-act="txtype" data-v="despesa">Despesa</button><button class="${d.type === 'receita' ? 'on' : ''}" data-act="txtype" data-v="receita">Receita</button></div>
  <div class="sect" style="padding-top:8px">Detalhes da transação</div>
  <div class="grp">
   <label class="fld"><span class="k">Data</span><span class="c"><input type="date" data-f="date" value="${d.date}"></span></label>
   <label class="fld"><span class="k">Valor</span><span class="c"><input data-f="amount" inputmode="decimal" placeholder="0,00" value="${esc(d.amount)}"></span></label>
   <button class="fld" data-act="pickcat" style="width:100%;text-align:left"><span class="k">Categoria</span><span class="c">${esc(c?.name || 'Escolher')}</span><span class="go">${IC.chev}</span></button>
   ${S.accounts.length > 1 ? `<label class="fld"><span class="k">Conta</span><span class="c"><select data-f="accountId">${S.accounts.map(a => `<option value="${a.id}" ${a.id === d.accountId ? 'selected' : ''}>${esc(a.name)}</option>`).join('')}</select></span></label>` : ''}
  </div>
  <div class="sect">Repetição</div>
  <div class="grp">
   <button class="fld" data-act="reptoggle" style="width:100%"><span class="k">Repetir</span><span class="c" style="justify-content:flex-start"><span class="sw ${d.repeat ? 'on' : ''}"></span></span></button>
   ${d.repeat ? `<label class="fld"><span class="k">A cada</span><span class="c"><select data-f="every">${[['dia', 'Dia'], ['semana', 'Semana'], ['mes', 'Mês'], ['ano', 'Ano']].map(([v, l]) => `<option value="${v}" ${d.repeat.every === v ? 'selected' : ''}>${l}</option>`).join('')}</select></span></label>
   <label class="fld"><span class="k">Data final</span><span class="c"><input type="date" data-f="end" value="${d.repeat.end || ''}">${d.repeat.end ? '<button class="xs" data-act="clearend">×</button>' : ''}</span></label>` : ''}
  </div>
  <div class="grp" style="margin-top:22px"><label class="fld"><span class="k">Nota</span><span class="c"><input data-f="note" value="${esc(d.note)}" placeholder="Opcional"></span></label></div>
  ${isNew ? '' : '<button class="dbtn" data-act="txdel">Excluir</button>'}</div></div>`;
}
function pgPickCat() {
  const L = S.categories.filter(c => c.type === V.draft.type).sort((a, b) => a.name.localeCompare(b.name, 'pt'));
  return `<div class="screen"><div class="nb"><button class="l" data-act="back">‹ Voltar</button><b>Categoria</b><span class="r"></span></div>
  <div class="scroll"><div class="list" style="margin-top:20px">${L.map(c => `<button class="li" style="width:100%;text-align:left" data-act="setcat" data-id="${c.id}">${ci(c)}<div class="m"><div class="n">${esc(c.name)}</div></div>${V.draft.categoryId === c.id ? '<span class="ok" style="color:var(--acc);font-size:24px">✓</span>' : ''}</button>`).join('')}</div></div></div>`;
}
function pgCat() {
  const d = V.cdraft;
  return `<div class="screen"><div class="nb"><button class="l" data-act="back">Cancelar</button><b>${d.id ? 'Categoria' : 'Nova categoria'}</b><button class="r strong" data-act="catsave">Concluir</button></div>
  <div class="scroll"><div class="grp" style="margin-top:26px"><label class="fld"><span class="k">Nome</span><span class="c"><input data-cf="name" value="${esc(d.name)}"></span></label>
  ${d.type === 'despesa' ? `<label class="fld"><span class="k">Limite</span><span class="c"><input data-cf="budget" inputmode="decimal" placeholder="0,00" value="${d.budget ? String(d.budget).replace('.', ',') : ''}"></span></label>` : ''}</div>
  <div class="sect">Ícone</div><div class="emo">${EMOJIS.map(e => `<button class="${d.icon === e ? 'on' : ''}" data-act="seticon" data-v="${e}">${e}</button>`).join('')}</div></div></div>`;
}
function pgAccounts() {
  return `<div class="screen"><div class="nb"><button class="l" data-act="back">‹ Ajustes</button><b>Contas</b><span class="r"><button data-act="edit">${V.edit ? 'Ok' : 'Editar'}</button><button data-act="newacc" style="font-size:34px;line-height:1">+</button></span></div>
  <div class="scroll"><div class="grp" style="margin-top:34px">
  <button class="row chk" data-act="viewacc" data-id="all"><span class="k" style="color:var(--text)">Todas as contas</span>${S.settings.view === 'all' ? '<span class="ok">✓</span>' : ''}</button>
  ${S.accounts.map(a => `<div class="row chk">${V.edit ? `<button class="del" data-act="delacc" data-id="${a.id}">−</button>` : ''}<button style="flex:1;text-align:left" class="k" data-act="${V.edit ? 'renacc' : 'viewacc'}" data-id="${a.id}"><span style="color:var(--text);font-size:19px">${esc(a.name)}</span></button>${S.settings.view === a.id ? '<span class="ok">✓</span>' : ''}</div>`).join('')}</div>
  <div class="hint">Use contas para separar pessoas ou carteiras (por exemplo, "Poupança"). Toque numa conta para ver só os lançamentos dela; em Editar, toque para renomear.</div></div></div>`;
}
function pgDrive() {
  const st = DEMO ? 'Modo demonstração (nada é salvo)' : { ok: 'Sincronizado', off: 'Conectado', pending: 'Salvando…', error: 'Erro ao salvar', expired: 'Reconecte para continuar salvando' }[V.sync];
  return `<div class="screen"><div class="nb"><button class="l" data-act="back">‹ Ajustes</button><b>Google Drive</b><span class="r"></span></div>
  <div class="scroll"><div class="sect">Sincronização automática</div>
  <div class="grp"><div class="row"><span class="k">Situação</span><span class="vv">${esc(st)}</span></div>${GD.email ? `<div class="row"><span class="k">Conta</span><span class="vv">${esc(GD.email)}</span></div>` : ''}<div class="row"><span class="k">Arquivo</span><span class="vv">${FILE}</span></div></div>
  <div class="hint">Seus dados ficam somente neste arquivo, no seu Google Drive. Cada alteração é enviada automaticamente. Entrando com a mesma conta em outro aparelho, você vê os mesmos dados.</div>
  ${DEMO ? '' : `<button class="dbtn" style="background:var(--acc)" data-act="syncnow">Sincronizar agora</button><button class="dbtn" style="background:var(--pill);color:var(--text);margin-top:0" data-act="disconnect">Desconectar</button>`}
  </div></div>`;
}
function pgBackups() {
  const lb = S.settings.lastBackup ? new Date(S.settings.lastBackup).toLocaleDateString('pt-BR') : 'nunca';
  return `<div class="screen"><div class="nb"><button class="l" data-act="back">‹ Ajustes</button><b>Backups</b><span class="r"></span></div>
  <div class="scroll"><div class="grp" style="margin-top:34px">
   <button class="row" data-act="exportjson"><span class="k" style="color:var(--text)">Exportar backup (.json)</span>${IC.chev}</button>
   <label class="row" style="cursor:pointer"><span class="k" style="color:var(--text)">Importar backup</span>${IC.chev}<input type="file" accept=".json,application/json" data-act="importjson" hidden></label></div>
  <div class="hint">Último backup automático no Drive: ${lb}. O backup automático pode ser ligado em Ajustes › Backup automático.</div></div></div>`;
}
function pgPrivacy() {
  return `<div class="screen"><div class="nb"><button class="l" data-act="back">‹ Ajustes</button><b>Dados e privacidade</b><span class="r"></span></div>
  <div class="scroll"><div class="hint" style="font-size:17px;line-height:1.5;padding:26px 20px">
  Seus lançamentos, categorias e contas são gravados <b>somente</b> no arquivo "${FILE}", dentro do seu próprio Google Drive. O Hankx não tem servidor próprio nem banco de dados: não recebemos nem guardamos seus dados.<br><br>
  O app só tem acesso aos arquivos que ele mesmo cria no seu Drive (permissão "drive.file"), nunca aos seus outros arquivos.<br><br>
  Para apagar tudo, use "Apagar todos os dados" nos Ajustes ou exclua o arquivo no Drive.</div></div></div>`;
}
function pgPin() {
  const p = V.pin;
  const msg = p.mode === 'set' ? (p.step === 1 ? 'Crie uma senha de 4 dígitos' : 'Repita a senha') : 'Digite a senha atual';
  return `<div class="screen"><div class="nb"><button class="l" data-act="back">Cancelar</button><b>Senha</b><span class="r"></span></div>
  <div class="center" style="position:static;flex:1;background:transparent"><p>${msg}</p><div class="pin">${[0, 1, 2, 3].map(i => `<i class="${i < p.v.length ? 'f' : ''}"></i>`).join('')}</div>${keypad('pinkey')}</div></div>`;
}
const keypad = act => `<div class="pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button data-act="${act}" data-v="${n}">${n}</button>`).join('')}<button class="e" disabled></button><button data-act="${act}" data-v="0">0</button><button class="e" data-act="${act}" data-v="del">⌫</button></div>`;

const PAGES = { opt: o => pgOpt(o.k), tx: pgTx, pickcat: pgPickCat, cat: pgCat, accounts: pgAccounts, drive: pgDrive, backups: pgBackups, privacy: pgPrivacy, pin: pgPin };

/* ---------- relatórios (horizontal) ---------- */
const PAL = ['#e8a838', '#5aa9e6', '#e5675f', '#7bc47f', '#b58be0', '#f08fb1', '#4fc3c3', '#c9a46b', '#8a97a8'];
function reports() {
  const P = periodData();
  const by = {};
  for (const x of P.L.filter(x => x.type === 'despesa')) { const id = x.t.categoryId; by[id] = (by[id] || 0) + x.amount; }
  const en = Object.entries(by).sort((a, b) => b[1] - a[1]), tot = en.reduce((s, [, v]) => s + v, 0);
  let ang = -Math.PI / 2, paths = '';
  en.forEach(([id, v], i) => {
    const a2 = ang + (v / tot) * Math.PI * 2, big = a2 - ang > Math.PI ? 1 : 0, R = 80, c = 90;
    const p = en.length === 1 ? `<circle cx="${c}" cy="${c}" r="${R}" fill="${PAL[0]}"/>` : `<path d="M${c} ${c} L${c + R * Math.cos(ang)} ${c + R * Math.sin(ang)} A${R} ${R} 0 ${big} 1 ${c + R * Math.cos(a2)} ${c + R * Math.sin(a2)} Z" fill="${PAL[i % PAL.length]}"/>`;
    paths += p; ang = a2;
  });
  const legend = en.slice(0, 8).map(([id, v], i) => `<span><i style="background:${PAL[i % PAL.length]}"></i>${esc(cat(id)?.name || '—')} ${Math.round((v / tot) * 100)}%</span>`).join('');
  const months = []; const base = V.anchor.slice(0, 8) + '01';
  for (let k = -11; k <= 0; k++) { const s = addMonths(base, k), e = `${s.slice(0, 8)}${pad(new Date(+s.slice(0, 4), +s.slice(5, 7), 0).getDate())}`, L = expand(s, e); months.push({ m: MESES[+s.slice(5, 7) - 1].slice(0, 3), r: sum(L, 'receita'), d: sum(L, 'despesa') }); }
  const mx = Math.max(1, ...months.flatMap(m => [m.r, m.d])), W = 330, H = 150, bw = W / months.length;
  const bars = months.map((m, i) => `<rect x="${i * bw + 3}" y="${H - (m.r / mx) * H}" width="${bw / 2 - 3}" height="${(m.r / mx) * H}" fill="#4caf50"/><rect x="${i * bw + bw / 2}" y="${H - (m.d / mx) * H}" width="${bw / 2 - 3}" height="${(m.d / mx) * H}" fill="#e5675f"/><text x="${i * bw + bw / 2}" y="${H + 14}" font-size="9" text-anchor="middle" fill="currentColor">${m.m}</text>`).join('');
  const el = $('#reports');
  el.className = 'has';
  el.innerHTML = `<div class="rp"><div><h4>Despesas por categoria · ${esc(periodLabel())}</h4>${tot ? `<svg viewBox="0 0 180 180" style="width:100%;max-height:60vh">${paths}</svg><div class="leg">${legend}</div>` : '<div class="empty" style="padding:30px">Sem despesas</div>'}</div>
  <div><h4>Receitas × despesas (12 meses)</h4><svg viewBox="0 0 ${W} ${H + 20}" style="width:100%;max-height:60vh">${bars}</svg><div class="leg"><span><i style="background:#4caf50"></i>Receitas</span><span><i style="background:#e5675f"></i>Despesas</span></div></div></div>`;
}

/* ---------- render ---------- */
function applyTheme() {
  const t = S?.settings.theme || 'auto';
  const dark = t === 'on' || (t === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.body.classList.toggle('dark', dark);
  document.body.classList.toggle('plain-font', S?.settings.font === 'padrao');
  document.body.classList.toggle('lousa', S?.settings.look === 'lousa');
  document.body.classList.toggle('outline', S?.settings.iconStyle === 'contorno');
  $('#themecolor').content = S?.settings.look === 'lousa' ? '#1b2022' : dark ? '#2b2b2d' : '#fdfcf8';
}
function render() {
  if (!S) return;
  applyTheme();
  const scr = { gastos: scrGastos, calendario: scrCalendario, transacoes: scrTransacoes, graficos: scrGraficos, categorias: scrCategorias, ajustes: scrAjustes }[V.tab]();
  const top = V.stack[V.stack.length - 1];
  const keepScroll = $('#app .scroll')?.scrollTop || 0;
  $('#app').innerHTML = scr + tabbar();
  const sc = $('#app .scroll'); if (sc) sc.scrollTop = keepScroll;
  const pg = $('#page');
  if (top) { pg.className = 'on'; const ph = pg.querySelector('.scroll')?.scrollTop || 0; pg.innerHTML = PAGES[top.n](top); const s2 = pg.querySelector('.scroll'); if (s2 && V.keepPg) s2.scrollTop = ph; }
  else { pg.className = ''; pg.innerHTML = ''; }
  reports();
}
const push = (n, o = {}) => { V.stack.push({ n, ...o }); render(); };
const pop = () => { V.stack.pop(); V.edit = false; render(); };
let tt = 0;
function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2400); }
function modal(html) { const m = $('#modal'); m.innerHTML = `<div class="mbox">${html}</div>`; m.classList.add('on'); }
function closeModal() { const m = $('#modal'); m.classList.remove('on'); m.innerHTML = ''; }
function ask(title, text, okLabel, danger = true) {
  return new Promise(res => {
    modal(`<h3>${esc(title)}</h3><p style="text-align:center;color:var(--sub);margin:0 0 6px;line-height:1.4">${esc(text)}</p><button class="mbtn ${danger ? 'danger' : ''}" data-act="m-yes">${esc(okLabel)}</button><button class="mbtn alt" data-act="m-no">Cancelar</button>`);
    ask._r = v => { closeModal(); res(v); };
  });
}

/* ---------- ações ---------- */
function newDraft(type) {
  const c = S.categories.filter(c => c.type === type).sort((a, b) => a.name.localeCompare(b.name, 'pt'))[0];
  const view = S.settings.view;
  return { id: '', type, date: today(), amount: '', categoryId: c?.id || '', accountId: view !== 'all' ? view : S.accounts[0].id, note: '', repeat: null };
}
function exportCsv() {
  const P = periodData();
  const lines = ['Data;Tipo;Categoria;Conta;Valor;Nota'];
  for (const x of sortItems(P.all)) {
    if (x.carry) { lines.push([x.date, 'Saldo anterior', '', '', String(x.raw).replace('.', ','), ''].join(';')); continue; }
    lines.push([x.date, x.type === 'receita' ? 'Receita' : 'Despesa', cat(x.t.categoryId)?.name || '', acc(x.t.accountId)?.name || '', String((x.type === 'receita' ? 1 : -1) * x.amount).replace('.', ','), (x.t.note || '').replace(/[;\n]/g, ' ')].join(';'));
  }
  download(`hankx-${P.a}_${P.b}.csv`, '\ufeff' + lines.join('\r\n'), 'text/csv;charset=utf-8');
}
function download(name, text, type) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}
async function hash(pin) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('hankx:' + pin)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); }

const A = {
  calday(el) { V.calDay = el.dataset.d; render(); },
  cmprev() { V.anchor = addMonths(V.anchor.slice(0, 8) + '01', -1); V.calDay = null; render(); },
  cmnext() { V.anchor = addMonths(V.anchor.slice(0, 8) + '01', 1); V.calDay = null; render(); },
  gtab(el) { V.gTab = el.dataset.v; render(); },
  gkind(el) { V.gKind = el.dataset.v; render(); },
  tab(el) { V.tab = el.dataset.v; V.edit = false; V.stack = []; render(); },
  prev() { shift(-1); }, next() { shift(1); },
  help() { modal(`<h3>Como usar</h3><p style="line-height:1.5;margin:0">Toque em <b>+ Despesa</b> ou <b>+ Receita</b> para lançar. Em <b>Transações</b> você edita, ordena e exporta. Gire o aparelho para ver os relatórios.</p><button class="mbtn" data-act="m-no">Ok</button>`); },
  monthpick() {
    const y = +V.anchor.slice(0, 4);
    modal(`<div class="yr"><button data-act="yr" data-v="-1">‹</button><span id="yrv">${y}</span><button data-act="yr" data-v="1">›</button></div><div class="mgrid">${MESES.map((m, i) => `<button class="${i + 1 === +V.anchor.slice(5, 7) ? 'on' : ''}" data-act="pickm" data-v="${i + 1}">${cap(m.slice(0, 3))}</button>`).join('')}</div><button class="mbtn alt" data-act="m-today">Hoje</button>`);
  },
  yr(el) { const s = $('#yrv'); s.textContent = +s.textContent + +el.dataset.v; },
  pickm(el) { V.anchor = `${$('#yrv').textContent}-${pad(el.dataset.v)}-01`; closeModal(); render(); },
  'm-today'() { V.anchor = today(); closeModal(); render(); },
  'm-no'() { closeModal(); if (ask._r) { const r = ask._r; ask._r = null; r(false); } },
  'm-yes'() { if (ask._r) { const r = ask._r; ask._r = null; r(true); } else closeModal(); },
  edit() { V.edit = !V.edit; render(); },
  sort() { const o = ['data-desc', 'data-asc', 'valor', 'cat'], n = ['Data (mais recente)', 'Data (mais antiga)', 'Maior valor', 'Categoria']; V.sort = o[(o.indexOf(V.sort) + 1) % o.length]; toast('Ordenar por: ' + n[o.indexOf(V.sort)]); render(); },
  export() { exportCsv(); },
  new(el) { V.draft = newDraft(el.dataset.t || 'despesa'); push('tx'); },
  open(el) { if (V.edit) return; const t = S.transactions.find(t => t.id === el.dataset.id); if (!t) return; V.draft = { ...t, amount: String(t.amount).replace('.', ','), repeat: t.repeat ? { ...t.repeat } : null }; push('tx'); },
  async deltx(el, e) { e.stopPropagation(); const t = S.transactions.find(t => t.id === el.dataset.id); if (await ask('Excluir transação?', t?.repeat ? 'Isso exclui também todas as repetições.' : 'Essa ação não pode ser desfeita.', 'Excluir')) { S.transactions = S.transactions.filter(x => x.id !== el.dataset.id); save(); render(); } },
  txtype(el) { const d = V.draft; if (d.type !== el.dataset.v) { d.type = el.dataset.v; if (cat(d.categoryId)?.type !== d.type) d.categoryId = S.categories.filter(c => c.type === d.type)[0]?.id || ''; } render(); },
  pickcat() { push('pickcat'); },
  setcat(el) { V.draft.categoryId = el.dataset.id; V.stack.pop(); render(); },
  reptoggle() { const d = V.draft; d.repeat = d.repeat ? null : { every: 'mes', end: '' }; render(); },
  clearend() { V.draft.repeat.end = ''; render(); },
  txsave() {
    const d = V.draft, amount = parseMoney(d.amount);
    if (!(amount > 0)) return toast('Informe um valor');
    if (!d.date) return toast('Informe a data');
    if (!d.categoryId) return toast('Escolha uma categoria');
    const t = { id: d.id || uid(), type: d.type, date: d.date, amount, categoryId: d.categoryId, accountId: d.accountId, note: (d.note || '').trim(), repeat: d.repeat ? { every: d.repeat.every, end: d.repeat.end || '' } : null };
    if (t.repeat && t.repeat.end && t.repeat.end < t.date) return toast('A data final é anterior à data inicial');
    const i = S.transactions.findIndex(x => x.id === t.id);
    if (i >= 0) S.transactions[i] = t; else S.transactions.push(t);
    save(); V.stack = []; render(); toast('Salvo');
  },
  async txdel() { if (await ask('Excluir transação?', V.draft.repeat ? 'Isso exclui também todas as repetições.' : 'Essa ação não pode ser desfeita.', 'Excluir')) { S.transactions = S.transactions.filter(x => x.id !== V.draft.id); save(); V.stack = []; render(); } },
  back() { pop(); },
  cattype(el) { V.catType = el.dataset.v; render(); },
  catsort() { V.catSort = V.catSort === 'az' ? 'uso' : 'az'; toast(V.catSort === 'az' ? 'Ordem alfabética' : 'Mais usadas primeiro'); render(); },
  newcat() { V.cdraft = { id: '', type: V.catType, name: '', icon: '🏷️', budget: 0 }; push('cat'); },
  editcat(el) { if (V.edit) return; const c = cat(el.dataset.id); V.cdraft = { ...c }; push('cat'); },
  seticon(el) { V.cdraft.icon = el.dataset.v; V.keepPg = true; render(); V.keepPg = false; },
  catsave() {
    const d = V.cdraft, name = (d.name || '').trim();
    if (!name) return toast('Informe o nome');
    d.budget = isNaN(parseMoney(d.budget)) ? 0 : parseMoney(d.budget);
    const i = S.categories.findIndex(c => c.id === d.id);
    if (i >= 0) S.categories[i] = { ...d, name }; else S.categories.push({ ...d, name, id: uid() });
    save(); V.stack = []; render();
  },
  async delcat(el, e) {
    e.stopPropagation(); const id = el.dataset.id, n = S.transactions.filter(t => t.categoryId === id).length;
    if (n) return toast(`Existem ${n} lançamentos nessa categoria. Mude-os antes de excluir.`);
    if (await ask('Excluir categoria?', 'Essa ação não pode ser desfeita.', 'Excluir')) { S.categories = S.categories.filter(c => c.id !== id); save(); render(); }
  },
  go(el) { push(el.dataset.p); },
  opt(el) { push('opt', { k: el.dataset.k }); },
  setopt(el) { const k = el.dataset.k, o = OPTS[k], v = o.v.find(([x]) => String(x) === el.dataset.v)[0]; S.settings[k] = v; save(); V.keepPg = true; render(); V.keepPg = false; },
  feedback() { location.href = 'https://hankx.com.br/contato.html'; },
  newacc() { modal(`<h3>Nova conta</h3><input id="an" class="in" style="width:100%;padding:12px;border-radius:10px;border:1px solid var(--line);background:var(--row);font-size:18px" placeholder="Nome da conta"><button class="mbtn" data-act="acc-ok" data-id="">Criar</button><button class="mbtn alt" data-act="m-no">Cancelar</button>`); setTimeout(() => $('#an')?.focus(), 80); },
  renacc(el) { const a = acc(el.dataset.id); modal(`<h3>Renomear conta</h3><input id="an" style="width:100%;padding:12px;border-radius:10px;border:1px solid var(--line);background:var(--row);font-size:18px" value="${esc(a.name)}"><button class="mbtn" data-act="acc-ok" data-id="${a.id}">Salvar</button><button class="mbtn alt" data-act="m-no">Cancelar</button>`); },
  'acc-ok'(el) { const n = $('#an').value.trim(); if (!n) return; if (el.dataset.id) acc(el.dataset.id).name = n; else S.accounts.push({ id: uid(), name: n }); save(); closeModal(); render(); },
  viewacc(el) { S.settings.view = el.dataset.id; save(); render(); },
  async delacc(el) {
    const id = el.dataset.id; if (S.accounts.length < 2) return toast('Mantenha ao menos uma conta');
    const n = S.transactions.filter(t => t.accountId === id).length;
    if (await ask('Excluir conta?', n ? `Os ${n} lançamentos dessa conta serão passados para a primeira conta restante.` : 'Essa ação não pode ser desfeita.', 'Excluir')) {
      S.accounts = S.accounts.filter(a => a.id !== id); S.transactions.forEach(t => { if (t.accountId === id) t.accountId = S.accounts[0].id; });
      if (S.settings.view === id) S.settings.view = 'all'; save(); render();
    }
  },
  syncnow() { if (!GD.token || Date.now() > GD.exp) return reconnect(); dirty = true; toast('Sincronizando…'); flush().then(() => toast(V.sync === 'ok' ? 'Sincronizado' : 'Não foi possível sincronizar')); },
  disconnect() { localStorage.removeItem('hankx.gd'); sessionStorage.clear(); S = null; location.reload(); },
  reconnect() { reconnect(); }, retry() { flush(); },
  exportjson() { download(`hankx-backup-${today()}.json`, JSON.stringify(S, null, 1), 'application/json'); },
  async passtoggle() { V.pin = { mode: S.settings.passHash ? 'off' : 'set', step: 1, v: '', first: '' }; push('pin'); },
  async pinkey(el) {
    const p = V.pin, k = el.dataset.v;
    if (k === 'del') p.v = p.v.slice(0, -1); else if (p.v.length < 4) p.v += k;
    render();
    if (p.v.length < 4) return;
    if (p.mode === 'set') {
      if (p.step === 1) { p.first = p.v; p.v = ''; p.step = 2; return render(); }
      if (p.v !== p.first) { p.v = ''; p.step = 1; toast('As senhas não conferem'); return render(); }
      S.settings.passHash = await hash(p.v); save(); V.stack = []; render(); toast('Senha ativada');
    } else {
      if ((await hash(p.v)) === S.settings.passHash) { S.settings.passHash = ''; save(); V.stack = []; render(); toast('Senha removida'); }
      else { p.v = ''; toast('Senha incorreta'); render(); }
    }
  },
  async reset() { if (await ask('Apagar todos os dados?', 'Remove todos os lançamentos, categorias e contas (inclusive do Google Drive). Faça um backup antes.', 'Apagar tudo')) { const keep = S.settings; S = defaults(); S.settings = { ...S.settings, theme: keep.theme, currency: keep.currency }; save(); V.stack = []; V.tab = 'gastos'; render(); toast('Dados apagados'); } }
};

document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (!el || el.tagName === 'INPUT') return;
  if (el.closest('#modal') && e.target === $('#modal')) return;
  const f = A[el.dataset.act]; if (f) f(el, e);
  if (GD.exp && Date.now() > GD.exp - 120000 && dirty && !DEMO && V.sync !== 'expired') { V.sync = 'expired'; const b = $('#sbanner'); if (b) b.outerHTML = banner(); }
});
$('#modal').addEventListener('click', e => { if (e.target.id === 'modal') A['m-no'](); });
document.addEventListener('input', e => {
  const t = e.target;
  if (t.dataset.f && V.draft) {
    const f = t.dataset.f;
    if (f === 'every') V.draft.repeat.every = t.value; else if (f === 'end') { V.draft.repeat.end = t.value; } else V.draft[f] = t.value;
  }
  if (t.dataset.cf && V.cdraft) V.cdraft[t.dataset.cf] = t.value;
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.act === 'importjson' && t.files[0]) {
    const rd = new FileReader();
    rd.onload = async () => {
      try { const d = JSON.parse(rd.result); if (!d.transactions || !d.categories) throw 0; if (await ask('Importar backup?', 'Os dados atuais serão substituídos pelos do arquivo.', 'Importar')) { S = normalize(d); save(); V.stack = []; render(); toast('Backup importado'); } }
      catch (er) { toast('Arquivo de backup inválido'); }
    };
    rd.readAsText(t.files[0]);
  }
  if (t.dataset.f === 'end') render();
});
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', () => S && render());

/* ---------- bloqueio por senha ---------- */
function showLock() {
  const el = $('#lock'); el.classList.add('on'); V.locked = true; let v = '';
  const draw = () => {
    el.innerHTML = `<div class="center"><img src="icons/icon-192.png?v=8" alt=""><h1>Hankx</h1><p>Digite a senha</p><div class="pin">${[0, 1, 2, 3].map(i => `<i class="${i < v.length ? 'f' : ''}"></i>`).join('')}</div>${keypad('lockkey')}</div>`;
  };
  A.lockkey = async el2 => {
    const k = el2.dataset.v; if (k === 'del') v = v.slice(0, -1); else if (v.length < 4) v += k;
    draw();
    if (v.length === 4) { if ((await hash(v)) === S.settings.passHash) { el.classList.remove('on'); el.innerHTML = ''; V.locked = false; } else { v = ''; toast('Senha incorreta'); draw(); } }
  };
  draw();
}

/* ---------- lembrete ---------- */
function remind() {
  const r = S.settings.reminders; if (r === 'off') return;
  const last = S.transactions.reduce((m, t) => t.date > m && t.date <= today() ? t.date : m, '');
  const lim = r === 'diario' ? 1 : 7;
  if (!last || (pd(today()) - pd(last)) / 864e5 >= lim) setTimeout(() => toast('Lembrete: registre seus gastos'), 1200);
}

/* ---------- inicialização ---------- */
function gate(html) { $('#app').innerHTML = `<div class="center">${html}</div>`; }
function startApp() {
  if (S.settings.passHash) showLock();
  render(); remind();
}
function loginScreen(msg) {
  const hasId = !!CFG.googleClientId;
  gate(`<img src="icons/icon-192.png?v=8" alt=""><h1>Hankx</h1>
  <p>${hasId ? 'Entre com sua conta Google. Seus dados ficam só no seu Google Drive.' : 'Falta configurar o Google Drive (veja o arquivo LEIA-ME.md). Enquanto isso, você pode testar o app em modo demonstração.'}</p>
  ${msg ? `<p style="color:#c0392b">${esc(msg)}</p>` : ''}
  ${hasId ? '<button class="big" data-act="login">Entrar com Google</button>' : ''}
  <button class="big alt" data-act="demo">Testar sem salvar</button>
  ${hasId ? `<p style="font-size:12px;word-break:break-all">Endereço de retorno: ${esc(redirectUri())}</p>` : ''}`);
}
A.login = () => { localStorage.setItem('hankx.gd', '1'); sessionStorage.removeItem('hankx.try'); location.href = authUrl('select_account'); };
A.demo = () => { DEMO = true; S = defaults(); startApp(); };

async function loadFromDrive() {
  gate('<img src="icons/icon-192.png?v=8" alt=""><h1>Hankx</h1><p>Carregando seus dados do Google Drive…</p>');
  try {
    await gdEmail();
    let d = await gdLoad();
    const pend = sessionStorage.getItem('hankx.pending');
    if (pend) { try { d = JSON.parse(pend); dirty = true; } catch (e) { } sessionStorage.removeItem('hankx.pending'); }
    S = normalize(d || defaults());
    V.sync = 'ok';
    if (!d || dirty) { dirty = true; await flush(); }
    startApp();
  } catch (e) {
    if (e.message === 'expired') { sessionStorage.removeItem('hankx.tok'); return loginScreen('A sessão do Google expirou. Entre novamente.'); }
    gate(`<img src="icons/icon-192.png?v=8" alt=""><h1>Hankx</h1><p style="color:#c0392b">Não foi possível acessar o Google Drive (${esc(e.message)}).</p><button class="big" data-act="reload">Tentar de novo</button>`);
  }
}
A.reload = () => location.reload();

function boot() {
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => { });
  if (!CFG.googleClientId) return loginScreen();
  const ret = readAuthReturn();
  if (ret === 'ok') { sessionStorage.removeItem('hankx.try'); localStorage.setItem('hankx.gd', '1'); return loadFromDrive(); }
  if (restoreToken()) return loadFromDrive();
  if (ret) { sessionStorage.removeItem('hankx.try'); return loginScreen(ret === 'access_denied' ? 'Acesso negado. Permita o acesso ao Drive para salvar seus dados.' : ''); }
  if (GD.was && !sessionStorage.getItem('hankx.try')) { sessionStorage.setItem('hankx.try', '1'); gate('<img src="icons/icon-192.png?v=8" alt=""><h1>Hankx</h1><p>Conectando ao Google…</p>'); location.href = authUrl('none'); return; }
  loginScreen();
}
boot();
})();
