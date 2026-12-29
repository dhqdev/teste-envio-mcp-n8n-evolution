// ✅ CONFERIR A CENA: tira o vídeo da página e guarda como arquivo (não pesa na memória do n8n)
const c = $('📥 Recebe uma cena').first().json;
const html = String($input.first().json.data || '');
const m = html.match(/<pre id="resultado">([\s\S]*?)<\/pre>/);
if (!m) throw new Error(`A cena ${c.ref} não terminou de ser filmada`);
const r = JSON.parse(m[1].replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&'));
if (!r.ok) throw new Error(`A cena ${c.ref} falhou: ${r.erro || 'sem detalhes'}`);
if (!r.dados || !r.tam || r.tam.length < 24) throw new Error(`A cena ${c.ref} veio vazia`);
const parte = await this.helpers.prepareBinaryData(Buffer.from(JSON.stringify({ avcC: r.avcC, tam: r.tam, chaves: r.chaves, dados: r.dados })), `cena_${c.ordem}.json`, 'application/json');
return [{ json: { plano: c.plano, semana: c.semana, titulo: c.titulo, comecou: c.comecou, ordem: c.ordem, total: c.total, ref: c.ref, fala: c.fala, dur: r.info.dur, capa: r.info.capa || 0, vozes: r.info.vozes, sons: c.sons, som: c.som, musica: c.musica, sem_pintura: c.sem_pintura,
  kb: r.info.kb, quadros: r.info.quadros, ms_por_quadro: r.info.por_quadro, segundos: +(r.info.total / 1000).toFixed(1), memoria_mb: r.info.heap },
  binary: { parte, voz: $('🧩 Montar a página').first().binary.voz } }];
