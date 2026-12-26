// Localizador: zonas, pruebas y resultados. Orienta sobre el músculo más probable; no diagnostica.
const FUENTE = {
  racgp: ['Guía RACGP, codo de tenista', 'https://www.racgp.org.au/clinical-resources/clinical-guidelines/handi/a-z/p/physiotherapy-for-tennis-elbow'],
  patient: ['Patient.info, pruebas de codo de tenista y golfista', 'https://patient.info/doctor/orthopaedics/tennis-elbow-and-golfers-elbow'],
  edc: ['Extensor de los dedos en el codo de tenista', 'https://doi.org/10.1054/jhsb.2002.0761'],
  lptE: ['NHS Leicestershire, codo de tenista', 'https://www.leicspart.nhs.uk/wp-content/uploads/2026/06/LPT-CHSMSK17-Tennis-Elbow.pdf'],
  lptF: ['NHS Leicestershire, codo de golfista', 'https://www.leicspart.nhs.uk/wp-content/uploads/2026/06/LPT-CHSMSK15-Golfers-Elbow.pdf'],
  cht: ['NHS Calderdale, dolor en la cara interna', 'https://plr.cht.nhs.uk/download/1064/Medial%20Elbow%20Pain%20A4'],
  radial: ['StatPearls, síndrome del túnel radial', 'https://www.statpearls.com/point-of-care/28171'],
  deq: ['NHS St George’s, De Quervain', 'https://www.stgeorges.nhs.uk/wp-content/uploads/2025/05/HAN_DEQ.pdf'],
  inter: ['StatPearls, síndrome de intersección', 'https://www.ncbi.nlm.nih.gov/books/NBK430899/'],
  ecu: ['BJSM, lesiones del extensor cubital', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3812850']
};
const ALERTAS = ['Hormigueo o dedos dormidos', 'Me cuesta levantar la muñeca o los dedos', 'Noté un chasquido, o hay moratón o deformidad', 'Está hinchado y caliente, o tengo fiebre', 'Empezó con una caída o un golpe', 'Me duele en reposo o me despierta', 'El dolor baja desde el cuello o el hombro'];
const ZONAS = {
  lat: { n: 1, view: 'out', p: [-1.34, .14, .52], name: 'Hueso de fuera del codo', find: 'Dobla el codo a 90°. Por fuera sobresale un hueso: es el epicóndilo. Aprieta con la yema justo encima y a su alrededor.', touch: [['En el hueso o pegado a él', { radiales: 1, dedos: 1 }], ['Más abajo, ya en el músculo', 'ext']], tests: ['radial', 'medio', 'cubital', 'giroArr'] },
  ext: { n: 2, view: 'out', p: [-.66, .48, .32], name: 'Masa de los extensores', find: 'Apoya el antebrazo con la palma abajo. Desde el hueso de fuera del codo baja dos o tres dedos hacia la muñeca. Aprieta despacio de un lado a otro hasta dar con el punto.', touch: [['Hacia el pulgar, en el borde que puedes pellizcar', { braquio: 1, radiales: 1 }], ['En el centro', { dedos: 1, radiales: 1 }], ['Hacia el meñique, junto al hueso largo', { cubital: 2 }], ['En lo profundo, al apretar fuerte', { nervio: 2 }]], tests: ['radial', 'piano', 'medio', 'cubital', 'martillo', 'giroArr'], doms: 1 },
  dist: { n: 3, view: 'out', p: [.45, .36, -.1], name: 'Dorso, cerca de la muñeca', find: 'Palma abajo. Mide unos cuatro dedos desde la muñeca hacia el codo, por el lado del pulgar, y aprieta ahí.', touch: [['Entre 4 y 8 cm por encima de la muñeca', { interseccion: 1 }], ['Justo en la muñeca, lado del pulgar', 'pulgar'], ['Justo en la muñeca, lado del meñique', 'menique']], tests: ['cruje', 'radial', 'pulgarR', 'piano'] },
  pulgar: { n: 4, view: 'out', p: [1.2, .06, -.62], name: 'Muñeca, lado del pulgar', find: 'Pon el pulgar hacia arriba. En la base, justo antes de la mano, hay un bulto de hueso. Aprieta los tendones que pasan por encima.', touch: [['Sobre ese hueso o los tendones', { quervain: 1 }], ['Más arriba, en el antebrazo', 'dist']], tests: ['pulgarR', 'puno'] },
  menique: { n: 5, view: 'out', p: [1.42, .06, .62], name: 'Muñeca, lado del meñique', find: 'Palma abajo. Busca el bulto de hueso de la muñeca en el lado del meñique y sigue el tendón hacia la mano.', touch: [['Sobre el tendón, a lo largo', { tendonCub: 1 }], ['En la articulación, muy profundo', { muneca: 2 }]], tests: ['cubital', 'sinergia', 'salta'] },
  med: { n: 6, view: 'in', p: [-1.36, .06, -.54], name: 'Hueso de dentro del codo', find: 'Palma arriba y codo doblado. Por dentro sobresale otro hueso: la epitróclea. Aprieta encima y un dedo por delante. No aprietes el canal de detrás: ahí va un nervio.', touch: [['En el hueso o justo por delante', { flexRad: 1, pronador: 1 }], ['Más abajo, ya en el músculo', 'flx'], ['Por detrás, y da calambre', { nervioCub: 4 }]], tests: ['flexR', 'giroAb', 'flexC', 'yemas'] },
  flx: { n: 7, view: 'in', p: [-.45, -.2, -.42], name: 'Masa de los flexores', find: 'Antebrazo apoyado con la palma arriba. Desde el hueso de dentro baja dos o tres dedos hacia la muñeca y aprieta de un lado a otro.', touch: [['En diagonal, cerca del pliegue del codo', { pronador: 2 }], ['En el centro', { flexDed: 1, flexRad: 1 }], ['En el borde del meñique', { flexCub: 2 }]], tests: ['giroAb', 'flexR', 'yemas', 'flexC'], doms: 1 }
};
// m: músculos que se iluminan. ex: movimiento que enseña el 3D.
const PRUEBAS = {
  radial: { t: 'Muñeca arriba, hacia el pulgar', how: 'Puño cerrado y palma abajo. Sube la muñeca hacia el lado del pulgar mientras la otra mano la frena sobre los nudillos.', add: { radiales: 2 }, m: { ecrb: 1, ecrl: 1 }, ex: 'ext' },
  medio: { t: 'Solo el dedo corazón', how: 'Mano abierta en la mesa, palma abajo. Levanta el dedo corazón mientras un dedo de la otra mano lo frena.', add: { dedos: 2, nervio: 1 }, m: { edc: 1 }, ex: 'dedos' },
  piano: { t: 'Dedos de uno en uno', how: 'Muñeca quieta y apoyada. Con la otra mano sobre el punto, levanta los dedos uno a uno, como si tocaras el piano. ¿Duele lo que se mueve bajo tu dedo?', add: { dedos: 2 }, m: { edc: 1 }, ex: 'dedos' },
  cubital: { t: 'Muñeca arriba, hacia el meñique', how: 'Puño cerrado y palma abajo. Sube la muñeca hacia el lado del meñique mientras la otra mano la frena.', add: { cubital: 2, tendonCub: 2 }, m: { ecu: 1 }, ex: 'cub' },
  giroArr: { t: 'Girar la palma hacia arriba', how: 'Codo estirado y palma abajo. Intenta girar la palma hacia arriba mientras la otra mano te sujeta la muñeca.', add: { nervio: 2 }, m: { sup: 1 }, ex: 'pro' },
  martillo: { t: 'Codo doblado, pulgar arriba', how: 'Codo a 90° y pulgar arriba, como con un martillo. Intenta doblar más el codo mientras la otra mano te frena en la muñeca.', add: { braquio: 2 }, m: { br: 1 }, ex: 'mart' },
  cruje: { t: 'Crujido al mover la muñeca', how: 'Pon la otra mano sobre el punto y mueve la muñeca arriba y abajo. ¿Notas un roce, como de cuero o nieve?', add: { interseccion: 3 }, m: { ecrb: .7, ecrl: .7, apl: 1 }, ex: 'ext', yes: 'Cruje y duele', other: 'Cruje, sin dolor' },
  pulgarR: { t: 'Levantar el pulgar', how: 'Canto de la mano en la mesa. Sube el pulgar mientras un dedo de la otra mano lo frena.', add: { quervain: 2, interseccion: 1 }, m: { apl: 1 }, ex: 'pulg' },
  puno: { t: 'Pulgar dentro del puño', how: 'Cierra el pulgar dentro del puño e inclina la mano muy despacio hacia el meñique. Para en cuanto moleste.', add: { quervain: 2 }, m: { apl: 1 }, ex: 'pulg' },
  sinergia: { t: 'Abrir el pulgar, palma arriba', how: 'Codo a 90°, palma arriba y dedos estirados. Mantén el pulgar abierto mientras la otra mano intenta cerrarlo. ¿Duele en el lado del meñique?', add: { tendonCub: 2 }, m: { ecu: 1 }, ex: 'pro' },
  salta: { t: 'Algo salta en la muñeca', how: 'Gira la palma hacia arriba con la muñeca doblada hacia el meñique. ¿Notas que un tendón salta o chasquea?', add: { muneca: 3 }, m: { ecu: 1 }, ex: 'pro', yes: 'Salta y duele', other: 'Salta, sin dolor' },
  flexR: { t: 'Doblar la muñeca hacia el pulgar', how: 'Palma arriba. Dobla la muñeca hacia ti y hacia el pulgar mientras la otra mano la frena en la palma.', add: { flexRad: 2 }, m: { fcr: 1 }, ex: 'flex' },
  flexC: { t: 'Doblar la muñeca hacia el meñique', how: 'Palma arriba. Dobla la muñeca hacia ti y hacia el meñique mientras la otra mano la frena.', add: { flexCub: 2 }, m: { fcu: 1 }, ex: 'flex' },
  giroAb: { t: 'Girar la palma hacia abajo', how: 'Codo doblado y palma arriba. Intenta girar la palma hacia abajo mientras la otra mano te sujeta la muñeca.', add: { pronador: 2 }, m: { pt: 1 }, ex: 'pron' },
  yemas: { t: 'Tirar con las yemas', how: 'Engancha las yemas de una mano con las de la otra y tira suave, sin doblar la muñeca.', add: { flexDed: 2 }, m: { flx: 1 }, ex: 'flexI' }
};
const LOAD = 'Agarrar fuerte, hacer pinza y levantar peso con la palma hacia abajo.';
const FLOAD = 'Agarrar fuerte, retorcer y tirar con la muñeca doblada.';
const RES = {
  radiales: { name: 'Extensores radiales de la muñeca', grp: z => z === 'lat' ? 'Codo de tenista' : 'Sobrecarga de los extensores', what: 'Son el corto y el largo. Suben la muñeca y la sujetan cuando agarras o haces pinza. Con la mano no se puede distinguir uno del otro con seguridad.', m: { ecrb: 1, ecrl: 1 }, plan: ['iso', 'ext', 'estE', 'grip'], no: LOAD, src: ['patient', 'racgp', 'lptE'] },
  dedos: { name: 'Extensor común de los dedos', grp: z => z === 'lat' ? 'Codo de tenista' : 'Sobrecarga de los extensores', what: 'Levanta los dedos. Comparte tendón con el extensor radial corto, así que es normal que duelan juntos.', m: { edc: 1 }, plan: ['iso', 'dedos', 'ext', 'estE'], no: LOAD + ' También teclear o usar el ratón con los dedos en alto.', src: ['edc', 'patient', 'racgp'] },
  cubital: { name: 'Extensor cubital del carpo', grp: () => 'Sobrecarga de los extensores', what: 'Sube la muñeca y la lleva hacia el meñique.', m: { ecu: 1 }, plan: ['iso', 'cub', 'estE'], no: LOAD, src: ['ecu', 'racgp'] },
  braquio: { name: 'Braquiorradial', grp: () => 'Sobrecarga de los extensores', what: 'Es el músculo grueso del borde del pulgar. Dobla el codo cuando llevas el pulgar arriba.', m: { br: 1 }, plan: ['mart', 'pro', 'estE'], no: 'Cargar bolsas con el codo doblado y atornillar con fuerza.', note: 'No he encontrado una pauta específica para este músculo: usamos la progresión suave general.', src: ['racgp'] },
  nervio: { name: 'Supinador o nervio radial', grp: () => 'Mejor que lo valore un profesional', what: 'El nervio radial pasa por dentro del supinador, entre 2 y 5 cm por debajo del hueso. Cuando se irrita duele en la masa de los extensores y se confunde con el codo de tenista.', m: { sup: 1 }, plan: [], no: 'Girar el antebrazo muchas veces y trabajar con el codo estirado y la palma abajo.', note: 'No hay una pauta de ejercicios clara para esto, así que no te propongo cargarlo. Enséñale este resultado a tu fisio.', src: ['radial'] },
  flexRad: { name: 'Flexor radial del carpo', grp: z => z === 'med' ? 'Codo de golfista' : 'Sobrecarga de los flexores', what: 'Dobla la muñeca hacia el pulgar.', m: { fcr: 1 }, plan: ['flexI', 'flex', 'estF'], no: FLOAD, src: ['patient', 'cht', 'lptF'] },
  pronador: { name: 'Pronador redondo', grp: z => z === 'med' ? 'Codo de golfista' : 'Sobrecarga de los flexores', what: 'Gira la palma hacia abajo.', m: { pt: 1 }, plan: ['flexI', 'pron', 'flex', 'estF'], no: FLOAD, src: ['patient', 'cht', 'lptF'] },
  flexCub: { name: 'Flexor cubital del carpo', grp: z => z === 'med' ? 'Codo de golfista' : 'Sobrecarga de los flexores', what: 'Dobla la muñeca hacia el meñique. El nervio cubital pasa a su lado: si se te duermen el anular o el meñique, consulta.', m: { fcu: 1 }, plan: ['flexI', 'flex', 'estF'], no: FLOAD + ' Tampoco apoyes el codo mucho rato.', src: ['cht', 'lptF'] },
  flexDed: { name: 'Flexores de los dedos', grp: z => z === 'med' ? 'Codo de golfista' : 'Sobrecarga de los flexores', what: 'Cierran los dedos al agarrar.', m: { flx: 1 }, plan: ['flexI', 'flex', 'grip', 'estF'], no: FLOAD, src: ['cht', 'lptF'] },
  nervioCub: { name: 'Nervio cubital', grp: () => 'Mejor que lo valore un profesional', what: 'Pasa por el canal de detrás del hueso de dentro. Es el que da calambre cuando te golpeas el codo.', m: { fcu: .6 }, plan: [], no: 'Apoyar el codo y tenerlo muy doblado mucho rato, también al dormir.', note: 'No lo aprietes ni lo cargues hasta que lo valoren.', src: ['cht'] },
  quervain: { name: 'Tendones del pulgar', grp: () => 'Compatible con De Quervain', what: 'Los dos tendones que separan y levantan el pulgar pasan por un túnel en la muñeca. Duelen sobre todo al hacer pinza y al agarrar.', m: { apl: 1 }, plan: ['pulg'], no: 'La pinza, escurrir trapos y levantar cosas con el pulgar estirado.', note: 'La hoja del hospital no fija tiempos, así que usamos aguantes cortos y suaves de 10 segundos. Una férula puede aliviar, pero que te digan cuánto llevarla.', src: ['deq'] },
  interseccion: { name: 'Cruce de tendones del antebrazo', grp: () => 'Compatible con síndrome de intersección', what: 'Los tendones del pulgar cruzan por encima de los extensores de la muñeca. El crujido en ese punto es su señal más típica.', m: { apl: 1, ecrb: .6, ecrl: .6 }, plan: [], no: 'Doblar y estirar la muñeca muchas veces seguidas.', note: 'Lo primero es el reposo relativo y a veces una férula, no los ejercicios. Consúltalo para que te digan cuándo empezar a cargar.', src: ['inter'] },
  tendonCub: { name: 'Tendón del extensor cubital', grp: () => 'Muñeca, lado del meñique', what: 'Pasa por un surco junto al hueso de la muñeca. Es frecuente en tenis y golf.', m: { ecu: 1 }, plan: ['iso', 'cub'], no: 'Girar la palma hacia arriba con la muñeca doblada hacia el meñique.', note: 'Empieza solo con el estático. Pasa al movimiento cuando se calme, que suele llevar entre 5 y 10 días.', src: ['ecu'] },
  muneca: { name: 'Articulación o tendón inestable', grp: () => 'Mejor que lo valore un profesional', what: 'Un dolor profundo o un tendón que salta puede venir de los ligamentos de la muñeca o de la vaina del tendón.', m: { ecu: 1 }, plan: [], no: 'Los gestos que provocan el salto.', note: 'Aquí hace falta una exploración antes de hacer ejercicio.', src: ['ecu'] }
};
// Resultados que solo tienen sentido en ciertas zonas
const SOLO = { cubital: ['lat', 'ext'], tendonCub: ['menique'], muneca: ['menique'], nervio: ['lat', 'ext'], quervain: ['pulgar', 'dist'], interseccion: ['pulgar', 'dist'] };
// touch: índice elegido. ans: { prueba: 'si' | 'otro' | 'no' }
function localizar(zona, touch, ans) {
  const pts = {}, why = [], z = ZONAS[zona], add = o => { for (const k in o) if (!SOLO[k] || SOLO[k].includes(zona)) pts[k] = (pts[k] || 0) + o[k]; };
  const t = z.touch[touch]; if (t && typeof t[1] === 'object') { add(t[1]); why.push('Duele al tocar: ' + t[0].charAt(0).toLowerCase() + t[0].slice(1)); }
  let si = 0, otro = 0; for (const id of z.tests) { if (ans[id] === 'si') { si++; add(PRUEBAS[id].add); why.push('Duele la prueba «' + PRUEBAS[id].t + '»'); } else if (ans[id] === 'otro') otro++; }
  const ord = Object.entries(pts).sort((a, b) => b[1] - a[1]), [a, b] = ord;
  const strong = a && ((RES[a[0]].plan.length === 0 && a[1] >= 3) || si > 0);
  if (!strong) return { res: null, otro, why };
  const also = ord.slice(1).filter(x => x[1] >= 2).map(x => x[0]).slice(0, 2);
  // Ante un empate con un resultado que pide valoración, manda la prudencia
  const care = ord.find(x => x[1] === a[1] && RES[x[0]].plan.length === 0);
  const res = care ? care[0] : a[0]; if (care && care[0] !== a[0]) { const i = also.indexOf(res); if (i >= 0) also.splice(i, 1); also.unshift(a[0]); }
  return { res, also, conf: a[1] >= 3 && (!b || a[1] - b[1] >= 2) && !also.some(k => !RES[k].plan.length) ? 'claro' : 'probable', otro, why };
}
if (typeof module !== 'undefined') module.exports = { ZONAS, PRUEBAS, RES, FUENTE, ALERTAS, localizar };
