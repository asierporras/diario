from prueba import *
import base64
SIN="localStorage.setItem('diario_vista',JSON.stringify({...JSON.parse(localStorage.getItem('diario_vista')||'{}'),preguntas:false,tiempo:false}))"
L='#traer='+base64.urlsafe_b64encode(json.dumps({'fotos':{'local:vieja1':'F-dos'},'carta':{'n':CARTA,'abre':'2031-05-12'},'palabras':[[c,'2026-12-01','2026-12-25'] for c in('conducta-seguridad','inmediatez','coste-hundido','ruptura')],'cola':['autofoco']}).encode()).decode().rstrip('=')
with sync_playwright() as p:
    b,g=abrir(p); quieto(g); g.evaluate(SIN); nid=CARTA; t0=DB['Notas'][nid]['texto']
    g.goto('about:blank'); g.goto(U+L); g.wait_for_function("window.__diario&&window.__diario.S.entradas.size>200"); g.wait_for_timeout(900); print(g.inner_text('#aviso')); quieto(g)
    e=DB['Entradas']['n-'+nid]; d=json.loads(e['datos']); ok('carta cerrada, texto idéntico',e['texto']==t0 and d['abre']=='2031-05-12' and d['cerrada'] and DB['Notas'][nid]['borrado']=='1' and e['fecha']=='2026-05-12')
    ok('4 términos',len(filas('palabra'))==4 and all(x['texto']=='' for x in filas('palabra'))); ok('fotos recuperadas',not any('local:' in str(x['fotos']) for x in DB['Entradas'].values()))
    n=len(DB['Entradas']); g.goto('about:blank'); g.goto(U+L); g.wait_for_function("window.__diario&&window.__diario.S.entradas.size>200"); g.wait_for_timeout(800); print(g.inner_text('#aviso')); quieto(g); ok('repetir no duplica',len(DB['Entradas'])==n)
    ir(g,'#/momentos'); print(g.inner_text('.mom').replace('\n',' / ')); ir(g,'#/vocabulario'); cap(g,'w_voc'); print(g.inner_text('.voc h2'))
    # experimento con predicción
    ir(g,'#/escribir?tipo=normal'); g.wait_for_timeout(200); g.evaluate("document.querySelector('#txt').focus()"); g.keyboard.type('Creo que se irá pronto.'); g.tap('[data-esp=tema-experimento]'); g.wait_for_timeout(350); g.fill('#xs','Se levanta antes de una hora'); mal=0
    for i in range(11): g.locator(f'#xc [data-v="{i}"]').tap(); mal+=len(g.inner_text('#xc .def'))<4
    ok('nota en cada número',mal==0); g.locator('#xc [data-v="4"]').tap(); cap(g,'w_pred'); g.tap('.panelsel [data-ok]'); g.wait_for_timeout(300); g.keyboard.type(' Y'); g.wait_for_timeout(500); ir(g,'#/'); quieto(g); f=filas('fragmento')[0]; d=json.loads(f['datos']); ok('predicción guardada',d['conf']==4 and d['senal']=='Se levanta antes de una hora'); 
    ir(g,'#/escribir?tipo=normal'); g.wait_for_timeout(300); ok('sale con lo pendiente','Lo creías 4 de 10' in g.inner_text('.pend')); cap(g,'w_pend'); g.locator('.pend [data-x=no]').first.tap(); quieto(g); ir(g,'#/graficas'); ok('resumen','40 de 100' in g.inner_text('#vista'))
    # creencia
    ir(g,'#/creencias'); g.tap('#nc'); g.fill('.panelsel input','Una creencia mía'); g.tap('.panelsel .prim'); g.wait_for_timeout(350); mal=0
    for i in range(11): g.locator(f'.voc [data-v="{i}"]').tap(); mal+=len(g.inner_text('.voc .def'))<6
    ok('notas creencia',mal==0); g.tap('#cbus'); g.wait_for_timeout(250); g.fill('#bp','examen'); g.wait_for_timeout(500); g.locator('[data-r]').nth(0).tap(); g.locator('[data-r]').nth(2).tap(); g.wait_for_timeout(200); g.go_back(); g.wait_for_timeout(300); ok('por colocar',g.locator('#cf [data-f]').count()==2); g.locator('#cf [data-l=no]').first.tap(); g.wait_for_timeout(150); g.locator('#cf [data-l=si]').first.tap(); g.wait_for_timeout(150); g.fill('#c1','otra explicación'); cap(g,'w_cre'); ir(g,'#/creencias'); quieto(g); print(g.inner_text('.mom')); c=[x for x in filas('tema') if 'creencia' in x['datos']][0]; ok('guardada',json.loads(c['datos'])['otra']=='otra explicación')
    ir(g,'#/temas'); ok('no se mezcla con los temas',g.locator('text=Una creencia mía').count()==0); ir(g,'#/'); g.wait_for_timeout(500); g.tap('#menu'); g.wait_for_timeout(350); cap(g,'w_menu'); print('ancho',g.evaluate("document.documentElement.scrollWidth"))
    cam=[k for k,v in ORIG.items() if DB['Entradas'][k]['texto']!=v]; ok('ningún texto tuyo ha cambiado',not cam); fin()
