// ✅ CONFERIR A TRILHA e devolver junto com as cenas
const c = $('📥 Recebe uma cena').first();
const m = String($input.first().json.data || '').match(/<pre id="resultado">([\s\S]*?)<\/pre>/);
if (!m) throw new Error('A trilha não terminou de ser mixada');
const r = JSON.parse(m[1].replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&'));
if (!r.ok || !r.dados) throw new Error('A trilha falhou: ' + (r.erro || 'sem detalhes'));
const { info, ...som } = r, binary = {};
for (const k in c.binary) if (k.startsWith('parte_')) binary[k] = c.binary[k];
binary.trilha = await this.helpers.prepareBinaryData(Buffer.from(JSON.stringify(som)), 'trilha.json', 'application/json');
const { vozes, toques, lugar, ...resto } = c.json;
return [{ json: { ...resto, trilha: info }, binary }];
