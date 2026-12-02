/* EstettiCar Estética Automotiva – Agenda e Financeiro
   Dados sincronizados num repositório PRIVADO do GitHub (arquivo estetticar-dados.json).
   Usuários: ADM (somente visualização, senha no config.js) e João Paulo (cria a própria senha no 1º acesso). */
'use strict';
const VERSAO_APP = 'v2';
const $ = id => document.getElementById(id);
const LS = 'ec_';
const MODS = ['Débito'].concat(Array.from({ length: 12 }, (_, i) => 'Crédito ' + (i + 1) + 'x'));
const NOME_USER = { adm: 'ADM', joao: 'João Paulo' };

/* ===== Tabelas de taxas (editáveis em Valores e taxas) ===== */
// Mercado Pago Point – Mastercard/Visa, recebimento na hora. Débito, Crédito 1x … 12x.
const TAB_MP = {
  ate3:   { nome: 'Até R$ 3 mil/mês',          t: [1.69, 3.86, 10.86, 12.24, 13.59, 15.29, 16.22, 17.94, 19.23, 20.17, 20.29, 20.33, 20.39] },
  '3a6':  { nome: 'R$ 3 mil a R$ 6 mil/mês',   t: [1.39, 3.34, 7.38, 8.97, 9.63, 10.76, 11.18, 12.14, 12.19, 12.23, 12.29, 12.32, 12.38] },
  '6a10': { nome: 'R$ 6 mil a R$ 10 mil/mês',  t: [1.32, 3.25, 7.18, 8.56, 9.44, 10.52, 11.17, 12.08, 12.14, 12.19, 12.23, 12.29, 12.35] },
  '10a20':{ nome: 'R$ 10 mil a R$ 20 mil/mês (PJ)', t: [1.22, 3.02, 6.59, 8.19, 8.89, 9.91, 11.10, 11.47, 11.51, 11.59, 11.64, 11.69, 11.73] },
  '20a50':{ nome: 'R$ 20 mil a R$ 50 mil/mês (PJ)', t: [1.19, 2.85, 6.54, 8.14, 8.84, 9.86, 10.79, 10.96, 10.97, 10.98, 10.99, 11.29, 11.51] },
  '50a100':{nome: 'R$ 50 mil a R$ 100 mil/mês (PJ)',t: [1.16, 2.82, 6.51, 8.06, 8.75, 9.76, 10.72, 10.85, 10.86, 10.87, 10.88, 11.21, 11.47] }
};
// Sicredi – não tem tabela pública. Referência: simulação para faturamento de R$ 5 mil/mês.
const TAB_SIC = [1.59, 2.99, 5.34, 7.33, 9.32, 11.31, 13.30, 16.13, 18.12, 20.21, 22.20, 24.09, 26.08];
const tabObj = arr => Object.fromEntries(MODS.map((m, i) => [m, arr[i]]));

const CFG_PADRAO = () => ({
  servicos: [
    { nome: 'Lavagem simples', valor: 50 },
    { nome: 'Lavagem detalhada', valor: 90 },
    { nome: 'Higienização interna', valor: 250 },
    { nome: 'Polimento', valor: 350 },
    { nome: 'Vitrificação', valor: 800 }
  ],
  maq: {
    mp: { nome: 'Mercado Pago', faixa: 'ate3', taxas: tabObj(TAB_MP.ate3.t) },
    sicredi: { nome: 'Sicredi', taxas: tabObj(TAB_SIC) }
  },
  msgLembrete: 'Olá, {cliente}! 🚗✨ Passando para lembrar do seu horário na *EstettiCar Estética Automotiva* em {data}, às {hora}.\nServiço: {servicos}\nVeículo: {veiculo} {placa}\nQualquer imprevisto, é só avisar. Até lá!',
  msgPronto: 'Olá, {cliente}! ✅ Seu {veiculo} {placa} está pronto na *EstettiCar Estética Automotiva*. Já pode vir buscar! 🚗✨',
  saldoInicial: 0,
  upd: 0
});

const CAT_ENT = ['Atendimento avulso', 'Venda de produto', 'Aporte', 'Outros'];
const CAT_SAI = ['Produtos e insumos', 'Água e luz', 'Aluguel', 'Funcionários', 'Manutenção', 'Taxas e impostos', 'Retirada', 'Outros'];

/* ===== Utilidades ===== */
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const agora = () => Date.now();
const pad = n => String(n).padStart(2, '0');
const iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const hojeISO = () => iso(new Date());
const dt = s => { const [a, m, d] = s.split('-').map(Number); return new Date(a, m - 1, d); };
const br = s => s ? s.split('-').reverse().join('/') : '';
const brCurto = s => { const d = dt(s); return pad(d.getDate()) + '/' + pad(d.getMonth() + 1); };
const DIAS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const diaSem = s => DIAS[dt(s).getDay()];
const r2 = n => Math.round((Number(n) || 0) * 100) / 100;
const num = v => { if (typeof v === 'number') return v; v = String(v || '').trim().replace(/[R$\s]/g, ''); if (v.includes(',')) v = v.replace(/\./g, '').replace(',', '.'); const n = parseFloat(v); return isNaN(n) ? 0 : n; };
const brl = n => (Number(n) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const V = n => '<span class="v">' + brl(n) + '</span>';
const pct = n => (n === null || n === undefined || n === '') ? '—' : String(n).replace('.', ',') + '%';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ls = { get: (k, d) => { try { const v = localStorage.getItem(LS + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } }, set: (k, v) => { try { localStorage.setItem(LS + k, JSON.stringify(v)); } catch (e) { } }, del: k => { try { localStorage.removeItem(LS + k); } catch (e) { } } };

/* ===== Estado ===== */
let S = { clientes: [], ag: [], caixa: [], cfg: CFG_PADRAO() };
let GH = null;              // {user, repo, token}
let modoLocal = false;
let USER = null;            // 'adm' | 'joao'
let appAberto = false;
let calRef = new Date(); calRef.setDate(1);
let diaSel = hojeISO();
const ehAdm = () => USER === 'adm';

function carregarLocal() {
  const d = ls.get('dados', null);
  if (d) S = normalizar(d);
}
function normalizar(d) {
  const c = Object.assign(CFG_PADRAO(), d.cfg || {});
  c.maq = Object.assign(CFG_PADRAO().maq, (d.cfg || {}).maq || {});
  return { clientes: d.clientes || [], ag: d.ag || [], caixa: d.caixa || [], cfg: c };
}
function salvarLocal() { ls.set('dados', S); }
function gravarESync() {
  salvarLocal();
  if (!modoLocal) { ls.set('pend', true); mostrarPend(); agendarSync(); }
}
function alterou() {
  if (ehAdm()) { carregarLocal(); renderTudo(); return; } // ADM só visualiza: descarta qualquer mudança
  gravarESync();
  renderTudo();
}
const vivos = arr => arr.filter(x => !x.del);
const ags = () => vivos(S.ag);

/* ===== Senhas ===== */
async function sha(txt) {
  try { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(txt)); return Array.from(new Uint8Array(b)).map(x => x.toString(16).padStart(2, '0')).join(''); }
  catch (e) { let h = 0; for (const ch of txt) h = (h * 31 + ch.charCodeAt(0)) | 0; return 'h' + h; }
}
const hashSenha = (senha, sal) => sha('estetticar|' + sal + '|' + senha);
// Valor que identifica a senha atual do usuário (muda quando a senha muda → derruba sessões antigas)
async function marcaSenha(user) {
  if (user === 'adm') return sha('adm|' + SENHA_ADM);
  const sj = S.cfg.senhaJoao; return sj ? sj.hash : null;
}

/* ===== Início ===== */
async function iniciar() {
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => { });
  carregarLocal();
  const conf = ls.get('github', null);
  if (!conf) { $('telaGit').classList.remove('hidden'); return; }
  if (conf.local) modoLocal = true;
  else {
    const token = conf.tok && conf.tok.simples ? atob(conf.tok.simples) : null;
    if (!token) { $('gUser').value = conf.user || ''; $('gRepo').value = conf.repo || 'estetticar-dados'; $('telaGit').classList.remove('hidden'); return; }
    GH = { user: conf.user, repo: conf.repo, token };
  }
  irLogin();
}
async function irLogin() {
  const sess = ls.get('sessao', null);
  if (sess && sess.user && sess.m && sess.m === await marcaSenha(sess.user)) { USER = sess.user; return abrirApp(); }
  ls.del('sessao');
  mostrarLogin();
}
function mostrarLogin(msg) {
  ['telaGit', 'telaTroca'].forEach(t => $(t).classList.add('hidden'));
  $('app').classList.add('hidden');
  $('telaSenha').classList.remove('hidden');
  $('erroSenha').textContent = msg || '';
  setTimeout(() => $('inSenha').focus(), 100);
}

