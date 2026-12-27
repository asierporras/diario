# Estado técnico (para retomar el trabajo en otra conversación) · v2.4.1

**Regla absoluta:** el texto del usuario nunca se edita, corrige ni completa. `\r\n` incluido. Si no lo toca, no se reenvía (`_textoNuevo`). Ningún texto personal ni generado por IA en este repositorio ni en la app (es público).

Objetivos, decisiones y pendientes (lo no técnico) están en el documento privado de Asier «App del diario: objetivos y decisiones» (Claude Docs). Leerlo también antes de empezar.

## Cómo se hace un cambio
1. Leer este archivo y el documento privado: ahí están los pendientes, en orden, y las decisiones ya tomadas. No deshacer una decisión sin preguntar.
2. Juntar varios cambios en una versión. Si algo puede hacerse de dos formas que Asier notaría, o hay riesgo para sus datos, preguntar antes; el resto se decide y se cuenta.
3. Un dato nuevo va dentro de `datos`, con un nombre nuevo. Nunca cambiar el significado de un campo que ya existe: hay años de entradas que lo usan.
4. Añadir a `pruebas/` una comprobación por cada cosa nueva y por cada fallo arreglado. Mirar capturas en 360×760, claro y oscuro (`/tmp/diario-capturas`).
5. Subir `VERSION` (app.js), `diario-vX` (sw.js) y el título de este archivo. Arreglo: 2.4.2. Función nueva: 2.5.0.
6. `./publicar.sh "qué cambia"`: comprueba versiones y archivos, pasa todas las pruebas, y publica (el mensaje del commit empieza por el número de versión). Si algo sale mal ya publicado: `./publicar.sh --volver 2.4.0`.
7. Comprobar con WebFetch que la página publicada tiene la versión nueva.
8. Actualizar este archivo (qué hay, no la historia), el documento privado (decisiones y pendientes) y, si cambian los datos, las instrucciones del proyecto Diario (`Organic Commerce\Proyectos\Diario\instrucciones.md`), que se le dan enteras.
9. Quitar de su lista «Evaluación Diario» las ideas ya hechas: darle un enlace `#traer=` con `hechas` (los ids, solo en la conversación, nunca aquí). Él no las marca a mano.
10. Decirle qué probar en el móvil. No se puede probar desde aquí en su Redmi ni en Safari: decirlo.

Una sola conversación a la vez cambia el código. Si `publicar.sh` avisa de que otra ha publicado, traer sus cambios y repetir las pruebas.

## Archivos
- `pruebas/`: `todo.sh` las pasa todas (unos 4 minutos). `datos.py` es un diario inventado con la forma del real; `prueba.py`, el navegador y el servidor de Google simulado, siempre en el 25/12/2026. Necesita `pip install playwright` y Chrome.
- `i/` iconos propios con volumen (silueta de Phosphor, MIT), sierras, nubes, estrellas y los once soles del ánimo (`c0`–`c10`). **Sin emojis: a Asier le parecen cutres.** En `sw.js` van en la lista de `ARCHIVOS`.
- `cielo.js`: cielo de la portada con la posición real del sol y la luna (`Cielo.pinta(el, fecha)`), en el lugar de la última entrada, y nubes o lluvia de Open-Meteo (lugar redondeado a 0,1 grados; se apaga en Ajustes; hay que mantener el enlace a Open-Meteo.com).
- `conceptos.js`: vocabulario (`CONCEPTOS`), palabras para lo que se siente (`SENTIR`) y de lo vago a lo preciso (`VAGAS`). Definiciones generales, no texto del diario.
- `app.js` toda la app (sin dependencias) · `style.css` · `fonts/` (Bricolage Grotesque, OFL) · `sw.js` (subir `diario-vX` en cada publicación, junto con `VERSION`; archivo nuevo = añadirlo a `ARCHIVOS`). GitHub Pages publica `main`.
- Servidor: Apps Script "Diario servidor" → hoja "Diario" (Entradas, Notas, Items, Trozos, Versiones) y carpeta "Diario · fotos". La app usa siempre la URL `/exec` (`SERVIDOR`); la `/dev` falla. No se ha tocado desde el 13/12/2026.
- El servidor admite campos nuevos dentro de `datos` (y en los Items) sin cambiar nada. Una columna nueva sí obliga a actualizar y volver a implementar el Apps Script.

