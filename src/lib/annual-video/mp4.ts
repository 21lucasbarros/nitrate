// Montador de MP4 mínimo para uma faixa de vídeo H.264 (o que o VideoEncoder do WebCodecs entrega
// com avc: { format: "avc" }). Gera um MP4 comum, com o moov antes do mdat (faststart), que é o que
// o Instagram e os players de celular esperam. Sem dependência: só as caixas que o arquivo precisa.

export interface Mp4Sample {
  data: Uint8Array;
  key: boolean;
  /** instante de exibição em microssegundos (o timestamp do EncodedVideoChunk) */
  timestamp: number;
}

interface Mp4Options {
  width: number;
  height: number;
  fps: number;
  /** avcC: o decoderConfig.description que o encoder devolve junto do primeiro quadro */
  avcConfig: Uint8Array;
  samples: Mp4Sample[];
}

const encoder = new TextEncoder();

function u8(n: number) {
  return [n & 0xff];
}
function u16(n: number) {
  return [(n >> 8) & 0xff, n & 0xff];
}
function u32(n: number) {
  return [(n >>> 24) & 0xff, (n >>> 16) & 0xff, (n >>> 8) & 0xff, n & 0xff];
}
function i32(n: number) {
  return u32(n >>> 0);
}
function ascii(text: string) {
  return Array.from(encoder.encode(text));
}

type Bytes = number[] | Uint8Array;

/** caixa: tamanho (4 bytes) + tipo (4 letras) + conteúdo */
function box(type: string, ...parts: Bytes[]): Uint8Array<ArrayBuffer> {
  const size = 8 + parts.reduce((sum, p) => sum + p.length, 0);
  const out = new Uint8Array(size);
  out.set(u32(size), 0);
  out.set(ascii(type), 4);
  let offset = 8;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
}

/** caixa "full": versão (1 byte) e flags (3 bytes) antes do conteúdo */
function fullBox(type: string, version: number, flags: number, ...parts: Bytes[]): Uint8Array<ArrayBuffer> {
  return box(type, [version, (flags >> 16) & 0xff, (flags >> 8) & 0xff, flags & 0xff], ...parts);
}

// matriz identidade das caixas mvhd e tkhd
const MATRIX = [...u32(0x00010000), ...u32(0), ...u32(0), ...u32(0), ...u32(0x00010000), ...u32(0), ...u32(0), ...u32(0), ...u32(0x40000000)];

export function buildMp4({ width, height, fps, avcConfig, samples }: Mp4Options): Uint8Array<ArrayBuffer> {
  // 512 unidades por quadro: escala de tempo inteira para qualquer fps inteiro (igual à do FFmpeg)
  const timescale = fps * 512;
  const delta = 512;
  const count = samples.length;
  const duration = count * delta;

  // ordem de decodificação = ordem de chegada; a de exibição vem do timestamp. Se o encoder usou
  // quadros B (o do Safari pode usar), cada quadro ganha um deslocamento de composição (ctts)
  const pts = samples.map((s) => Math.round((s.timestamp * timescale) / 1_000_000));
  const offsets = pts.map((p, i) => p - i * delta);
  const shift = Math.max(0, -Math.min(...offsets));
  const reordered = offsets.some((o) => o !== 0);

  const ftyp = box("ftyp", ascii("isom"), u32(512), ascii("isom"), ascii("iso2"), ascii("avc1"), ascii("mp41"));

  const avc1 = box(
    "avc1",
    [0, 0, 0, 0, 0, 0], // reservado
    u16(1), // data_reference_index
    u16(0), u16(0), u32(0), u32(0), u32(0),
    u16(width), u16(height),
    u32(0x00480000), u32(0x00480000), // 72 dpi
    u32(0),
    u16(1), // frame_count
    new Array(32).fill(0), // compressorname
    u16(0x0018), // profundidade de cor
    u16(0xffff),
    box("avcC", avcConfig),
  );

  const stts = fullBox("stts", 0, 0, u32(1), u32(count), u32(delta));
  const keyFrames = samples.flatMap((s, i) => (s.key ? [i + 1] : []));
  const stss = fullBox("stss", 0, 0, u32(keyFrames.length), keyFrames.flatMap(u32));
  const ctts = reordered
    ? fullBox("ctts", 0, 0, u32(count), offsets.flatMap((o) => [...u32(1), ...u32(o + shift)]))
    : null;
  // um único pedaço (chunk) com todos os quadros
  const stsc = fullBox("stsc", 0, 0, u32(1), u32(1), u32(count), u32(1));
  const stsz = fullBox("stsz", 0, 0, u32(0), u32(count), samples.flatMap((s) => u32(s.data.length)));

  const buildMoov = (chunkOffset: number) => {
    const stco = fullBox("stco", 0, 0, u32(1), u32(chunkOffset));
    const stbl = box("stbl", fullBox("stsd", 0, 0, u32(1), avc1), stts, stss, ...(ctts ? [ctts] : []), stsc, stsz, stco);
    const minf = box(
      "minf",
      fullBox("vmhd", 0, 1, u16(0), u16(0), u16(0), u16(0)),
      box("dinf", fullBox("dref", 0, 0, u32(1), fullBox("url ", 0, 1))),
      stbl,
    );
    const mdia = box(
      "mdia",
      fullBox("mdhd", 0, 0, u32(0), u32(0), u32(timescale), u32(duration), u16(0x55c4) /* "und" */, u16(0)),
      fullBox("hdlr", 0, 0, u32(0), ascii("vide"), u32(0), u32(0), u32(0), ascii("VideoHandler"), u8(0)),
      minf,
    );
    // com quadros B, a lista de edição pula o deslocamento para o vídeo começar no instante 0
    const edts = shift > 0
      ? box("edts", fullBox("elst", 0, 0, u32(1), u32(duration), i32(shift), u16(1), u16(0)))
      : null;
    const tkhd = fullBox(
      "tkhd", 0, 3, // ativa e no filme
      u32(0), u32(0), u32(1) /* track_ID */, u32(0), u32(duration),
      u32(0), u32(0), u16(0), u16(0), u16(0), u16(0),
      MATRIX, u32(width << 16), u32(height << 16),
    );
    const trak = box("trak", tkhd, ...(edts ? [edts] : []), mdia);
    const mvhd = fullBox(
      "mvhd", 0, 0,
      u32(0), u32(0), u32(timescale), u32(duration),
      u32(0x00010000), u16(0x0100), u16(0), u32(0), u32(0),
      MATRIX, new Array(24).fill(0), u32(2) /* next_track_ID */,
    );
    return box("moov", mvhd, trak);
  };

  // o tamanho do moov não depende do offset (stco tem 4 bytes fixos): monta uma vez para medir
  const moovSize = buildMoov(0).length;
  const mdatSize = 8 + samples.reduce((sum, s) => sum + s.data.length, 0);
  const moov = buildMoov(ftyp.length + moovSize + 8);

  const out = new Uint8Array(ftyp.length + moov.length + mdatSize);
  out.set(ftyp, 0);
  out.set(moov, ftyp.length);
  let offset = ftyp.length + moov.length;
  out.set(u32(mdatSize), offset);
  out.set(ascii("mdat"), offset + 4);
  offset += 8;
  for (const sample of samples) {
    out.set(sample.data, offset);
    offset += sample.data.length;
  }
  return out;
}