$('formGit').addEventListener('submit', async e => {
  e.preventDefault();
  $('erroGit').textContent = '';
  if ($('chkLocal').checked) { ls.set('github', { local: true }); modoLocal = true; $('telaGit').classList.add('hidden'); return irLogin(); }
  const user = $('gUser').value.trim().replace(/^@/, ''), repo = $('gRepo').value.trim(), token = $('gToken').value.trim();
  if (!user || !repo || !token) { $('erroGit').textContent = 'Preencha os três campos.'; return; }
  $('btnGit').disabled = true; $('btnGit').textContent = 'Conectando…';
  GH = { user, repo, token };
  try {
    const r = await fetch(`https://api.github.com/repos/${user}/${repo}`, { headers: hdr(), cache: 'no-store' });
    if (r.status === 404) throw new Error('Repositório não encontrado. Confira o usuário, o nome do repositório e se o token tem acesso a ele.');
    if (r.status === 401) throw new Error('Token inválido ou vencido.');
    if (!r.ok) throw new Error('GitHub respondeu ' + r.status + '.');
    ls.set('github', { user, repo, tok: { simples: btoa(token) } });
    $('gToken').value = '';
    await sincronizar();               // baixa os dados (e a senha do João Paulo) antes do login
    $('telaGit').classList.add('hidden');
    irLogin();
  } catch (err) {
    GH = null;
    $('erroGit').textContent = String(err.message).includes('Failed to fetch') ? 'Sem internet. Tente de novo ou marque "Usar só neste aparelho".' : err.message;
  } finally { $('btnGit').disabled = false; $('btnGit').textContent = 'Conectar'; }
});

$('formSenha').addEventListener('submit', async e => {
  e.preventDefault();
  const user = $('inUser').value, senha = $('inSenha').value;
  $('erroSenha').textContent = '';
  if (!senha) { $('erroSenha').textContent = 'Digite a senha.'; return; }
  $('btnEntrar').disabled = true; $('btnEntrar').textContent = 'Verificando…';
  try {
    if (user === 'adm') {
      if (senha !== SENHA_ADM) { $('erroSenha').textContent = 'Senha incorreta.'; return; }
      return entrar('adm');
    }
    // João Paulo: pega a senha mais recente do GitHub antes de conferir
    if (!modoLocal && navigator.onLine) { try { await sincronizar(); } catch (x) { } }
    const sj = S.cfg.senhaJoao;
    if (sj && sj.hash) {
      if (await hashSenha(senha, sj.sal) !== sj.hash) { $('erroSenha').textContent = 'Senha incorreta.'; return; }
      return entrar('joao');
    }
    if (senha !== SENHA_INICIAL_JOAO) { $('erroSenha').textContent = 'Senha incorreta. No primeiro acesso, use a senha inicial.'; return; }
    // primeiro acesso → troca obrigatória
    USER = 'joao';
    $('telaSenha').classList.add('hidden');
    $('telaTroca').classList.remove('hidden');
    setTimeout(() => $('tNova').focus(), 100);
  } finally { $('inSenha').value = ''; $('btnEntrar').disabled = false; $('btnEntrar').textContent = 'Entrar'; }
});

async function definirSenhaJoao(nova) {
  const sal = uid();
  S.cfg.senhaJoao = { hash: await hashSenha(nova, sal), sal, em: agora() };
  S.cfg.upd = agora();
  gravarESync();
}
function validarNova(nova, conf) {
  if (nova.length < 4) return 'A senha precisa ter pelo menos 4 caracteres.';
  if (nova !== conf) return 'As duas senhas não são iguais.';
  if (nova === SENHA_INICIAL_JOAO) return 'Escolha uma senha diferente da senha inicial.';
  if (nova === SENHA_ADM) return 'Escolha outra senha.';
  return '';
}
$('formTroca').addEventListener('submit', async e => {
  e.preventDefault();
  const nova = $('tNova').value, conf = $('tConf').value;
  const erro = validarNova(nova, conf);
  if (erro) { $('erroTroca').textContent = erro; return; }
  await definirSenhaJoao(nova);
  $('tNova').value = $('tConf').value = '';
  $('telaTroca').classList.add('hidden');
  entrar('joao');
  alert('Senha criada! A partir de agora entre com a sua senha nova.');
});

async function entrar(user) {
  USER = user;
  if ($('chkManter').checked) ls.set('sessao', { user, m: await marcaSenha(user) }); else ls.del('sessao');
  $('telaSenha').classList.add('hidden');
  abrirApp();
}
// Depois de cada sincronização: se a senha do João Paulo mudou em outro aparelho (ou o ADM redefiniu), sai.
async function conferirSessao() {
  if (USER !== 'joao' || !appAberto) return;
  const sess = ls.get('sessao', null);
  const atual = await marcaSenha('joao');
  if (!atual || (sess && sess.m && sess.m !== atual)) {
    ls.del('sessao'); USER = null; appAberto = false; fecharModal();
    mostrarLogin(atual ? 'A senha foi alterada. Entre com a senha nova.' : 'A senha foi redefinida pelo ADM. Entre com a senha inicial.');
  }
}

/* ===== Sincronização com o GitHub ===== */
const hdr = () => ({ Authorization: 'Bearer ' + GH.token, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' });
const urlArq = () => `https://api.github.com/repos/${GH.user}/${GH.repo}/contents/${ARQUIVO_DADOS}`;
function utf8b64(str) { const u = new TextEncoder().encode(str); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); }
function b64utf8(b) { return new TextDecoder().decode(Uint8Array.from(atob(b.replace(/\s/g, '')), c => c.charCodeAt(0))); }
async function ghLer() {
  const r = await fetch(urlArq() + '?t=' + agora(), { headers: hdr(), cache: 'no-store' });
  if (r.status === 404) return { sha: null, dados: null };
  if (!r.ok) throw new Error('GitHub ' + r.status);
  const j = await r.json();
  let txt;
  if (j.content) txt = b64utf8(j.content);
  else { const b = await (await fetch(`https://api.github.com/repos/${GH.user}/${GH.repo}/git/blobs/${j.sha}`, { headers: hdr(), cache: 'no-store' })).json(); txt = b64utf8(b.content); }
  return { sha: j.sha, dados: JSON.parse(txt) };
}
async function ghGravar(dados, shaAtual) {
  const body = { message: 'Painel EstettiCar – ' + new Date().toLocaleString('pt-BR'), content: utf8b64(JSON.stringify(dados)) };
  if (shaAtual) body.sha = shaAtual;
  const r = await fetch(urlArq(), { method: 'PUT', headers: Object.assign({ 'Content-Type': 'application/json' }, hdr()), body: JSON.stringify(body) });
  if (r.status === 409 || r.status === 422) return false;
  if (!r.ok) throw new Error('GitHub ' + r.status);
  return true;
}
function juntarLista(a = [], b = []) {
  const m = new Map();
  [...a, ...b].forEach(x => { const y = m.get(x.id); if (!y || (x.upd || 0) > (y.upd || 0)) m.set(x.id, x); });
  return [...m.values()].sort((x, y) => x.id < y.id ? -1 : x.id > y.id ? 1 : 0);
}
function juntar(loc, rem) {
  if (!rem) return loc;
  rem = normalizar(rem);
  return {
    clientes: juntarLista(loc.clientes, rem.clientes),
    ag: juntarLista(loc.ag, rem.ag),
    caixa: juntarLista(loc.caixa, rem.caixa),
    cfg: (rem.cfg.upd || 0) > (loc.cfg.upd || 0) ? rem.cfg : loc.cfg
  };
}
let syncTimer = null, sincronizando = null, syncDeNovo = false;
function agendarSync(ms = 1500) { clearTimeout(syncTimer); syncTimer = setTimeout(sincronizar, ms); }
function sincronizar() {
  if (modoLocal || !GH) return Promise.resolve();
  if (sincronizando) { syncDeNovo = true; return sincronizando; }
  sincronizando = (async () => {
    selo('🔄 Sincronizando…');
    try {
      for (let t = 0; t < 4; t++) {
        const { sha: s, dados } = await ghLer();
        const novo = juntar(S, dados);
        const mudouLocal = JSON.stringify(novo) !== JSON.stringify(S);
        S = novo; salvarLocal();
        if (mudouLocal) renderTudo();
        if (dados && JSON.stringify(normalizar(dados)) === JSON.stringify(novo)) break;
        if (ehAdm() && !ls.get('pend', false)) break;          // ADM não grava nada
        if (await ghGravar(novo, s)) break;
      }
      ls.set('pend', false); mostrarPend();
      selo('🟢 Sincronizado ' + new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }));
    } catch (e) {
      selo(navigator.onLine ? '🔴 Erro ao sincronizar' : '🟡 Sem internet');
      console.warn(e);
    }
  })();
  return sincronizando.finally(() => {
    sincronizando = null;
    conferirSessao();
    if (syncDeNovo) { syncDeNovo = false; agendarSync(500); }
  });
}
function selo(t) { $('selo').textContent = t; }
function mostrarPend() { $('faixaPend').classList.toggle('hidden', modoLocal || !ls.get('pend', false)); }

