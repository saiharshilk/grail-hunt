// Quantizes every model in place: positions, normals, UVs and colours go to 8/16-bit.
// three.js reads the result without a decoder. Materials are never merged: the game finds them by name. Safe to run twice.
import { Logger, NodeIO, PropertyType } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, quantize } from '@gltf-transform/functions';
import { readdirSync, statSync } from 'node:fs';

const dir = new URL('../public/models/', import.meta.url).pathname;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
let before = 0, after = 0;
for (const f of readdirSync(dir).filter((n) => n.endsWith('.glb'))) {
  const p = dir + f;
  before += statSync(p).size;
  const doc = await io.read(p);
  doc.setLogger(new Logger(Logger.Verbosity.ERROR));
  if (!doc.getRoot().listExtensionsUsed().some((e) => e.extensionName === 'KHR_mesh_quantization')) {
    await doc.transform(dedup({ propertyTypes: [PropertyType.ACCESSOR] }), quantize({ quantizePosition: 14, quantizeNormal: 8, quantizeTexcoord: 14, quantizeColor: 8 }));
    await io.write(p, doc);
  }
  after += statSync(p).size;
}
console.log(`models: ${(before / 1e6).toFixed(1)} MB -> ${(after / 1e6).toFixed(1)} MB`);
