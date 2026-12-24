// Genera data/viaje.json. Uso: npm run datos
// data/rutas.json guarda lo que devolvió OSRM: minutos (D), cientos de metros (K) entre todos los puntos y trazados (G).
import { readFile, writeFile } from 'node:fs/promises';
import { categorias, ciudades, puntos, dias } from './plan.mjs';
const lee = async (f) => JSON.parse(await readFile(new URL(`../data/${f}`, import.meta.url)));
const { L } = await lee('osrm-crudo.json');
const ids = new Set(puntos.map((p) => p.id));
for (const d of dias) for (const [id] of d.r) if (!ids.has(id)) throw new Error(`Falta el punto ${id}`);
const txt = JSON.stringify({ titulo: 'Patagonia, 24 al 30 de diciembre de 2026', mes: 12, anio: 2026, categorias, ciudades, dias, puntos, lagos: Object.values(L).map(([, g]) => g) });
await writeFile(new URL('../data/viaje.json', import.meta.url), txt);
const o = await lee('rutas.json');
const faltan = [...ids].filter((i) => i !== 'casa-bari2' && !o.ids.includes(i));
if (faltan.length) console.warn('Sin tiempos calculados, se estimarán:', faltan.join(', '));
console.log(`${puntos.length} puntos, ${Object.keys(o.G).length} trazados, viaje ${(txt.length / 1024).toFixed(0)} KB`);