let ouvintesProntos = false;
function abrirApp() {
  appAberto = true;
  document.body.classList.toggle('so-ver', ehAdm());
  $('app').classList.remove('hidden');
  $('quem').innerHTML = 'Conectado como <b>' + NOME_USER[USER] + '</b>' + (ehAdm() ? '<br>👁 Somente visualização' : '');
  if (ls.get('ocultar', false)) document.body.classList.add('ocultar');
  atualizarBtnOcultar();
  mostrarPend();
  irPara('agenda');
  if (modoLocal) selo('📱 Só neste aparelho'); else sincronizar();
  if (!ouvintesProntos) {
    ouvintesProntos = true;
    setInterval(() => { if (!document.hidden && appAberto) sincronizar(); }, 30000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden && appAberto) sincronizar(); });
    window.addEventListener('online', () => sincronizar());
    prepararFiltros();
  }
  renderTudo();
}

/* ===== Menu ===== */
$('mAtualizar').onclick = () => { fecharPainel(); if (modoLocal) { alert('Este aparelho está no modo "só neste aparelho".'); return; } sincronizar(); };
$('mOcultar').onclick = () => { document.body.classList.toggle('ocultar'); ls.set('ocultar', document.body.classList.contains('ocultar')); atualizarBtnOcultar(); fecharPainel(); };
function atualizarBtnOcultar() { $('mOcultar').textContent = document.body.classList.contains('ocultar') ? '👁 Mostrar valores' : '🙈 Ocultar valores'; }
$('mSair').onclick = () => { ls.del('sessao'); location.reload(); };
$('mSenha').onclick = () => { fecharPainel(); trocarMinhaSenha(); };
$('btnMinhaSenha').onclick = () => trocarMinhaSenha();
document.addEventListener('pagina', () => renderTudo());

function trocarMinhaSenha() {
  if (USER !== 'joao') return;
  modal(`<div class="jan-topo"><h3>🔒 Alterar minha senha</h3><button class="x">✕</button></div>
    <label>Senha atual</label><input type="password" id="sAtual" autocomplete="current-password">
    <label>Nova senha (mínimo 4 caracteres)</label><input type="password" id="sNova" autocomplete="new-password">
    <label>Repita a nova senha</label><input type="password" id="sConf" autocomplete="new-password">
    <div class="erro" id="sErro"></div>
    <button class="btn pri full" id="sOk" style="margin-top:8px">💾 Salvar senha</button>`);
  $('sOk').onclick = async () => {
    const sj = S.cfg.senhaJoao;
    if (!sj || await hashSenha($('sAtual').value, sj.sal) !== sj.hash) { $('sErro').textContent = 'Senha atual incorreta.'; return; }
    const erro = validarNova($('sNova').value, $('sConf').value);
    if (erro) { $('sErro').textContent = erro; return; }
    await definirSenhaJoao($('sNova').value);
    if (ls.get('sessao', null)) ls.set('sessao', { user: 'joao', m: S.cfg.senhaJoao.hash });
    fecharModal(); renderTudo();
    alert('Senha alterada! Nos outros aparelhos será pedida a senha nova.');
  };
}
$('btnResetJoao').onclick = () => {
  if (!ehAdm()) return;
  if (!confirm('Redefinir a senha do João Paulo?\n\nEle vai sair de todos os aparelhos e entrar de novo com a senha inicial (' + SENHA_INICIAL_JOAO + '), criando uma senha nova.')) return;
  S.cfg.senhaJoao = null; S.cfg.upd = agora();
  gravarESync(); renderTudo();
  alert(modoLocal ? 'Senha redefinida neste aparelho.' : 'Senha redefinida. Vale em todos os aparelhos assim que sincronizar.');
};

/* ===== Cálculos ===== */
const totalServ = a => r2((a.servicos || []).reduce((s, x) => s + num(x.valor), 0));
const nomesServ = a => (a.servicos || []).map(x => x.nome).join(' + ') || '—';
const estaFechado = a => a.status === 'concluido' || a.status === 'faltou' || a.status === 'cancelado';
const jaPassou = a => { const d = dt(a.data); const [h, m] = (a.hora || '23:59').split(':').map(Number); d.setHours(h, m); return d < new Date(); };
const emAberto = a => !estaFechado(a) && jaPassou(a);
const dataReceb = a => (a.pag && a.pag.dataPag) || a.data;
function taxaDe(maq, mod) {
  const m = S.cfg.maq[maq]; if (!m) return 0;
  const t = m.taxas[mod]; return (t === null || t === undefined || t === '') ? 0 : Number(t);
}
function rotuloForma(l) { return l.forma === 'Cartão' ? (S.cfg.maq[l.maq]?.nome || l.maq) + ' · ' + l.mod : l.forma; }

/* ===== Render geral ===== */
function renderTudo() {
  if (!appAberto || $('app').classList.contains('hidden')) return;
  const pg = document.querySelector('.pagina.ativa')?.id;
  if (pg === 'pg-agenda') renderAgenda();
  if (pg === 'pg-financeiro') renderFin();
  if (pg === 'pg-caixa') renderCaixa();
  if (pg === 'pg-valores') renderValores();
}

/* ===== AGENDA ===== */
function corDia(lista) {
  const ativos = lista.filter(a => a.status !== 'cancelado');
  if (!ativos.length) return '';
  if (ativos.some(emAberto)) return 'pend';
  if (ativos.every(a => a.status === 'concluido' || a.status === 'faltou')) return 'ok';
  return '';
}
function porDia() { const m = {}; ags().forEach(a => (m[a.data] = m[a.data] || []).push(a)); Object.values(m).forEach(l => l.sort((x, y) => (x.hora || '').localeCompare(y.hora || ''))); return m; }

