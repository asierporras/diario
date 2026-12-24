# Estado técnico (para retomar el trabajo en otra conversación)

**Regla absoluta:** el texto del usuario nunca se edita, corrige ni completa. `\r\n` incluido. Si no lo toca, no se reenvía (`_textoNuevo`). Ningún texto personal ni generado por IA en este repositorio ni en la app (es público).

- `app.js` toda la app (sin dependencias) · `style.css` · `sw.js` (subir `diario-vX` en cada publicación, junto con `VERSION`).
- Servidor: Apps Script "Diario servidor" → hoja "Diario" (Entradas, Notas, Items, Trozos, Versiones) y carpeta "Diario · fotos". La app usa siempre la URL `/exec` (`SERVIDOR`); la `/dev` falla.
- Filas de Entradas por `tipo`: `normal`, `test`, `experimento` (entradas) · `dia` (registro del día, id `dia-AAAA-MM-DD`) · `ajustes` (medidas activas y descripciones de escalas, compartido entre aparatos). `vivas()` solo devuelve entradas.
- Medidas del día: `MEDIDAS`. Con columna propia: animo, sueno, trabajo. El resto en `datos`. Retiradas de la interfaz, con datos antiguos conservados en la hoja: satisfaccion, clase.
- El servidor admite campos nuevos dentro de `datos` sin cambiar nada. Una columna nueva sí obliga a actualizar y volver a implementar el Apps Script.
- Aspecto y hora de fin del día: `V` (localStorage, por aparato).
- El test usa los `Items`; cada respuesta guarda copia de nombre y tipo del ítem.
- Probar siempre en 360×760 con servidor simulado, y comprobar que el texto queda idéntico, antes de publicar.
