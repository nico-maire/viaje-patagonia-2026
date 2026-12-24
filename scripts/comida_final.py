"""Elige y describe los sitios para comer. Entrada: /tmp/comida_cruda.json. Salida: data/comida.json"""
import json
R=json.load(open('/tmp/comida_cruda.json')); por={}
for d in R.values(): por.setdefault(d['n'],d)
# tipo: com=restaurante, caf=café o panadería, te=casa de té, cer=cervecería, rap=rápido
E='''Rincón Patagónico|com|bari|Cordero al asador y parrilla en una casona de madera
KM1 Resto|com|bari|Cocina patagónica con vista al lago
Las Morillas|com|bari|Parrilla frente al lago
Casa KM4|com|bari|Restaurante chico, muy cerca del alojamiento
Cuchara Resto|com|bari|Cocina regional con vista al Nahuel Huapi, a 5 minutos del alojamiento
El Patacón|com|bari|Clásico de carnes, ciervo y trucha
El Mallín|com|bari|Parrilla y cocina de montaña
Serena|com|bari|Terraza sobre el lago
La Marmite|com|bari|Fondue, ciervo y trucha desde hace décadas
Jauja|com|bari|Clásico familiar: ciervo, trucha y pastas
La Casita|com|bari|Fondue y cocina regional
El Boliche de Alberto|com|bari|Parrilla famosa, porciones enormes. No toma reservas
La Marca Patagónica|com|bari|Parrilla céntrica de horario corrido
Alto El Fuego|com|bari|Parrilla con patio entre árboles
Cervecería y Restaurante Gilbert|cer|bari|Cervecería familiar en pleno Circuito Chico
Bechamel|com|bari|Bistró en la cancha de golf del Llao Llao
Restaurant Punto Panorámico|com|bari|Mesas con la vista del mirador
Chiado|te|bari|Restaurante y casa de té sobre el lago Moreno
MONTANA|com|bari|Hamburguesas y parrilla en Circuito Chico, solo mediodía
Ãnima|com|bari|Cocina de autor, pocas mesas. Reservar
Casa de Te Santa Rita|te|bari|Té con tortas frente al lago
Casa de té Origen enya|te|bari|Té, tortas y vista al lago
Equs|te|bari|Desayuno y té de horario corrido
Casa de Té Blend|te|bari|Blends propios y pastelería casera
Fundo|com|bari|Platos regionales en Colonia Suiza
Lo de caro goye|com|bari|Tortas y platos caseros en Colonia Suiza
Cerveceria colonia suiza|cer|bari|Cerveza artesanal en Colonia Suiza
Aire Sur|com|bari|Comida sencilla en Colonia Suiza
Bruncherie|caf|bari|Brunch, cafés y sándwiches cerca del Llao Llao
Blanco es negro|caf|bari|Café de especialidad
Entre Migas y Café|caf|bari|Panadería y café, abre temprano
NIVARIA|caf|bari|Café que abre a las 7, junto al Centro Cívico
La Dulciteca|caf|bari|Pastelería sobre Mitre
Vélo Bakery|caf|bari|Panadería de masa madre
Pizza Malal|rap|bari|Pizzas a la piedra
Almacén de Empanadas Gallardo|rap|bari|Empanadas baratas para llevar
Almacén de empanadas Elflein|rap|bari|Empanadas de horario corrido en el centro
Punto Empanada Centro|rap|bari|Empanadas de horario corrido
Punto Empanada KM 8|rap|bari|Empanadas para llevar sobre Bustillo
Punto Empanada KM 13|rap|bari|Empanadas camino al Circuito Chico
Baraka|com|bari|Comida casual sobre Bustillo
Bacano Pizza|rap|bari|Pizza napolitana muy bien puntuada
Allorno|com|bari|Cocina italiana de barrio
La Piccolina|rap|bari|Pizzería cerca del alojamiento
Las Batuta|com|vla|x
La Locanda|com|vla|Trucha, milanesas y pasta fresca
El esquiador|com|vla|Parrilla y platos abundantes a buen precio
La Posta|com|vla|Parrilla de horario corrido
Waldhaus|com|vla|Fondue y cocina de bosque. Reservar
Parrilla Bodegón La Esquina|com|vla|Parrilla para compartir, horario corrido
Parrilla Restaurante: El Fogón|com|vla|Parrilla de horario corrido
La Fonda del Mercado|com|vla|Cocina casera en El Mercado
Bahía del bosque|com|vla|Restaurante de hotel frente a Puerto Manzano
Café Antibes|caf|vla|Café y pastelería, abre temprano
Cucu Schulz|te|vla|Casa de té y tortas camino a Bariloche
Brava Café|caf|vla|Café frente al puerto de la lancha
La Casita de la Oma|te|vla|Casa de té con jardín
Alma Mora|caf|vla|Café y restaurante de todo el día
York Bakery|caf|vla|Panadería, ideal para el picnic
De luz y de fuego|caf|vla|Panadería de masa madre
Guermantes|te|vla|Pastelería francesa
Nanuko|cer|vla|Cervecería de horario corrido
Cervecería Epulafquen|cer|vla|Cerveza artesanal a 5 minutos del alojamiento
Del Puerto|com|vla|Restaurante chico sobre la avenida Siete Lagos
Verde Morada|com|vla|Cocina de montaña en Puerto Manzano
Del Campo|com|vla|Restaurante de hotel en Bahía Manzano
Al Alba|com|vla|Parrilla y cocina patagónica
Tinto Bistró|com|vla|Cocina de autor en el centro
La Tasca|com|vla|Mariscos, trucha y cordero
Mirador Lake Cuisine|com|vla|Vista al lago, cerca del alojamiento
Pistach|com|vla|Cocina patagónica de autor
Hosteria La Camila|com|vla|Bar y cena en una hostería sobre la avenida Siete Lagos
Wain Beer|cer|lagos|Cervecería en Villa Traful
Carancho|com|lagos|Restaurante de todo el día en Villa Traful
Parador Raíz Andina|com|bari|Parador de ruta en Dina Huapi
Madriguera|caf|bari|Café y cocina de todo el día en Dina Huapi
Parri bien|rap|bari|Parrilla al paso en la Ruta 40, Dina Huapi
Fondina|com|bari|Cocina casera en Dina Huapi
Café Don Rey|caf|bari|Café en Dina Huapi
El Abasto Restaurant|com|sma|Ciervo, ojo de bife y pastas, horario corrido
El Palacio|com|sma|Bodegón patagónico: osobuco y guisos
Las Barricas|com|sma|Trucha y cordero, horario corrido
La Casona|com|sma|Cocina patagónica, solo cena
MORPHEN|com|sma|Cocina argentina cerca del lago, solo cena
Bodegón la Popular|com|sma|Bodegón de porciones grandes
Ulises|com|sma|Trucha con manteca negra y pastas
Ku de los Andes|com|sma|Parrilla y ahumados
Parrilla Patagonia Piscis|com|sma|Parrilla de horario corrido
BERLIN|com|sma|Ragú de ciervo, bife y trucha, pocas mesas
Unser Traum|caf|sma|Pastelería alemana, abre temprano
Rogelina|te|sma|Casa de té muy bien puntuada
Café Delirante|caf|sma|Café de especialidad
Fito|caf|sma|Dulces y café
Forastera|caf|sma|Café de especialidad y panadería
Fiora|caf|sma|Café y brunch
Wemul|cer|sma|Cervecería artesanal
Dublin South|cer|sma|Pub de horario corrido en el centro
Fassbier|cer|sma|Cervecería con picadas
Parador Slonjah|com|sma|Parador en la costanera, frente al lago
Restaurant Ruca Hueney|com|valle|El clásico de Junín, frente a la plaza: trucha y parrilla
Sigmund|com|valle|Cocina casera y pastas
Sauco|com|valle|De todo el día, a dos cuadras de la plaza
Juanito|com|valle|Bar de almuerzos
PANADERIA LA NUEVA|caf|valle|Panadería que abre a las 6
El Regreso|caf|valle|Pastelería muy bien puntuada
confitería de la Cruz|caf|valle|Confitería junto al Vía Christi'''
out=[];falta=[]
for l in E.split('\n'):
    pre,t,c,desc=l.split('|')
    if desc=='x': continue
    ms=[d for n,d in por.items() if n.lower().startswith(pre.lower())]
    if not ms: falta.append(pre); continue
    d=ms[0]; o={k:d[k] for k in('ll','v','nv','tel','pr') if k in d}
    n=d['n'].split(' | ')[0].split(' • ')[0].split(' - ')[0].replace('BERLIN','Berlin').replace('MORPHEN','Morphen').replace('MONTANA','Montana').replace('PANADERIA LA NUEVA LOURDES','Panadería La Nueva Lourdes').replace('Ãnima','Ánima').replace('NIVARIA','Nivaria').replace('((','').replace('Cerveceria','Cervecería').strip()
    if n.startswith('Fito'): n='Fito Dulces y Café'
    o.update(id='c-'+d['id'][-8:],g=d['id'],n=n,t=t,c=c,d=desc)
    if d.get('s'): o['s']=d['s']
    if d.get('ex'): o['ex']={k:v for k,v in d['ex'].items() if 24<=int(k)<=30}
    out.append(o)
