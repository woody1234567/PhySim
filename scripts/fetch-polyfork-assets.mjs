import fs from "node:fs";
import path from "node:path";

const DEFAULT_ASSETS = [
  { id: "boxy-sedan-70s-7d55f7", filename: "boxy-sedan-70s.glb" },
  { id: "traffic-cone-33e81e", filename: "traffic-cone.glb" },
  { id: "guardrail-d3bd42", filename: "guardrail.glb" },
  { id: "street-lamp-136745", filename: "street-lamp.glb" },
  { id: "pine-tree-3ea075", filename: "pine-tree.glb" },
  { id: "timber-crate-ba0739", filename: "timber-crate.glb" },
  { id: "timber-eur-pallet-a1f655", filename: "timber-eur-pallet.glb" },
  { id: "oak-barrel-b65311", filename: "oak-barrel.glb" },
];

const outDir = path.resolve("public/models/polyfork");
fs.mkdirSync(outDir, { recursive: true });

async function fetchAsset(entry) {
  const metaUrl = `https://polyfork.dev/api/assets/${entry.id}`;
  const metaRes = await fetch(metaUrl);
  if (!metaRes.ok) {
    throw new Error(`Failed metadata for ${entry.id}: HTTP ${metaRes.status}`);
  }
  const meta = await metaRes.json();

  const glbUrl =
    meta.glb_url ||
    meta.glbUrl ||
    meta.files?.glb ||
    meta.downloads?.glb ||
    `https://polyfork.dev/cdn/${entry.id}.glb`;

  const glbRes = await fetch(glbUrl);
  if (!glbRes.ok) {
    throw new Error(`Failed GLB download for ${entry.id} (${glbUrl}): HTTP ${glbRes.status}`);
  }

  const buffer = Buffer.from(await glbRes.arrayBuffer());
  const outPath = path.join(outDir, entry.filename);
  fs.writeFileSync(outPath, buffer);

  console.log(
    JSON.stringify({
      id: entry.id,
      filename: entry.filename,
      title: meta.title || meta.name || entry.id,
      triangles: meta.triangles,
      bytes: buffer.length,
      license: meta.license || "CC BY 4.0",
      pageUrl: `https://polyfork.dev/asset/${entry.id}`,
      glbUrl,
      bounds: meta.bounds || meta.dimensions || meta.size || null,
    })
  );
}

for (const entry of DEFAULT_ASSETS) {
  await fetchAsset(entry);
}