function renderAgenda() {
  const m = porDia();
  const ano = calRef.getFullYear(), mes = calRef.getMonth();
  $('calTitulo').textContent = MESES[mes] + ' ' + ano;
  const ini = new Date(ano, mes, 1); ini.setDate(1 - ini.getDay());
  let h = DIAS.map(d => `<div class="sem">${d}</div>`).join('');
  const hj = hojeISO();
  for (let i = 0; i < 42; i++) {
    const d = new Date(ini); d.setDate(ini.getDate() + i);
    const k = iso(d), l = m[k] || [];
    if (i >= 35 && d.getMonth() !== mes) break;
    const cor = corDia(l), qt = l.filter(a => a.status !== 'cancelado').length;
    const ab = l.filter(emAberto).length;
    h += `<button class="dia ${d.getMonth() !== mes ? 'fora' : ''} ${k === hj ? 'hoje' : ''} ${cor} ${k === diaSel ? 'sel' : ''}" data-d="${k}">
      <span class="n">${d.getDate()}</span>${qt ? `<span class="qt">${qt}</span>` : ''}
      ${cor === 'ok' ? '<div class="icone">✓</div>' : ''}${ab ? `<div class="icone">💰${ab}</div>` : ''}
      ${l.filter(a => a.status !== 'cancelado').slice(0, 2).map(a => `<div class="mini">${esc(a.hora)} ${esc(a.cliente.split(' ')[0])}</div>`).join('')}
    </button>`;
  }
  $('cal').innerHTML = h;
  $('cal').querySelectorAll('.dia').forEach(b => b.onclick = () => { diaSel = b.dataset.d; renderAgenda(); abrirDia(diaSel); });

  const hoje = new Date(); const iniS = new Date(hoje); iniS.setDate(hoje.getDate() - hoje.getDay()); const fimS = new Date(iniS); fimS.setDate(iniS.getDate() + 6);
  const sI = iso(iniS), sF = iso(fimS), mI = iso(new Date(ano, mes, 1)), mF = iso(new Date(ano, mes + 1, 0));
  const res = (a, b) => {
    let liq = 0, prev = 0;
    ags().forEach(x => {
      if (x.status === 'concluido' && x.pag && dataReceb(x) >= a && dataReceb(x) <= b) liq += x.pag.liquido;
      else if (!estaFechado(x) && x.data >= a && x.data <= b) prev += totalServ(x);
    });
    return [liq, prev];
  };
  const [sl, sp] = res(sI, sF), [ml, mp] = res(mI, mF);
  $('rsSemLiq').textContent = brl(sl) + ' liquidado'; $('rsSemPrev').textContent = 'previsto ' + brl(sp);
  $('rsMesTit').textContent = MESES[mes].toUpperCase(); $('rsMesLiq').textContent = brl(ml) + ' liquidado'; $('rsMesPrev').textContent = 'previsto ' + brl(mp);

  $('selTitulo').textContent = '📋 ' + diaSem(diaSel) + ', ' + br(diaSel);
  $('selLista').innerHTML = linhasAt(m[diaSel] || []) || '<div class="vazio">Nenhum agendamento neste dia.</div>';
  ligarLinhas($('selLista'));

  const abertas = ags().filter(emAberto).sort((a, b) => (a.data + a.hora).localeCompare(b.data + b.hora));
  $('cardAbertas').classList.toggle('hidden', !abertas.length);
  $('qtAbertas').textContent = abertas.length;
  let ha = '', ult = '';
  abertas.forEach(a => { if (a.data !== ult) { ha += `<div class="muted" style="font-weight:700;margin:6px 0 4px">${diaSem(a.data)}, ${br(a.data)}</div>`; ult = a.data; } ha += linhasAt([a]); });
  $('listaAbertas').innerHTML = ha; ligarLinhas($('listaAbertas'));

  const am = new Date(); am.setDate(am.getDate() + 1); const amI = iso(am);
  $('lemTit').textContent = diaSem(amI) + ', ' + br(amI);
  const lem = (m[amI] || []).filter(a => !estaFechado(a));
  $('listaLembretes').innerHTML = lem.length ? lem.map(a => `<div class="linha-at"><span class="hora">${esc(a.hora)}</span><div class="info"><b>${esc(a.cliente)}</b><small>${esc(nomesServ(a))}</small></div>
      <button class="btn peq ${a.lembrete ? '' : 'pri'}" data-lem="${a.id}">${a.lembrete ? '✓ Enviado' : '💬 Lembrar'}</button></div>`).join('') : '<div class="vazio">Nenhum lembrete para amanhã.</div>';
  $('listaLembretes').querySelectorAll('[data-lem]').forEach(b => b.onclick = () => abrirWhats(achar(b.dataset.lem), 'lembrete'));

  const fut = Object.keys(m).filter(k => k > hojeISO() && m[k].some(a => a.status !== 'cancelado')).sort()[0];
  $('listaProximo').innerHTML = fut ? `<div class="muted" style="font-weight:700;margin-bottom:6px">${diaSem(fut)}, ${br(fut)}</div>` + linhasAt(m[fut].filter(a => a.status !== 'cancelado')) : '<div class="vazio">Nenhum agendamento futuro.</div>';
  ligarLinhas($('listaProximo'));
}
$('calAnt').onclick = () => { calRef.setMonth(calRef.getMonth() - 1); renderAgenda(); };
$('calProx').onclick = () => { calRef.setMonth(calRef.getMonth() + 1); renderAgenda(); };
$('calHoje').onclick = () => { calRef = new Date(); calRef.setDate(1); diaSel = hojeISO(); renderAgenda(); };
$('btnAgendarDia').onclick = () => abrirAgendamento(null, diaSel);
$('fab').onclick = () => abrirAgendamento(null, diaSel >= hojeISO() ? diaSel : hojeISO());

const achar = id => S.ag.find(a => a.id === id);
function linhasAt(lista) {
  return lista.map(a => {
    const conc = a.status === 'concluido', falt = a.status === 'faltou', canc = a.status === 'cancelado', fech = estaFechado(a);
    let sub = esc(nomesServ(a));
    if (a.veiculo || a.placa) sub += ' · ' + esc((a.veiculo || '') + ' ' + (a.placa || '')).trim();
    let tags = '';
    if (conc && a.pag) tags += `<span class="tag v">✓ ${V(a.pag.liquido)} líq.</span>`;
    if (conc && a.pag && ehAdm()) tags += `<span class="tag">${esc(a.pag.linhas.map(rotuloForma).join(' + '))}</span>`;
    if (falt) tags += '<span class="tag r">Faltou</span>';
    if (canc) tags += '<span class="tag r">Cancelado</span>';
    if (emAberto(a)) tags += '<span class="tag r">💰 Em aberto</span>';
    if (a.pronto) tags += '<span class="tag">🚗 Avisado</span>';
    const editar = ehAdm() ? '' : `
        <button class="ic ok ${conc ? 'marcado' : ''}" data-ok="${a.id}" ${fech ? 'disabled' : ''} title="Compareceu / pagar">✓</button>
        <button class="ic no ${falt ? 'marcado' : ''}" data-no="${a.id}" ${fech ? 'disabled' : ''} title="Não compareceu">✗</button>
        <button class="ic" data-ed="${a.id}" ${falt || canc ? 'disabled' : ''} title="${conc ? 'Editar valores e pagamento' : 'Editar'}">✏️</button>`;
    return `<div class="linha-at ${emAberto(a) ? 'aberta' : ''}">
      <span class="hora">${esc(a.hora)}</span>
      <div class="info"><b>${esc(a.cliente)}</b><small>${sub}</small>${tags ? '<div>' + tags + '</div>' : ''}</div>
      <div class="acoes">${editar}
        <button class="ic" data-wa="${a.id}" ${falt || canc ? 'disabled' : ''} title="Avisar que está pronto">🚗</button>
      </div></div>`;
  }).join('');
}
function ligarLinhas(el) {
  el.querySelectorAll('[data-ok]').forEach(b => b.onclick = () => abrirPagamento(achar(b.dataset.ok)));
  el.querySelectorAll('[data-no]').forEach(b => b.onclick = () => {
    const a = achar(b.dataset.no);
    if (!confirm(`Marcar ${a.cliente} como NÃO COMPARECEU?`)) return;
    a.status = 'faltou'; a.upd = agora(); fecharModal(); alterou();
  });
  el.querySelectorAll('[data-ed]').forEach(b => b.onclick = () => { const a = achar(b.dataset.ed); a.status === 'concluido' ? abrirPagamento(a) : abrirAgendamento(a); });
  el.querySelectorAll('[data-wa]').forEach(b => b.onclick = () => abrirWhats(achar(b.dataset.wa), 'pronto'));
}

/* ===== Modais ===== */
function modal(html) {
  $('modais').innerHTML = `<div class="modal" id="mdl"><div class="jan">${html}</div></div>`;
  $('mdl').addEventListener('click', e => { if (e.target.id === 'mdl') fecharModal(); });
  $('mdl').querySelectorAll('.x').forEach(b => b.onclick = fecharModal);
  return $('mdl');
}
function fecharModal() { $('modais').innerHTML = ''; }
document.addEventListener('keydown', e => { if (e.key === 'Escape') fecharModal(); });

function abrirDia(d) {
  const l = (porDia()[d] || []);
  const m = modal(`<div class="jan-topo"><h3>📅 ${diaSem(d)}, ${br(d)}</h3><button class="x">✕</button></div>
    <div class="muted" style="margin-bottom:8px">${ehAdm() ? '👁 Somente visualização · 🚗 avisar que está pronto' : '✓ compareceu/pagar · ✗ não compareceu · ✏️ editar · 🚗 avisar que está pronto'}</div>
    <div id="dLista">${linhasAt(l) || '<div class="vazio">Nenhum agendamento neste dia.</div>'}</div>
    ${ehAdm() ? '' : '<button class="btn pri full" id="dNovo">➕ Agendar neste dia</button>'}`);
  ligarLinhas(m);
  if (!ehAdm()) $('dNovo').onclick = () => abrirAgendamento(null, d);
}

