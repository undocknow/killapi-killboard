// Caps a DDS texture's size by dropping its largest mip levels. The smaller
// levels are already in the file, so nothing is re-encoded.

const DDSCAPS2_CUBEMAP = 0x200;
const DDSCAPS2_VOLUME = 0x200000;
const DDS_RESOURCE_MISC_TEXTURECUBE = 0x4;

const FOURCC_BLOCK = new Map([
  ['DXT1', 8], ['ATI1', 8], ['BC4U', 8], ['BC4S', 8],
  ['DXT2', 16], ['DXT3', 16], ['DXT4', 16], ['DXT5', 16], ['ATI2', 16], ['BC5U', 16], ['BC5S', 16],
]);
// Legacy D3DFMT codes stored in the FourCC field.
const FOURCC_BPP = new Map([[36, 64], [110, 64], [111, 16], [112, 32], [113, 64], [114, 32], [115, 64], [116, 128]]);

function dxgiFormat(format) {
  if (format >= 70 && format <= 72) return { block: 8 };
  if (format >= 73 && format <= 78) return { block: 16 };
  if (format >= 79 && format <= 81) return { block: 8 };
  if (format >= 82 && format <= 84) return { block: 16 };
  if (format >= 94 && format <= 99) return { block: 16 };
  if (format >= 1 && format <= 4) return { bpp: 128 };
  if (format >= 5 && format <= 8) return { bpp: 96 };
  if (format >= 9 && format <= 22) return { bpp: 64 };
  if (format >= 23 && format <= 47) return { bpp: 32 };
  if (format >= 48 && format <= 59) return { bpp: 16 };
  if (format >= 60 && format <= 64) return { bpp: 8 };
  if (format >= 85 && format <= 93) return { bpp: format <= 86 ? 16 : 32 };
  return null;
}

function mipBytes(width, height, format) {
  const w = Math.max(1, width);
  const h = Math.max(1, height);
  if (format.block) return Math.max(1, Math.ceil(w / 4)) * Math.max(1, Math.ceil(h / 4)) * format.block;
  return Math.ceil(w * format.bpp / 8) * h;
}

/**
 * @param {Uint8Array} bytes A DDS file.
 * @param {number} cap Largest width or height to keep.
 * @returns {Uint8Array} The same texture without the mips above `cap`, or the input when it cannot be cut.
 */
export function capDds(bytes, cap) {
  if (bytes.length < 128 || bytes[0] !== 0x44 || bytes[1] !== 0x44 || bytes[2] !== 0x53 || bytes[3] !== 0x20) return bytes;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const height = view.getUint32(12, true);
  const width = view.getUint32(16, true);
  const mips = Math.max(1, view.getUint32(28, true));
  const fourCC = String.fromCharCode(bytes[84], bytes[85], bytes[86], bytes[87]);
  const caps2 = view.getUint32(112, true);
  if (caps2 & DDSCAPS2_VOLUME) return bytes;

  let format;
  let faces = caps2 & DDSCAPS2_CUBEMAP ? 6 : 1;
  let dataStart = 128;
  if (fourCC === 'DX10') {
    if (bytes.length < 148) return bytes;
    format = dxgiFormat(view.getUint32(128, true));
    if (view.getUint32(132, true) === 4) return bytes; // 3D texture
    const arraySize = Math.max(1, view.getUint32(140, true));
    faces = arraySize * (view.getUint32(136, true) & DDS_RESOURCE_MISC_TEXTURECUBE ? 6 : 1);
    dataStart = 148;
  } else if (FOURCC_BLOCK.has(fourCC)) {
    format = { block: FOURCC_BLOCK.get(fourCC) };
  } else if (view.getUint32(84, true) === 0) {
    const bpp = view.getUint32(88, true);
    format = bpp ? { bpp } : null;
  } else {
    const bpp = FOURCC_BPP.get(view.getUint32(84, true));
    format = bpp ? { bpp } : null;
  }
  if (!format) return bytes;

  let drop = 0;
  while (drop < mips - 1 && Math.max(width >> drop, height >> drop) > cap) drop++;
  if (drop === 0) return bytes;

  const sizes = Array.from({ length: mips }, (_, level) => mipBytes(width >> level, height >> level, format));
  const faceBytes = sizes.reduce((sum, size) => sum + size, 0);
  if (dataStart + faceBytes * faces > bytes.length) return bytes;
  const skipped = sizes.slice(0, drop).reduce((sum, size) => sum + size, 0);
  const keptPerFace = faceBytes - skipped;

  const out = new Uint8Array(dataStart + keptPerFace * faces);
  out.set(bytes.subarray(0, dataStart));
  const header = new DataView(out.buffer);
  const newWidth = Math.max(1, width >> drop);
  const newHeight = Math.max(1, height >> drop);
  header.setUint32(12, newHeight, true);
  header.setUint32(16, newWidth, true);
  header.setUint32(28, mips - drop, true);
  header.setUint32(20, format.block ? sizes[drop] : Math.ceil(newWidth * format.bpp / 8), true);
  for (let face = 0; face < faces; face++) {
    const from = dataStart + face * faceBytes + skipped;
    out.set(bytes.subarray(from, from + keptPerFace), dataStart + face * keptPerFace);
  }
  return out;
}
