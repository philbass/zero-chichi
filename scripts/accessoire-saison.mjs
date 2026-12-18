// Dessine un accessoire de saison pour le logo (Gemini), dans le style aquarelle du bonnet de Noël.
//
//   GEMINI_API_KEY=… node scripts/accessoire-saison.mjs <nom> <nombre de propositions> "<description en anglais>"
//
// Écrit public/assets/saisons/<nom>-1.webp, -2.webp… (fond retiré). On garde ensuite la meilleure
// sous le nom définitif et on supprime les autres.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { edgeStats, cutoutPixels } from '../src/imageTools.js';

const ROOT = new URL('..', import.meta.url).pathname;
const SAISONS = join(ROOT, 'public/assets/saisons');
const OUT = process.env.OUT || SAISONS;
const MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash-image';
const [nom, nombre = '3', description] = process.argv.slice(2);
if (!nom || !description) { console.error('Usage : node scripts/accessoire-saison.mjs <nom> <nombre> "<description>"'); process.exit(1); }
if (!process.env.GEMINI_API_KEY) { console.error('GEMINI_API_KEY manquante.'); process.exit(1); }

// Références : le bonnet actuel (style à copier) et le logo (pour la taille et la place).
const ref = async f => ({ inline_data: { mime_type: 'image/png', data: (await sharp(f).flatten({ background: '#8FA58C' }).png().toBuffer()).toString('base64') } });
const refs = [await ref(join(SAISONS, 'noel.webp')), await ref(join(SAISONS, 'automne2.webp'))];

const texte = `IMPORTANT: absolutely no text, no letters, no words anywhere in the image.
Small hand-drawn watercolor sticker in exactly the same technique, colours and paper texture as the reference images
(soft watercolor washes, delicate fine ink outline, slightly textured, warm and cute, like a vintage notebook doodle).
Subject: ${description}
Only this single subject, centred, entirely visible, nothing else, no ground, no shadow, no props.
Plain flat sage-green background (#8FA58C), uniform from edge to edge, no vignette, no gradient.
Square format. No text, no letters.`;

async function generer() {
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
    body: JSON.stringify({
      contents: [{ parts: [...refs, { text: texte }] }],
      generationConfig: { responseModalities: ['IMAGE'], imageConfig: { aspectRatio: '1:1' } },
    }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`Gemini ${res.status} : ${(json.error?.message || res.statusText).slice(0, 200)}`);
  const part = json.candidates?.[0]?.content?.parts?.find(p => p.inlineData || p.inline_data);
  if (!part) throw new Error('aucune image renvoyée');
  return Buffer.from((part.inlineData || part.inline_data).data, 'base64');
}

async function detourer(buf) {
  const { data, info } = await sharp(buf).resize({ width: 800, height: 800, fit: 'inside' })
    .ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const { bg, uniform } = edgeStats(data, w, h);
  if (uniform < 0.6) throw new Error('fond pas assez uni pour être retiré');
  const box = cutoutPixels(data, w, h, bg, true);
  if (!box) throw new Error('image vide après détourage');
  return sharp(data, { raw: { width: w, height: h, channels: 4 } })
    .extract({ left: box.x, top: box.y, width: box.w, height: box.h })
    .resize({ width: 320, withoutEnlargement: true })
    .webp({ quality: 85, alphaQuality: 90 }).toBuffer();
}

let ok = 0;
for (let i = 1; i <= Number(nombre); i++) {
  for (let essai = 1; essai <= 3; essai++) {
    try {
      const brut = await generer();
      writeFileSync(join(OUT, `${nom}-${i}-brut.png`), await sharp(brut).resize({ width: 512 }).png().toBuffer());
      writeFileSync(join(OUT, `${nom}-${i}.webp`), await detourer(brut));
      console.log(`✅ ${nom}-${i}`); ok++; break;
    } catch (e) {
      console.warn(`… ${nom}-${i}, essai ${essai} : ${e.message}`);
      await new Promise(r => setTimeout(r, 3000 * essai));
    }
  }
}
if (!ok) process.exit(1);
