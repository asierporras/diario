#!/bin/bash
# Publica la app: ./publicar.sh "qué cambia"
# Se para sola si algo no está listo. Para volver a una versión anterior: ./publicar.sh --volver 2.2.0
# Cada versión es un commit cuyo mensaje empieza por su número: no hacen falta etiquetas
set -e; cd "$(dirname "$0")"
de() { git log --format='%H %s' | awk -v v="$1:" '$2==v{print $1; exit}'; }
G=(git -c user.name=Claude -c user.email=noreply@anthropic.com); PAGINA=https://asierporras.github.io/diario
if [ "$1" = --volver ]; then
  c=$(de "$2"); [ -n "$c" ] || { echo "No existe la $2. Hay: $(git log --format=%s | grep -oE '^[0-9]+\.[0-9]+\.[0-9]+:' | tr -d ':' | tr '\n' ' ')"; exit 1; }
  [ -z "$(git status --porcelain)" ] || { echo "Hay cambios sin guardar"; exit 1; }
  v=$(sed -n "s/.*VERSION = '\([0-9.]*\)'.*/\1/p" app.js | head -1); n="${v%.*}.$((${v##*.} + 1))"
  git checkout -q "$c" -- app.js cielo.js conceptos.js style.css index.html sw.js manifest.webmanifest i icons fonts
  sed -i "s/VERSION = '[0-9.]*'/VERSION = '$n'/" app.js; sed -i "s/diario-v[0-9.]*/diario-v$n/" sw.js; sed -i "1s/v[0-9.]*[0-9]/v$n/" ESTADO.md
  echo "Preparada la $n con la app de la $2. Revísala y publica con: ./publicar.sh \"Vuelta a la $2\""; exit
fi
[ -n "$1" ] || { echo 'Falta el resumen: ./publicar.sh "qué cambia"'; exit 1; }
v=$(sed -n "s/.*VERSION = '\([0-9.]*\)'.*/\1/p" app.js | head -1)
git fetch -q origin main; [ "$(git rev-parse origin/main)" = "$(git merge-base HEAD origin/main)" ] || { echo "Otra conversación ha publicado mientras tanto: trae sus cambios antes"; exit 1; }
grep -q "diario-v$v'" sw.js || { echo "sw.js no tiene la versión $v"; exit 1; }
head -1 ESTADO.md | grep -q "v$v" || { echo "ESTADO.md no está al día con la $v"; exit 1; }
[ -z "$(de "$v")" ] || { echo "La $v ya está publicada: sube el número"; exit 1; }
for f in *.js; do node --check "$f"; done
python3 - <<'P'
import re,os,sys,glob
s=open('sw.js',encoding='utf-8').read(); l=set(re.findall(r"'([\w./-]+\.[a-z]\w+)'",s.split('self.addEventListener')[0])); l|={'i/'+n+'.webp' for n in re.search(r"\.\.\.'([^']+)'",s).group(1).split()}
hay={f for f in glob.glob('i/*.webp')+glob.glob('*.js')+glob.glob('*.css')+glob.glob('fonts/*.woff2') if f!='sw.js'}
if l-{f for f in l if os.path.exists(f)} or hay-l: sys.exit('sw.js: sobran %s, faltan %s'%(sorted(f for f in l if not os.path.exists(f)),sorted(hay-l)))
P
./pruebas/todo.sh || { echo "Hay pruebas que fallan: no se publica"; exit 1; }
git add -A; "${G[@]}" commit -qm "$v: $1"; git push -q origin HEAD:main
echo "Subida la $v. En un minuto, comprobar que $PAGINA/sw.js?v=$v dice diario-v$v"
