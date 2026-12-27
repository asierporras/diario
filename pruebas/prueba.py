"""Navegador con pantalla de móvil y un servidor de Google simulado. Lo usan todas las pruebas."""
import json,sys,threading,http.server,functools,re,os
from playwright.sync_api import sync_playwright
import datos
RAIZ=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DB=datos.crear(); VID,CARTA=datos.VID,datos.CARTA
ORIG={k:v['texto'] for k,v in DB['Entradas'].items()}; NORIG={k:v['texto'] for k,v in DB['Notas'].items()}
FOTO='/9j/4AAQSkZJRgABAQEAYABgAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AKp//2Q=='
DRIVE={'F-uno':FOTO,'F-dos':FOTO} # archivo -> imagen
fallos=[]
def ok(n,x): print(('bien  ' if x else 'MAL   ')+n); x or fallos.append(n)
def fin():
    if errs: print('MAL   errores en la página:',errs[:5])
    sys.exit(1 if fallos or errs else 0)
n=[0]
def ahora(): n[0]+=1; return '2026-12-24T16:00:%02d.%03dZ'%(n[0]//1000,n[0]%1000)
def srv(route):
    q=json.loads(route.request.post_data); a=q['a']; o={'ok':True}
    if a=='pull':
        d=q.get('desde','')
        for t in DB: o[t]=[{k:v for k,v in r.items() if k!='partes'} for r in DB[t].values() if not d or r['sync']>d]
        o['ahora']=ahora()
    elif a=='guardar':
        o['guardadas']=[]
        for t,k in(('Entradas','entradas'),('Notas','notas'),('Items','items')):
            for r in q.get(k) or []:
                s=ahora(); DB[t][r['id']]={**DB[t].get(r['id'],{'texto':''} if t!='Items' else {}),**r,'sync':s}; o['guardadas'].append({'tabla':t,'id':r['id'],'sync':s})
        o['ahora']=ahora()
    elif a=='subirFoto': o['fileId']='F'+ahora(); DRIVE[o['fileId']]=q['b64']
    elif a=='foto': o={'ok':True,'mime':'image/jpeg','b64':DRIVE[q['fileId']]} if q['fileId'] in DRIVE else {'ok':False,'error':'no existe'}
    route.fulfill(status=200,content_type='application/json',headers={'Access-Control-Allow-Origin':'*'},body=json.dumps(o))
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
srvh=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=RAIZ)); threading.Thread(target=srvh.serve_forever,daemon=True).start()
U='http://127.0.0.1:%d/'%srvh.server_port
errs=[]; CHROME=next((c for c in ("/usr/bin/google-chrome","/usr/bin/chromium") if os.path.exists(c)),None)
# Las pruebas viven siempre en el 25/12/2026 a mediodía: así dan lo mismo dentro de diez años. El reloj sigue corriendo
RELOJ="(()=>{const D=Date,q=D.now()-D.parse('2026-12-25T12:00:00+01:00');globalThis.Date=class extends D{constructor(...a){a.length?super(...a):super(D.now()-q)}static now(){return D.now()-q}}})();"
def abrir(p,oscuro=False,sw=False):
    b=p.chromium.launch(executable_path=CHROME); c=b.new_context(viewport={'width':360,'height':760},device_scale_factor=2,has_touch=True,is_mobile=True,locale='es-ES',timezone_id='Europe/Madrid',color_scheme='dark' if oscuro else 'light',service_workers='allow' if sw else 'block')
    c.route('https://script.google.com/**',srv); c.route('https://nominatim.openstreetmap.org/**',lambda r:r.abort()); c.route(re.compile('https://(fonts|api.open-meteo)'),lambda r:r.abort())
    c.add_init_script(RELOJ); c.add_init_script("location.protocol=='http:'&&(localStorage.getItem('diario_cfg')||localStorage.setItem('diario_cfg',JSON.stringify({u:'https://script.google.com/x/exec',k:'k'})))")
    g=c.new_page(); g.on('pageerror',lambda e:errs.append(str(e))); g.on('console',lambda m:errs.append(m.text) if m.type=='error' and 'Failed to load' not in m.text else None)
    g.goto(U); g.wait_for_function("window.__diario.S.entradas.size>200 && !window.__diario.S.sincronizando"); g.wait_for_function("!document.querySelector('#carga')"); return b,g
def ir(g,h): g.evaluate("h=>location.hash=h",h); g.wait_for_timeout(250)
def quieto(g): g.wait_for_timeout(200); g.wait_for_function("!window.__diario.S.sincronizando && window.__diario.S.cola===0",timeout=15000)
FOTOS=os.environ.get('CAPTURAS','/tmp/diario-capturas/'); os.makedirs(FOTOS,exist_ok=True)
def cap(g,n): g.screenshot(path=FOTOS+n+'.png')
def filas(t): return [r for r in DB['Entradas'].values() if r.get('tipo')==t and r.get('borrado')!='1']
