# Estado técnico (para retomar el trabajo en otra conversación) · v1.8.0

**Regla absoluta:** el texto del usuario nunca se edita, corrige ni completa. `\r\n` incluido. Si no lo toca, no se reenvía (`_textoNuevo`). Ningún texto personal ni generado por IA en este repositorio ni en la app (es público).

Objetivos, decisiones y pendientes (lo no técnico) están en el documento privado de Asier «App del diario: objetivos y decisiones» (Claude Docs). Leerlo también antes de empezar.

## Archivos
- `app.js` toda la app (sin dependencias) · `style.css` · `fonts/` (Bricolage Grotesque, OFL) · `sw.js` (subir `diario-vX` en cada publicación, junto con `VERSION`; archivo nuevo = añadirlo a `ARCHIVOS`). GitHub Pages publica `main`.
- Servidor: Apps Script "Diario servidor" → hoja "Diario" (Entradas, Notas, Items, Trozos, Versiones) y carpeta "Diario · fotos". La app usa siempre la URL `/exec` (`SERVIDOR`); la `/dev` falla. No se ha tocado desde el 13/12/2026.
- El servidor admite campos nuevos dentro de `datos` (y en los Items) sin cambiar nada. Una columna nueva sí obliga a actualizar y volver a implementar el Apps Script.

## Filas de Entradas por `tipo` (`vivas()` solo devuelve entradas)
- Entradas: `normal`, `test` (respuesta a un cuestionario: `datos.c` = cuestionario, `datos.nombre`, `datos.respuestas` con copia de nombre, tipo y descripción de cada pregunta al responder), `experimento` (`datos.prediccion`, `confianza`, `hechos`, `resultado`: `si`/`parte`/`no`, opcional).
- `dia` (registro del día, id `dia-AAAA-MM-DD`) · `ajustes` (medidas activas y descripciones de escalas).
- `tema`: `datos.nombre`, `h` (tono), `palabras` (última búsqueda).
- `fragmento`: `texto` = copia exacta; `datos.entrada`, `ini`, `fin` (posición en el texto de la entrada), `temas` (ids). `ubicar()` lo vuelve a encontrar si la entrada cambió. Marcar nunca toca la fila de la entrada.
- `lista`: `datos.nombre`, `desc`.
- `idea`: `texto` = versión actual; `datos.lista`, `desde`, `v` (desde cuándo está la versión actual), `antes` [{texto, desde, hasta}], `fin` (desde cuándo ya no vale), `orden`.
- `suceso`: `datos.nombre`. `vez`: `texto` = qué pasaba antes, `datos.suceso`, `datos.cuando` (hora local); `fecha` = día del diario. Sin rachas ni "días sin", a propósito.
- `cuestionario`: id `cuestionario-<c>`; `datos.nombre`, `desc`, `activo`. El original es `test` y puede no tener fila.

## Items (preguntas)
Las del test original no llevan prefijo; las demás, id `q:<cuestionario>:<id>`. Tipos: `scale`, `text`, `choice` (opciones por línea; las antiguas, por comas), `yesno`, `number` (`unit`).

## Otras cosas
- Medidas del día: `MEDIDAS` (numéricas: `NUMS`; `u` = unidad si no son horas). `datos.siento` = palabras separadas por comas (`SIENTO`; las propias, en `ajustes().palabras`). Con columna propia: animo, sueno, trabajo. El resto en `datos`. Retiradas de la interfaz, con datos antiguos en la hoja: satisfaccion, clase.
- Cola: `revs` (en memoria) manda sobre lo que se descarga; se anota antes de escribir en disco. No llamar a `idbPut('cola')` directamente: usar `aCola`/`encolar`.
- Fotos: `meta.fotosSubidas` relaciona el nombre provisional (`local:`) con el archivo de Drive. `#fotos=<base64 JSON>` repara relaciones perdidas.
- `refrescar()` no repinta si se está escribiendo (`ocupado()`).
- Comparar (`#/comparar/<medida>`): solo cuenta datos registrados y dice siempre cuántos días hay; aviso por debajo de `MIN_DIAS` (14); el cruce de dos datos pide 5 días altos y 5 bajos. No interpreta nada.
- Compartir (`#/compartir`): texto tal cual (`comoTexto`), elegido por fechas y entrada a entrada; compartir, copiar o PDF (`print()` con `#hojaImprimir`). `localStorage.compartido` = último día.
- Aspecto y hora de fin del día: `V` (localStorage, por aparato). Color de las escalas 0-10: `CIELO`.
- Móvil de Asier: Android, Redmi 14C (gama de entrada, pantalla de 360 de ancho). Probar con toques (no solo con Intro) y con el procesador frenado ×6.
- Crear algo cambia de pantalla al momento y guarda por detrás (`guardarYa`); ningún botón puede quedarse sin respuesta visible.
- Probar siempre en 360×760, claro y oscuro, con servidor simulado, y comprobar que el texto queda idéntico, antes de publicar.
