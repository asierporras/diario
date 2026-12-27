"""2.4: listas y temas en el menú, temas que se abren y se cierran al escribir, párrafos que pasan a una lista, ejemplos y lo de las listas en el diario."""
from prueba import *
SIN="localStorage.setItem('diario_vista',JSON.stringify({...JSON.parse(localStorage.getItem('diario_vista')||'{}'),preguntas:false,tiempo:false}))"
def D(x): return json.loads(x['datos'])
def nuevas(): return [x for x in filas('normal') if x['id'] not in ORIG]
def fr(): return filas('fragmento')
def ideas(l): return [x for x in filas('idea') if D(x)['lista']==l]
def pon(g,i): g.evaluate("i=>{const t=document.querySelector('#txt');t.focus();if(i<0)i=t.value.length;t.setSelectionRange(i,i)}",i)
def sale(g): g.wait_for_timeout(500); ir(g,'#/'); quieto(g)
def abre(g,i): ir(g,'#/escribir/'+i); g.wait_for_timeout(200)
def marcada(g): return g.evaluate("[...document.querySelectorAll('#capa mark')].map(m=>m.textContent).join('|')")
with sync_playwright() as p:
    b,g=abrir(p); quieto(g); g.evaluate(SIN); g.reload(); g.wait_for_function("window.__diario&&window.__diario.S.entradas.size>200"); quieto(g)
    # menú
    g.tap('#menu'); g.wait_for_timeout(350); ok('las listas y los temas salen en el menú',g.locator('.lat a.sub:has-text("Lista ")').count()==3 and g.locator('.lat a.sub:has-text("Control de dopamina")').count()==1); cap(g,'l_menu')
    g.locator('.lat summary').first.tap(); g.wait_for_timeout(150); g.locator('.lat a.sub:has-text("dopamina")').tap(); g.wait_for_timeout(400); ok('se abre el tema','#/tema/tema-uno' in g.url)
    ir(g,'#/'); g.tap('#menu'); g.wait_for_timeout(350); ok('recuerda lo plegado',not g.locator('.lat a.sub:has-text("Lista 1")').is_visible()); g.locator('.lat summary').first.tap(); g.locator('.lat a.sub:has-text("Lista 1")').tap(); g.wait_for_timeout(350); ok('se abre la lista',g.inner_text('#titulo')=='Lista 1')
    ir(g,'#/ajustes'); g.tap('#nl'); g.fill('.panelsel input','Hallazgos'); g.tap('.panelsel .prim'); g.wait_for_timeout(400); quieto(g); HA=[x for x in filas('lista') if 'Hallazgos' in x['datos']][0]['id']; ok('lista creada desde Ajustes',g.url.endswith(HA))
    # tema abierto y cerrado mientras se escribe
    ir(g,'#/escribir?tipo=normal'); pon(g,-1); g.keyboard.type('Antes. '); s=g.locator('[data-sec="tema-uno"]'); s.tap(); ok('el botón queda puesto',s.get_attribute('aria-pressed')=='true')
    g.keyboard.type('Dentro uno.\nDentro doss'); g.keyboard.press('Backspace'); g.keyboard.type('.'); ok('se ve marcado mientras escribe',marcada(g).replace('|','')=='Dentro uno.\nDentro dos.'); cap(g,'l_abierto')
    s.tap(); ok('el botón se quita al cerrar',s.get_attribute('aria-pressed')=='false'); g.keyboard.type('\nFuera.\n\nUn hallazgo entero.'); g.locator(f'[data-esp="{HA}"]').tap(); g.wait_for_timeout(200); cap(g,'l_lista'); sale(g)
    T='Antes. Dentro uno.\nDentro dos.\nFuera.\n\nUn hallazgo entero.'; e=nuevas()[0]; i=e['id']; ok('texto exacto',e['texto']==T and len(nuevas())==1)
    f=[x for x in fr() if 'tema-uno' in D(x)['temas']]; ok('el tema guarda solo lo de dentro',len(f)==1 and f[0]['texto']=='Dentro uno.\nDentro dos.')
    h=ideas(HA); ok('el párrafo está en la lista',len(h)==1 and h[0]['texto']=='Un hallazgo entero.' and D(h[0])['desde']==e['fecha'])
    # guardado, no se ve marcado hasta pedirlo
    ir(g,'#/entrada/'+i); ok('al leer no se ven las marcas',g.locator('#pTexto mark').count()==0); g.tap('#vermarcas'); ok('se pueden ver',g.locator('#pTexto mark').count()>=2); ok('lo de la propia entrada no se repite',g.locator('.dlis').count()==0); cap(g,'l_leer')
    ir(g,'#/entrada/'+i+'?f='+f[0]['id']); ok('desde un tema sí se ven',g.locator('#pTexto mark').count()>=2)
    # sin cerrar, y con cambios antes y dentro
    abre(g,i); pon(g,-1); g.keyboard.type('\n'); g.locator('[data-sec="tema-uno"]').tap(); g.keyboard.type('Sin cerrar.'); pon(g,0); g.keyboard.type('Ya. '); sale(g)
    e=nuevas()[0]; ok('texto exacto otra vez',e['texto']=='Ya. '+T+'\nSin cerrar.'); f=[x for x in fr() if 'tema-uno' in D(x)['temas']]; ok('sin cerrar llega hasta lo último escrito',sorted(x['texto'] for x in f)==['Dentro uno.\nDentro dos.','Sin cerrar.']); ok('las posiciones cuadran',all(e['texto'][D(x)['ini']:D(x)['fin']]==x['texto'] for x in fr()))
    # abrir y cerrar sin escribir no deja nada
    n=len(fr()); abre(g,i); pon(g,-1); g.keyboard.type(' '); s=g.locator('[data-sec="tema-uno"]'); s.tap(); s.tap(); sale(g); ok('un tema vacío no deja marca',len(fr())==n)
    # dos temas a la vez, uno dentro de otro
    ir(g,'#/ajustes'); g.tap('#nt'); g.fill('.panelsel input','Monte'); g.tap('.panelsel .prim'); g.wait_for_timeout(300); quieto(g); MO=[x for x in filas('tema') if 'Monte' in x['datos']][0]['id']
    abre(g,i); pon(g,-1); g.keyboard.type('\nA'); g.locator('[data-sec="tema-uno"]').tap(); g.keyboard.type('B'); g.locator(f'[data-sec="{MO}"]').tap(); g.keyboard.type('C'); g.locator('[data-sec="tema-uno"]').tap(); g.keyboard.type('D'); g.locator(f'[data-sec="{MO}"]').tap(); g.keyboard.type('E'); sale(g)
    ok('dos temas cruzados',any(x['texto']=='BC' and D(x)['temas']==['tema-uno'] for x in fr()) and any(x['texto']=='CD' and D(x)['temas']==[MO] for x in fr()))
    # corregir el párrafo corrige la idea; si él la cambia en la lista, ya no
    abre(g,i); t=g.evaluate("document.querySelector('#txt').value"); pon(g,t.index('entero')); g.keyboard.type('muy '); sale(g); ok('la idea sigue al párrafo',ideas(HA)[0]['texto']=='Un hallazgo muy entero.' and len(ideas(HA))==1)
    # ejemplos
    ir(g,'#/lista/'+HA); g.locator('#is .abrir').first.tap(); ok('enlaza con la entrada',g.locator('#is a[href*="'+i+'"]').count()==1); g.tap('[data-a=ejemplo]'); g.fill('[data-ed]','Un caso  concreto'); g.tap('[data-a=guardar]'); g.wait_for_timeout(200); quieto(g); ok('ejemplo guardado',D(ideas(HA)[0])['ejemplos'][0]['texto']=='Un caso  concreto' and ideas(HA)[0]['texto']=='Un hallazgo muy entero.'); ok('se ve',g.locator('.ejs .texto').inner_text().startswith('Un caso')); cap(g,'l_ejemplo')
    g.tap('[data-ej]'); g.fill('[data-ed]','Otro caso'); g.tap('[data-a=guardar]'); g.wait_for_timeout(200); g.tap('[data-a=ejemplo]'); g.fill('[data-ed]','Segundo'); g.tap('[data-a=guardar]'); g.wait_for_timeout(200); g.locator('[data-ej]').nth(1).tap(); g.tap('[data-a=quitaej]'); g.tap('[data-a=quitaej]'); g.wait_for_timeout(200); quieto(g); ok('editar y quitar ejemplos',[x['texto'] for x in D(ideas(HA)[0])['ejemplos']]==['Otro caso'])
    # borrar de la lista quita la marca, no el párrafo
    t0=nuevas()[0]['texto']; g.tap('[data-a=borrar]'); g.tap('[data-a=borrar]'); g.wait_for_timeout(300); quieto(g); ok('borrar de la lista quita la marca, no el párrafo',not ideas(HA) and not [x for x in fr() if HA in x['datos']] and nuevas()[0]['texto']==t0)
    # volver a marcarlo; quitar la marca lo quita de la lista
    def marca(): abre(g,i); t=g.evaluate("document.querySelector('#txt').value"); pon(g,t.index('hallazgo')); g.locator(f'[data-esp="{HA}"]').tap(); sale(g)
    marca(); ok('se puede volver a marcar',len(ideas(HA))==1); marca(); ok('quitar la marca lo quita de la lista',len(ideas(HA))==0 and nuevas()[0]['texto']==t0)
    # si él ya la ha cambiado en la lista, no se pierde
    marca(); ir(g,'#/lista/'+HA); g.locator('#is .abrir').first.tap(); g.tap('[data-a=cambio]'); g.fill('[data-ed]','Versión mía'); g.tap('[data-a=guardar]'); g.wait_for_timeout(200); marca(); ok('lo trabajado en la lista no se borra',[x['texto'] for x in ideas(HA)]==['Versión mía'])
    # lo apuntado en una lista, en el diario de ese día
    ir(g,'#/lista/lista-1'); g.fill('#nit','Apunte de hoy'); g.tap('#ni .prim'); g.wait_for_timeout(200); quieto(g); hoy=nuevas()[0]['fecha']; ir(g,'#/dia/'+hoy); ok('sale en el día','Apunte de hoy' in g.inner_text('.dlis')); ir(g,'#/entrada/'+i); ok('y en la entrada','Apunte de hoy' in g.inner_text('.dlis') and nuevas()[0]['texto']==t0); g.evaluate("document.querySelector('.dlis').scrollIntoView({block:'center'})"); cap(g,'l_dia')
    ir(g,'#/lista/lista-1'); g.evaluate("document.querySelector('#led').closest('details').open=true"); g.tap('#ledi'); g.tap('#leg'); g.wait_for_timeout(200); ir(g,'#/dia/'+hoy); ok('se puede quitar por lista','Apunte de hoy' not in g.inner_text('#vista'))
    # el test, desde la entrada, y volver
    abre(g,i); pon(g,-1); g.keyboard.type('Z'); g.tap('#btnTest'); g.wait_for_timeout(400); ok('se abre el test',g.locator('#test').count()==1); g.locator('#test [data-v="4"]').first.tap(); g.wait_for_timeout(500); g.tap('form .prim[type=submit]'); g.wait_for_timeout(400); ok('vuelve a la entrada con lo escrito',g.locator('#txt.hoja').count()==1 and g.evaluate("document.querySelector('#txt').value")==t0+'Z'); sale(g); ok('test guardado',len([x for x in filas('test')])==1 and len(nuevas())==1)
    # texto con \r\n: marcar desde la lectura en una lista
    ir(g,'#/entrada/'+VID); g.tap('#marcar'); g.locator('.par').nth(1).tap(); g.locator('.barramarca .prim').tap(); g.wait_for_timeout(300); cap(g,'l_elegir'); g.locator(f'.panelsel [data-t="{HA}"]').tap(); g.locator('.panelsel [data-si]').tap(); g.wait_for_timeout(300); quieto(g); ok('marcar al releer en una lista',any(x['texto']=='Luego fui a la plaza  con dos espacios.' for x in ideas(HA)) and DB['Entradas'][VID]['texto']==ORIG[VID])
    # privado: ni la lista ni el párrafo salen al compartir
    ir(g,'#/privado'); g.locator(f'[data-k="lista:{HA}"]').tap(); quieto(g); ir(g,'#/compartir'); g.locator('[data-q=listas]').check(); g.locator('#cp [data-d]').last.tap(); g.wait_for_timeout(300); t=g.evaluate("document.querySelector('#cv').textContent"); ok('una lista privada no sale, ni sus párrafos','Luego fui a la plaza  con' not in t and 'Versión mía' not in t and 'LISTA: Lista 1' in t)
    # una carta cerrada no se lee a través de la lista
    ir(g,'#/escribir?tipo=normal'); pon(g,-1); g.keyboard.type('Secreto de la carta.'); g.locator('[data-esp="lista-2"]').tap(); sale(g); c=[x for x in nuevas() if 'Secreto' in x['texto']][0]
    g.evaluate("i=>{const e=window.__diario.S.entradas.get(i);e.datos={...e.datos,forma:'carta',abre:'2031-01-01',cerrada:'2026-12-25T10:00:00Z'}}",c['id']); ir(g,'#/lista/lista-2'); ok('la carta cerrada no asoma en la lista','Secreto' not in g.inner_text('#vista')); ir(g,'#/dia/'+hoy); ok('ni en el día','Secreto' not in g.inner_text('#vista'))
    # enlace que quita de la lista lo ya hecho, con la app abierta; repetirlo no cambia nada
    import base64; L='#traer='+base64.urlsafe_b64encode(json.dumps({'hechas':['idea-0-1','idea-0-3','idea-no-existe']}).encode()).decode().rstrip('=')
    for vez in(1,2):
        g.evaluate("h=>{location.hash=h}",L); g.wait_for_timeout(1200); g.wait_for_function("window.__diario&&window.__diario.S.entradas.size>200"); g.wait_for_timeout(700); quieto(g); a=g.inner_text('#aviso'); ok('enlace de ideas hechas %d: %s'%(vez,a),('2 ideas' in a) if vez==1 else 'Ya estaba' in a)
    ok('fuera las hechas, y solo esas',sorted(x['id'] for x in ideas('lista-0') if D(x).get('fin'))==['idea-0-1','idea-0-3'] and all(x['texto']==ORIG[x['id']] for x in ideas('lista-0')))
    # borrar la lista entera no toca las entradas
    ir(g,'#/lista/'+HA); g.evaluate("document.querySelector('#led').closest('details').open=true"); g.tap('#leb'); g.tap('#leb'); g.wait_for_timeout(500); quieto(g); ok('borrar la lista quita sus marcas',not ideas(HA) and not [x for x in fr() if HA in x['datos']])
    ok('ningún texto antiguo ha cambiado',not [k for k,v in ORIG.items() if DB['Entradas'][k]['texto']!=v]); print('ancho',g.evaluate("document.documentElement.scrollWidth")); fin()