S=lambda *t:[[list(x) for x in t] for _ in range(7)]
def M(n,t,c,desc,ll,g,v,nv,s,**k): out.append(dict(id='c-'+g[-8:],g=g,n=n,t=t,c=c,d=desc,ll=ll,v=v,nv=nv,s=s,**k))
M('Manush Centro','cer','bari','Cervecería con goulash, hamburguesas y cazuelas',[-41.1358314,-71.3103305],'ChIJWYH2WG17GpYR1PnpTTSTyu8',4.6,28193,S((750,1590)))
M('Berlina km 12','cer','bari','Cervecería con patio y pizzas',[-41.1082111,-71.4345472],'ChIJ73HDNytxGpYR0tcE-k4U_Mg',4.4,11751,[[[750,1470]],[[750,1470]],[[1110,1470]]]+[[[750,1470]]]*4,tel='+54 294 412-9048')
M('Kunstmann','cer','bari','Cervecería con ventanales sobre el lago, cerca del alojamiento',[-41.1216369,-71.3966174],'ChIJD-iZw5dwGpYRRqLsfTkJHTI',4.4,15725,S((720,1440)),tel='+54 294 462-8264')
M('Cervecería Patagonia','cer','bari','Terraza sobre el lago Moreno. Cobra ingreso con una bebida incluida',[-41.0714807,-71.5390373],'ChIJhe1tGxJ1GpYR8eZuYV9fc2s',4.5,37487,S((720,1440)),tel='+54 294 445-0124')
M('Nicoletto','com','vla','Pastas caseras, muy popular. No toma reservas',[-40.7629559,-71.6426222],'ChIJwdT622e_EJYRMAMyPD59Wx8',4.5,3327,S((720,930),(1200,1410)),tel='+54 9 294 496-1180',pr='30000-40000')
M('La Batuta','com','vla','Parrilla con menú del día, camino al puerto',[-40.78218,-71.6576],'ChIJxXNCJwC_EJYR5LnqZtzCU1w',4.8,477,None,pr='30000-40000')
M('Rapanui','caf','bari','Chocolatería, heladería y cafetería',[-41.1337388,-71.306591],'ChIJURZuanJ7GpYR7h3lLEdcQ4I',4.7,59565,S((540,1470)),tel='+54 294 442-3779')
M('Mamuschka','caf','bari','Chocolatería con café y tortas',[-41.1337753,-71.3056282],'ChIJ8zJuKmB6GpYRB8wkrm_AmGM',4.6,25694,S((510,1350)),ex={'24':[[510,1185]],'25':[[780,1350]]},tel='+54 294 442-3294')
M('Rock Chicken','com','bari','Parrilla informal. Figura entre los que abren en Nochebuena',[-41.1342094,-71.3138897],'ChIJO34BFw17GpYR48Dn1g5s4gw',4.2,3605,S((720,1410)),tel='+54 294 441-4090',pr='20000-50000')
M('The Station Patagonia','com','bari','Restaurante y bar de todo el día. Anuncia que abre el 25',[-41.1100822,-71.4306321],'ChIJP54dip1xGpYR6Roa8mrtcmI',4.6,259,S((480,1440)),pr='10000-50000')
M('Casa de Té Arrayán','te','sma','Té con vista al Lácar desde el cerro',[-40.16993,-71.35373],'ChIJXUh7MGoOEZYRv_Wi7dCbidA',4.4,6735,S((840,1260)))
M('Ceylan','com','bari','Restaurante y casa de té con vista al lago, a 5 minutos del alojamiento',[-41.1198406,-71.3862716],'ChIJDXXJe59wGpYRUuOM9VX84Xw',4.5,729,[[[450,1380]]]*6+[[[450,1320]]],tel='+54 294 493-7413',pr='20000-60000')
M('Mexicano Café','com','bari','Cocina mexicana en el centro, platos abundantes',[-41.1344827,-71.3016099],'ChIJW50bpHJ7GpYRF0OIphfj8MA',4.6,10122,S((690,1410)),tel='+54 294 495-8019',pr='30000-40000')
M('La Parrilla de Julián','com','bari','Parrilla familiar en el centro',[-41.133347,-71.3175002],'ChIJdQHqnW-IGpYR5mCL1WCreM4',4.0,2776,S((720,1410)),tel='+54 294 443-3252',pr='30000-80000')
# Figuran en la lista local de abiertos en las fiestas (navidadenbariloche)
FIESTA={'Ceylan':[24],'Mexicano Café':[24],'Rock Chicken':[24],'La Parrilla de Julián':[25],'Jauja':[25],'The Station Patagonia':[24,25]}
for o in out:
    for k,d in FIESTA.items():
        if o['n'].startswith(k): o['fx']=d
# Datos de Google raros corregidos a mano
for o in out:
    if o['n']=='Ulises': o['s'][5]=[[750,960],[1170,1410]]
    if o['n']=='Del Campo Restaurant': o['s']=S((750,1350))
    if o['n'].startswith('Hosteria La Camila'): o['n']='Hostería La Camila'; o['s']=S((1230,1410))
    if o['n'].startswith('Baraka'): o['s']=[[[1140,1380]] for _ in range(7)]
    if o['n'].startswith('Parri bien'): o['s']=S((690,1440)); o['n']='Parri bien Argentina'
ids=set(); out=[o for o in out if not(o['id'] in ids or ids.add(o['id']))]
json.dump(out,open('data/comida.json','w'),ensure_ascii=False,separators=(',',':'))
print(len(out),'faltan',falta)