/* ----- Agendamento ----- */
function opcoesServ(sel) { return S.cfg.servicos.map(s => `<option ${s.nome === sel ? 'selected' : ''}>${esc(s.nome)}</option>`).join('') + (sel && !S.cfg.servicos.some(s => s.nome === sel) ? `<option selected>${esc(sel)}</option>` : ''); }
function abrirAgendamento(a, dia) {
  if (ehAdm()) return;
  const novo = !a;
  a = a || { data: dia || hojeISO(), hora: '', cliente: '', tel: '', veiculo: '', placa: '', servicos: [{ nome: S.cfg.servicos[0]?.nome || '', valor: S.cfg.servicos[0]?.valor || 0 }], obs: '' };
  modal(`<div class="jan-topo"><h3>${novo ? '➕ Novo agendamento' : '✏️ Editar agendamento'}</h3><button class="x">✕</button></div>
    <label>Cliente</label><input id="aCli" value="${esc(a.cliente)}" autocomplete="off"><div id="aSug"></div>
    <div class="grid2">
      <div><label>Telefone (WhatsApp)</label><input id="aTel" inputmode="tel" value="${esc(a.tel)}" placeholder="(41) 99999-9999"></div>
      <div><label>Placa</label><input id="aPlaca" value="${esc(a.placa)}" style="text-transform:uppercase"></div>
    </div>
    <label>Veículo</label><input id="aVei" value="${esc(a.veiculo)}" placeholder="ex.: Onix prata">
    <div class="grid2">
      <div><label>Data</label><input type="date" id="aData" value="${a.data}"></div>
      <div><label>Horário</label><input type="time" id="aHora" value="${a.hora}"></div>
    </div>
    <label>Serviço(s)</label><div id="aServ"></div>
    <button class="btn peq" id="aAddServ">➕ Adicionar serviço</button>
    <div style="text-align:right;font-weight:800;margin-top:6px">Total: <span id="aTot"></span></div>
    <label>Observação</label><textarea id="aObs" rows="2">${esc(a.obs)}</textarea>
    <div class="erro" id="aErro"></div>
    <div class="row" style="margin-top:8px">
      <button class="btn pri" id="aSalvar" style="flex:1">💾 Salvar</button>
      ${novo ? '' : '<button class="btn perigo" id="aCanc">Cancelar agend.</button><button class="btn perigo" id="aDel">🗑</button>'}
    </div>`);
  let serv = (a.servicos || []).map(x => ({ ...x }));
  const desenha = () => {
    $('aServ').innerHTML = serv.map((s, i) => `<div class="serv-sel"><select data-i="${i}">${opcoesServ(s.nome)}</select>
      <input data-v="${i}" inputmode="decimal" value="${String(s.valor).replace('.', ',')}" style="width:100px">
      ${serv.length > 1 ? `<button class="ic no" data-r="${i}">✕</button>` : ''}</div>`).join('');
    $('aTot').textContent = brl(serv.reduce((t, s) => t + num(s.valor), 0));
    $('aServ').querySelectorAll('select').forEach(el => el.onchange = () => { const s = S.cfg.servicos.find(x => x.nome === el.value); serv[el.dataset.i] = { nome: el.value, valor: s ? s.valor : 0 }; desenha(); });
    $('aServ').querySelectorAll('[data-v]').forEach(el => el.oninput = () => { serv[el.dataset.v].valor = num(el.value); $('aTot').textContent = brl(serv.reduce((t, s) => t + num(s.valor), 0)); });
    $('aServ').querySelectorAll('[data-r]').forEach(el => el.onclick = () => { serv.splice(el.dataset.r, 1); desenha(); });
  };
  desenha();
  $('aAddServ').onclick = () => { const s = S.cfg.servicos[0] || { nome: '', valor: 0 }; serv.push({ nome: s.nome, valor: s.valor }); desenha(); };
  $('aCli').oninput = () => {
    const q = $('aCli').value.trim().toLowerCase();
    const l = q.length < 2 ? [] : vivos(S.clientes).filter(c => c.nome.toLowerCase().includes(q)).slice(0, 6);
    $('aSug').innerHTML = l.length ? '<div class="sugestoes">' + l.map(c => `<div data-c="${c.id}">${esc(c.nome)} <small class="muted">${esc(c.veiculo || '')} ${esc(c.placa || '')}</small></div>`).join('') + '</div>' : '';
    $('aSug').querySelectorAll('[data-c]').forEach(d => d.onclick = () => { const c = S.clientes.find(x => x.id === d.dataset.c); $('aCli').value = c.nome; $('aTel').value = c.tel || ''; $('aVei').value = c.veiculo || ''; $('aPlaca').value = c.placa || ''; $('aSug').innerHTML = ''; });
    const ex = vivos(S.clientes).find(c => c.nome.toLowerCase() === q);
    if (ex) { if (!$('aTel').value) $('aTel').value = ex.tel || ''; if (!$('aVei').value) $('aVei').value = ex.veiculo || ''; if (!$('aPlaca').value) $('aPlaca').value = ex.placa || ''; }
  };
  $('aSalvar').onclick = () => {
    const d = { cliente: $('aCli').value.trim(), tel: $('aTel').value.trim(), veiculo: $('aVei').value.trim(), placa: $('aPlaca').value.trim().toUpperCase(), data: $('aData').value, hora: $('aHora').value, servicos: serv.filter(s => s.nome), obs: $('aObs').value.trim() };
    if (!d.cliente || !d.data || !d.hora) { $('aErro').textContent = 'Preencha cliente, data e horário.'; return; }
    if (!d.servicos.length) { $('aErro').textContent = 'Escolha pelo menos um serviço.'; return; }
    const choque = ags().find(x => x.id !== a.id && x.data === d.data && x.hora === d.hora && x.status !== 'cancelado');
    if (choque && !confirm(`Já existe ${choque.cliente} às ${d.hora} neste dia. Agendar mesmo assim?`)) return;
    if (novo) { a = Object.assign({ id: uid(), status: 'pendente', por: USER }, d); S.ag.push(a); } else Object.assign(a, d);
    a.upd = agora();
    salvarCliente(d);
    diaSel = d.data; calRef = dt(d.data); calRef.setDate(1);
    alterou();
    if (novo) sucessoAgendamento(a); else fecharModal();
  };
  if (!novo) {
    $('aCanc').onclick = () => { if (confirm('Marcar este agendamento como CANCELADO?')) { a.status = 'cancelado'; a.upd = agora(); fecharModal(); alterou(); } };
    $('aDel').onclick = () => { if (confirm('Excluir este agendamento de vez?')) { a.del = true; a.upd = agora(); fecharModal(); alterou(); } };
  }
}
function salvarCliente(d) {
  let c = vivos(S.clientes).find(x => x.nome.toLowerCase() === d.cliente.toLowerCase());
  if (!c) { c = { id: uid(), nome: d.cliente }; S.clientes.push(c); }
  if (c.tel !== d.tel || c.veiculo !== d.veiculo || c.placa !== d.placa) { Object.assign(c, { tel: d.tel, veiculo: d.veiculo, placa: d.placa }); c.upd = agora(); }
  if (!c.upd) c.upd = agora();
}
function sucessoAgendamento(a) {
  modal(`<div class="sucesso"><div class="big">✅</div><h3>Horário marcado!</h3>
    <p><b>${esc(a.cliente)}</b><br>${diaSem(a.data)}, ${br(a.data)} às ${esc(a.hora)}<br>${esc(nomesServ(a))}</p></div>
    <div class="row"><button class="btn" id="sEnc" style="flex:1">Encerrar agendamento</button><button class="btn pri" id="sOutro" style="flex:1">➕ Agendar outro cliente</button></div>`);
  $('sEnc').onclick = fecharModal;
  $('sOutro').onclick = () => abrirAgendamento(null, a.data);
}

