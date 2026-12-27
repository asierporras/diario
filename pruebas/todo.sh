#!/bin/bash
# Todas las pruebas, una detrás de otra. Solo enseña lo que falla. Necesita: pip install playwright (y Chrome o Chromium).
cd "$(dirname "$0")"; mal=0
for t in escribir cartas_y_aparatos creencias copia listas_y_temas etiquetas vistas; do
  if s=$(timeout 400 python3 $t.py 2>&1); then echo "bien  $t ($(grep -c '^bien' <<<"$s") comprobaciones)"; else mal=1; echo "MAL   $t"; grep -E '^MAL|Error|line [0-9]+, in <module>' <<<"$s" | cut -c1-400; fi
done
exit $mal