## Filas de Entradas por `tipo` (`vivas()` solo devuelve entradas)
- Entradas: `normal`, `test` (respuesta a un cuestionario: `datos.c` = cuestionario, `datos.nombre`, `datos.respuestas` con copia de nombre, tipo y descripción de cada pregunta al responder), `experimento` (`datos.prediccion`, `confianza`, `hechos`, `resultado`: `si`/`parte`/`no`, opcional).
- `dia` (registro del día, id `dia-AAAA-MM-DD`) · `ajustes` (medidas activas y descripciones de escalas).
- `tema`: `datos.nombre`, `h` (tono), `palabras` (última búsqueda).
- `lectura`: id `lectura-<entrada>`; `datos.entrada`, `datos.veces` [fechas ISO] = cada vez que la ha marcado como leída.
- Temas especiales (`ESPECIALES`): `tema-experimento` y `tema-compromiso`. Un fragmento con uno de ellos está pendiente hasta que tiene `datos.resultado` (`si`/`parte`/`no`/`x` = ya no importa), `resuelto` y `en` (entrada en la que se cerró). Lo pendiente sale arriba al empezar otra entrada. El tipo antiguo `experimento` se puede abrir y completar, pero ya no se crea.
- `fragmento`: `texto` = copia exacta; `datos.entrada`, `ini`, `fin` (posición en el texto de la entrada), `temas` (ids). `ubicar()` lo vuelve a encontrar si la entrada cambió. Marcar nunca toca la fila de la entrada. `datos.listas` (2.4) = listas a las que va; puede tener `temas` vacío. Usar `destinos(f)` y `ponerTemas(f, destinos)`, que mantienen las ideas al día.
- `lista`: `datos.nombre`, `desc`.
- `idea`: `texto` = versión actual; `datos.lista`, `desde`, `v` (desde cuándo está la versión actual), `antes` [{texto, desde, hasta}], `fin` (desde cuándo ya no vale), `orden`, `ejemplos` [{id, texto, f}], `frag` (fragmento del que salió). `lista` admite `sinDiario` (no enseñarla en el diario de cada día).
- `suceso`: `datos.nombre`. `vez`: `texto` = qué pasaba antes, `datos.suceso`, `datos.cuando` (hora local); `fecha` = día del diario. Sin rachas ni "días sin", a propósito.
- `cuestionario`: id `cuestionario-<c>`; `datos.nombre`, `desc`, `activo`. El original es `test` y puede no tener fila.

## Clases de entrada (2.1)
- Siguen siendo `tipo` = `normal`; la clase va en `datos.forma` (`FORMAS`): `memoria` (`epoca`, `anio`), `retrato` (la «Fotografía»), `carta` (`abre`, `cerrada`, `abierta`) y `mes` (`mes`, `aspectos` {id: {n, v, nota}}).
- Carta cerrada (`cerrada(e)`): hasta `abre` su texto no puede salir en ninguna pantalla. Usar siempre `textoDe(e)` / `publico(e)`, nunca `e.texto`, al mostrar, buscar o compartir.
- Se eligen dentro de la entrada, en el botón Plantillas (`elegirPlantilla`), que también tiene las preguntas (`GUIAS`) y «Encontrar la palabra».
- `palabra`: vocabulario suyo. `datos.c` (id de `conceptos.js`) o `t`/`d`/`no`; `texto` = su ejemplo; `fase`, `prox`, `repasos` [{f, r, x}], `aprendida`. Intervalos `PASOS_R`.
- Fragmentos de experimento o compromiso: `datos.conf` (0-10, cuánto lo creía), `senal` (en qué se notaría), `para` (fecha). Se piden al marcar (`pedirExtras`).
- Creencia: un `tema` con `datos.creencia`; `medidas` [{f, v}], `otra`, `prueba`. Cada fragmento suyo lleva `datos.lado[<tema>]` = `si` (la apoya) o `no` (la contradice). Lo que marcó otros días solo se enseña después de contestar hoy.
- `#traer=<base64 JSON>` (`traer`): enlace de una vez con fotos, una nota que pasa a carta, términos con su repaso orden de los siguientes (`ajustes().cola`) e ideas ya hechas (`hechas: [ids]`, pasan a «Ya no es así»). Se puede repetir sin duplicar.
- Un solo cuestionario: el test de interacciones (`#/test`). Los sucesos se llaman «Contar algo que se repite».

