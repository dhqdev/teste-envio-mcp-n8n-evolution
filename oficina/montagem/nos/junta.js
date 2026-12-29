// 🎬 JUNTAR TUDO: cola as cenas e a trilha num vídeo MP4 só (sem recomprimir, por isso é rápido e leve)
const saida = [];
for (const [i, item] of $input.all().entries()) {
  const c = item.json, ler = async n => JSON.parse((await this.helpers.getBinaryDataBuffer(i, n)).toString('utf8'));
  const partes = []; for (const k of Object.keys(item.binary).filter(k => k.startsWith('parte_')).sort()) partes.push(await ler(k));
  const mp4 = juntaMP4(partes, await ler('trilha'), 720, 1280, 24), quadros = partes.reduce((a, p) => a + p.tam.length, 0);
  if (mp4.length < 500000 || mp4.toString('latin1', 4, 8) !== 'ftyp') throw new Error('O vídeo saiu com problema');
  const nome = `Semana ${String(c.semana).padStart(2, '0')} - ${c.plano === 'cronologica' ? 'Cronológica' : 'Alfabética'} - ${c.titulo}.mp4`.replace(/[\\/:*?"<>|]/g, '');
  saida.push({ json: { nome, plano: c.plano, semana: c.semana, titulo: c.titulo, duracao_s: +(quadros / 24).toFixed(1), tamanho_mb: +(mp4.length / 1048576).toFixed(2), cenas: c.cenas, faltaram: c.faltaram, sem_pintura: (c.sem_pintura || []).join('; '),
    minutos_para_fazer: +((Date.now() - c.comecou) / 60000).toFixed(1), segundos_filmando: c.segundos_filmando, memoria_mb: c.memoria_mb }, binary: { data: await this.helpers.prepareBinaryData(mp4, nome, 'video/mp4') } });
}
return saida;

// JUNTA TUDO: cola os pedaços de vídeo (H.264) e a trilha (AAC) num MP4 só, sem recomprimir nada
function juntaMP4(partes, som, W, H, fps) {
  const u32 = n => { const b = Buffer.alloc(4); b.writeUInt32BE(n >>> 0); return b; }, u16 = n => { const b = Buffer.alloc(2); b.writeUInt16BE(n & 65535); return b; }, z = n => Buffer.alloc(n);
  const cx = (t, ...p) => { const c = Buffer.concat(p); return Buffer.concat([u32(c.length + 8), Buffer.from(t, 'latin1'), c]); }, cheia = (t, v, f, ...p) => cx(t, Buffer.from([v, f >> 16 & 255, f >> 8 & 255, f & 255]), ...p);
  const matriz = Buffer.concat([65536, 0, 0, 0, 65536, 0, 0, 0, 0x40000000].map(u32)), ESC = fps * 512, DQ = 512;
  // vídeo: uma descrição (avcC) para cada configuração diferente
  const descs = [], tam = [], chaves = [], trechos = [], dados = []; let q = 0;
  for (const p of partes) { let d = descs.findIndex(x => x === p.avcC); if (d < 0) { descs.push(p.avcC); d = descs.length - 1; } trechos.push({ n: p.tam.length, d: d + 1 }); for (const c of p.chaves) chaves.push(q + c + 1); for (const t of p.tam) tam.push(t); q += p.tam.length; dados.push(Buffer.from(p.dados, 'base64')); }
  const durV = tam.length / fps, durA = som ? som.tam.length * 1024 / som.taxa : 0, dur = Math.max(durV, durA), MS = 1000;
  const avc1 = d => cx('avc1', z(6), u16(1), z(16), u16(W), u16(H), u32(0x480000), u32(0x480000), z(4), u16(1), z(32), u16(24), u16(0xffff), cx('avcC', Buffer.from(d, 'base64')), cx('colr', Buffer.from('nclx'), u16(1), u16(1), u16(1), Buffer.from([0])));
  const esds = asc => { const t = (n, ...p) => { const c = Buffer.concat(p); return Buffer.concat([Buffer.from([n, c.length]), c]); }; return cheia('esds', 0, 0, t(3, u16(2), Buffer.from([0]), t(4, Buffer.from([0x40, 0x15, 0, 0, 0]), u32(som.bitrate), u32(som.bitrate), t(5, asc)), t(6, Buffer.from([2])))); };
  const monta = (offV, offA) => {
    const stsc = [], stco = []; let o = offV, i = 0; trechos.forEach((t, k) => { stsc.push(Buffer.concat([u32(k + 1), u32(t.n), u32(t.d)])); stco.push(u32(o)); for (let j = 0; j < t.n; j++) o += tam[i++]; });
    const trakV = cx('trak', cheia('tkhd', 0, 3, z(8), u32(1), z(4), u32(durV * MS), z(8), u16(0), u16(0), u16(0), z(2), matriz, u32(W * 65536), u32(H * 65536)), cx('mdia', cheia('mdhd', 0, 0, z(8), u32(ESC), u32(tam.length * DQ), u16(0x55c4), z(2)), cheia('hdlr', 0, 0, z(4), Buffer.from('vide'), z(12), Buffer.from('Video\0')), cx('minf', cheia('vmhd', 0, 1, z(8)), cx('dinf', cheia('dref', 0, 0, u32(1), cheia('url ', 0, 1))), cx('stbl', cheia('stsd', 0, 0, u32(descs.length), ...descs.map(avc1)), cheia('stts', 0, 0, u32(1), u32(tam.length), u32(DQ)), cheia('stss', 0, 0, u32(chaves.length), ...chaves.map(u32)), cheia('stsc', 0, 0, u32(stsc.length), ...stsc), cheia('stsz', 0, 0, u32(0), u32(tam.length), ...tam.map(u32)), cheia('stco', 0, 0, u32(stco.length), ...stco)))));
    if (!som) return cx('moov', cheia('mvhd', 0, 0, z(8), u32(MS), u32(dur * MS), u32(65536), u16(256), z(10), matriz, z(24), u32(3)), trakV);
    const asc = Buffer.from(som.asc, 'base64'), canais = som.canais; const trakA = cx('trak', cheia('tkhd', 0, 3, z(8), u32(2), z(4), u32(durA * MS), z(8), u16(0), u16(1), u16(256), z(2), matriz, z(8)), cx('mdia', cheia('mdhd', 0, 0, z(8), u32(som.taxa), u32(som.tam.length * 1024), u16(0x55c4), z(2)), cheia('hdlr', 0, 0, z(4), Buffer.from('soun'), z(12), Buffer.from('Audio\0')), cx('minf', cheia('smhd', 0, 0, z(4)), cx('dinf', cheia('dref', 0, 0, u32(1), cheia('url ', 0, 1))), cx('stbl', cheia('stsd', 0, 0, u32(1), cx('mp4a', z(6), u16(1), z(8), u16(canais), u16(16), z(4), u32(som.taxa * 65536), esds(asc))), cheia('stts', 0, 0, u32(1), u32(som.tam.length), u32(1024)), cheia('stsc', 0, 0, u32(1), u32(1), u32(som.tam.length), u32(1)), cheia('stsz', 0, 0, u32(0), u32(som.tam.length), ...som.tam.map(u32)), cheia('stco', 0, 0, u32(1), u32(offA))))));
    return cx('moov', cheia('mvhd', 0, 0, z(8), u32(MS), u32(dur * MS), u32(65536), u16(256), z(10), matriz, z(24), u32(3)), trakV, trakA);
  };
  const ftyp = cx('ftyp', Buffer.from('isom'), u32(512), Buffer.from('isomiso2avc1mp41')), V = Buffer.concat(dados), A = som ? Buffer.from(som.dados, 'base64') : z(0), tm = monta(0, 0).length, ini = ftyp.length + tm + 8;
  return Buffer.concat([ftyp, monta(ini, ini + V.length), u32(V.length + A.length + 8), Buffer.from('mdat'), V, A]);
}
