from prueba import *
import datetime
def met(g): g.context.route('https://api.open-meteo.com/**',lambda r:r.abort())
def nuevas(): return [x for x in filas('normal') if x['id'] not in ORIG]
SIN="localStorage.setItem('diario_vista',JSON.stringify({...JSON.parse(localStorage.getItem('diario_vista')||'{}'),preguntas:false}))"
with sync_playwright() as p:
    b,g=abrir(p); met(g); quieto(g); g.evaluate(SIN); g.reload(); g.wait_for_function("window.__diario&&window.__diario.S.entradas.size>200"); quieto(g); hoy=g.evaluate("new Date().toISOString().slice(0,10)")
    # carta nueva
    ir(g,'#/momentos'); g.tap('[data-nf=carta]'); g.wait_for_timeout(400); g.evaluate("document.querySelector('#txt').focus()"); g.keyboard.type('secretisimo xilofono\n\nadios'); g.tap('[data-an="5"]'); g.tap('#fc'); g.tap('#fc'); g.wait_for_timeout(400); quieto(g)
    c=[x for x in nuevas() if 'xilofono' in x['texto']]; d=json.loads(c[0]['datos']); ok('carta cerrada',len(c)==1 and d['forma']=='carta' and d['cerrada'] and d['abre'][:4]=='2031'); cid=c[0]['id']; print(g.inner_text('.mom')); 
    ir(g,'#/entrada/'+cid); ok('no se lee','xilofono' not in g.evaluate("document.body.innerHTML")); cap(g,'u_sobre'); ir(g,'#/escribir/'+cid); g.wait_for_timeout(200); ok('no se edita',g.locator('#txt').count()==0)
    ir(g,'#/?q=xilofono'); ok('no sale al buscar',g.locator('#lista .ent').count()==0); ir(g,'#/compartir'); ok('no sale al compartir','xilofono' not in g.evaluate("document.querySelector('#cv').textContent"))
    # llega el día
    DB['Entradas'][cid]['datos']=json.dumps({**d,'abre':hoy}); DB['Entradas'][cid]['sync']=ahora(); g.evaluate("window.__diario.sincronizar()"); g.wait_for_timeout(500); ir(g,'#/'); ok('avisa de que ha llegado',g.locator('a.llega').count()==1); cap(g,'u_llega'); g.locator('a.llega').tap(); g.wait_for_timeout(400); ok('se lee entera',g.evaluate("document.querySelector('#pTexto').textContent")=='secretisimo xilofono\n\nadios'); quieto(g); ir(g,'#/'); ok('deja de avisar',g.locator('a.llega').count()==0)
    # nota con carta -> carta cerrada, sin mirar su contenido
    nid=CARTA; t0=DB['Notas'][nid]['texto']; ir(g,'#/nota/'+nid); g.tap('#btnInfo'); g.locator('[data-pasar=carta]').tap(); g.wait_for_timeout(100); print('fecha propuesta',g.input_value('#pf')); g.tap('#pfs'); g.wait_for_timeout(500); quieto(g)
    e=DB['Entradas']['n-'+nid]; ok('nota a carta, texto idéntico',e['texto']==t0 and json.loads(e['datos'])['abre'][:4]=='2031' and DB['Notas'][nid]['borrado']=='1' and e['escrita_el']==DB['Notas'][nid]['escrita_el']); print(e['fecha'],e['etiquetas'])
    # memoria
    ir(g,'#/momentos'); g.tap('[data-nf=memoria]'); g.wait_for_timeout(400); g.fill('#fe','Verano de 2015'); g.fill('#txt','Una memoria'); ir(g,'#/momentos'); quieto(g); g.wait_for_timeout(200); ok('memoria',json.loads(nuevas()[-1]['datos'])['epoca']=='Verano de 2015'); cap(g,'u_mom')
    # revisión de dos meses
    for m,v in(('2026-10',6),('2026-11',8)):
        ir(g,'#/momentos'); g.tap('[data-nf=mes]'); g.wait_for_timeout(400); g.evaluate("m=>{const i=document.querySelector('#fm');i.value=m;i.dispatchEvent(new Event('change',{bubbles:true}))}",m)
        for a in g.query_selector_all('[data-as]'): a.query_selector(f'[data-v="{v}"]').click(); assert len(a.query_selector('.def').inner_text())>8
        if m=='2026-11': print(g.locator('.prev').first.inner_text()); g.evaluate("document.querySelector('.asp').scrollIntoView()"); cap(g,'u_rev')
        g.fill('#txt','revisión '+m); ir(g,'#/momentos'); quieto(g)
    r=[json.loads(x['datos']) for x in nuevas() if 'aspectos' in x['datos'] and '"mes"' in x['datos'] and json.loads(x['datos'])['forma']=='mes']; ok('dos revisiones con 9 aspectos y nota',len(r)==2 and all(len(x['aspectos'])==9 and all(a['nota'] for a in x['aspectos'].values()) for x in r)); ir(g,'#/graficas'); ok('serie de la revisión','Revisión del mes: Vida social' in g.inner_text('#serie'))
    # todas las notas de los aspectos
    ir(g,'#/momentos'); g.tap('[data-nf=mes]'); g.wait_for_timeout(300); mal=0
    for a in g.query_selector_all('[data-as]'):
        for n in range(11):
            a.query_selector(f'[data-v="{n}"]').click(); mal+=len(a.query_selector('.def').inner_text())<8
    ok('nota en cada número',mal==0); g.locator('#fas').tap(); g.wait_for_timeout(250); g.fill('#asn','Fe'); g.tap('#asa'); g.tap('#aso'); g.wait_for_timeout(300); ok('aspecto propio',g.locator('[data-as]').count()==10); ir(g,'#/')
    # vocabulario
    ir(g,'#/vocabulario'); g.tap('.voc .boton'); g.wait_for_timeout(200); g.fill('#cx','mi ejemplo'); g.tap('#cg'); g.wait_for_timeout(300); quieto(g); w=filas('palabra')[0]; dw=json.loads(w['datos']); ok('palabra guardada',w['texto']=='mi ejemplo' and dw['prox']>hoy)
    DB['Entradas'][w['id']]['datos']=json.dumps({**dw,'prox':'2026-12-20'}); DB['Entradas'][w['id']]['sync']=ahora(); g.evaluate("window.__diario.sincronizar()"); g.wait_for_timeout(400); ir(g,'#/'); print('portada:',g.inner_text('.hace').replace('\n',' ')); ir(g,'#/vocabulario'); ok('no enseña la respuesta antes',g.locator('.sol').count()==0); g.fill('#rx','lo que recuerdo'); g.tap('#rv'); g.wait_for_timeout(100); cap(g,'u_rep'); g.tap('[data-r=si]'); quieto(g); dw=json.loads(filas('palabra')[0]['datos']); ok('repaso',dw['fase']==1 and dw['repasos'][0]['x']=='lo que recuerdo'); ir(g,'#/vocabulario/'+w['id']); ok('ejemplo intacto',g.input_value('#cx')=='mi ejemplo')
    # dos aparatos
    vid=VID; b2=g.context.browser.new_context(viewport={'width':820,'height':1180},device_scale_factor=2,has_touch=True,locale='es-ES',timezone_id='Europe/Madrid',service_workers='block'); b2.route('https://script.google.com/**',srv); b2.add_init_script(RELOJ); b2.route(re.compile('nominatim|open-meteo|fonts'),lambda r:r.abort()); h=b2.new_page(); h.on('pageerror',lambda e:errs.append('B '+str(e)))
    ir(g,'#/ajustes'); link=g.evaluate("()=>{let x;navigator.clipboard.writeText=t=>{x=t;return Promise.resolve()};document.querySelector('#oc').click();return x}"); ok('enlace','#emparejar=' in link)
    h.goto(U); h.wait_for_timeout(500); h.screenshot(path=FOTOS+'u_con.png'); h.fill('#pe','hola '+link); h.tap('#pes'); h.wait_for_function("window.__diario.S.entradas.size>200"); h.wait_for_timeout(700); ok('iPad conectado',h.locator('#lista .ent').count()>5); h.screenshot(path=FOTOS+'u_ipad.png'); h.evaluate(SIN); h.reload(); h.wait_for_function("window.__diario&&window.__diario.S.entradas.size>200"); quieto(h)
    def escribe(pg,t): pg.evaluate("()=>{const t=document.querySelector('#txt');t.focus();t.setSelectionRange(0,0)}"); pg.keyboard.type(t); pg.wait_for_timeout(500)
    n0=len(nuevas()); ir(g,'#/escribir/'+vid); ir(h,'#/escribir/'+vid); escribe(g,'MOVIL '); escribe(h,'IPAD '); h.screenshot(path=FOTOS+'u_ipade.png'); ir(g,'#/'); quieto(g); ir(h,'#/'); h.wait_for_timeout(400); quieto(h); g.wait_for_timeout(300)
    ts=[x['texto'] for x in DB['Entradas'].values() if x.get('borrado')!='1']; ok('no se pierde ninguna versión','MOVIL '+ORIG[vid].replace('\r\n','\n') in [t.replace('\r\n','\n') for t in ts] and 'IPAD '+ORIG[vid].replace('\r\n','\n') in [t.replace('\r\n','\n') for t in ts]); print('copias',len(nuevas())-n0)
    # uno tras otro, sin conflicto: no hay copias
    v2=[k for k,v in ORIG.items() if DB['Entradas'][k]['tipo']=='normal' and 200<len(v)<3000][3]; n0=len(nuevas()); ir(g,'#/escribir/'+v2); escribe(g,'A '); ir(g,'#/'); quieto(g); h.evaluate("window.__diario.sincronizar()"); h.wait_for_timeout(400); ir(h,'#/escribir/'+v2); escribe(h,'B '); ir(h,'#/'); quieto(h); ok('por turnos, sin copias',DB['Entradas'][v2]['texto'].replace('\r\n','\n')=='B A '+ORIG[v2].replace('\r\n','\n') and len(nuevas())==n0)
    # sin red en el iPad y cambio en el móvil
    b2.set_offline(True); ir(h,'#/escribir/'+v2); escribe(h,'C '); ir(h,'#/'); g.evaluate("window.__diario.sincronizar()"); g.wait_for_timeout(300); ir(g,'#/escribir/'+v2); escribe(g,'D '); ir(g,'#/'); quieto(g); b2.set_offline(False); h.wait_for_timeout(300); h.evaluate("window.__diario.sincronizar()"); h.wait_for_timeout(600); quieto(h); ts=[x['texto'].replace('\r\n','\n')[:6] for x in DB['Entradas'].values()]; ok('sin red: las dos versiones','C B A ' in ts and 'D B A ' in ts)
    cam=[k for k,v in ORIG.items() if DB['Entradas'][k]['texto']!=v and k not in(vid,v2)]; ok('ningún otro texto ha cambiado',not cam); fin()
