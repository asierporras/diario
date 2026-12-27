"""Todas las pantallas caben en 360 de ancho, sin errores, en claro y oscuro; sin conexión; compartir entero; velocidad con el procesador frenado."""
from prueba import *
PANT='#/ #/calendario #/calendario/2026 #/temas #/listas #/momentos #/notas #/vocabulario #/test #/creencias #/sucesos #/compartir #/privado #/etiquetas #/medidas #/guias #/ajustes #/graficas #/comparar #/dia/2026-12-21 #/entrada/e-100 #/escribir/e-100 #/lista/lista-1'.split()
with sync_playwright() as p:
    for osc in(False,True):
        b,g=abrir(p,oscuro=osc); quieto(g); mal=[]
        for h in PANT:
            ir(g,h); a=g.evaluate("[document.documentElement.scrollWidth,document.querySelector('#vista').innerText.trim().length]"); (a[0]>360 or a[1]<5) and mal.append((h,a)); cap(g,('osc_' if osc else 'cla_')+re.sub(r'\W+','_',h).strip('_'))
        ok('pantallas en '+('oscuro' if osc else 'claro')+(' '+str(mal) if mal else ''),not mal)
        if not osc:
            ir(g,'#/compartir'); g.tap('#cp [data-d]:last-child'); g.wait_for_timeout(300); t=g.evaluate("document.querySelector('#cv').textContent"); en=[k for k,x in DB['Entradas'].items() if x['tipo']=='normal' and x['fecha']>='2026-11-26' and x['texto'] and x['borrado']!='1']; ok('compartir lleva los textos íntegros',len(en)>5 and all(ORIG[k] in t for k in en))
            c=g.context.new_cdp_session(g); c.send('Emulation.setCPUThrottlingRate',{'rate':6}); T={}
            for h in('#/','#/entrada/e-100','#/calendario'): ir(g,'#/ajustes'); T[h]=round(g.evaluate("h=>new Promise(r=>{const t=performance.now();addEventListener('hashchange',()=>{document.body.offsetHeight;r(performance.now()-t)},{once:true});location.hash=h})",h))
            ir(g,'#/escribir/e-100'); g.wait_for_timeout(500); T['tecla']=g.evaluate("async()=>{const t=document.querySelector('#txt');t.focus();const L=[];for(let i=0;i<15;i++){const a=performance.now();document.execCommand('insertText',false,'a');document.body.offsetHeight;L.push(performance.now()-a);await new Promise(r=>setTimeout(r,30))}return Math.round(L.sort((a,b)=>a-b)[7])}"); print('ms con el procesador ×6 más lento:',T); ok('velocidad',T['#/']<900 and T['tecla']<60)
        b.close()
    b,g=abrir(p,sw=True); g.wait_for_timeout(2500); g.reload(); g.wait_for_timeout(1500); g.context.set_offline(True); g.reload(); g.wait_for_timeout(1500); ok('abre sin conexión, con todas las imágenes',g.evaluate("document.querySelectorAll('.ent').length")>5 and g.evaluate("[...document.images].filter(i=>i.complete&&!i.naturalWidth&&i.src).length")==0)
    errs[:]=[x for x in errs if 'ERR_INTERNET' not in x]; fin()