## Marcar mientras se escribe, listas y etiquetas (2.4)
- Botones de la entrada: Plantillas, Experimento, Compromiso, test, temas (`data-sec`, los más usados primero) y listas (`data-esp`, marcan el párrafo como los compromisos).
- Tema: un toque lo abre en el cursor y otro lo cierra (`seccion`). Abierto es una marca con `viva`, que crece con lo que se escribe; `viva` no se guarda. Si no se cierra, llega hasta lo último escrito.
- Párrafo en una lista: `pasarAListas` crea la idea con id fijo (`idIdea`). Mientras él no la cambie en la lista (`intacta`), sigue al párrafo y se va si se quita la marca. Borrarla de la lista (`borrarIdea`) quita la marca. Si borra el párrafo de la entrada, la idea se queda.
- Una idea nunca enseña lo de una carta cerrada (`deCarta`) ni, al compartir o en discreto, lo privado (`ideaPriv`). Un párrafo de una lista privada tampoco sale al compartir (`fragPriv`).
- Al leer, las marcas no se ven hasta tocar «Ver marcas» (o al llegar desde un tema o una lista). `deListas`: lo apuntado en las listas ese día, debajo de la entrada y en la página del día; nunca dentro del texto.
- Etiquetas (`#/etiquetas`): `propuestasEtq` junta las que solo cambian en la fecha (`sinFecha`); él confirma. No cambia `editado`. Para deshacer: `datos.etqAntes` {nombre: [las de antes]}, y en las notas `ajustes().etqNotas`.

## Logo y pantalla de carga (2.2)
- Logo: el sol saliendo de un libro abierto (`icons/`). Nada de emojis.
- `#carga` en `index.html`: el cielo de esa hora (`Cielo`), 0,9 s como mínimo, una vez por sesión. La pantalla anterior, con el logo quieto, la pone Android con `background_color` y no se puede cambiar más.

## Copia de seguridad (2.3)
- `descargarCopia`: un JSON con las tres tablas y las fotos (`fotos: {id: dataURL}`). Nunca lleva la clave. Si falta una foto, avisa y no cuenta como hecha. `ajustes().copia` = día de la última; la portada la propone cada 30 días (`tocaCopia`, `V.copiaLuego`).
- `verCopia`: restaurar solo añade. Lo que existe no se cambia; lo borrado y los textos distintos, solo si él lo marca (los distintos van como fila aparte, `copiaAparte`).
- Una fila restaurada lleva `_rest` hasta que se sube. `cruzarRestaurado` hace que nunca pise lo que ya hay en Google.
- Las fotos que Drive ya no tiene se vuelven a subir con otro nombre. La cola se sube en tandas de 60.

## Varios aparatos (2.1)
- Se empareja con `#emparejar=` (Ajustes, «Escribir desde otro aparato»). En iPad la app instalada no comparte datos con Safari: `vConectar` pide pegar el enlace.
- `cruzar()` baja antes de subir. Si dos aparatos han cambiado el mismo texto se guardan las dos versiones (`guardarCopia`, `datos.copiaDe`). `_base` = texto del que partió este aparato; en el editor, `baseTxt`.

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
- Barra: Calendario, Escribir (centro), Gráficas. El resto, en el menú lateral (`abrirCajon`), donde sale cada lista y cada tema por su nombre (grupos plegables, `V.plegado`). Se crean en Ajustes; `#/listas` y `#/temas` son la vista de todas, enlazada desde Ajustes. Escribir incluye el historial, la búsqueda y los filtros (`vInicio`; `#/historial?…` sigue valiendo).
- Al volver atrás se recupera la posición (`lugares`, `history.state.n`). Los paneles se cierran con el gesto de volver (`CloseWatcher`).
- La franja de abajo (barra de gestos) la pinta Android (diciembre de 2026: Chrome aún no dibuja las apps instaladas debajo, salvo con `chrome://flags/#web-app-short-edges-cutout-mode`; los márgenes `safe-area` ya están preparados) con el color del manifiesto (`theme_color`), que debe ser igual al de la barra de la app: blanco. No poner `id` en el manifiesto: cambiaría la identidad de la app instalada.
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
- Probar siempre en 360×760, claro y oscuro, con `pruebas/todo.sh`, y comprobar que el texto queda idéntico, antes de publicar.
