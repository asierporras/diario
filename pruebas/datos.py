"""Diario inventado para las pruebas. Nada de esto es de nadie: este repositorio es público.
Imita la forma de la hoja real (columnas, tipos de fila, saltos de línea \\r\\n, textos muy largos, fotos)."""
import datetime, json, random
R = random.Random(7)
COL = 'id fecha tipo estado texto etiquetas lugar lat lon fotos animo satisfaccion sueno trabajo clase datos creado escrita_el editado origen borrado partes sync'.split()
NOTA = 'id texto etiquetas creado escrita_el editado origen borrado partes sync'.split()
FRASES = '''Hoy he salido a andar por el monte y hacía viento.|El examen de botánica fue más corto de lo que pensaba.|He cocinado lentejas para tres días.|Quedé con unos amigos en la plaza y se alargó.|Me costó levantarme, pero luego fue bien.|Estuve leyendo un libro sobre barcos.|Llovió toda la tarde y arreglé la bicicleta.|Mañana tengo que estudiar para el examen.|No sé si apuntarme al coro.|El autobús llegó tarde otra vez.|He dormido mejor que ayer.|Preparé el examen con calma y lo entendí casi todo.|Vimos una película antigua, en blanco y negro.|Creo que me gusta más la mañana que la noche.'''.split('|')
VID, CARTA = 'e-prueba-0021', 'nota-carta'
def fila(cols, **k):
    b = {c: '' for c in cols}; b.update(etiquetas='[]', partes='1', sync='2026-12-23T00:00:00.000Z')
    if 'fotos' in cols: b.update(fotos='[]', datos='{}')
    b.update(k); return b
def crear():
    E, N, I = {}, {}, {}
    def e(id, fecha, tipo='normal', texto='', **k): E[id] = fila(COL, id=id, fecha=fecha, tipo=tipo, texto=texto, creado=fecha + 'T18:00:00.000Z', escrita_el=fecha + 'T18:00:00.000Z', editado=fecha + 'T18:00:00.000Z', **k)
    d, fin = datetime.date(2025, 6, 10), datetime.date(2026, 12, 20); paso = (fin - d).days / 209
    for n in range(210):
        f = (d + datetime.timedelta(round(n * paso))).isoformat(); sep = '\r\n\r\n' if n % 3 == 0 else '\n\n'
        t = sep.join(' '.join(R.choices(FRASES, k=R.randint(2, 5))) for _ in range(90 if n == 100 else R.randint(1, 6)))
        if n % 17 == 0: t += '  \n espacios  raros…  8/10 y «comillas» 🙂 '
        e('e-%03d' % n, f, texto=t, etiquetas=json.dumps(['Casa'] if n % 5 == 0 else ['Campo', 'Amigos'] if n % 7 == 0 else [], ensure_ascii=False), lugar='Plaza Mayor' if n % 4 == 0 else '', lat='42.8' if n % 4 == 0 else '', lon='-1.6' if n % 4 == 0 else '')
    e(VID, '2026-12-21', texto='Hoy el examen salió bien.\r\n\r\nLuego fui a la plaza  con dos espacios.\r\n', etiquetas='["Casa"]', fotos='["F-uno"]')
    e('e-foto', '2026-12-22', texto='', fotos='["local:vieja1"]')
    e('e-borrada', '2026-12-10', texto='Entrada borrada hace días.', borrado='1')
    for n, f in enumerate(['2026-12-21', '2026-12-20', '2026-12-18', '2026-12-15']): e('dia-' + f, f, 'dia', animo=str(5 + n), sueno='7.5', datos=json.dumps({'dopamina': str(3 + n)}))
    e('exp-abierto', '2026-12-12', 'experimento', estado='abierto', datos='{"prediccion":"Creo que lloverá","confianza":"6"}')
    e('tema-uno', '2026-12-01', 'tema', datos='{"nombre":"Control de dopamina","h":280,"palabras":""}')
    for l in range(3):
        e('lista-%d' % l, '2026-12-01', 'lista', datos=json.dumps({'nombre': 'Lista %d' % l, 'desc': ''}))
        for i in range(4): e('idea-%d-%d' % (l, i), '2026-12-01', 'idea', texto='Idea inventada %d de la lista %d' % (i, l), datos=json.dumps({'lista': 'lista-%d' % l, 'desde': '2026-12-01', 'v': '2026-12-01', 'antes': [], 'orden': i}))
    N[CARTA] = fila(NOTA, id=CARTA, texto='Carta 2031\r\n\r\nHola, dentro de 5 años. ¿Sigue lloviendo?\r\n', etiquetas='["Carta2031"]', creado='2026-05-12T10:00:00.000Z', escrita_el='2026-05-12T10:00:00.000Z', editado='2026-05-12T10:00:00.000Z')
    for n in range(8): N['nota-%d' % n] = fila(NOTA, id='nota-%d' % n, texto='Nota inventada %d\r\ncon dos líneas' % n, creado='2026-11-0%dT10:00:00.000Z' % (n + 1), editado='2026-11-0%dT10:00:00.000Z' % (n + 1))
    for n, i in enumerate('i01inva i02conf i03raci i04auto i05dive i06esfu i07term i08irme i09libr i10prod i11comp i12cari i13atra i14term i15inte'.split()): I[i] = {'id': i, 'name': 'Pregunta %d' % (n + 1), 'type': 'scale', 'order': n + 1, 'active': True, 'sync': '2026-12-23T00:00:00.000Z'}
    I['i90'] = {'id': 'i90', 'name': '¿Qué pasó?', 'type': 'text', 'order': 90, 'active': True, 'sync': '2026-12-23T00:00:00.000Z'}
    return {'Entradas': E, 'Notas': N, 'Items': I}
