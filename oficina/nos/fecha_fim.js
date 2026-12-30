// 🏁 CONFERIR O FECHAMENTO: se um grupo não fechou, tenta de novo a cada meia hora e avisa você uma vez só (1 hora depois da hora marcada)
const I = $('🔒 Já está na hora?').all().map(i => i.json), nome = { cronologica: 'ordem cronológica', alfabetica: 'ordem alfabética' };
const R = $input.all().map((i, k) => { const par = Array.isArray(i.pairedItem) ? i.pairedItem[0] : i.pairedItem, g = I[par && par.item !== undefined ? par.item : k] || {}; return { plano: g.plano, atraso_min: g.atraso_min, fechou: !i.json.error, erro: String(i.json.error || '').replace(/\s*\[line \d+[^\]]*\]\s*$/, '') }; });
const ruins = R.filter(r => !r.fechou);
if (ruins.some(r => r.atraso_min >= 60 && r.atraso_min < 90)) throw new Error('Não consegui fechar o grupo da ' + ruins.map(r => `${nome[r.plano]} (${r.erro})`).join(' e o da ') + '. Continuo tentando a cada meia hora. Se preferir, feche pelo celular');
return R.map(json => ({ json }));