/* ----- Pagamento (✓ compareceu) ----- */
function abrirPagamento(a) {
  if (ehAdm()) return;
  const ed = a.status === 'concluido' && a.pag;
  const p = ed ? JSON.parse(JSON.stringify(a.pag)) : { valor: totalServ(a), desconto: 0, linhas: [{ forma: 'Pix', maq: 'mp', mod: 'Débito', valor: totalServ(a) }], dataPag: a.data };
  modal(`<div class="jan-topo"><h3>💰 ${ed ? 'Editar pagamento' : 'Confirmar atendimento'}</h3><button class="x">✕</button></div>
    <div class="muted"><b>${esc(a.cliente)}</b> · ${br(a.data)} ${esc(a.hora)}<br>${esc(nomesServ(a))}${a.placa ? ' · ' + esc(a.placa) : ''}</div>
    <div class="grid2">
      <div><label>Valor dos serviços (R$)</label><input id="pVal" inputmode="decimal" value="${String(p.valor).replace('.', ',')}"></div>
      <div><label>Desconto (R$)</label><input id="pDesc" inputmode="decimal" value="${String(p.desconto || 0).replace('.', ',')}"></div>
    </div>
    <label>Data do recebimento</label><input type="date" id="pData" value="${p.dataPag || a.data}">
    <label>Forma de pagamento</label>
    <div id="pLinhas"></div>
    <button class="btn peq" id="pDiv">➕ Dividir pagamento (outra forma)</button>
    <div class="resumo-pag" id="pRes"></div>
    <div id="pAviso"></div>
    <button class="btn pri full" id="pOk" style="margin-top:12px">✅ ${ed ? 'Salvar alterações' : 'Confirmar atendimento'}</button>`);
  const cobrado = () => r2(num($('pVal').value) - num($('pDesc').value));
  const desenha = () => {
    $('pLinhas').innerHTML = p.linhas.map((l, i) => `<div class="pag-lin">
      <div class="g">
        <div><label>Forma</label><select data-f="${i}">${['Pix', 'Dinheiro', 'Cartão'].map(f => `<option ${l.forma === f ? 'selected' : ''}>${f}</option>`).join('')}</select></div>
        <div><label>Valor (R$)</label><input data-v="${i}" inputmode="decimal" value="${String(l.valor).replace('.', ',')}"></div>
      </div>
      ${l.forma === 'Cartão' ? `<div class="g">
        <div><label>Maquininha</label><select data-m="${i}">${Object.entries(S.cfg.maq).map(([k, m]) => `<option value="${k}" ${l.maq === k ? 'selected' : ''}>${esc(m.nome)}</option>`).join('')}</select></div>
        <div><label>Modalidade</label><select data-o="${i}">${MODS.map(mo => `<option value="${mo}" ${l.mod === mo ? 'selected' : ''}>${mo} (${pct(S.cfg.maq[l.maq]?.taxas[mo])})</option>`).join('')}</select></div>
      </div>` : ''}
      ${p.linhas.length > 1 ? `<button class="btn peq perigo" data-r="${i}" style="margin-top:6px">Remover</button>` : ''}
    </div>`).join('');
    const L = $('pLinhas');
    L.querySelectorAll('[data-f]').forEach(el => el.onchange = () => { p.linhas[el.dataset.f].forma = el.value; desenha(); });
    L.querySelectorAll('[data-m]').forEach(el => el.onchange = () => { p.linhas[el.dataset.m].maq = el.value; desenha(); });
    L.querySelectorAll('[data-o]').forEach(el => el.onchange = () => { p.linhas[el.dataset.o].mod = el.value; resumo(); });
    L.querySelectorAll('[data-v]').forEach(el => el.oninput = () => { p.linhas[el.dataset.v].valor = num(el.value); resumo(); });
    L.querySelectorAll('[data-r]').forEach(el => el.onclick = () => { p.linhas.splice(el.dataset.r, 1); ajustaUltima(); desenha(); });
    resumo();
  };
  const ajustaUltima = () => { if (p.linhas.length === 1) p.linhas[0].valor = cobrado(); };
  const calc = () => {
    let taxas = 0;
    p.linhas.forEach(l => { l.taxaPct = l.forma === 'Cartão' ? taxaDe(l.maq, l.mod) : 0; l.taxa = r2(num(l.valor) * l.taxaPct / 100); taxas += l.taxa; });
    const soma = r2(p.linhas.reduce((s, l) => s + num(l.valor), 0));
    return { taxas: r2(taxas), soma, liq: r2(soma - taxas) };
  };
  const resumo = () => {
    const c = calc(), cob = cobrado();
    $('pRes').innerHTML = `<div><span>Cobrado do cliente</span><b>${brl(cob)}</b></div>
      ${p.linhas.filter(l => l.forma === 'Cartão').map(l => `<div><span>Taxa ${esc(rotuloForma(l))} (${pct(l.taxaPct)})</span><span>− ${brl(l.taxa)}</span></div>`).join('')}
      <div class="liq"><span>Líquido</span><span>${brl(c.liq)}</span></div>`;
    const semTaxa = p.linhas.some(l => l.forma === 'Cartão' && (S.cfg.maq[l.maq]?.taxas[l.mod] === null || S.cfg.maq[l.maq]?.taxas[l.mod] === ''));
    $('pAviso').innerHTML = (Math.abs(c.soma - cob) > 0.009 ? `<div class="aviso">⚠️ A soma das formas (${brl(c.soma)}) está diferente do valor cobrado (${brl(cob)}).</div>` : '') +
      (semTaxa ? '<div class="aviso">Esta modalidade está sem taxa cadastrada em 💲 Valores e taxas. Ela foi calculada como 0%.</div>' : '');
  };
  $('pVal').oninput = $('pDesc').oninput = () => { ajustaUltima(); const el = $('pLinhas').querySelector('[data-v]'); if (p.linhas.length === 1 && el) el.value = String(p.linhas[0].valor).replace('.', ','); resumo(); };
  $('pDiv').onclick = () => {
    const resto = r2(cobrado() - p.linhas.reduce((s, l) => s + num(l.valor), 0));
    p.linhas.push({ forma: 'Cartão', maq: 'mp', mod: 'Débito', valor: resto > 0 ? resto : 0 }); desenha();
  };
  desenha();
  $('pOk').onclick = () => {
    const c = calc(), cob = cobrado();
    if (cob < 0) { alert('O desconto é maior que o valor.'); return; }
    if (Math.abs(c.soma - cob) > 0.009 && !confirm(`A soma das formas (${brl(c.soma)}) é diferente do cobrado (${brl(cob)}). Salvar assim mesmo?`)) return;
    a.pag = { valor: r2(num($('pVal').value)), desconto: r2(num($('pDesc').value)), bruto: c.soma, taxas: c.taxas, liquido: c.liq, dataPag: $('pData').value || a.data,
      linhas: p.linhas.map(l => ({ forma: l.forma, maq: l.forma === 'Cartão' ? l.maq : '', mod: l.forma === 'Cartão' ? l.mod : '', valor: r2(num(l.valor)), taxaPct: l.taxaPct, taxa: l.taxa })) };
    a.status = 'concluido'; a.upd = agora(); a.fechadoPor = USER;
    fecharModal(); alterou();
  };
}

/* ----- WhatsApp ----- */
function preencherMsg(t, a) {
  return t.replace(/\{cliente\}/g, a.cliente.split(' ')[0]).replace(/\{data\}/g, diaSem(a.data) + ', ' + br(a.data)).replace(/\{hora\}/g, a.hora)
    .replace(/\{servicos\}/g, nomesServ(a)).replace(/\{veiculo\}/g, a.veiculo || 'carro').replace(/\{placa\}/g, a.placa ? '(' + a.placa + ')' : '').replace(/ +\n/g, '\n').replace(/  +/g, ' ');
}
function foneWa(t) { let d = String(t || '').replace(/\D/g, ''); if (!d) return ''; if (d.length <= 11) d = '55' + d; return d; }
function abrirWhats(a, tipo) {
  const txt = preencherMsg(tipo === 'pronto' ? S.cfg.msgPronto : S.cfg.msgLembrete, a);
  const fone = foneWa(a.tel);
  modal(`<div class="jan-topo"><h3>${tipo === 'pronto' ? '🚗 Avisar que está pronto' : '💬 Lembrete'}</h3><button class="x">✕</button></div>
    <div class="muted">${esc(a.cliente)} ${a.tel ? '· ' + esc(a.tel) : '· <b style="color:#d23b3b">sem telefone</b>'}</div>
    <textarea id="wTxt" rows="7" style="margin-top:8px">${esc(txt)}</textarea>
    <div class="row" style="margin-top:10px">
      <button class="btn" id="wCop" style="flex:1">📋 Copiar</button>
      <button class="btn pri" id="wAbr" style="flex:1" ${fone ? '' : 'disabled'}>💬 Abrir conversa</button>
      <button class="btn roxo" id="wComp" style="flex:1">📤 Compartilhar</button>
    </div>`);
  const marca = () => { if (ehAdm()) return; if (tipo === 'pronto') a.pronto = true; else a.lembrete = true; a.upd = agora(); alterou(); };
  $('wCop').onclick = async () => { try { await navigator.clipboard.writeText($('wTxt').value); } catch (e) { $('wTxt').select(); document.execCommand('copy'); } $('wCop').textContent = '✓ Copiado'; marca(); };
  $('wAbr').onclick = () => { window.open('https://wa.me/' + fone + '?text=' + encodeURIComponent($('wTxt').value), '_blank'); marca(); fecharModal(); };
  $('wComp').onclick = async () => { if (navigator.share) { try { await navigator.share({ text: $('wTxt').value }); marca(); fecharModal(); } catch (e) { } } else alert('Este aparelho não tem a opção Compartilhar. Use Copiar.'); };
}

