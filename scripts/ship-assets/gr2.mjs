import { CjsGr2Format } from '@carbonenginejs/runtime/resource/formats/gr2';

const LOD_NAME = /^(.*?)\s+LOD\s+(\d+)$/;

/**
 * Keeps one level of detail of a GR2 whose meshes are all LODs of one mesh:
 * `LOD <target>`, else the smallest LOD above it, else the unnamed full mesh.
 * Animations stay: without them the engine poses the hull wrongly.
 *
 * @param {Uint8Array} bytes A GR2 file.
 * @param {number} target LOD number to keep.
 * @returns {Promise<Uint8Array>} The smaller file, or the input when it has nothing to drop or would grow.
 */
export async function keepLod(bytes, target) {
  let shared;
  try {
    shared = await new CjsGr2Format().ReadDataAsync(new Uint8Array(bytes));
  } catch {
    return bytes;
  }
  const meshes = shared.meshes ?? [];
  if (meshes.length < 2 || shared.models?.length !== 1) return bytes;
  const levels = meshes.map((mesh, index) => {
    const match = LOD_NAME.exec(mesh.name ?? '');
    return { index, base: match ? match[1] : mesh.name, lod: match ? Number(match[2]) : Infinity };
  });
  if (new Set(levels.map((level) => level.base)).size !== 1) return bytes;
  const pick = levels.filter((level) => level.lod >= target).sort((a, b) => a.lod - b.lod)[0];
  if (!pick) return bytes;

  let out;
  try {
    out = CjsGr2Format.writeShared({
      ...shared,
      meshes: [{ ...meshes[pick.index], name: pick.base }],
      models: [{ ...shared.models[0], meshBindings: Int32Array.from([0]) }],
    }, { sectionCompression: 'none', tangentMode: 'preserve' });
  } catch {
    return bytes;
  }
  return out.length < bytes.length ? out : bytes;
}
