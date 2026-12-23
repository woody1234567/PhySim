import fs from "node:fs";
import path from "node:path";

const target = process.argv[2] ?? "public/images/sims";
const resolved = path.resolve(target);

if (!fs.existsSync(resolved)) {
  console.error(`Target not found: ${resolved}`);
  process.exit(1);
}

const stat = fs.statSync(resolved);
const files = stat.isDirectory()
  ? fs
      .readdirSync(resolved)
      .filter((f) => f.toLowerCase().endsWith(".svg"))
      .sort()
      .map((f) => path.join(resolved, f))
  : [resolved];

if (files.length === 0) {
  console.error(`No .svg files found in: ${resolved}`);
  process.exit(1);
}

let hasError = false;

for (const file of files) {
  const name = path.basename(file);
  const raw = fs.readFileSync(file, "utf8");
  const withoutComments = raw.replace(/<!--[\s\S]*?-->/g, "");

  // Check viewBox
  const viewBoxMatch = raw.match(/viewBox="([^"]+)"/);
  const viewBox = viewBoxMatch ? viewBoxMatch[1] : null;
  const viewBoxOk = viewBox === "0 0 800 500";

  // Check tag balance (ignore self-closing tags and XML declarations)
  const openTags = (
    withoutComments.match(/<[a-zA-Z][^>]*[^\/]>/g) || []
  ).length;
  const closeTags = (withoutComments.match(/<\/[a-zA-Z]+>/g) || []).length;
  const balanced = openTags === closeTags;

  // Check bare ampersands (including inside comments) and invalid JS values
  const badAmp = /&(?!(amp|lt|gt|quot|apos|#\d+|#x[0-9a-fA-F]+);)/.test(raw);
  const badVal = /\b(NaN|undefined|null)\b/.test(withoutComments);

  // Extract <text> positions and warn if near edges of 800x500 canvas
  const texts = [
    ...withoutComments.matchAll(
      /<text[^>]*\bx="([^"]+)"[^>]*\by="([^"]+)"[^>]*>([^<]*)<\/text>/g
    ),
  ].map((m) => ({
    x: Number(m[1]),
    y: Number(m[2]),
    text: m[3].trim(),
  }));

  const ok = viewBoxOk && balanced && !badAmp && !badVal && raw.trim().length > 0;
  if (!ok) hasError = true;

  console.log(
    `\n=== ${name} (${raw.length}B) viewBox=${viewBox ?? "MISSING"} balanced=${balanced} (${openTags}/${closeTags}) badAmp=${badAmp} badVal=${badVal} ===`
  );

  if (!viewBoxOk) {
    console.log(`  [ERROR] Expected viewBox="0 0 800 500", got "${viewBox}"`);
  }
  if (!balanced) {
    console.log(`  [ERROR] Unbalanced tags: ${openTags} open vs ${closeTags} close`);
  }
  if (badAmp) {
    console.log(`  [ERROR] Found bare '&' outside valid XML entity`);
  }
  if (badVal) {
    console.log(`  [ERROR] Found NaN/undefined/null in SVG markup`);
  }

  for (const t of texts) {
    const nearEdge = t.x < 24 || t.x > 776 || t.y < 24 || t.y > 476;
    const tag = nearEdge ? " [WARN edge]" : "";
    console.log(
      `  text (${Number.isFinite(t.x) ? t.x.toFixed(1) : t.x}, ${Number.isFinite(t.y) ? t.y.toFixed(1) : t.y}): "${t.text}"${tag}`
    );
  }
}

if (hasError) {
  console.error("\nValidation failed.");
  process.exit(1);
}

console.log(`\nAll ${files.length} SVG file(s) passed validation.`);
