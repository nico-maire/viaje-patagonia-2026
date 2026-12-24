# Patagonia, 24 al 30 de diciembre de 2026

App del viaje: https://nico-maire.github.io/viaje-patagonia-2026/

Es una web estática pensada para el móvil. Se instala con «Agregar a pantalla de inicio» y funciona sin señal.

## Qué hace

- **Plan**: paradas con horas calculadas. El día de hoy se recalcula con el reloj y con la ubicación.
- **Cambiar el día**: arrastrar para reordenar, ajustar la duración, subir y bajar con flechas, pasar a otro día, sumar o eliminar. Lo eliminado se puede recuperar. Vuelos, alojamientos y horas fijas no se corren.
- **Comer**: sitios abiertos a esa hora, cerca, en la ruta o los mejores. También nafta y súper.
- **Dormir**: las direcciones exactas no están en el repositorio. Se cargan con un enlace privado y quedan en cada móvil.
- **Ajustes**: descarga del mapa, envío del plan a la familia y puntos propios.

## Cambiar datos

1. Editar `scripts/plan.mjs` (paradas y días) o `scripts/comida_final.py` (sitios para comer).
2. `npm run datos`
3. Subir `VERSION` en `sw.js`: así se actualizan los móviles.

`npm start` abre la app en local. `js/plan.js` es el motor de horas y `js/comida.js` el buscador.

## Fuentes

Mapa de OpenFreeMap y OpenStreetMap, tiempos de OSRM, satélite de Esri, pronóstico de Open-Meteo. Puntuaciones y horarios de Google Maps, consultados el 24 de diciembre de 2026. Los horarios de feriado hay que confirmarlos por teléfono.
