import fs from 'fs';

// Note: Node.js standard library doesn't easily parse GLB buffers.
// We'll just read the JSON chunk out of the GLB to inspect the nodes.

const buffer = fs.readFileSync('public/static-truck.glb');
const magic = buffer.readUInt32LE(0);
const version = buffer.readUInt32LE(4);
const length = buffer.readUInt32LE(8);

const chunkLength = buffer.readUInt32LE(12);
const chunkType = buffer.readUInt32LE(16);

if (chunkType === 0x4E4F534A) { // 'JSON'
  const jsonChunk = buffer.toString('utf8', 20, 20 + chunkLength);
  const gltf = JSON.parse(jsonChunk);
  
  console.log("Nodes:");
  gltf.nodes.forEach((n, i) => {
    console.log(`[${i}] ${n.name}`);
  });
}
