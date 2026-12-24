# Patagonia, 24 al 30 de diciembre de 2026

Mapa del viaje para el móvil: Bariloche, Villa La Angostura, Ruta de los 7 Lagos, San Martín y Valle Encantado.
App estática con MapLibre, basada en [viaje-brasil-2027](https://github.com/nico-maire/viaje-brasil-2027).

**Abrir: <https://nico-maire.github.io/viaje-patagonia-2026/>**

## Uso

- Se abre en el día de hoy, con la próxima parada y el botón para navegar en Google Maps.
- La diana sigue tu posición. Con la app abierta, una parada se marca como hecha a los dos minutos de estar en ella.
- **Dormir**: fija la dirección de cada alojamiento. Queda en el móvil, nunca en este repositorio.
- **Ajustes**: descarga el mapa de la ruta para usarlo sin señal.

## Cambiar el plan

Paradas, horarios y textos están en `scripts/plan.mjs`. Después de editar:

```bash
npm run datos   # regenera data/viaje.json
npm start       # http://localhost:5173
```

Un tramo nuevo sin trazado en `data/osrm-crudo.json` lo calcula el propio móvil la primera vez que tiene conexión.
Al publicar cambios, subí la versión de `CACHE_APP` en `sw.js` para que los móviles los tomen.

## Publicar

GitHub Pages: Settings, Pages, rama `main`, carpeta raíz.

Datos: OpenStreetMap (ODbL), OpenFreeMap, OpenMapTiles y OSRM. Satélite: Esri.
