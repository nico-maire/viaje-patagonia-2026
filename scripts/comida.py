"""Convierte los resultados de Google Places en data/comida.json: horarios por día,
excepciones de fiestas, puntaje, precio y teléfono. Uso: python3 scripts/comida.py resultado.json..."""
import json,re,sys
DIAS=['Sun','Mon','Tue','Wed','Thu','Fri','Sat']
def hora(s):
    m=re.match(r'(\d+)(?::(\d+))?\s*(AM|PM)?$',s.strip()); h=int(m[1]);mi=int(m[2] or 0);ap=m[3]
    return h,mi,ap
def tramo(s):
    s=s.strip()
    if s.startswith('Closed'): return []
    if 'Open 24' in s: return [[0,1440]]
    out=[]
    for r in s.split(', '):
        m=re.match(r'([\d:]+(?:AM|PM)?)-([\d:]+(?:AM|PM))$',r.strip())
        if not m: continue
        h1,m1,a1=hora(m[1]);h2,m2,a2=hora(m[2]); a1=a1 or a2
        t=lambda h,mi,a:(h%12+(12 if a=='PM' else 0))*60+mi
        x,y=t(h1,m1,a1),t(h2,m2,a2)
        if (re.match(r'[\d:]+$',m[1]) and x>y and a2=='PM'): x-=720
        if y<=x: y+=1440
        out.append([x,y])
    return out
def dias(s):
    r=set()
    for p in s.split(', '):
        if '-' in p:
            a,b=[DIAS.index(x) for x in p.split('-')]
            i=a
            while True:
                r.add(i)
                if i==b: break
                i=(i+1)%7
        elif p in DIAS: r.add(DIAS.index(p))
    return r
def horario(txt,nombre):
    # primer bloque con días: el del local, no el de cocina o reparto
    base=[None]*7
    b=re.split(r'\s/\s\[',txt)[0]; b=re.sub(r'^\[[^\]]*\]\s*','',b); b=b.split('[Exception]')[0].strip()
    hay=False
    for g in b.split('; '):
        m=re.match(r'((?:(?:Sun|Mon|Tue|Wed|Thu|Fri|Sat)(?:-|, )?)+): (.*)$',g.strip())
        if not m: continue
        hay=True
        for d in dias(m[1]): base[d]=tramo(m[2].strip())
    ex={}
    for e in re.findall(r'\[Exception\](.*?)(?=\[Exception\]| / \[|$)',txt):
        for g in e.split(';'):
            m=re.match(r'\s*(\d{4}-\d\d-\d\d)(?: to (\d{4}-\d\d-\d\d))?: (.+)',g)
            if not m: continue
            a=m[1];z=m[2] or a
            for k in range(20,32):
                f=f'2026-12-{k}'
                if a<=f<=z: ex[str(k)]=tramo(m[3].strip())
    return ([x if x is not None else [] for x in base] if hay else None),ex
def main(fs):
    out={}
    for f in fs:
        r=json.loads(json.load(open(f))[0]['text'])
        for q in r['results']:
            for p in q['places']:
                m=re.search(r'\['+str(p['citation_index'])+r'\] \((.*?)\) (?:is|are|was|offers|serves|provides|has)\b(.*?)(?=\n\n\*\*|$)',q['summary'],re.S)
                if not m or p['place_id'] in out: continue
                partes=m[1].split(' · '); d=dict(id=p['place_id'],n=p['name'].strip(),ll=[round(p['latitude'],6),round(p['longitude'],6)],q=q['query'],txt=m[2][:420])
                x=re.match(r'([\d.]+)★ \((\d+)\)',partes[0]); 
                if x: d['v']=float(x[1]);d['nv']=int(x[2])
                for y in partes:
                    if y.startswith('+'): d['tel']=y
                    if y.startswith('ARS_'): d['pr']=y[4:]
                hs=[y for y in partes if re.match(r'(\[|(Sun|Mon|Tue|Wed|Thu|Fri|Sat)\b)',y)]
                if hs: d['s'],d['ex']=horario(hs[-1],p['name'])
                out[d['id']]=d
    return out
if __name__=='__main__':
    o=main(sys.argv[1:]); json.dump(o,open('/tmp/comida_cruda.json','w'),ensure_ascii=False)
    for d in o.values(): print(d['n'],'|',d.get('v'),d.get('pr'),'|',d.get('s') and d['s'][5],d.get('ex'),'|',d['q'][:28])
