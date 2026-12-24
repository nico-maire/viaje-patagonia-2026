// Fuente de verdad del viaje. Se edita aquí y se regenera data/viaje.json con: npm run datos
// Coordenadas y place_id: Google Places. Precios y horarios: consultados el 24/12/2026.
// Los alojamientos llevan un punto aproximado a propósito: el exacto se carga en privado en cada móvil.
export const categorias = {
  mirador: { n: 'Mirador', col: '#0e7c8a' },
  lago:    { n: 'Lago y playa', col: '#2b8fd0' },
  paseo:   { n: 'Paseo', col: '#3c8a4e' },
  comer:   { n: 'Comer', col: '#c96f16' },
  casa:    { n: 'Alojamiento', col: '#7a4fb5' },
  coche:   { n: 'Nafta y compras', col: '#5f6f75' },
  vuelo:   { n: 'Aeropuerto', col: '#c4473a' },
};
export const ciudades = {
  bari: { n: 'Bariloche', clima: [-41.13, -71.36], b: [[-41.19, -71.59], [-41.04, -71.15]] },
  vla:  { n: 'Villa La Angostura', clima: [-40.76, -71.65], b: [[-40.81, -71.72], [-40.72, -71.58]] },
  lagos:{ n: '7 Lagos', clima: [-40.45, -71.55], b: [[-40.76, -71.74], [-40.16, -71.33]] },
  sma:  { n: 'San Martín', clima: [-40.157, -71.353], b: [[-40.20, -71.46], [-40.14, -71.32]] },
  valle:{ n: 'Junín y Valle', clima: [-39.95, -71.07], b: [[-41.05, -71.12], [-39.93, -70.75]] },
};
const P = (id, n, c, k, ll, dur, x = {}) => ({ id, n, c, k, ll, dur, ...x });
const T = (a, b) => { const m = (s) => { const [h, i] = s.split(':'); return +h * 60 + +i; }; return [m(a), m(b)]; };
const SIEMPRE = (a, b) => Array(7).fill([T(a, b)]);
const SEM_BRC = 'En el centro se paga con la app SEM Bariloche o con el QR del personal: $2.700 la primera hora, lunes a viernes de 8 a 20 y sábados de 10 a 14. La multa es de $78.000.';
const SEM_SMA = 'En el centro es medido: $1.408 la primera hora, días hábiles de 8 a 20 y sábados de 8 a 13. Los primeros 15 minutos del día son de cortesía.';