/* ===== FINANCEIRO ===== */
function prepararFiltros() {
  const anos = new Set([new Date().getFullYear()]); ags().forEach(a => anos.add(+a.data.slice(0, 4)));
  $('fAno').innerHTML = '<option value="">Todos</option>' + [...anos].sort((a, b) => b - a).map(a => `<option ${a === new Date().getFullYear() ? 'selected' : ''}>${a}</option>`).join('');
  $('fMes').innerHTML = '<option value="">Todos</option>' + MESES.map((m, i) => `<option value="${pad(i + 1)}" ${i === new Date().getMonth() ? 'selected' : ''}>${m}</option>`).join('');
  $('fAno').onchange = $('fMes').onchange = renderFin;
  $('cxCat').innerHTML = CAT_ENT.map(c => `<option>${c}</option>`).join('');
  $('cxTipo').onchange = () => { $('cxCat').innerHTML = ($('cxTipo').value === 'entrada' ? CAT_ENT : CAT_SAI).map(c => `<option>${c}</option>`).join(''); };
  $('cxData').value = hojeISO();
}
function noPeriodo(d) { const a = $('fAno').value, m = $('fMes').value; return (!a || d.slice(0, 4) === a) && (!m || d.slice(5, 7) === m); }
function barras(obj, el) {
  const ent = Object.entries(obj).sort((a, b) => b[1] - a[1]); const max = Math.max(1, ...ent.map(e => e[1]));
  $(el).innerHTML = ent.length ? ent.map(([k, v]) => `<div class="lin"><div><span>${esc(k)}</span><b>${V(v)}</b></div><div class="barra"><i style="width:${(v / max * 100).toFixed(1)}%"></i></div></div>`).join('') : '<div class="vazio">Sem dados no período.</div>';
}
function renderFin() {
  const conc = ags().filter(a => a.status === 'concluido' && a.pag && noPeriodo(dataReceb(a))).sort((a, b) => dataReceb(b).localeCompare(dataReceb(a)));
  const prev = ags().filter(a => !estaFechado(a) && noPeriodo(a.data)).reduce((s, a) => s + totalServ(a), 0);
  let bruto = 0, taxas = 0, liq = 0, desc = 0; const pS = {}, pF = {}, pM = {}, pMes = {};
  conc.forEach(a => {
    bruto += a.pag.bruto; taxas += a.pag.taxas; liq += a.pag.liquido; desc += a.pag.desconto || 0;
    const tot = totalServ(a) || 1;
    (a.servicos || []).forEach(s => pS[s.nome] = (pS[s.nome] || 0) + a.pag.liquido * num(s.valor) / tot);
    a.pag.linhas.forEach(l => {
      const lq = l.valor - (l.taxa || 0);
      pF[rotuloForma(l)] = (pF[rotuloForma(l)] || 0) + lq;
      if (l.forma === 'Cartão') { const n = S.cfg.maq[l.maq]?.nome || l.maq; pM[n] = (pM[n] || 0) + l.valor; }
    });
  });
  const anoF = $('fAno').value;
  ags().filter(a => a.status === 'concluido' && a.pag && (!anoF || dataReceb(a).startsWith(anoF))).forEach(a => { const k = MESES[+dataReceb(a).slice(5, 7) - 1].slice(0, 3) + '/' + dataReceb(a).slice(2, 4); pMes[k] = (pMes[k] || 0) + a.pag.liquido; });
  const cx = vivos(S.caixa).filter(c => noPeriodo(c.data));
  const desp = cx.filter(c => c.tipo === 'saida').reduce((s, c) => s + c.valor, 0);
  const outras = cx.filter(c => c.tipo === 'entrada').reduce((s, c) => s + c.valor, 0);
  const faltas = ags().filter(a => a.status === 'faltou' && noPeriodo(a.data)).length;
  $('kpis').innerHTML = [
    ['💵 Bruto (cobrado)', V(bruto), ''], ['🏧 Taxas maquininha', V(taxas), 'verm'], ['✅ Líquido', V(liq), 'verde'], ['🔮 Previsto', V(prev), 'roxo'],
    ['🚗 Carros atendidos', conc.length, ''], ['🎯 Ticket médio', V(conc.length ? bruto / conc.length : 0), ''], ['📤 Despesas', V(desp), 'verm'], ['📈 Resultado', V(liq + outras - desp), liq + outras - desp >= 0 ? 'verde' : 'verm'],
    ['🏷 Descontos dados', V(desc), ''], ['❌ Faltas', faltas, ''], ['➕ Outras entradas', V(outras), ''], ['💰 Em aberto', ags().filter(emAberto).length, 'verm']
  ].map(([t, v, c]) => `<div class="kpi ${c}"><small>${t}</small><b>${v}</b></div>`).join('');
  barras(pS, 'porServico'); barras(pF, 'porForma'); barras(pM, 'porMaq'); barras(pMes, 'porMes');
  $('qtFin').textContent = conc.length;
  $('tabFin').innerHTML = '<tr><th>Data</th><th>Cliente / veículo</th><th>Serviço(s)</th><th>Pagamento</th><th class="num">Cobrado</th><th class="num">Taxa</th><th class="num">Líquido</th></tr>' +
    (conc.map(a => `<tr><td>${brCurto(dataReceb(a))}</td><td>${esc(a.cliente)}<br><small class="muted">${esc(a.veiculo || '')} ${esc(a.placa || '')}</small></td><td>${esc(nomesServ(a))}</td>
      <td>${a.pag.linhas.map(l => esc(rotuloForma(l))).join('<br>')}</td><td class="num">${V(a.pag.bruto)}</td><td class="num">${V(a.pag.taxas)}</td><td class="num"><b>${V(a.pag.liquido)}</b></td></tr>`).join('') || '<tr><td colspan="7" class="vazio">Nenhum atendimento concluído no período.</td></tr>');
}
$('btnCsv').onclick = () => {
  const conc = ags().filter(a => a.status === 'concluido' && a.pag && noPeriodo(dataReceb(a)));
  const c = v => '"' + String(v ?? '').replace(/"/g, '""') + '"';
  const n = v => String(r2(v)).replace('.', ',');
  const lin = [['Data', 'Cliente', 'Telefone', 'Veículo', 'Placa', 'Serviços', 'Valor', 'Desconto', 'Pagamento', 'Cobrado', 'Taxa', 'Líquido'].map(c).join(';')];
  conc.forEach(a => lin.push([br(dataReceb(a)), a.cliente, a.tel, a.veiculo, a.placa, nomesServ(a), n(a.pag.valor), n(a.pag.desconto), a.pag.linhas.map(rotuloForma).join(' + '), n(a.pag.bruto), n(a.pag.taxas), n(a.pag.liquido)].map(c).join(';')));
  baixar('EstettiCar_financeiro_' + hojeISO() + '.csv', '\ufeff' + lin.join('\r\n'), 'text/csv;charset=utf-8');
};
function baixar(nome, conteudo, tipo) { const b = new Blob([conteudo], { type: tipo }); const u = URL.createObjectURL(b); const l = document.createElement('a'); l.href = u; l.download = nome; document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 1000); }

/* ===== CAIXA ===== */
function movimentos() {
  const m = vivos(S.caixa).map(c => ({ ...c, auto: false }));
  ags().filter(a => a.status === 'concluido' && a.pag).forEach(a => m.push({ id: 'ag-' + a.id, data: dataReceb(a), tipo: 'entrada', cat: 'Atendimento', desc: a.cliente + ' – ' + nomesServ(a), valor: a.pag.liquido, auto: true }));
  return m.sort((a, b) => b.data.localeCompare(a.data) || (b.upd || 0) - (a.upd || 0));
}
const sinal = c => c.tipo === 'saida' ? -c.valor : c.valor;
function renderCaixa() {
  const mv = movimentos();
  const saldo = (S.cfg.saldoInicial || 0) + mv.reduce((s, c) => s + sinal(c), 0);
  const mesesSet = new Set(mv.map(c => c.data.slice(0, 7))); mesesSet.add(hojeISO().slice(0, 7));
  const atual = $('cxMes').value || hojeISO().slice(0, 7);
  $('cxMes').innerHTML = '<option value="todos">Todos</option>' + [...mesesSet].sort().reverse().map(k => `<option value="${k}" ${k === atual ? 'selected' : ''}>${MESES[+k.slice(5) - 1]} ${k.slice(0, 4)}</option>`).join('');
  $('cxMes').onchange = renderCaixa;
  const sel = $('cxMes').value;
  const doMes = mv.filter(c => sel === 'todos' || c.data.startsWith(sel));
  const ent = doMes.filter(c => c.tipo === 'entrada' || (c.tipo === 'ajuste' && c.valor > 0)).reduce((s, c) => s + Math.abs(c.valor), 0);
  const sai = doMes.filter(c => c.tipo === 'saida' || (c.tipo === 'ajuste' && c.valor < 0)).reduce((s, c) => s + Math.abs(c.valor), 0);
  $('kpisCaixa').innerHTML = `<div class="kpi verde"><small>💰 Saldo em caixa</small><b>${V(saldo)}</b></div>
    <div class="kpi"><small>⬆ Entradas no período</small><b>${V(ent)}</b></div>
    <div class="kpi verm"><small>⬇ Saídas no período</small><b>${V(sai)}</b></div>
    <div class="kpi roxo"><small>📊 Resultado no período</small><b>${V(ent - sai)}</b></div>`;
  $('tabCaixa').innerHTML = '<tr><th>Data</th><th>Descrição</th><th>Categoria</th><th class="num">Valor</th><th></th></tr>' +
    (doMes.map(c => `<tr><td>${brCurto(c.data)}</td><td>${esc(c.desc || '')}${c.auto ? ' <span class="tag v">auto</span>' : ''}</td><td>${esc(c.cat || (c.tipo === 'ajuste' ? 'Ajuste de saldo' : ''))}</td>
      <td class="num" style="color:${sinal(c) < 0 ? 'var(--verm)' : 'var(--verde)'}">${sinal(c) < 0 ? '−' : '+'} ${V(Math.abs(c.valor))}</td>
      <td>${c.auto || ehAdm() ? '' : `<button class="ic no" data-dc="${c.id}" title="Excluir">🗑</button>`}</td></tr>`).join('') || '<tr><td colspan="5" class="vazio">Nenhum movimento.</td></tr>');
  $('tabCaixa').querySelectorAll('[data-dc]').forEach(b => b.onclick = () => { if (!confirm('Excluir este lançamento?')) return; const c = S.caixa.find(x => x.id === b.dataset.dc); c.del = true; c.upd = agora(); alterou(); });
}
$('cxSalvar').onclick = () => {
  const v = num($('cxValor').value);
  if (v <= 0) { alert('Informe o valor.'); return; }
  S.caixa.push({ id: uid(), tipo: $('cxTipo').value, data: $('cxData').value || hojeISO(), cat: $('cxCat').value, desc: $('cxDesc').value.trim() || $('cxCat').value, valor: r2(v), upd: agora(), por: USER });
  $('cxValor').value = ''; $('cxDesc').value = ''; alterou();
};
$('cxAjuste').onclick = () => {
  const saldo = (S.cfg.saldoInicial || 0) + movimentos().reduce((s, c) => s + sinal(c), 0);
  const r = prompt('Saldo atual no painel: ' + brl(saldo) + '\nQuanto tem de verdade no caixa agora? (R$)');
  if (r === null) return;
  const dif = r2(num(r) - saldo); if (!dif) return;
  S.caixa.push({ id: uid(), tipo: 'ajuste', data: hojeISO(), cat: 'Ajuste de saldo', desc: 'Ajuste de saldo (' + brl(saldo) + ' → ' + brl(num(r)) + ')', valor: dif, upd: agora(), por: USER });
  alterou();
};

