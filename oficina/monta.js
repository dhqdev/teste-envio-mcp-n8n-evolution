// lê os roteiros e devolve as cenas prontas para o motor
const fs = require('fs'), P = __dirname; const blocos = f => fs.readFileSync(f, 'utf8').split(/^# /m).slice(1).map(b => { const [cab, ...r] = b.trim().split('\n'); return { cab: cab.split('|').map(q => q.trim()), corpo: r.map(q => q.trim()).filter(Boolean) }; });
const arqs = p => fs.readdirSync(P + '/roteiros').filter(f => f.startsWith(p)).sort().map(f => P + '/roteiros/' + f);
const LIVRO = { Gn: 'Gênesis', Êx: 'Êxodo', Lv: 'Levítico', Nm: 'Números', Dt: 'Deuteronômio', Js: 'Josué', Jz: 'Juízes', Rt: 'Rute', '1Sm': '1 Samuel', '2Sm': '2 Samuel', '1Rs': '1 Reis', '2Rs': '2 Reis', '1Cr': '1 Crônicas', '2Cr': '2 Crônicas', Ed: 'Esdras', Ne: 'Neemias', Et: 'Ester', Jó: 'Jó', Sl: 'Salmo', Pv: 'Provérbios', Ec: 'Eclesiastes', Ct: 'Cantares', Is: 'Isaías', Jr: 'Jeremias', Lm: 'Lamentações', Ez: 'Ezequiel', Dn: 'Daniel', Os: 'Oseias', Jl: 'Joel', Am: 'Amós', Ob: 'Obadias', Jn: 'Jonas', Mq: 'Miqueias', Na: 'Naum', Hc: 'Habacuque', Sf: 'Sofonias', Ag: 'Ageu', Zc: 'Zacarias', Ml: 'Malaquias', Mt: 'Mateus', Mc: 'Marcos', Lc: 'Lucas', Jo: 'João', At: 'Atos', Rm: 'Romanos', '1Co': '1 Coríntios', '2Co': '2 Coríntios', Gl: 'Gálatas', Ef: 'Efésios', Fp: 'Filipenses', Cl: 'Colossenses', '1Ts': '1 Tessalonicenses', '2Ts': '2 Tessalonicenses', '1Tm': '1 Timóteo', '2Tm': '2 Timóteo', Tt: 'Tito', Fm: 'Filemom', Hb: 'Hebreus', Tg: 'Tiago', '1Pe': '1 Pedro', '2Pe': '2 Pedro', '1Jo': '1 João', '2Jo': '2 João', '3Jo': '3 João', Jd: 'Judas', Ap: 'Apocalipse' };
const etiqueta = ref => { const m = ref.match(/^(\S+) (.+)$/); return m && LIVRO[m[1]] ? `${LIVRO[m[1]]} ${m[2]}` : ''; };
// segunda parte da abertura: igual para todas as semanas, com 4 jeitos que se revezam
const ABRE = [
  "[cena sala; =turma@50,-6; *celular@50,40x.9; ~balao1@20,37x.9; ~balao2@80,35x.9; g:HOJE O GRUPO ABRE] Tudo isso a gente *leu* nesta semana! E hoje o grupo vai ser *aberto* pra gente conversar. [turma.festa; !:BORA LEMBRAR?] Bora *lembrar*?",
  "[cena festa; =turma@50,-6.acena; *calendario@50,39.5x1.05; g:HOJE O GRUPO ABRE] Tudo isso estava na nossa *leitura*! E, como hoje é sábado, o grupo vai ser *aberto* pra conversa. [turma.festa; ~balao1@18,44x.8; ~balao2@84,42x.8; !:VEM VER!] Vem *relembrar* comigo!",
  "[cena sala; =vovo@22.acena; =menino_hoje@40; =papai@60.acena; =menina_hoje@80; *celular@50,39x.85; g:HOJE O GRUPO ABRE] Foi isso que a gente *leu* nesta semana! E hoje o grupo vai ser *aberto*, pra todo mundo conversar. [vovo.festa; papai.festa; menino_hoje.festa; menina_hoje.festa; ~balao1@20,41x.85; ~balao2@80,39x.85] *Bora* lá?",
  "[cena festa; =vovozinho@20.acena; =moca_hoje@40.acena; =jovem_hoje@60.acena; =mamae@80.acena; *biblia_aberta@50,-330x1.2; g:HOJE O GRUPO ABRE] Isso tudo está na leitura desta *semana*! E hoje o grupo vai ser *aberto* pra falar sobre ela. [vovozinho.festa; moca_hoje.festa; jovem_hoje.festa; mamae.festa; ~balao1@18,40x.85; ~balao2@84,38x.85; !:SE PREPARA!] Vamos *relembrar*?"
];
// quem aparece pensando na hora da pergunta: no roteiro da semana isso é escrito como @@
const QUEM = [
  "cena sala; =turma@50,-6.pensa; ~balao1@20,41; ~balao3@80,39",
  "cena casa; =vovo@20.pensa; =menino_hoje@40.pensa; =mamae@60.pensa; =papai@81.pensa; ~balao2@28,41; ~balao1@74,39",
  "cena campo; =jovem_hoje@24.pensa; =moca_hoje@46.pensa; =vovozinho@70.pensa; =menina_hoje@88.pensa; ~balao3@34,41; ~balao2@80,39",
  "cena sala; =papai@20.pensa; =menina_hoje@39.pensa; =vovo@60.pensa; =jovem_hoje@81.pensa; ~balao1@30,41; ~balao2@72,39"
];
// título da semana em letra normal (vira o nome do arquivo no Drive): só a 1ª letra e os nomes próprios em maiúscula
const NOMES = 'Ageu Atos Belém Davi Deus Egito Elias Eliseu Ester Ezequiel Isaías Jeremias Jesus João Jonas Jordão José Jó Rute Salomão Samuel Sansão Saul Senhor'.split(' ');
const frase = t => t.toLowerCase().replace(/\p{L}+/gu, w => NOMES.find(n => n.toLowerCase() === w) || w).replace(/\p{L}/u, w => w.toUpperCase());
const cenas = {}; for (const f of arqs('cenas_')) for (const { cab: [ref, peso, fundo], corpo } of blocos(f)) { if (cenas[ref]) console.error('repetida:', ref); cenas[ref] = { ref, peso: +peso, fundo, etiqueta: etiqueta(ref), roteiro: corpo.join(' ') }; }
const semanas = []; for (const f of arqs('semanas_')) for (const { cab: [id, titulo, musica, lista], corpo } of blocos(f)) { const [pl, n] = id.split(' '), T = titulo.split('/').map(q => q.trim()), pega = k => { const l = corpo.find(q => q.startsWith(k + ':')); if (!l) { console.error(id, 'sem', k); return { fundo: 'campo', roteiro: '' }; } const m = l.slice(2).match(/^\s*(\w+)\s*\|\s*(.*)$/); return { fundo: m[1], roteiro: m[2] }; };
  const A = pega('A'), Pq = pega('P'), i = +n + (pl === 'a' ? 2 : 0), cart = `v:${T[0]}; ${T[1] ? 'a:' + T[1] : ''}`.replace(/; $/, '');
  const gancho = A.roteiro.replace('[', `[${cart}; `); semanas.push({ gancho, plano: pl === 'c' ? 'cronologica' : 'alfabetica', semana: +n, titulo: frase(T.join(' ')), musica, cenas: lista.split(';').map(q => q.trim()).filter(Boolean), abertura: { ref: 'ABERTURA', fundo: A.fundo, etiqueta: 'Resumo da semana ' + n, roteiro: gancho + ' ' + ABRE[i % 4] }, pergunta: { ref: 'PERGUNTA', fundo: Pq.fundo, etiqueta: 'Pergunta da semana', roteiro: Pq.roteiro.replace('@@', QUEM[i % 4]) }, final: 'FINAL ' + (i % 4 + 1) }); }
const lista = s => [s.abertura, ...s.cenas.map(r => cenas[r] || (console.error('FALTA', r, 'na semana', s.plano, s.semana), null)).filter(Boolean), s.pergunta, cenas[s.final] || cenas['FINAL 1']];
module.exports = { cenas, semanas, lista, blocos, arqs, etiqueta, LIVRO, P };
