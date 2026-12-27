from prueba import *
def nuevas(): return [x for x in filas('normal') if x['id'] not in ORIG]
def sale(g,h='#/'): ir(g,h); quieto(g)
with sync_playwright() as p:
    b,g=abrir(p); quieto(g); _=0
    E="id=>window.__diario.S.entradas.get(id)"
    # 1 escribir sin guardar: preguntas, texto, etiqueta, experimento
    g.tap('#nueva'); g.wait_for_timeout(350); ok('salen las preguntas',g.locator('#cheq').count()==1)
    for m in g.query_selector_all('#chr .med[data-m]'):
        for n in range(11):
            m.query_selector(f'[data-v="{n}"]').click()
            if len(m.query_selector('.def').inner_text())<8: ok('nota de '+m.get_attribute('data-m')+str(n),False)
    g.locator('#chr [data-m=animo] [data-v="7"]').tap(); g.fill('#chr #h-sueno','7.5'); g.tap('#chok'); g.wait_for_timeout(300)
    ok('se ve lo pendiente',g.evaluate("scrollY")==0 and g.locator('.pend').is_visible()); g.evaluate("document.querySelector('#txt').focus()")
    T='Hola  dos espacios\n\nCreo que irá bien 8/10.\n\nFin '; g.keyboard.type(T); g.evaluate("()=>{const t=document.querySelector('#txt'),i=t.value.indexOf('irá');t.setSelectionRange(i,i)}"); g.tap('[data-esp=tema-experimento]'); g.wait_for_timeout(350); g.tap('.panelsel [data-ok]'); g.wait_for_timeout(300)
    g.fill('#et input','Prueba20'); g.keyboard.press('Enter'); g.wait_for_timeout(500); g.tap('#atras'); g.wait_for_timeout(300); quieto(g)
    e=nuevas(); ok('una sola entrada, texto exacto',len(e)==1 and e[0]['texto']==T and 'Prueba20' in e[0]['etiquetas']); i=e[0]['id']
    f=[x for x in filas('fragmento')]; ok('experimento marcado',len(f)==1 and f[0]['texto']=='Creo que irá bien 8/10.' and 'tema-experimento' in f[0]['datos'])
    dia=[x for x in filas('dia') if x['fecha']==e[0]['fecha']][0]; ok('registro del día',dia['animo']=='7' and str(dia['sueno'])=='7.5')
    # 2 seguir con la de hoy: entrada existente, no duplica nada
    ok('vuelve a la portada',g.evaluate("location.hash") in('#/','')); 
    g.wait_for_timeout(300); print(g.inner_text('#nueva')); 
    g.evaluate("h=>location.hash=h",'#/escribir/'+i); g.wait_for_timeout(300); g.evaluate("()=>{const t=document.querySelector('#txt');t.focus();t.setSelectionRange(0,0)}"); g.keyboard.type('Antes. '); g.wait_for_timeout(500)
    g.evaluate("()=>{Object.defineProperty(document,'visibilityState',{value:'hidden',configurable:true});document.dispatchEvent(new Event('visibilitychange'))}"); g.wait_for_timeout(300)
    g.keyboard.type('Mas. '); g.wait_for_timeout(500); g.evaluate("()=>{Object.defineProperty(document,'visibilityState',{value:'visible',configurable:true})}"); sale(g)
    e=nuevas(); f=filas('fragmento'); d=json.loads(f[0]['datos']); ok('editar en dos tiempos',e[0]['texto']=='Antes. Mas. '+T and len(e)==1); ok('marca se mueve y no se duplica',len(f)==1 and e[0]['texto'][d['ini']:d['fin']]==f[0]['texto'])
    # 3 pendiente en la siguiente
    g.evaluate("localStorage.setItem('diario_vista',JSON.stringify({...JSON.parse(localStorage.getItem('diario_vista')||'{}'),preguntas:false}))"); ir(g,'#/escribir?tipo=normal'); g.wait_for_timeout(300); 
    if g.locator('#cheq').count(): g.tap('#chok'); g.wait_for_timeout(300); g.evaluate("document.querySelector('#txt').focus()")
    cap(g,'t_pend'); ok('sale lo pendiente con su texto',g.locator('.pe .texto',has_text='Creo que irá bien 8/10.').count()==1)
    g.locator('.pe:has([data-x]) [data-x=parte]').first.tap(); quieto(g); d=json.loads(filas('fragmento')[0]['datos']); ok('cerrado',d.get('resultado')=='parte')
    sale(g); ok('entrada vacía no se guarda',len(nuevas())==1)
    # 4 cierre de golpe
    ir(g,'#/escribir?tipo=normal'); g.wait_for_timeout(300); 
    if g.locator('#cheq').count(): g.tap('#chok'); g.wait_for_timeout(300); g.evaluate("document.querySelector('#txt').focus()")
    g.evaluate("document.querySelector('#txt').focus()"); g.keyboard.type('Se cierra de golpe'); g.wait_for_timeout(600); cl=g.evaluate("Object.entries(localStorage).filter(x=>x[0].startsWith('borrador:'))"); g.goto('about:blank'); 
    g.goto(U); g.wait_for_function("window.__diario&&window.__diario.S.entradas.size>200"); g.wait_for_timeout(500); quieto(g); ok('se recupera solo',[x['texto'] for x in nuevas()].count('Se cierra de golpe')==1 and len(nuevas())==2); ok('sin copias sueltas',not g.evaluate("Object.keys(localStorage).filter(x=>x.startsWith('borrador:'))"))
    # 5 copia vieja 1.8 de entrada ya guardada
    vid=VID; g.evaluate("i=>localStorage.setItem('borrador:'+i,JSON.stringify({id:i,campos:{texto:'viejo sin guardar',fecha:'2026-12-21'}}))",vid); g.reload(); g.wait_for_function("window.__diario&&window.__diario.S.entradas.size>200"); quieto(g); ok('copia vieja no pisa',DB['Entradas'][vid]['texto']==ORIG[vid]); ir(g,'#/escribir/'+vid); ok('pregunta',g.locator('#viejo').count()==1); g.locator('#viejo [data-v=no]').tap(); sale(g)
    # 6 abrir y cerrar entradas antiguas no cambia nada
    n0={k:v['sync'] for k,v in DB['Entradas'].items()}; 
    for k in list(ORIG)[:40]:
        if DB['Entradas'][k]['tipo'] in('normal','test','experimento') and DB['Entradas'][k]['borrado']!='1': g.evaluate("h=>location.hash=h",'#/escribir/'+k); g.wait_for_timeout(40)
    sale(g); ok('abrir para editar no reescribe',all(DB['Entradas'][k]['sync']==v for k,v in n0.items()))
    # 7 leídas
    ir(g,'#/entrada/'+vid); g.tap('#leida'); g.wait_for_timeout(100); g.tap('#leida'); quieto(g); print(g.inner_text('#nleida')); cap(g,'t_leer'); ok('dos lecturas',len(json.loads(DB['Entradas']['lectura-'+vid]['datos'])['veces'])==2)
    # 8 privado
    ir(g,'#/temas'); g.tap('a.tesela.tema:has-text("Dopamina")'); g.wait_for_timeout(200); tid=g.evaluate("location.hash.split('/')[2]")
    g.tap('#buscarA'); g.wait_for_timeout(200); g.fill('#bp','examen'); g.dispatch_event('#bp','change'); g.wait_for_timeout(500); g.locator('[data-r]').first.tap(); quieto(g); fr=[x for x in filas('fragmento') if tid in x['datos']][0]; pe=json.loads(fr['datos'])['entrada']
    ir(g,'#/privado'); cap(g,'t_priv'); g.locator(f'[data-k="tema:{tid}"]').tap(); g.locator('[data-k="lista:"]').count(); g.locator('[data-k^="lista:"]').first.tap(); g.locator('[data-k="medida:dopamina"]').tap(); quieto(g)
    ir(g,'#/compartir'); g.evaluate("f=>{const a=document.querySelector('#cd1');a.value=f;a.dispatchEvent(new Event('change'))}",DB['Entradas'][pe]['fecha']); g.wait_for_timeout(300); t=g.evaluate("document.querySelector('#cv').textContent"); ok('lo privado no sale',fr['texto'] not in t and '[…]' in t and 'Control de dopamina' not in t); print('avisos de párrafos parecidos',g.locator('.duda').count()); g.evaluate("document.querySelector('#cpv').scrollIntoView()"); cap(g,'t_comp')
    if g.locator('[data-du]').count(): c=g.locator('.duda').count(); g.locator('[data-du]').first.tap(); g.wait_for_timeout(250); ok('quitar uno',g.locator('.duda').count()==c-1 or c>30)
    g.tap('#cpr'); g.wait_for_timeout(200); ok('incluir lo privado',fr['texto'] in g.evaluate("document.querySelector('#cv').textContent"))
    ir(g,'#/privado'); g.tap('#pd'); g.wait_for_timeout(200); ir(g,'#/temas'); ok('discreto: tema oculto',g.locator('text=Dopamina').count()==0); ir(g,'#/entrada/'+pe); ok('discreto: lectura',fr['texto'] not in g.evaluate("document.body.innerText")); ir(g,'#/escribir/'+pe); ok('discreto: no se edita',g.locator('#txt').count()==0)
    g.evaluate("location.hash='#/dia/2026-12-21'"); g.wait_for_timeout(250); ok('discreto: dato oculto',g.locator('[data-m=dopamina]').count()==0); a0=DB['Entradas'].get('dia-2026-12-21',{}).get('datos'); g.locator('[data-m=animo] [data-v="6"]').tap(); g.wait_for_timeout(700); quieto(g); print('datos ocultos intactos',a0,'->',DB['Entradas']['dia-2026-12-21']['datos'])
    ir(g,'#/privado'); g.tap('#pd'); g.wait_for_timeout(200)
    # 9 cuestionario: polos y notas en todas
    ir(g,'#/escribir?tipo=test&c=test'); mal=0
    for m in g.query_selector_all('#test .escala'):
        ps=[x.inner_text() for x in m.query_selector_all('.polos span')]
        if len(ps)!=2 or not all(ps): mal+=1
        for n in range(11):
            m.query_selector(f'[data-v="{n}"]').click()
            if len(m.query_selector('.def').inner_text())<4: mal+=1; print(ps,n)
    ok('polos y notas en todas',mal==0); ok('sin la pregunta repetida',g.locator('text=Querría que terminara').count()==0); g.locator('text=Con una persona').tap(); cap(g,'t_test'); sale(g); print(filas('test')[-1]['datos'][:420])
    # 10 filtros y volver al sitio
    ir(g,'#/'); g.evaluate("scrollTo(0,99999)"); g.wait_for_timeout(500); g.evaluate("scrollTo(0,99999)"); g.wait_for_timeout(500); y=g.evaluate("scrollY"); g.evaluate("()=>{const l=[...document.querySelectorAll('#lista a')].filter(a=>a.getBoundingClientRect().top>200);l[0].click()}"); g.wait_for_timeout(300); g.tap('#atras'); g.wait_for_timeout(400); ok('vuelve al mismo sitio %d %d'%(y,g.evaluate('scrollY')),abs(y-g.evaluate('scrollY'))<250); cap(g,'t_viejas')
    ir(g,'#/temas'); ir(g,'#/'); g.tap('#filtros'); g.wait_for_timeout(350); cap(g,'t_fil'); g.locator('.panelsel [data-v="Casa"]').tap(); g.locator('.panelsel [data-si]').tap(); g.wait_for_timeout(300); print(g.inner_text('#cuenta')); g.fill('#buscar','examen'); g.wait_for_timeout(400); print(g.inner_text('#cuenta')); cap(g,'t_bus')
    # nota
    ir(g,'#/nota/nueva'); g.keyboard.type('Nota\ncon dos'); sale(g,'#/notas'); ok('nota sola',any(x['texto']=='Nota\ncon dos' for x in DB['Notas'].values()))
    cam=[k for k,v in ORIG.items() if DB['Entradas'][k]['texto']!=v]; ok('ningún texto tuyo ha cambiado',not cam); fin()