/* ===== VALORES E TAXAS ===== */
function mudouCfg() { S.cfg.upd = agora(); alterou(); }
function renderValores() {
  const sj = S.cfg.senhaJoao;
  $('infoUsuarios').innerHTML = `<b>ADM</b> – somente visualização (senha no config.js, linha 6).<br>
    <b>João Paulo</b> – ${sj ? 'senha própria criada em ' + new Date(sj.em).toLocaleDateString('pt-BR') + '.' : '<span style="color:var(--verm)">ainda não criou a senha</span> (entra com a senha inicial e cria a dele no primeiro acesso).'}`;
  $('btnResetJoao').disabled = !sj;

  $('listaServicos').innerHTML = S.cfg.servicos.map((s, i) => `<div class="serv-lin"><input data-sn="${i}" value="${esc(s.nome)}"><input data-sv="${i}" inputmode="decimal" value="${String(s.valor).replace('.', ',')}"><button class="ic no edita" data-sd="${i}" title="Remover">✕</button></div>`).join('');
  const L = $('listaServicos');
  L.querySelectorAll('[data-sn]').forEach(el => el.onchange = () => { if (el.value.trim()) { S.cfg.servicos[el.dataset.sn].nome = el.value.trim(); mudouCfg(); } });
  L.querySelectorAll('[data-sv]').forEach(el => el.onchange = () => { S.cfg.servicos[el.dataset.sv].valor = r2(num(el.value)); mudouCfg(); });
  L.querySelectorAll('[data-sd]').forEach(el => el.onclick = () => { if (confirm('Remover o serviço "' + S.cfg.servicos[el.dataset.sd].nome + '"? Os atendimentos já feitos não mudam.')) { S.cfg.servicos.splice(el.dataset.sd, 1); mudouCfg(); } });

  const tabTaxas = k => `<div class="tx-grid">${MODS.map(m => `<div><label>${m}</label><input data-tx="${k}|${m}" inputmode="decimal" value="${S.cfg.maq[k].taxas[m] === null || S.cfg.maq[k].taxas[m] === undefined ? '' : String(S.cfg.maq[k].taxas[m]).replace('.', ',')}" placeholder="—"></div>`).join('')}</div>`;
  $('cardMaqMP').innerHTML = `<h3>🏧 Maquininha Mercado Pago (Point)</h3>
    <div class="muted">Taxas em %, Mastercard/Visa, recebimento na hora. O Mercado Pago muda a taxa conforme o faturamento do mês anterior.</div>
    <div class="row edita" style="margin:10px 0"><select id="mpFaixa" style="flex:1">${Object.entries(TAB_MP).map(([k, f]) => `<option value="${k}" ${S.cfg.maq.mp.faixa === k ? 'selected' : ''}>${f.nome}</option>`).join('')}</select>
    <button class="btn roxo" id="mpAplicar">Aplicar tabela</button></div>${tabTaxas('mp')}`;
  $('cardMaqSic').innerHTML = `<h3>🏧 Maquininha Sicredi</h3>
    <div class="muted">O Sicredi não publica tabela: a taxa é negociada com a cooperativa. Os valores abaixo são uma <b>referência</b> (simulação para R$ 5 mil/mês). Troque pelas taxas do seu contrato.</div>
    <div class="row edita" style="margin:10px 0"><button class="btn roxo" id="sicRef">Usar referência</button><button class="btn" id="sicLimpar">Limpar taxas</button></div>${tabTaxas('sicredi')}`;
  document.querySelectorAll('[data-tx]').forEach(el => el.onchange = () => { const [k, m] = el.dataset.tx.split('|'); S.cfg.maq[k].taxas[m] = el.value.trim() === '' ? null : num(el.value); if (k === 'mp') S.cfg.maq.mp.faixa = 'manual'; mudouCfg(); });
  $('mpAplicar').onclick = () => { const k = $('mpFaixa').value; if (!confirm('Aplicar a tabela "' + TAB_MP[k].nome + '"? Os atendimentos já fechados não mudam.')) return; S.cfg.maq.mp.taxas = tabObj(TAB_MP[k].t); S.cfg.maq.mp.faixa = k; mudouCfg(); };
  $('sicRef').onclick = () => { if (confirm('Usar as taxas de referência do Sicredi?')) { S.cfg.maq.sicredi.taxas = tabObj(TAB_SIC); mudouCfg(); } };
  $('sicLimpar').onclick = () => { if (confirm('Deixar todas as taxas do Sicredi em branco?')) { S.cfg.maq.sicredi.taxas = tabObj(MODS.map(() => null)); mudouCfg(); } };

  if (document.activeElement !== $('msgLem')) $('msgLem').value = S.cfg.msgLembrete;
  if (document.activeElement !== $('msgPronto')) $('msgPronto').value = S.cfg.msgPronto;
  // ADM: campos travados
  $('pg-valores').querySelectorAll('#listaServicos input, #cardMaqMP input, #cardMaqSic input, #msgLem, #msgPronto').forEach(el => el.disabled = ehAdm());
  const conf = ls.get('github', {});
  $('infoAparelho').innerHTML = modoLocal ? 'Modo <b>só neste aparelho</b>: os dados não sincronizam.' : `Sincronizando com <b>${esc(conf.user)}/${esc(conf.repo)}</b> · arquivo ${esc(ARQUIVO_DADOS)}<br>Versão do painel: ${VERSAO_APP}`;
}
$('addServ').onclick = () => {
  const n = $('novoServNome').value.trim(); if (!n) return;
  if (S.cfg.servicos.some(s => s.nome.toLowerCase() === n.toLowerCase())) { alert('Esse serviço já existe.'); return; }
  S.cfg.servicos.push({ nome: n, valor: r2(num($('novoServValor').value)) }); $('novoServNome').value = ''; $('novoServValor').value = ''; mudouCfg();
};
$('salvarMsgs').onclick = () => { S.cfg.msgLembrete = $('msgLem').value; S.cfg.msgPronto = $('msgPronto').value; mudouCfg(); alert('Mensagens salvas.'); };
$('btnBackup').onclick = () => { const c = JSON.parse(JSON.stringify(S)); delete c.cfg.senhaJoao; baixar('EstettiCar_backup_' + hojeISO() + '.json', JSON.stringify(c, null, 1), 'application/json'); };
$('btnDesconectar').onclick = () => {
  if (!modoLocal && ls.get('pend', false) && !confirm('Há alterações ainda não enviadas ao GitHub. Desconectar mesmo assim? Elas ficam só neste aparelho.')) return;
  if (!confirm('Desconectar este aparelho? Na próxima entrada será pedido o token de novo.')) return;
  ls.del('github'); ls.del('sessao'); location.reload();
};

iniciar();
