"""Copia de seguridad: lo que sale en el archivo, y restaurar en cada caso en que se puede perder algo."""
from prueba import *
n1=lambda t:t.replace('\r\n','\n')
def baja(g,sel):
    with g.expect_download() as d: g.locator(sel).tap()
    r='/tmp/diario-copia-prueba.json'; d.value.save_as(r); return r
def elige(g,sel,r):
    with g.expect_file_chooser() as f: g.locator(sel).tap()
    f.value.set_files(r); g.wait_for_selector('.panelsel'); g.wait_for_timeout(250)
def restaura(g): g.locator('.panelsel [data-si]').tap(); g.wait_for_selector('.panelsel',state='detached',timeout=20000)
def nuevo(b,cfg):
    c=b.new_context(viewport={'width':360,'height':760},has_touch=True,is_mobile=True,locale='es-ES',timezone_id='Europe/Madrid',service_workers='block'); c.add_init_script(RELOJ); c.route('https://script.google.com/**',srv); c.route(re.compile('nominatim|open-meteo|fonts'),lambda r:r.abort())
    if cfg: c.add_init_script("localStorage.getItem('diario_cfg')||localStorage.setItem('diario_cfg',JSON.stringify({u:'https://script.google.com/x/exec',k:'k'}))")
    g=c.new_page(); g.on('pageerror',lambda e:errs.append(str(e))); g.goto(U); g.wait_for_timeout(1800); return g
with sync_playwright() as p:
    b,g=abrir(p); quieto(g)
    ok('la portada propone la copia',g.locator('#copiames').count()==1); g.locator('#copiames').tap(); g.wait_for_timeout(300); cap(g,'copia_pide'); r=baja(g,'.panelsel [data-si]'); g.wait_for_timeout(400)
    j=json.load(open(r)); E={x['id']:x for x in j['entradas']}
    ok('todos los textos, idénticos',all(E[k]['texto']==v for k,v in ORIG.items()) and all({x['id']:x for x in j['notas']}[k]['texto']==v for k,v in NORIG.items()))
    ok('avisa de la foto que falta y no la da por hecha','falta 1 foto' in g.inner_text('#aviso') and list(j['fotos'])==['F-uno'])
    DB['Entradas']['e-foto'].update(fotos='["F-dos"]',sync=ahora()); g.evaluate("window.__diario.sincronizar()"); g.wait_for_timeout(500); r=baja(g,'.panelsel [data-si]'); g.wait_for_timeout(500); quieto(g); j=json.load(open(r))
    ok('las dos fotos',sorted(j['fotos'])==['F-dos','F-uno'] and all(x.startswith('data:image/') for x in j['fotos'].values())); ok('sin la clave de Google','script.google' not in open(r).read()); ok('deja de proponerla',g.locator('#copiames').count()==0)
    # nada que hacer
    ir(g,'#/ajustes'); cap(g,'copia_ajustes'); elige(g,'#restaurar',r); ok('no falta nada','no falta nada' in g.inner_text('.panelsel')); g.locator('.panelsel [data-no]').tap(); g.wait_for_timeout(300)
    # borrar una y cambiar otra; la hoja queda igual salvo eso
    g.evaluate("()=>{}"); ir(g,'#/escribir/e-150'); g.evaluate("()=>{const t=document.querySelector('#txt');t.focus();t.setSelectionRange(0,0)}"); g.keyboard.type('CAMBIO '); g.wait_for_timeout(500); ir(g,'#/entrada/e-151'); g.wait_for_timeout(300); g.locator('#borrar').tap(); g.wait_for_timeout(150); g.locator('#borrar').count() and g.locator('#borrar').tap(); g.wait_for_timeout(400); quieto(g); ok('borrada',DB['Entradas']['e-151']['borrado']=='1')
    ir(g,'#/ajustes'); elige(g,'#restaurar',r); cap(g,'copia_panel'); g.locator('#rb').tap(); g.locator('#ro').tap(); restaura(g); quieto(g)
    ok('recuperada con su texto',DB['Entradas']['e-151']['borrado']!='1' and DB['Entradas']['e-151']['texto']==ORIG['e-151']); ok('la actual no se pisa',n1(DB['Entradas']['e-150']['texto'])=='CAMBIO '+n1(ORIG['e-150'])); c=[x for x in DB['Entradas'].values() if 'copiaDe' in str(x['datos'])]; ok('la de la copia, aparte e idéntica',len(c)==1 and c[0]['texto']==ORIG['e-150'])
    ir(g,'#/ajustes'); elige(g,'#restaurar',r); ok('repetir no duplica',g.locator('#ro').count()==0 and g.locator('#rb').count()==0); g.locator('.panelsel [data-no]').tap()
    # archivo que no es
    open('/tmp/no.json','w').write('{"a":1}'); g.wait_for_timeout(300)
    with g.expect_file_chooser() as f: g.locator('#restaurar').tap()
    f.value.set_files('/tmp/no.json'); g.wait_for_timeout(300); ok('rechaza otro archivo','no es una copia' in g.inner_text('#aviso')); b1=g.context.browser
    # desastre: hoja vacía, fotos borradas de Drive y móvil nuevo
    guardado={t:dict(v) for t,v in DB.items()}
    for t in DB: DB[t].clear()
    DRIVE.clear(); h=nuevo(b1,True); elige(h,'#restaurar',r) if h.locator('#restaurar').count() else (ir(h,'#/ajustes'),elige(h,'#restaurar',r)); print(h.inner_text('.panelsel p b')); restaura(h); h.wait_for_timeout(1500); quieto(h)
    ok('la hoja vacía se vuelve a llenar, textos idénticos',all(DB['Entradas'].get(k,{}).get('texto')==v for k,v in ORIG.items() if k!='e-borrada') and all(DB['Notas'][k]['texto']==v for k,v in NORIG.items()) and len(DB['Items'])>=15)
    fs=[f for x in DB['Entradas'].values() for f in json.loads(x.get('fotos') or '[]')]; ok('las fotos se vuelven a subir',len(fs)==2 and all(f in DRIVE and DRIVE[f]==FOTO for f in fs))
    # móvil nuevo sin conectar: se puede leer; al conectar después manda Google
    k=nuevo(b1,False); cap(k,'copia_conectar'); elige(k,'#rcop',r); restaura(k); k.wait_for_timeout(500); ok('sin Google también se lee',k.locator('#lista .ent').count()>5)
    DB['Entradas']['e-160'].update(texto='Más nuevo en Google',sync=ahora()); k.evaluate("localStorage.setItem('diario_cfg',JSON.stringify({u:'https://script.google.com/x/exec',k:'k'}))"); n=len(DB['Entradas']); k.reload(); k.wait_for_function("window.__diario&&window.__diario.S.entradas.size>200"); k.wait_for_timeout(1500); quieto(k)
    ok('lo más nuevo de Google no se pisa',DB['Entradas']['e-160']['texto']=='Más nuevo en Google' and k.evaluate("window.__diario.S.entradas.get('e-160').texto")=='Más nuevo en Google'); ok('y el texto de la copia queda aparte',len(DB['Entradas'])==n+1 and any(x['texto']==ORIG['e-160'] for x in DB['Entradas'].values())); ok('ningún otro texto ha cambiado',not [i for i,v in ORIG.items() if i not in('e-borrada','e-160') and DB['Entradas'][i]['texto']!=v])
    fin()
