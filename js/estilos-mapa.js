// Estilos de MapLibre. Ninguno necesita clave de API.
//  - mapa:     teselas vectoriales de OpenFreeMap (uso libre, sin clave ni cuota)
//  - satelite: ortofoto de Esri World Imagery como teselas raster
//  - offline:  sin red; fondo liso y lagos del propio JSON

export const ESTILO_MAPA = 'https://tiles.openfreemap.org/styles/liberty';
export const ESTILO_MAPA_OSCURO = 'https://tiles.openfreemap.org/styles/dark';
export const estiloBase = (oscuro) => (oscuro ? ESTILO_MAPA_OSCURO : ESTILO_MAPA);

export const ATRIB_MAPA = '© OpenMapTiles · © OpenStreetMap';
export const ATRIB_SAT = 'Esri, Maxar, Earthstar Geographics';

export const estiloSatelite = () => ({
  version: 8,
  sources: {
    sat: {
      type: 'raster',
      tiles: ['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'],
      tileSize: 256,
      maxzoom: 19,
      attribution: ATRIB_SAT,
    },
  },
  layers: [
    { id: 'fondo', type: 'background', paint: { 'background-color': '#0b1f24' } },
    { id: 'sat', type: 'raster', source: 'sat', paint: { 'raster-opacity': 1 } },
  ],
});

/** Estilo de emergencia, sin red y sin mapa descargado: tierra lisa y la silueta
 *  de los lagos que viene en viaje.json. La ruta y las paradas van encima. */
export function estiloOffline(datos, oscuro) {
  const lagos = datos.lagos.map((geometry) => ({ type: 'Feature', properties: {}, geometry }));
  return {
    version: 8,
    sources: { lagos: { type: 'geojson', data: { type: 'FeatureCollection', features: lagos }, attribution: ATRIB_MAPA } },
    layers: [
      { id: 'tierra', type: 'background', paint: { 'background-color': oscuro ? '#1c2a27' : '#e9ecdf' } },
      { id: 'lagos', type: 'fill', source: 'lagos', paint: { 'fill-color': oscuro ? '#15394c' : '#a9d0e4' } },
      { id: 'orilla', type: 'line', source: 'lagos', paint: { 'line-color': oscuro ? '#2a5a73' : '#7fb3cd', 'line-width': 1 } },
    ],
  };
}

/** Comprueba si se puede traer el estilo vectorial antes de arrancar el mapa. */
export async function hayRed(ms = 4000) {
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), ms);
    const r = await fetch(ESTILO_MAPA, { signal: ctrl.signal });
    clearTimeout(t);
    return r.ok;
  } catch { return false; }
}
