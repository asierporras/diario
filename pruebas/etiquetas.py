"""2.4: unir etiquetas que solo cambian en la fecha, sin tocar textos ni fechas de edición, y deshacerlo."""
from prueba import *
P={'e-001':['Regata 2024','Monte'],'e-002':['Regata julio 2025'],'e-003':['regata'],'e-004':['Faro 23','Faro 2024'],'e-006':['Viaje a Soria 2025'],'e-008':['10km'],'e-009':['Primavera'],'e-011':['Año 2024'],'e-012':['24/12/2025']}
for k,v in P.items(): DB['Entradas'][k]['etiquetas']=json.dumps(v,ensure_ascii=False)
DB['Notas']['nota-1']['etiquetas']='["Regata 2024"]'
def E(k): return json.loads(DB['Entradas'][k]['etiquetas'])
with sync_playwright() as p:
    b,g=abrir(p); quieto(g); ed={k:v['editado'] for k,v in DB['Entradas'].items()}; sy={k:v['sync'] for k,v in DB['Entradas'].items()}
    ir(g,'#/privado'); g.locator('[data-k="etiqueta:Regata 2024"]').tap(); quieto(g)
    ir(g,'#/ajustes'); g.tap('#ue'); g.wait_for_timeout(300); cap(g,'e_unir'); N=g.evaluate("[...document.querySelectorAll('[data-p]')].map(c=>[c.querySelector('[data-n]').value,c.querySelector('[data-si]').checked,[...c.querySelectorAll('[data-e]')].map(x=>x.dataset.e).sort()])"); print(N)
    n={x[0]:x for x in N}; ok('propone Regata','regata' in n and n['regata'][1] and n['regata'][2]==['Regata 2024','Regata julio 2025','regata']); ok('propone Faro','Faro' in n and len(n['Faro'][2])==2 and n['Faro'][1]); ok('una sola con fecha: la propone sin marcar','Viaje a Soria' in n and not n['Viaje a Soria'][1]); ok('no toca 10km, Primavera ni una fecha suelta',not any(t in x[2] for x in N for t in('10km','Primavera','24/12/2025','Casa')))
    c=g.locator('[data-p]').filter(has=g.locator('[data-e="regata"]')); c.locator('[data-n]').fill('Regata'); g.tap('#eu'); g.wait_for_timeout(500); quieto(g)
    ok('unidas',E('e-001')==['Regata','Monte'] and E('e-002')==['Regata'] and E('e-003')==['Regata'] and E('e-004')==['Faro'] and json.loads(DB['Notas']['nota-1']['etiquetas'])==['Regata']); ok('lo no marcado sigue igual',E('e-006')==P['e-006'])
    ok('no cambia la fecha de edición',all(DB['Entradas'][k]['editado']==v for k,v in ed.items() if k!='ajustes')); ok('solo se suben las que cambian',sum(DB['Entradas'][k]['sync']!=v for k,v in sy.items() if k!='ajustes')==4)
    ok('sigue siendo privada','etiqueta:Regata' in json.loads(DB['Entradas']['ajustes']['datos'])['privado'])
    ir(g,'#/?etiqueta=Regata'); ok('filtra las tres',g.locator('#lista .ent').count()==3); ir(g,'#/etiquetas'); cap(g,'e_hecho')
    d=g.locator('[data-sep="Regata"]'); d.tap(); d.tap(); g.wait_for_timeout(500); quieto(g); ok('se deshace',all(E(k)==P[k] for k in('e-001','e-002','e-003')) and json.loads(DB['Notas']['nota-1']['etiquetas'])==['Regata 2024'] and E('e-004')==['Faro'])
    # a mano
    g.evaluate("document.querySelector('#em').closest('details').open=true"); g.locator('#em [data-e="Casa"]').tap(); g.locator('#em [data-e="Monte"]').tap(); g.fill('#en','Sitios'); g.tap('#ej'); g.wait_for_timeout(700); quieto(g); ok('a mano','Sitios' in E('e-000') and 'Sitios' in E('e-001') and 'Casa' not in E('e-000'))
    ok('ningún texto ha cambiado',not [k for k,v in ORIG.items() if DB['Entradas'][k]['texto']!=v] and not [k for k,v in NORIG.items() if DB['Notas'][k]['texto']!=v]); fin()
