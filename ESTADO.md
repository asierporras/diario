# Estado técnico (para retomar el trabajo en otra conversación) · v2.0.0

**Regla absoluta:** el texto del usuario nunca se edita, corrige ni completa. `\r\n` incluido. Si no lo toca, no se reenvía (`_textoNuevo`). Ningún texto personal ni generado por IA en este repositorio ni en la app (es público).

Objetivos, decisiones y pendientes (lo no técnico) están en el documento privado de Asier «App del diario: objetivos y decisiones» (Claude Docs). Leerlo también antes de empezar.

## Archivos
- `i/` iconos 3D (Fluent Emoji, MIT, ver `i/LICENSE-fluent-emoji.txt`) y cuatro paisajes propios `esc-*.webp` (según la hora: `escena()`). En `sw.js` van en la lista de `ARCHIVOS`.
- `app.js` toda la app (sin dependencias) · `style.css` · `fonts/` (Bricolage Grotesque, OFL) · `sw.js` (subir `diario-vX` en cada publicación, junto con `VERSION`; archivo nuevo = añadirlo a `ARCHIVOS`). GitHub Pages publica `main`.
- Servidor: Apps Script "Diario servidor" → hoja "Diario" (Entradas, Notas, Items, Trozos, Versiones) y carpeta "Diario · fotos". La app usa siempre la URL `/exec` (`SERVIDOR`); la `/dev` falla. No se ha tocado desde el 13/12/2026.
- El servidor admite campos nuevos dentro de `datos` (y en los Items) sin cambiar nada. Una columna nueva sí obliga a actualizar y volver a implementar el Apps Script.

## Filas de Entradas por `tipo` (`vivas()` solo devuelve entradas)
- Entradas: `normal`, `test` (respuesta a un cuestionario: `datos.c` = cuestionario, `datos.nombre`, `datos.respuestas` con copia de nombre, tipo y descripción de cada pregunta al responder), `experimento` (`datos.prediccion`, `confianza`, `hechos`, `resultado`: `si`/`parte`/`no`, opcional).
- `dia` (registro del día, id `dia-AAAA-MM-DD`) · `ajustes` (medidas activas y descripciones de escalas).
- `tema`: `datos.nombre`, `h` (tono), `palabras` (última búsqueda).
- `lectura`: id `lectura-<entrada>`; `datos.entrada`, `datos.veces` [fechas ISO] = cada vez que la ha marcado como leída.
- Temas especiales (`ESPECIALES`): `tema-experimento` y `tema-compromiso`. Un fragmento con uno de ellos está pendiente hasta que tiene `datos.resultado` (`si`/`parte`/`no`/`x` = ya no importa), `resuelto` y `en` (entrada en la que se cerró). Lo pendiente sale arriba al empezar otra entrada. El tipo antiguo `experimento` se puede abrir y completar, pero ya no se crea.
- `fragmento`: `texto` = copia exacta; `datos.entrada`, `ini`, `fin` (posición en el texto de la entrada), `temas` (ids). `ubicar()` lo vuelve a encontrar si la entrada cambió. Marcar nunca toca la fila de la entrada.
- `lista`: `datos.nombre`, `desc`.
- `idea`: `texto` = versión actual; `datos.lista`, `desde`, `v` (desde cuándo está la versión actual), `antes` [{texto, desde, hasta}], `fin` (desde cuándo ya no vale), `orden`.
- `suceso`: `datos.nombre`. `vez`: `texto` = qué pasaba antes, `datos.suceso`, `datos.cuando` (hora local); `fecha` = día del diario. Sin rachas ni "días sin", a propósito.
- `cuestionario`: id `cuestionario-<c>`; `datos.nombre`, `desc`, `activo`. El original es `test` y puede no tener fila.

## Guardado automático (2.0)
- No hay botón de guardar. Copia en `localStorage` `borrador:<id>` a los 0,4 s; se convierte en entrada (`confirmar`) al salir de la pantalla o de la app y cada 5 minutos. No confirmar más a menudo: cada subida de texto crea una fila en Versiones. Si la app se cierra de golpe, `recuperar()` lo hace al abrir.
- `confirmar` compara antes de guardar: abrir una entrada y salir no reescribe nada. Las marcas nacen con id para no duplicarse.
- El registro del día se guarda solo (`montarRegistro`).
- `pintarEstado`: solo un punto rojo en el menú si falla tres veces seguidas.

## Privado
- `ajustes().privado` = lista de `tema:<id>`, `lista:`, `suceso:`, `etiqueta:`, `medida:`, `cuest:`. No sale en Compartir (`publico(e)` quita los trozos; `[…]` salvo `ajustes().sinMarca`). `V.discreto` lo oculta también en la app (en este aparato). `guardarDia` usa `registrosDe(MEDIDAS)` para no perder datos ocultos.

## Escalas
- Regla del usuario: toda escala 0-10 enseña los dos polos y una nota escrita en cada número. `notaDe(it, n)` y `polosDe(it)`: primero lo que escribió él, después `NOTAS`/`POLOS`, y si no, una gradación general.
- `migrar()` (una vez, `ajustes().mig`): desactivó `i14term` y añadió `i20cuan`, `i21quie`, `i22como`, `i23empe`.

## Navegación
- Barra: Calendario, Temas, Escribir (centro), Listas, Gráficas. El resto, en el menú lateral (`abrirCajon`). Escribir incluye el historial, la búsqueda y los filtros (`vInicio`; `#/historial?…` sigue valiendo).
- Al volver atrás se recupera la posición (`lugares`, `history.state.n`). Los paneles se cierran con el gesto de volver (`CloseWatcher`).
- La franja de abajo (barra de gestos) la pinta Android con el color del manifiesto (`theme_color`), que debe ser igual al de la barra de la app: blanco. No poner `id` en el manifiesto: cambiaría la identidad de la app instalada.
- Nada puede ensanchar la página: `overflow-wrap:anywhere` en todo. Una palabra larga en una lista sacaba el menú de la pantalla.
- Animar solo `transform` y `opacity`.
- Guías (`GUIAS` y `ajustes().guias`): preguntas a la vista, nunca se insertan en el texto.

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