export const puntos = [
  P('brc','Aeropuerto de Bariloche','bari','vuelo',[-41.1459655,-71.1615774],45,{g:'ChIJV3SMGHGIGpYRmWIRezUQ43w',tel:'+54 294 440-5016',
    note:'Acá se retira y se devuelve el auto. Los mostradores de alquiler están en la planta baja.',
    auto:'Al devolver, seguí los carteles de "Rent a car" y sacá fotos del tablero, los cuatro lados y el tanque.',
    truco:'Al retirarlo, filmá el auto entero con el empleado presente y pedí ver la rueda de auxilio y el gato.'}),
  P('casa-bari1','Alojamiento en Bariloche','bari','casa',[-41.121,-71.366],0,{noches:'24 y 25 dic',entra:'24 dic desde las 14:00',sale:'26 dic hasta las 10:00',desde:'14:00',lim:'10:00',aprox:true}),
  P('casa-vla','Alojamiento en Villa La Angostura','vla','casa',[-40.732,-71.678],0,{noches:'26 dic',entra:'26 dic desde las 15:00',sale:'27 dic hasta las 11:00',desde:'15:00',lim:'11:00',aprox:true}),
  P('casa-sma','Alojamiento en San Martín','sma','casa',[-40.1555,-71.353],0,{noches:'27 y 28 dic',entra:'27 dic desde las 15:00',sale:'29 dic hasta las 10:00',desde:'15:00',lim:'10:00',aprox:true}),
  P('casa-bari2','Alojamiento en Bariloche, última noche','bari','casa',[-41.121,-71.366],0,{noches:'29 dic',entra:'29 dic desde las 14:00',sale:'30 dic hasta las 10:00',desde:'14:00',lim:'10:00',aprox:true}),

  /* ---- Bariloche ---- */
  P('campanario','Cerro Campanario','bari','mirador',[-41.0706249,-71.4739266],90,{cielo:true,g:'ChIJQesT5CV3GpYRlnzWRDRnKBw',tel:'+54 294 442-7274',pr:'$30.000 por adulto, ida y vuelta',s:SIEMPRE('9:00','17:00'),ab:'9 a 17 (último ascenso). Cierra a las 18',
    note:'Siete minutos de aerosilla hasta la vista más famosa de Bariloche: Nahuel Huapi, Moreno, Llao Llao y los cerros. Arriba hay confitería.',
    auto:'Se deja en la base, sobre Bustillo km 17,5. Se llena a media mañana.',
    truco:'Si las nubes tapan los cerros, dejalo para otro momento: es la parada que más depende del cielo. A pie se sube gratis, en unos 45 minutos empinados.',
    ojo:'Con viento fuerte se suspende sin aviso. El 25 llamá antes de ir.'}),
  P('panoramico','Punto Panorámico','bari','mirador',[-41.0717685,-71.5221471],20,{g:'ChIJFTtXrKd1GpYR8eeSbJhMxK8',pr:'Gratis',
    note:'La postal del Circuito Chico: la península de Llao Llao entre los lagos Moreno y Nahuel Huapi.',
    auto:'Estacionamiento propio y gratuito, al lado del mirador.'}),
  P('patagonia','Cervecería Patagonia','bari','comer',[-41.0714807,-71.5390373],100,{g:'ChIJhe1tGxJ1GpYR8eZuYV9fc2s',tel:'+54 294 445-0124',pr:'Ingreso cerca de $18.000, incluye una bebida',s:SIEMPRE('12:00','24:00'),ab:'12 a 24',
    note:'Cervecería con terraza sobre el lago Moreno. Hamburguesas, cordero y picadas.',
    auto:'Estacionamiento en el predio. No dejes valijas ni mochilas a la vista: hay una reseña de un robo.',
    truco:'Reservá mesa en patagonia.meitre.com. Hay visitantes con reserva que cuentan que no pagaron el ingreso.',ojo:'Quien maneja no toma.'}),
  P('coloniasuiza','Colonia Suiza','bari','paseo',[-41.0952768,-71.5081044],60,{g:'ChIJofw7CUR0GpYR3ML4_-AWpi4',pr:'Gratis',
    note:'Pueblito de colonos suizos junto al lago Moreno, con tortas, artesanos y una playita al lado del camping.',
    auto:'El estacionamiento de la feria está a tres minutos a pie y tiene baños. Los días de feria cuesta encontrar lugar.',
    truco:'La feria grande y el curanto son miércoles y domingo. Otros días es más tranquilo, con menos puestos.'}),
  P('bahialopez','Mirador Bahía López','bari','mirador',[-41.0673663,-71.5702783],40,{g:'ChIJ7e41T9t1GpYRu8FWRNzErHs',pr:'Gratis',
    note:'Bahía de agua transparente al pie del cerro López. No hay baños.',auto:'Se estaciona gratis junto al mirador.',
    truco:'La luz es mejor temprano o a última hora de la tarde, y hay menos gente.'}),
  P('llaollao','Llao Llao y capilla San Eduardo','bari','paseo',[-41.0546028,-71.5274245],40,{g:'ChIJt_tcL8h1GpYRB34-grnURAM',pr:'Gratis',
    note:'La capilla de piedra y ciprés de Bustillo, con el hotel Llao Llao y el lago enfrente.',
    truco:'La mejor foto del hotel se saca desde la loma de la capilla, no desde la puerta del hotel.'}),
  P('senderoll','Sendero de los Arrayanes (Llao Llao)','bari','paseo',[-41.0521062,-71.5408827],75,{g:'ChIJb1vD32B1GpYRtTLY_S5L174',s:SIEMPRE('9:00','21:00'),ab:'9 a 21',
    note:'Caminata fácil de un kilómetro y medio por tramo hasta un bosquecito de arrayanes y una playa. Hay baños y mesas.',
    truco:'Es la forma barata de ver arrayanes: la lancha de Villa La Angostura sale mucho más cara.'}),
  P('playabonita','Playa Bonita','bari','lago',[-41.1214741,-71.3977275],40,{g:'ChIJx7Ty05dwGpYRWpv8KXQQeSw',pr:'Gratis',note:'Playa de piedritas sobre el Nahuel Huapi, muy cerca del alojamiento.',truco:'Caminá hacia la izquierda: hay rincones más lindos y con menos gente. Buen lugar para el atardecer.'}),
  P('centro','Centro Cívico y calle Mitre','bari','paseo',[-41.133496,-71.3102123],60,{g:'ChIJ4Qi323J7GpYRlKog-JJ-G9k',pr:'Gratis',
    note:'La plaza de piedra y madera frente al lago, con decoración navideña. La calle de las chocolaterías empieza ahí.',auto:SEM_BRC}),
  P('rapanui','Chocolates: Rapanui y Mamuschka','bari','comer',[-41.1337388,-71.306591],35,{g:'ChIJURZuanJ7GpYR7h3lLEdcQ4I',tel:'+54 294 442-3779',s:SIEMPRE('9:00','24:00'),ab:'Rapanui 8:30 a 0:30. Mamuschka 8:30 a 22:30',
    note:'Las dos chocolaterías clásicas, a una cuadra una de otra sobre Mitre.',auto:SEM_BRC,truco:'En Mamuschka dan a probar. De noche hay cola: a la mañana se compra rápido.'}),
  P('duendes','Cascada de los Duendes','bari','paseo',[-41.1822965,-71.4188167],60,{g:'ChIJJ6jG4yZwGpYRhElQAmSm0YI',note:'Caminata fácil por el bosque hasta una cascada, junto al lago Gutiérrez.',auto:'Se llega en auto hasta el inicio del sendero.'}),
  P('gutierrez','Playa del Lago Gutiérrez','bari','lago',[-41.1619683,-71.4121665],45,{g:'ChIJdZECVEdwGpYR7iekfuasdIY',pr:'Gratis',note:'Playa de piedra con agua muy clara, más tranquila que el Nahuel Huapi. No hay baños.'}),
  P('catedral','Cerro Catedral','bari','mirador',[-41.1644659,-71.4426779],150,{g:'ChIJv-F-3d9xGpYRjx_JCQRbZMM',s:[[],...Array(5).fill([T('9:00','16:15')]),[]],ab:'Lunes a viernes, 9 a 16:15',note:'Teleférico a la montaña de esquí. Sirve como plan B si el Campanario está cerrado.',ojo:'Confirmá antes que funcione: los horarios de verano cambian.'}),

  /* ---- Villa La Angostura ---- */
  P('centrovla','Centro de Villa La Angostura','vla','paseo',[-40.7620166,-71.643498],110,{g:'ChIJ8fBpPP2_EJYR0SnbTlBnlQ8',pr:'Gratis',
    note:'La avenida Arrayanes: casas de madera, chocolaterías y donde almorzar antes de la lancha.',truco:'Mirá El Mercado, hecho con materiales de conventillos de San Telmo.'}),
  P('nafta-vla','YPF ACA Villa La Angostura','vla','coche',[-40.7624276,-71.6473825],10,{g:'ChIJo2GfMrC_EJYRI4y7r-yw0QM',tel:'+54 294 449-4168',s:SIEMPRE('0:00','24:00'),ab:'24 horas',
    note:'Llená el tanque hoy: en los 7 Lagos no hay estaciones, y el alojamiento queda ya de salida, hacia el norte.'}),
  P('arrayanes','Lancha al Bosque de Arrayanes','vla','paseo',[-40.783743,-71.6597424],180,{g:'ChIJUydX4C-_EJYRWIZbBAF300s',pr:'$60.000 la lancha, más el parque: $35.000 extranjeros, $15.000 argentinos',
    note:'Una hora de navegación desde Bahía Mansa, 800 metros de pasarela entre arrayanes y vuelta en barco.',
    auto:'Se deja en el puerto de Bahía Mansa, con estacionamiento y baños. Vas con las valijas: que no quede nada a la vista.',
    truco:'Con las cuatro entradas es lo más caro del viaje. Si prefieren ahorrar, los miradores de Bahía Mansa son gratis.',
    ojo:'La hora de salida cambia según la empresa (14:30 o 15). Reservá y ajustá la hora fija acá.'}),
  P('bahiamansa','Miradores de Bahía Mansa y Bahía Brava','vla','mirador',[-40.782617,-71.6597375],60,{pr:'Gratis si solo van a los miradores',note:'Las dos bahías a los lados del istmo, con playa y agua transparente. Es la alternativa gratuita a la lancha.',auto:'Estacionamiento junto al puerto.',truco:'Con viento, una de las dos bahías siempre está reparada.'}),
  P('correntoso','Río y mirador Correntoso','vla','mirador',[-40.7358272,-71.6716031],40,{g:'ChIJvQPCEIXHEJYRdbTSABaMbXg',pr:'Gratis',
    note:'Uno de los ríos más cortos del mundo, de agua turquesa, entre los lagos Correntoso y Nahuel Huapi.',truco:'El mirador está debajo del puente de la ruta. Se ven truchas saltando.'}),
  P('inacayal','Cascada Inacayal','vla','paseo',[-40.7323968,-71.6376071],150,{g:'ChIJ08bxYZPAEJYR19a_yt1VAb0',note:'Sendero de unos 5 km por el bosque, con vistas al lago Correntoso.',auto:'Se paga un estacionamiento chico en el inicio. No se llega en auto hasta la cascada, aunque el navegador lo indique.',ojo:'Tiene subidas exigentes.'}),

  /* ---- Siete Lagos ---- */
  P('espejo','Mirador Lago Espejo','lagos','mirador',[-40.6879089,-71.7013133],20,{g:'ChIJazS4Z5vGEJYR5P_RM4GDcaY',pr:'Gratis',note:'El lago que refleja las montañas cuando no hay viento. Se ve la playa desde arriba.',truco:'El reflejo se ve mejor temprano, antes de que se levante viento.'}),
  P('espejochico','Lago Espejo Chico','lagos','lago',[-40.5953198,-71.7160246],50,{g:'ChIJqwDCFNjaEJYRrCYf5RTvKdo',note:'Laguna de agua verde y transparente, con playa y camping.',auto:'Se entra por un camino de ripio corto desde la ruta.'}),
  P('nivinco','Cascadas Ñivinco','lagos','paseo',[-40.4959359,-71.6443006],110,{g:'ChIJoVhjAcDeEJYRNs1ufu-ZzOE',note:'Caminata de unos 45 minutos por tramo hasta varias cascadas. Hay que cruzar un río.',auto:'Se deja al costado de la ruta, en el inicio del sendero.',truco:'Llevá sandalias para el cruce y repelente: hay tábanos.'}),
  P('escondido','Mirador Lago Escondido','lagos','mirador',[-40.4594697,-71.5789325],10,{g:'ChIJi98HN9HfEJYRsPspBLWpmXA',pr:'Gratis',note:'Lago chico y verde entre el bosque. Los árboles tapan parte de la vista: parada corta.'}),
  P('villarino','Mirador Lago Villarino','lagos','mirador',[-40.4518217,-71.5732083],15,{g:'ChIJxftrkNjfEJYRISbdq5s66ps',pr:'Gratis',note:'Lago largo y abierto. Un kilómetro después, la ruta pasa por la franja que lo separa del Falkner.'}),
  P('falkner','Lago Falkner','lagos','lago',[-40.4378901,-71.5331678],90,{g:'ChIJAbSU2GPhEJYRWAgmVATxcKI',note:'Playa de arena al lado de la ruta. El mejor lugar del día para el picnic y, si se animan, el chapuzón.',
    auto:'Se estaciona junto a la playa.',truco:'No cuentes con comprar nada acá: llevá el almuerzo desde Villa La Angostura.'}),
  P('vullinanco','Cascada Vulliñanco','lagos','mirador',[-40.4305743,-71.5273486],10,{g:'ChIJ2zVhBDPgEJYRhfPAsmMdFyA',pr:'Gratis',note:'Se ve desde un mirador al costado de la ruta, sin caminar.',auto:'Se deja en la banquina ancha del mirador.'}),
  P('machonico','Mirador Lago Machónico','lagos','mirador',[-40.3324983,-71.4176274],15,{g:'ChIJJ0jCJZAcEZYRoPUWevU2tZc',pr:'Gratis',note:'Una de las vistas más abiertas de la ruta, ya cerca de San Martín.'}),
  P('pilpil','Mirador Pil Pil','lagos','mirador',[-40.213551,-71.361794],10,{g:'ChIJR9XcYuoPEZYRhqnfWiEGC2M',pr:'Gratis',note:'Primera vista del lago Lácar desde arriba, antes de bajar a San Martín.'}),

  /* ---- San Martín de los Andes ---- */
  P('bandurrias','Mirador Bandurrias','sma','mirador',[-40.1653097,-71.3757575],60,{g:'ChIJIx3JK2kOEZYR1uLDsaOzjc4',pr:'$10.000 por persona (dato de febrero)',pie:true,
    note:'La mejor vista del Lácar y del pueblo. Se sube a pie desde el centro, entre 45 minutos y una hora por el bosque.',
    auto:'También se puede subir en auto por un camino de ripio y caminar los últimos 10 minutos.',
    truco:'El ingreso lo cobra la comunidad mapuche Curruhuinca: llevá efectivo. Hay baños y un kiosco.',ojo:'No bajes de noche: el sendero no tiene luz.'}),
  P('costanera','Costanera del Lácar','sma','lago',[-40.1607671,-71.3594379],45,{g:'ChIJC2QoJg0OEZYRYOzrYu0ZBGg',pr:'Gratis',note:'El paseo junto al lago, con el muelle y el centro a dos cuadras.',auto:SEM_SMA}),
  P('catritre','Playa Catritre','sma','lago',[-40.1747877,-71.3990213],90,{g:'ChIJ2y4Zl-gREZYRt0xbdLq0PqY',note:'Playa amplia y tranquila, a 10 minutos del centro por la Ruta 40. Tiene baños, parador y restaurante.',auto:'El ingreso con auto se paga. A pie es gratis.',truco:'Llevá efectivo: puede que no acepten otra cosa.'}),
  P('arrayan','Casa de Té Arrayán','sma','comer',[-40.16993,-71.35373],75,{g:'ChIJXUh7MGoOEZYRv_Wi7dCbidA',tel:'+54 9 11 3869-6318',s:SIEMPRE('14:00','21:00'),ab:'14 a 21',note:'Casa de té en un cerro sobre San Martín, con vista al lago Lácar desde el jardín.',truco:'Una de las mejores vistas del pueblo sin caminar.'}),
  P('quilaquina','Quila Quina','sma','lago',[-40.1701148,-71.4393735],180,{g:'ChIJhXMs83wREZYR0yZvsOwiKDE',pr:'Parque Lanín: $35.000 extranjeros, $15.000 argentinos',
    note:'Playa del lago Lácar con kayaks, un restaurante y una cascada cerca.',auto:'Once kilómetros de ripio angosto y con curvas. Se puede ir con un auto chico, despacio.',
    truco:'También se llega en barco desde el muelle, pero el traslado cuesta unos $80.000.',ojo:'Mirá si tu contrato de alquiler cubre ripio.'}),
  P('yuco','Playas de Yuco','sma','lago',[-40.1646032,-71.5242332],150,{g:'ChIJu4ZDtzQUEZYRkqXhMqDsuBg',s:SIEMPRE('9:30','20:30'),ab:'9:30 a 20:30',note:'Cinco playas de agua transparente en la otra orilla del Lácar.',auto:'Buena parte del camino es de ripio.'}),
  P('lolog','Mirador Lago Lolog','sma','mirador',[-40.065799,-71.3182449],30,{g:'ChIJ7Rc5O_9zEZYRczLquN91yfU',pr:'Gratis',note:'Lago grande y poco visitado al norte de San Martín, lindo al atardecer.'}),

  /* ---- Junín, Lanín y Valle Encantado ---- */
  P('nafta-sma','YPF ACA San Martín','sma','coche',[-40.153384,-71.3336294],10,{g:'ChIJpbQhtoAOEZYRVNjQCmQt110',tel:'+54 2972 40-7707',s:SIEMPRE('0:00','24:00'),ab:'24 horas',note:'Tanque lleno: es el día con más kilómetros.'}),
  P('junin','Junín de los Andes','valle','paseo',[-39.951264,-71.0717932],90,{g:'ChIJMTl6NWeZEZYRlpMYyFIknpU',pr:'Gratis',note:'Paseo por la plaza y almuerzo en la capital de la trucha.',truco:'Con cielo despejado se ve el volcán Lanín hacia el oeste. Comé acá: hasta Bariloche casi no hay dónde.'}),
  P('viachristi','Vía Christi','valle','paseo',[-39.9478351,-71.0851999],90,{g:'ChIJPwpwtOKbEZYR72aIYwlOcAY',tel:'+54 294 470-6245',pr:'$16.900 extranjeros',s:SIEMPRE('9:00','18:00'),ab:'9 a 18',note:'Sendero de esculturas en el bosque: 23 estaciones en un kilómetro, con cultura mapuche y cristiana.',truco:'Pasando el Cristo del final hay un mirador con vista al volcán Lanín. Esa última subida es exigente.'}),
  P('huechu','Mirador del Huechulafquen y volcán Lanín','valle','mirador',[-39.7947902,-71.2141578],30,{cielo:true,g:'ChIJoQAdEJd_EZYRzB9GG2OVRqk',note:'El lago más grande de la zona con el volcán detrás.',auto:'Parte del camino es de ripio.',truco:'Solo vale el desvío si el volcán está despejado.'}),
  P('nafta-junin','YPF Junín de los Andes','valle','coche',[-39.9443567,-71.0732207],10,{g:'ChIJ5Z3cKt6bEZYRpR7uex68D3k',tel:'+54 2972 49-1061',s:SIEMPRE('6:00','24:00'),ab:'6 a 24',note:'Última nafta segura antes del tramo largo hasta Bariloche.'}),
  P('confluencia','Confluencia: ríos Limay y Traful','valle','lago',[-40.7261406,-71.0941014],25,{g:'ChIJH7_VCy5nEJYRrutQbEeYILU',pr:'Gratis',note:'Playa donde se juntan dos ríos de distinto color. Entrada al Valle Encantado. Sin baños.'}),
  P('dedo','Valle Encantado: Dedo de Dios','valle','mirador',[-40.7455282,-71.1036286],10,{g:'ChIJ45mSO1JjEJYRTohbKY0FTAo',pr:'Gratis',note:'La formación de roca más conocida del valle, desde la ruta.'}),
  P('llanquin','Pasarela Villa Llanquín','valle','mirador',[-40.8948742,-71.0393793],25,{g:'ChIJp0iyVNt5EJYRNqHGFyLYJp8',pr:'Gratis',note:'Puente peatonal colgante sobre el río Limay.'}),
  P('anfiteatro','Mirador Anfiteatro','valle','mirador',[-40.9442113,-71.0433721],15,{g:'ChIJdcR8iGF4EJYRFcPhJZ2I2XI',pr:'Gratis',note:'Curva cerrada del río Limay vista desde arriba. Última gran parada antes de Bariloche.',truco:'Hay viento: agarrá bien la gorra y el móvil.'}),

  /* ---- Nafta, compras y salud ---- */
  P('nafta-bari','YPF ACA Bariloche','bari','coche',[-41.1328974,-71.2983249],10,{g:'ChIJk_D5oXp7GpYRFzgePiA5OF8',tel:'+54 294 442-8808',s:SIEMPRE('0:00','24:00'),ab:'24 horas',note:'De camino al aeropuerto. Llenalo acá antes de devolver el auto y guardá el ticket.'}),
  P('nafta-melipal','YPF Melipal','bari','coche',[-41.1282288,-71.3504546],10,{g:'ChIJmZqIcFl6GpYR7H6FrNuW7xE',tel:'+54 294 444-1037',note:'La estación más cercana al alojamiento de Bariloche.'}),
  P('super-bari','La Anónima Melipal','bari','coche',[-41.1312147,-71.3610686],30,{g:'ChIJEUNbltScGpYRNbwjr06IIqA',tel:'+54 294 444-2549',s:SIEMPRE('8:00','21:30'),ex:{24:[T('8:00','16:00')],25:[]},ab:'8 a 21:30. El 24 cierra a las 16 y el 25 no abre',note:'Supermercado a pocas cuadras del alojamiento.'}),
  P('super-vla','Autoservicio Josecito','vla','coche',[-40.7601802,-71.6370706],20,{g:'ChIJ_68KAGa_EJYRKS8h2OsgOTc',s:[[],...Array(5).fill([T('9:00','13:00'),T('17:30','21:00')]),[T('9:00','13:00')]],ab:'Lunes a sábado 9 a 13 y, de lunes a viernes, 17:30 a 21',note:'Para comprar el picnic de los 7 Lagos. El sábado cierra a las 13.'}),
  P('super-sma','Cooperativa Obrera','sma','coche',[-40.15718,-71.34873],20,{g:'ChIJlVk4v3AOEZYRCUXatnfeS6o',tel:'+54 2972 42-2737',s:[[T('9:00','13:00'),T('17:00','21:00')],...Array(6).fill([T('8:30','21:00')])],ab:'8:30 a 21. Domingo, 9 a 13 y 17 a 21',note:'Supermercado en el centro de San Martín.'}),
  P('hospital','Hospital Zonal Bariloche','bari','coche',[-41.1365974,-71.2998359],30,{g:'ChIJefpjt297GpYRAPx81GcXPWg',tel:'+54 294 442-6100',s:SIEMPRE('0:00','24:00'),ab:'24 horas',note:'Guardia las 24 horas.'}),
];

// r: paradas en orden. elim: quitadas, se pueden recuperar desde la app. fija = hora que no se mueve. tope = hora máxima de llegada.
export const dias = [
  { n: 24, dw: 'Jue', city: 'bari', t: 'Llegada y Nochebuena', ini: '17:30', casa: 'casa-bari1',
    av: 'Vuelo JA3057: sale de Ezeiza (no de Aeroparque) a las 15:09. Los supermercados de Bariloche cierran hoy a las 16, antes de que aterricen: lleven algo de comer o reserven la cena.',
    r: [['brc',{fija:'17:30',dur:45}],['casa-bari1',{dur:60}],['centro',{dur:60}],['casa-bari1']] },
  { n: 25, dw: 'Vie', city: 'bari', t: 'Circuito Chico', ini: '10:00', casa: 'casa-bari1',
    av: 'Navidad: los supermercados no abren y varios restaurantes tampoco. Si está muy nublado, pasá el Campanario al 30 a la mañana, en lugar del lago Gutiérrez.',
    r: [['casa-bari1'],['campanario'],['panoramico'],['patagonia'],['coloniasuiza'],['bahialopez'],['llaollao'],['casa-bari1']] },
  { n: 26, dw: 'Sáb', city: 'vla', t: 'Villa La Angostura y arrayanes', ini: '9:45', casa: 'casa-vla',
    av: 'Hay que dejar Bariloche antes de las 10. El picnic de mañana se compra hoy: el autoservicio cierra a las 13.',
    r: [['casa-bari1'],['centrovla'],['nafta-vla'],['arrayanes',{fija:'14:30'}],['casa-vla',{dur:30}],['correntoso'],['casa-vla']] },
  { n: 27, dw: 'Dom', city: 'lagos', t: 'Ruta de los 7 Lagos', ini: '10:00', casa: 'casa-sma',
    av: 'Casi todo el camino va sin señal ni nafta. Tanque lleno, picnic y mapa descargado antes de salir. Parar solo en miradores señalizados: varias entradas están en curva.',
    r: [['casa-vla'],['espejo'],['escondido'],['villarino'],['falkner'],['vullinanco'],['machonico'],['pilpil'],['casa-sma']] },
  { n: 28, dw: 'Lun', city: 'sma', t: 'San Martín de los Andes', ini: '10:00', casa: 'casa-sma',
    av: 'Día tranquilo. El mirador se hace a pie desde el centro y el auto queda para la tarde.',
    r: [['casa-sma'],['bandurrias'],['costanera',{dur:105}],['catritre'],['arrayan'],['casa-sma']] },
  { n: 29, dw: 'Mar', city: 'valle', t: 'Junín y Valle Encantado', ini: '9:45', casa: 'casa-bari2',
    av: 'El día más largo de ruta. Entre Junín y Bariloche casi no hay servicios: almorzar y cargar nafta antes.',
    r: [['casa-sma'],['nafta-sma'],['junin',{dur:120}],['confluencia'],['dedo'],['anfiteatro'],['casa-bari2']] },
  { n: 30, dw: 'Mié', city: 'bari', t: 'Lago Gutiérrez y vuelo', ini: '9:15', casa: null,
    av: 'Vuelo AR1683 a las 14:30, llega a Aeroparque (no a Ezeiza) a las 16:35. El auto tiene que estar devuelto antes de las 12:45.',
    r: [['casa-bari2'],['duendes'],['gutierrez'],['nafta-bari'],['brc',{tope:'12:45',dur:105}]],
    elim: [['centro',{dur:45}],['rapanui']] },
];
