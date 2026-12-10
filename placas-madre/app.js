'use strict';
{
/* ================= utilidades ================= */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const safe = (n, f) => { try { f(); } catch (e) { console.error('[' + n + ']', e); } };
const L = {1: ['l1', 'Básico'], 2: ['l2', 'Intermedio'], 3: ['l3', 'Avanzado']};
const C = {navy: '#0f2547', n2: '#1a3a6e', n3: '#13305c', n4: '#24497f', gold: '#c9a227', gold2: '#e2bd45', ok: '#2fae84', okl: '#5fd1a8', bad: '#d05050', badl: '#ff7b7b', txt: '#d6deeb', mut: '#9fb0cc', blue: '#7fb0ff', white: '#ffffff'};
const rnd = (a, b) => a + Math.random() * (b - a);
const shuffle = a => { const r = [...a]; for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };

/* grupo de botones tipo "uno activo" */
function group(el, fn) {
  el.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b || !el.contains(b)) return;
    $$('button', el).forEach(x => x.classList.toggle('on', x === b));
    fn(b);
  });
}
/* canvas con tamaño real en píxeles */
function cv(c) {
  const ctx = c.getContext('2d');
  const s = {ctx, w: 0, h: 0};
  const fit = () => {
    const r = c.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1);
    s.w = r.width; s.h = r.height;
    c.width = Math.max(1, Math.round(r.width * d)); c.height = Math.max(1, Math.round(r.height * d));
    ctx.setTransform(d, 0, 0, d, 0, 0);
  };
  const ro = new ResizeObserver(fit); ro.observe(c); fit();
  return s;
}
/* bucle de animación que solo corre cuando el elemento está visible */
function loop(el, fn) {
  let vis = false, id = 0, last = 0;
  const tick = now => {
    const dt = reduce ? 0 : Math.min(.05, (now - last) / 1000);
    last = now; fn(now / 1000, dt);
    id = vis ? requestAnimationFrame(tick) : 0;
  };
  const io = new IntersectionObserver(es => {
    vis = es[0].isIntersecting;
    if (vis && !id) { last = performance.now(); id = requestAnimationFrame(tick); }
  });
  io.observe(el);
}
function rrect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h); }
function say(el, html, cls = '') { el.className = 'say' + (cls ? ' ' + cls : ''); el.innerHTML = html; }
const style = document.createElement('style');
style.textContent = '.shake{animation:shk .45s}@keyframes shk{0%,100%{translate:0 0}20%{translate:-6px 0}40%{translate:6px 0}60%{translate:-4px 0}80%{translate:4px 0}}';
document.head.append(style);

/* ================= placa dibujada (portada, práctica y montaje) ================= */
const comps = [
 {id:'cpu',n:'Socket del CPU',lv:1,go:'#socket',t:'socket',r:[[118,72,140,140]],d:'Zócalo donde se instala el procesador. Su forma y su número de contactos deciden qué CPU acepta la placa.',x:'En sockets LGA los pines están en la placa: un pin doblado puede inutilizarla.'},
 {id:'dimm',n:'Ranuras de memoria (DIMM)',lv:1,go:'#memoria',t:'dimm',r:[[318,16,12,236],[338,16,12,236],[358,16,12,236],[378,16,12,236]],d:'Ranuras para la RAM, de izquierda a derecha: A1, A2, B1, B2. Pertenecen a dos canales, A y B.',x:'Con dos módulos se usan A2 y B2. En la lección de memoria verás por qué.'},
 {id:'pcie16',n:'Ranuras PCIe x16',lv:1,go:'#pcie',t:'slot',r:[[56,262,300,16],[56,404,300,16]],d:'Ranuras largas para la tarjeta de video. La superior va directo al CPU; la inferior suele medir x16 pero tiene solo 4 líneas, del chipset.',x:'La tarjeta de video siempre va en la ranura superior.'},
 {id:'m2',n:'Ranuras M.2',lv:2,go:'#almacenamiento',t:'m2',r:[[104,292,220,26],[150,362,220,26]],d:'Para SSD M.2, normalmente NVMe. Suelen llevar disipador.',x:'La primera está conectada al CPU; la segunda, al chipset.'},
 {id:'pcie1',n:'Ranura PCIe x1',lv:2,go:'#pcie',t:'slot',r:[[56,336,80,12]],d:'Ranura corta para tarjetas pequeñas: Wi-Fi, red, sonido o capturadoras.',x:'Una tarjeta x1 también funciona en una ranura x16.'},
 {id:'chipset',n:'Chipset',lv:2,go:'#chipset',t:'fins',r:[[404,320,84,84]],d:'Central de comunicaciones: maneja USB, SATA, red, audio y M.2 extra, y habla con el CPU por un solo enlace.',x:'Si muchas piezas rápidas lo usan a la vez, aparece un cuello de botella.'},
 {id:'vrm',n:'VRM y disipadores',lv:3,go:'#energia',t:'fins',r:[[62,8,196,40],[50,56,42,184]],d:'Regulador de voltaje: convierte los 12 V de la fuente en el voltaje bajo y estable del procesador (1,0–1,4 V).',x:'Los disipadores existen porque convertir energía siempre genera algo de calor.'},
 {id:'eps',n:'Conector EPS 8 pines',lv:1,go:'#energia',t:'pins',r:[[12,10,44,20]],d:'Lleva 12 V desde la fuente directo al VRM del procesador.',x:'Sin él, los ventiladores giran pero el equipo no arranca.'},
 {id:'atx24',n:'Conector ATX 24 pines',lv:1,go:'#energia',t:'pins',r:[[574,82,24,120]],d:'Conector principal de energía de la placa: chipset, memoria, ranuras y puertos.',x:'Tiene una pestaña de seguridad que debe encajar con un clic.'},
 {id:'io',n:'Panel trasero (I/O)',lv:1,go:'#conectores',t:'io',r:[[4,40,40,215]],d:'Lo que ves por detrás del gabinete: USB, red, audio, video y antenas.',x:'El video de la placa solo funciona si el CPU tiene gráficos integrados.'},
 {id:'sata',n:'Puertos SATA',lv:1,go:'#almacenamiento',t:'sata',r:[[568,300,30,18],[568,322,30,18],[568,344,30,18],[568,366,30,18]],d:'Para discos duros y SSD de 2,5″. Llegan a unos 550 MB/s reales.',x:'Llevan dos cables: datos SATA a la placa y energía SATA desde la fuente.'},
 {id:'cmos',n:'Pila CMOS',lv:1,go:'#arranque',t:'batt',c:[520,262,18],d:'Pila CR2032. Mantiene el reloj, y en muchas placas la configuración, cuando no hay corriente.',x:'Si la fecha se reinicia al desconectar el equipo, la pila está agotada.'},
 {id:'bios',n:'Chip del firmware (BIOS/UEFI)',lv:3,go:'#arranque',t:'chip',r:[[506,300,22,18]],d:'Memoria flash que guarda el firmware: el primer programa que se ejecuta al encender.',x:'Algunas placas traen dos chips (Dual BIOS) por si una actualización falla.'},
 {id:'debug',n:'LED de diagnóstico',lv:2,go:'#arranque',t:'leds',r:[[540,30,22,60]],d:'Cuatro luces (CPU, DRAM, VGA, BOOT) que se encienden en orden al arrancar. Si una queda fija, ahí está el problema.',x:'Pruébalo en el simulador de arranque.'},
 {id:'fan',n:'Headers de ventilador',lv:2,go:'#conectores',t:'pins',r:[[272,16,30,12],[292,466,30,12]],d:'CPU_FAN, CHA_FAN y AIO_PUMP. Los de 4 pines controlan la velocidad por PWM.',x:'La placa vigila CPU_FAN: sin ventilador, avisa al arrancar.'},
 {id:'usb3',n:'Header USB 3.x',lv:2,go:'#conectores',t:'pins',r:[[576,214,22,52]],d:'Header de 19/20 pines para los USB de 5 Gb/s del frente.',x:'Sus pines son delgados: alinea la muesca y no lo fuerces.'},
 {id:'audio',n:'Códec de audio',lv:2,go:'#conectores',t:'chip',r:[[14,370,30,30]],d:'Convierte el sonido digital en analógico, en una zona aislada de la placa para reducir ruido.',x:'La línea punteada marca esa zona aislada.'},
 {id:'hdaudio',n:'Header de audio frontal',lv:2,go:'#conectores',t:'pins',r:[[14,456,36,14]],d:'HD_AUDIO: audífonos y micrófono del frente del gabinete.',x:'Casi siempre está en la esquina inferior izquierda.'},
 {id:'rgb',n:'Headers RGB / ARGB',lv:3,go:'#conectores',t:'pins',r:[[340,458,34,14]],d:'Iluminación: RGB de 12 V (4 pines) y ARGB direccionable de 5 V (3 pines).',x:'Una tira ARGB en un header de 12 V se quema.'},
 {id:'usb2',n:'Headers USB 2.0',lv:2,go:'#conectores',t:'pins',r:[[392,458,34,14],[434,458,34,14]],d:'Headers de 9 pines para USB 2.0 del frente o lectores de tarjetas.',x:'El pin que falta sirve de guía para no conectarlo al revés.'},
 {id:'fp',n:'Panel frontal (F_PANEL)',lv:1,go:'#conectores',t:'pins',r:[[530,456,48,16]],d:'Botón de encendido, reinicio y luces del gabinete.',x:'Practica su cableado en la lección de conectores.'}
];
const byId = Object.fromEntries(comps.map(c => [c.id, c]));

function shape(t, [x, y, w, h]) {
  switch (t) {
    case 'slot': return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="#c8ccd6"/><rect x="${x+4}" y="${y+h/2-1.5}" width="${w-8}" height="3" fill="#2a3448"/><rect x="${x+w*.22}" y="${y}" width="3" height="${h}" fill="#9aa3b4"/>`;
    case 'dimm': return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="#1b2b4a" stroke="#41598a"/><rect x="${x+w/2-1}" y="${y+6}" width="2" height="${h-12}" fill="#0b1426"/><rect x="${x}" y="${y}" width="${w}" height="8" fill="#8fa0bf"/><rect x="${x}" y="${y+h-8}" width="${w}" height="8" fill="#8fa0bf"/>`;
    case 'fins': { let s = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5" fill="#3a4b66"/>`; if (w > h) { for (let i = x + 6; i < x + w - 4; i += 8) s += `<rect x="${i}" y="${y+4}" width="4" height="${h-8}" rx="1" fill="#5d7194"/>`; } else { for (let i = y + 6; i < y + h - 4; i += 8) s += `<rect x="${x+4}" y="${i}" width="${w-8}" height="4" rx="1" fill="#5d7194"/>`; } return s; }
    case 'socket': { let s = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="#b9bec9"/><rect x="${x+14}" y="${y+14}" width="${w-28}" height="${h-28}" rx="3" fill="#1c2232"/>`; for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) s += `<circle cx="${x+24+i*11.5}" cy="${y+24+j*11.5}" r="1.6" fill="#c9a227"/>`; return s + `<path d="M${x+16} ${y+h-16} l10 0 l-10 -10z" fill="#e2bd45"/><rect x="${x+w}" y="${y+20}" width="6" height="${h-30}" rx="2" fill="#8d94a3"/>`; }
    case 'pins': { let s = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="#0b0f18"/>`; for (let i = x + 4; i < x + w - 2; i += 7) for (let j = y + 4; j < y + h - 2; j += 7) s += `<rect x="${i}" y="${j}" width="3" height="3" fill="#c9a227"/>`; return s; }
    case 'm2': return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="#24395e" stroke="#5d7194"/><path d="M${x+10} ${y+h/2} h${w-30}" stroke="#7489ad" stroke-width="2" stroke-dasharray="6 6"/><circle cx="${x+w-8}" cy="${y+h/2}" r="4" fill="#c8ccd6"/>`;
    case 'chip': return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="#0b0f18"/><circle cx="${x+4}" cy="${y+4}" r="1.5" fill="#56627a"/>`;
    case 'sata': return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="#1a1d24"/><rect x="${x+4}" y="${y+5}" width="${w-12}" height="${h-10}" fill="#3b414f"/>`;
    case 'io': { let s = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="#a9b1c0"/>`; const p = [['#1c2232',22],['#2f6fd8',16],['#2f6fd8',16],['#d14b4b',16],['#1c2232',24],['#c9a227',10],['#2fae84',10],['#d9709d',10]]; let yy = y + 8; for (const [c, hh] of p) { s += `<rect x="${x+8}" y="${yy}" width="${w-16}" height="${hh}" rx="2" fill="${c}"/>`; yy += hh + 7; } return s; }
    case 'leds': return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="#0b0f18"/>` + ['#d05050','#e0a800','#ffffff','#2fae84'].map((c, i) => `<circle class="${reduce ? '' : 'blink'}" style="animation-delay:${i*.4}s" cx="${x+w/2}" cy="${y+10+i*13}" r="4" fill="${c}"/>`).join('');
  }
  return '';
}
function drawBoard(svg, plain) {
  let s = `<defs><linearGradient id="pcb${svg.id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#143060"/><stop offset="1" stop-color="#0c1f40"/></linearGradient></defs>`;
  s += `<rect x="0" y="0" width="610" height="488" rx="10" fill="url(#pcb${svg.id})"/>`;
  let seed = 7; const r = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 46; i++) { const x = r() * 600, y = r() * 480, l = 30 + r() * 90; s += `<path d="M${x} ${y} h${l} l12 12 v${20 + r() * 40}" fill="none" stroke="#22457e" stroke-width="1.2" opacity=".55"/>`; }
  [[12,8],[598,8],[12,478],[598,478],[300,240],[598,260]].forEach(([cx, cy]) => s += `<circle cx="${cx}" cy="${cy}" r="5" fill="#c8ccd6" stroke="#8d94a3"/>`);
  s += `<path d="M6 352 H70 V440 H6" fill="none" stroke="#e2bd45" stroke-width="1" stroke-dasharray="3 4" opacity=".6"/>`;
  for (const c of comps) {
    let inner = '', hl = '';
    if (c.c) { const [cx, cy, rr] = c.c; inner = `<circle cx="${cx}" cy="${cy}" r="${rr}" fill="#c8ccd6"/><circle cx="${cx}" cy="${cy}" r="${rr-4}" fill="#e3e6ec" stroke="#9aa3b4"/><text x="${cx}" y="${cy+4}" text-anchor="middle" font-size="10" font-family="Inter" fill="#56627a">+</text>`; hl = `<circle class="hl" cx="${cx}" cy="${cy}" r="${rr+4}"/>`; }
    else for (const q of c.r) { inner += shape(c.t, q); hl += `<rect class="hl" x="${q[0]-4}" y="${q[1]-4}" width="${q[2]+8}" height="${q[3]+8}" rx="5"/>`; }
    s += plain ? `<g data-id="${c.id}">${inner}</g>` : `<g class="comp" data-id="${c.id}" tabindex="0" role="button" aria-label="${c.n}">${inner}${hl}</g>`;
  }
  svg.innerHTML = s;
}

safe('portada', () => {
  const board = $('#board');
  drawBoard(board);
  $('#chips').innerHTML = comps.map(c => `<button class="chip" id="chip-${c.id}" data-id="${c.id}">${c.n}</button>`).join('');
  const select = id => {
    const c = byId[id];
    board.classList.add('dim');
    $$('.comp', board).forEach(g => g.classList.toggle('sel', g.dataset.id === id));
    $$('#chips .chip').forEach(b => b.classList.toggle('on', b.dataset.id === id));
    $('#panel').innerHTML = `<span class="lvl ${L[c.lv][0]}">${L[c.lv][1]}</span><h3 style="font-size:24px;margin-bottom:10px">${c.n}</h3><p style="margin:0">${c.d}</p><div class="x"><b>Dato:</b> ${c.x}</div><a class="btn go go2" style="display:inline-flex;align-items:center;text-decoration:none" href="${c.go}">Ir a la lección →</a>`;
  };
  board.addEventListener('click', e => { const g = e.target.closest('.comp'); if (g) select(g.dataset.id); });
  board.addEventListener('keydown', e => { const g = e.target.closest('.comp'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); select(g.dataset.id); } });
  $('#chips').addEventListener('click', e => { const b = e.target.closest('.chip'); if (b) select(b.dataset.id); });
  select('cpu');
});

/* ================= 1. viaje de los datos ================= */
safe('flujo', () => {
  const NODES = {usb: 'Ratón / USB', net: 'Red', chip: 'Chipset', ssd: 'SSD M.2', cpu: 'CPU', ram: 'RAM', gpu: 'Tarjeta de video', mon: 'Monitor'};
  const POS = {
    wide: {usb: [.11, .14], net: [.11, .46], chip: [.33, .3], ssd: [.33, .82], cpu: [.6, .5], ram: [.6, .12], gpu: [.84, .82], mon: [.88, .32]},
    narrow: {usb: [.25, .07], net: [.75, .07], chip: [.5, .24], ram: [.18, .47], cpu: [.5, .47], ssd: [.82, .47], gpu: [.5, .71], mon: [.5, .92]}
  };
  const EDGES = [['usb', 'chip', 'USB'], ['net', 'chip', ''], ['chip', 'cpu', 'Enlace'], ['ssd', 'cpu', 'PCIe x4'], ['ram', 'cpu', 'Canales'], ['cpu', 'gpu', 'PCIe x16'], ['gpu', 'mon', 'HDMI / DP']];
  const SC = {
    juego: {n: 'Abrir un juego', steps: [
      {p: ['usb', 'chip', 'cpu'], c: 'req', t: 'Haces doble clic. El ratón envía la orden por <b>USB</b> al <b>chipset</b>, y este la pasa al CPU.', w: 'El ratón es lento: no merece una línea directa al CPU, por eso va por el chipset.'},
      {p: ['cpu', 'ssd'], c: 'req', t: 'El CPU pide al <b>SSD M.2</b> los archivos del juego.', w: 'El CPU no guarda nada permanente: tiene que pedirlo al almacenamiento.'},
      {p: ['ssd', 'cpu', 'ram'], c: 'data', t: 'El SSD envía gigabytes por <b>PCIe x4</b> y se copian a la <b>RAM</b>.', w: 'El SSD guarda todo, pero es unas 100 veces más lento que la RAM. Lo que se va a usar se copia primero a la RAM.'},
      {p: ['ram', 'cpu'], c: 'data', t: 'El CPU lee y escribe en la <b>RAM</b> millones de veces por segundo mientras ejecuta el juego.', w: 'La RAM es su escritorio de trabajo: está a centímetros del CPU y conectada por canales de 64 bits.'},
      {p: ['cpu', 'gpu'], c: 'data', t: 'El CPU envía modelos, texturas y órdenes de dibujo a la <b>tarjeta de video</b> por <b>PCIe x16</b>.', w: 'La GPU necesita mucho ancho de banda; por eso usa la ranura más grande, conectada directo al CPU.'},
      {p: ['gpu', 'mon'], c: 'img', t: 'La GPU dibuja cada cuadro y lo envía al <b>monitor</b> 60 o más veces por segundo.', w: 'Por eso el monitor se conecta a la tarjeta de video y no a la placa.'}]},
    video: {n: 'Ver un video en internet', steps: [
      {p: ['net', 'chip', 'cpu'], c: 'data', t: 'Los datos del video llegan por la <b>red</b> al chipset, y de ahí al CPU.', w: 'La red da como mucho 0,3 a 1,2 GB/s: le sobra espacio en el enlace del chipset.'},
      {p: ['cpu', 'ram'], c: 'data', t: 'El CPU guarda unos segundos de video en la <b>RAM</b>: el búfer.', w: 'Así, si la red se demora un instante, el video no se corta.'},
      {p: ['ram', 'cpu', 'gpu'], c: 'data', t: 'El video comprimido pasa a la <b>tarjeta de video</b>, que tiene un circuito especial para descomprimirlo.', w: 'Descomprimir video en la GPU gasta mucha menos energía que hacerlo en el CPU.'},
      {p: ['gpu', 'mon'], c: 'img', t: 'Cada cuadro sale hacia el <b>monitor</b>.', w: ''}]},
    usb: {n: 'Guardar en una USB', steps: [
      {p: ['ram', 'cpu'], c: 'data', t: 'Tu documento vive en la <b>RAM</b> mientras lo editas.', w: 'Si se va la luz antes de guardar, se pierde: la RAM se borra sin energía.'},
      {p: ['cpu', 'chip', 'usb'], c: 'data', t: 'El CPU envía el archivo al <b>chipset</b>, que lo manda al puerto <b>USB</b>.', w: 'Casi todos los puertos USB dependen del chipset.'},
      {p: ['cpu', 'ssd'], c: 'data', t: 'Una copia queda en el <b>SSD</b>, que sí conserva los datos sin energía.', w: 'Por eso hay dos tipos de memoria: la RAM, rápida pero temporal, y el almacenamiento, más lento pero permanente.'}]}
  };
  const COL = {req: C.gold2, data: C.okl, img: C.blue};
  const svg = $('#flowsvg'), fig = $('#flowfig'), sayEl = $('#flowsay');
  let W = 0, H = 0, pos = {}, nw = 120, cur = 'juego', step = -1, t0 = 0, playing = false, pk = [], wait = 0;
  $('#flowsc').innerHTML = Object.entries(SC).map(([k, v], i) => `<button class="btn${i ? '' : ' on'}" id="fs-${k}" data-k="${k}">${v.n}</button>`).join('');
  function layout() {
    W = fig.clientWidth; const narrow = W < 560;
    fig.style.height = narrow ? '470px' : '340px'; H = fig.clientHeight;
    nw = narrow ? Math.min(112, W * .29) : Math.min(132, W * .2);
    const P = narrow ? POS.narrow : POS.wide;
    for (const k in P) pos[k] = [P[k][0] * W, P[k][1] * H];
    render();
  }
  function render() {
    const active = step >= 0 ? SC[cur].steps[step].p : [];
    const onEdge = (a, b) => active.some((n, i) => i && ((active[i - 1] === a && n === b) || (active[i - 1] === b && n === a)));
    let s = '';
    for (const [a, b, lab] of EDGES) {
      const [x1, y1] = pos[a], [x2, y2] = pos[b], on = onEdge(a, b);
      s += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${on ? C.gold : '#2c4a7d'}" stroke-width="${on ? 4 : 3}" stroke-linecap="round"/>`;
      if (lab && W >= 560) s += `<text x="${(x1 + x2) / 2}" y="${(y1 + y2) / 2 - 7}" text-anchor="middle" font-size="12" font-family="Inter" fill="${C.mut}" style="paint-order:stroke;stroke:#0d1f3d;stroke-width:4px">${lab}</text>`;
    }
    for (const k in NODES) {
      const [x, y] = pos[k], on = active.includes(k);
      s += `<g><rect x="${x - nw / 2}" y="${y - 20}" width="${nw}" height="40" rx="10" fill="${on ? '#24497f' : '#13305c'}" stroke="${on ? C.gold2 : '#2c5290'}" stroke-width="2"/><text x="${x}" y="${y + 5}" text-anchor="middle" font-size="${W < 560 ? 11.5 : 13}" font-weight="600" font-family="Inter" fill="#fff">${NODES[k]}</text></g>`;
    }
    s += '<g id="flowpk"></g>';
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.innerHTML = s;
  }
  function start(i) {
    step = i; t0 = performance.now() / 1000;
    const st = SC[cur].steps[i];
    const n = st.c === 'req' ? 1 : 4;
    pk = Array.from({length: n}, (_, j) => ({d: j * .18}));
    render();
    say(sayEl, `<b>Paso ${i + 1} de ${SC[cur].steps.length}.</b> ${st.t}${st.w ? `<br><span style="color:#b5c2d8">¿Por qué? ${st.w}</span>` : ''}`);
  }
  function reset() { playing = false; step = -1; pk = []; render(); say(sayEl, 'Pulsa <b>Reproducir</b> o avanza con <b>Paso siguiente</b> para seguir el recorrido.'); }
  const ro = new ResizeObserver(layout); ro.observe(fig);
  group($('#flowsc'), b => { cur = b.dataset.k; reset(); });
  $('#flowplay').onclick = () => { playing = true; start(step >= 0 && step < SC[cur].steps.length - 1 ? step + 1 : 0); };
  $('#flownext').onclick = () => { playing = false; start(step < SC[cur].steps.length - 1 ? step + 1 : 0); };
  $('#flowreset').onclick = reset;
  const DUR = 1.3;
  loop(fig, now => {
    const g = $('#flowpk', svg); if (!g || step < 0) return;
    const st = SC[cur].steps[step], segs = st.p.length - 1, el = now - t0;
    let html = '', done = true;
    for (const p of pk) {
      let f = reduce ? 1 : (el - p.d) / (DUR * segs);
      if (f < 1) done = false;
      f = Math.max(0, Math.min(1, f));
      const sf = f * segs, si = Math.min(segs - 1, Math.floor(sf)), lf = sf - si;
      const [x1, y1] = pos[st.p[si]], [x2, y2] = pos[st.p[si + 1]];
      const x = x1 + (x2 - x1) * lf, y = y1 + (y2 - y1) * lf;
      if (f > 0 && f < 1) html += `<circle cx="${x}" cy="${y}" r="11" fill="${COL[st.c]}" opacity=".25"/><circle cx="${x}" cy="${y}" r="6" fill="${COL[st.c]}"/>`;
    }
    g.innerHTML = html;
    if (done && playing) {
      if (!wait) wait = now + 1.6;
      if (now > wait) { wait = 0; if (step < SC[cur].steps.length - 1) start(step + 1); else playing = false; }
    }
  });
  layout(); reset();
});

/* ================= 2. formatos ================= */
safe('formatos', () => {
  const B = [{id: 'itx', n: 'Mini-ITX', w: 170, h: 170, slots: 1}, {id: 'matx', n: 'Micro-ATX', w: 244, h: 244, slots: 3}, {id: 'atx', n: 'ATX', w: 305, h: 244, slots: 4}, {id: 'eatx', n: 'E-ATX', w: 305, h: 330, slots: 5}];
  const K = [{id: 'k-itx', n: 'Mini-ITX', w: 186, h: 186, max: 0}, {id: 'k-matx', n: 'Micro-ATX', w: 258, h: 258, max: 1}, {id: 'k-atx', n: 'Torre ATX', w: 318, h: 280, max: 2}, {id: 'k-full', n: 'Torre grande', w: 318, h: 350, max: 3}];
  const HOLES = [[10, 10], [160, 10], [10, 160], [160, 160], [234, 10], [234, 160], [10, 234], [160, 234], [234, 234], [295, 10], [295, 160], [295, 234], [10, 320], [160, 320], [295, 320]];
  const inside = (b, [x, y]) => x < b.w && y < b.h;
  let bi = 2, ki = 2;
  $('#ffb').innerHTML = B.map((b, i) => `<button class="btn${i === bi ? ' on' : ''}" id="ff-${b.id}" data-i="${i}">${b.n}</button>`).join('');
  $('#ffc').innerHTML = K.map((k, i) => `<button class="btn${i === ki ? ' on' : ''}" id="ff-${k.id}" data-i="${i}">${k.n}</button>`).join('');
  const svg = $('#ffsvg'), sayEl = $('#ffsay');
  const OX = 40, OY = 46;
  function draw() {
    const b = B[bi], k = K[ki], fits = bi <= k.max;
    const caseHoles = HOLES.filter(h => inside(B[k.max], h));
    let s = `<rect x="${OX - 14}" y="${OY - 14}" width="${k.w + 28}" height="${k.h + 28}" rx="12" fill="#13305c" stroke="#2c5290" stroke-width="2"/>`;
    s += `<rect x="${OX}" y="${OY}" width="${k.w}" height="${k.h}" rx="4" fill="#0b1730"/>`;
    s += `<rect x="${OX - 14}" y="${OY + 10}" width="10" height="${Math.min(150, k.h - 20)}" rx="2" fill="${C.gold}"/>`;
    s += `<text x="${OX - 4}" y="${OY - 22}" font-size="13" font-family="Inter" fill="${C.mut}">Gabinete ${k.n} · panel trasero en amarillo</text>`;
    caseHoles.forEach(([x, y]) => s += `<circle cx="${OX + x}" cy="${OY + y}" r="5" fill="#8d94a3"/>`);
    let g = `<rect x="0" y="0" width="${b.w}" height="${b.h}" rx="4" fill="${fits ? '#1a3a6e' : '#5a2430'}" stroke="${fits ? C.okl : C.badl}" stroke-width="2" opacity=".95"/>`;
    g += `<rect x="${b.w * .18}" y="18" width="46" height="46" rx="3" fill="#b9bec9"/>`;
    for (let i = 0; i < Math.min(4, b.slots); i++) g += `<rect x="10" y="${84 + i * 30}" width="${Math.min(b.w - 30, 200)}" height="7" rx="2" fill="#c8ccd6" opacity="${84 + i * 30 < b.h - 12 ? 1 : 0}"/>`;
    g += `<rect x="${Math.min(b.w - 40, 150)}" y="12" width="6" height="${Math.min(70, b.h - 30)}" fill="#41598a"/><rect x="${Math.min(b.w - 30, 160)}" y="12" width="6" height="${Math.min(70, b.h - 30)}" fill="#41598a"/>`;
    HOLES.filter(h => inside(b, h)).forEach(([x, y]) => { const ok = fits && caseHoles.some(c => c[0] === x && c[1] === y); g += `<circle cx="${x}" cy="${y}" r="6" fill="none" stroke="${ok ? C.okl : '#c8ccd6'}" stroke-width="2.5"/>`; });
    g += `<text x="${b.w - 8}" y="${b.h - 10}" text-anchor="end" font-size="15" font-weight="700" font-family="Outfit" fill="#fff">${b.n}</text>`;
    s += `<g id="ffboard" style="transition:transform .9s cubic-bezier(.2,.8,.25,1);transform:translate(${OX + 4}px,-420px)">${g}</g>`;
    svg.innerHTML = s;
    const el = $('#ffboard', svg);
    requestAnimationFrame(() => requestAnimationFrame(() => { el.style.transform = `translate(${OX + 4}px,${OY + 4}px)`; }));
    setTimeout(() => { if (!fits) { el.classList.remove('shake'); void el.getBBox(); el.classList.add('shake'); } }, reduce ? 0 : 900);
    if (fits) say(sayEl, `<b>¡Cabe!</b> Los agujeros de la placa ${b.n} (círculos verdes) coinciden con los separadores del gabinete ${k.n}.${bi < k.max ? ' Sobra espacio: el gabinete trae separadores para placas más grandes que quedan sin usar.' : ''}`, 'ok');
    else say(sayEl, `<b>No cabe.</b> La placa ${b.n} mide ${b.w} × ${b.h} mm y el espacio del gabinete ${k.n} es de unos ${k.w} × ${k.h} mm. Necesitas un gabinete igual o más grande que el formato de la placa.`, 'no');
  }
  group($('#ffb'), b => { bi = +b.dataset.i; draw(); });
  group($('#ffc'), b => { ki = +b.dataset.i; draw(); });
  draw();
});

/* ================= 3. socket ================= */
safe('socket', () => {
  const svg = $('#sksvg'), sayEl = $('#sksay');
  let open = false, rot = 180, placed = false;
  const X = 90, Y = 80, S = 180;
  function cpuG() {
    let s = `<rect x="0" y="0" width="${S - 20}" height="${S - 20}" rx="6" fill="#2a6b4a"/>`;
    s += `<rect x="-2" y="40" width="8" height="14" fill="#0b1c38"/><rect x="${S - 26}" y="40" width="8" height="14" fill="#0b1c38"/>`;
    s += `<rect x="16" y="16" width="${S - 52}" height="${S - 52}" rx="8" fill="#c8ccd6"/><rect x="16" y="16" width="${S - 52}" height="${(S - 52) / 2}" rx="8" fill="#dde1e8"/>`;
    s += `<text x="${(S - 20) / 2}" y="${(S - 20) / 2 + 6}" text-anchor="middle" font-family="Outfit" font-weight="700" font-size="16" fill="#56627a">CPU</text>`;
    s += `<path d="M4 ${S - 24} l16 0 l-16 -16z" fill="${C.gold2}"/>`;
    return s;
  }
  function draw() {
    let s = `<rect x="${X - 20}" y="${Y - 20}" width="${S + 40}" height="${S + 40}" rx="10" fill="#8d94a3"/>`;
    s += `<rect x="${X}" y="${Y}" width="${S}" height="${S}" rx="6" fill="#b9bec9"/>`;
    s += `<rect x="${X + 12}" y="${Y + 12}" width="${S - 24}" height="${S - 24}" rx="3" fill="#1c2232"/>`;
    for (let i = 0; i < 13; i++) for (let j = 0; j < 13; j++) s += `<circle cx="${X + 22 + i * 11.3}" cy="${Y + 22 + j * 11.3}" r="1.7" fill="${C.gold}"/>`;
    s += `<rect x="${X + 4}" y="${Y + 50}" width="8" height="14" fill="#e3e6ec"/><rect x="${X + S - 12}" y="${Y + 50}" width="8" height="14" fill="#e3e6ec"/>`;
    s += `<path d="M${X + 6} ${Y + S - 6} l20 0 l-20 -20z" fill="${C.gold2}"/>`;
    s += `<text x="${X + 30}" y="${Y + S + 16}" font-size="12" font-family="Inter" fill="#0b1c38">▲ marca del socket</text>`;
    // placa de carga
    s += `<g style="transition:transform .7s;transform-origin:${X + S + 16}px ${Y + S / 2}px;transform:${open ? 'scaleX(.18)' : 'none'}"><rect x="${X - 14}" y="${Y - 14}" width="${S + 28}" height="${S + 28}" rx="8" fill="none" stroke="#c8ccd6" stroke-width="10" opacity=".95"/></g>`;
    // palanca
    s += `<g style="transition:transform .6s;transform-origin:${X + S + 34}px ${Y + S + 18}px;transform:rotate(${open ? 55 : 0}deg)"><rect x="${X + S + 30}" y="${Y - 10}" width="8" height="${S + 30}" rx="4" fill="#e3e6ec" stroke="#8d94a3"/><rect x="${X + S + 26}" y="${Y - 16}" width="16" height="16" rx="4" fill="#c8ccd6"/></g>`;
    // CPU
    const tx = placed ? X + 10 : X + 10, ty = placed ? Y + 10 : Y - 62;
    s += `<g id="skcpu" style="transition:transform .7s cubic-bezier(.2,.8,.25,1.1),opacity .4s;transform-box:fill-box;transform-origin:center;transform:translate(${tx}px,${ty}px) rotate(${rot}deg) scale(${placed ? 1 : .62})">${cpuG()}</g>`;
    svg.innerHTML = s;
    $('#sklever').textContent = open ? 'Cerrar palanca' : 'Abrir palanca';
    $('#skrot').disabled = placed;
  }
  function msg() { say(sayEl, `El CPU está en tu mano, girado <b>${rot % 360}°</b>. Abre la palanca, gíralo hasta que su triángulo dorado quede en la misma esquina que el del socket y colócalo.`); }
  function shakeCpu() { const g = $('#skcpu', svg); g.classList.remove('shake'); void g.getBBox(); g.classList.add('shake'); }
  $('#sklever').onclick = () => {
    if (open && placed) { open = false; draw(); say(sayEl, '<b>¡Listo!</b> La placa de carga aprieta el CPU de forma pareja contra los pines. Ahora va la pasta térmica y el disipador.', 'ok'); return; }
    open = !open; draw();
    say(sayEl, open ? 'Palanca y placa de carga abiertas. Ahora alinea el CPU.' : 'Palanca cerrada.');
  };
  $('#skrot').onclick = () => { rot = (rot + 90) % 360; draw(); msg(); };
  $('#skput').onclick = () => {
    if (placed) { say(sayEl, 'El CPU ya está en su lugar. Cierra la palanca.'); return; }
    if (!open) { shakeCpu(); say(sayEl, '<b>Primero abre la palanca</b> y la placa de carga: con el socket cerrado no hay por dónde entrar.', 'no'); return; }
    if (rot % 360 !== 0) { shakeCpu(); say(sayEl, `<b>No entra.</b> El triángulo del CPU no está en la esquina del triángulo del socket, y las muescas laterales chocan. Gíralo ${(360 - rot) % 360}° más. Nunca hagas fuerza: se doblarían los pines.`, 'no'); return; }
    placed = true; draw(); say(sayEl, '<b>Entró solo, sin fuerza.</b> Las muescas y el triángulo coinciden. Ahora cierra la palanca.', 'ok');
  };
  $('#skreset').onclick = () => { open = false; placed = false; rot = [90, 180, 270][Math.floor(Math.random() * 3)]; draw(); msg(); };
  draw(); msg();
});

/* ================= 4. chipset ================= */
safe('chipset', () => {
  const svg = $('#cssvg'), fig = $('#csfig');
  const NODES = {gpu: 'Tarjeta de video', cpu: 'CPU', ssd1: 'SSD 1 (al CPU)', chip: 'Chipset', ssd2: 'SSD 2', ssd3: 'SSD 3', usb: 'USB 10 Gb/s', net: 'Red'};
  const P = {gpu: [.17, .15], cpu: [.5, .15], ssd1: [.83, .15], chip: [.5, .66], ssd2: [.15, .55], ssd3: [.15, .88], usb: [.85, .55], net: [.85, .88]};
  const EDGES = [['gpu', 'cpu'], ['ssd1', 'cpu'], ['chip', 'cpu'], ['ssd2', 'chip'], ['ssd3', 'chip'], ['usb', 'chip'], ['net', 'chip']];
  const TASKS = [
    {id: 'game', n: 'Jugar', e: {'gpu-cpu': 12}, up: 0, down: 0, t: 'La tarjeta de video usa sus 16 líneas directas al CPU: no toca el enlace del chipset.'},
    {id: 'main', n: 'Leer el SSD 1', e: {'ssd1-cpu': 7}, up: 0, down: 0, t: 'El SSD 1 está conectado al CPU: tampoco usa el enlace.'},
    {id: 'copy', n: 'Copiar SSD 2 → SSD 3', e: {'ssd2-chip': 7, 'chip-cpu': 7, 'ssd3-chip': -7}, up: 7, down: 7, t: 'Los datos suben del SSD 2 al CPU y bajan al SSD 3: <b>todo pasa por el enlace</b>, en ambos sentidos.'},
    {id: 'usb', n: 'Copiar desde USB', e: {'usb-chip': 1.2, 'chip-cpu': 1.2}, up: 1.2, down: 0, t: 'Un USB de 10 Gb/s agrega cerca de 1,2 GB/s al enlace.'},
    {id: 'net', n: 'Descargar a 2,5 Gb/s', e: {'net-chip': .3, 'chip-cpu': .3}, up: .3, down: 0, t: 'La red pesa poco: unos 0,3 GB/s.'}
  ];
  let cap = 16, on = new Set(), W = 0, H = 0, pos = {}, nw = 120, parts = [];
  $('#cstasks').innerHTML = TASKS.map(t => `<button class="btn" id="ct-${t.id}" data-id="${t.id}" aria-pressed="false">${t.n}</button>`).join('');
  function rates() { const r = {}; for (const id of on) { const t = TASKS.find(x => x.id === id); for (const k in t.e) r[k] = (r[k] || 0) + t.e[k]; } return r; }
  function use() { let u = 0, d = 0; for (const id of on) { const t = TASKS.find(x => x.id === id); u += t.up; d += t.down; } return Math.max(u, d) / cap; }
  function layout() {
    W = fig.clientWidth; H = fig.clientHeight; nw = W < 480 ? Math.min(96, W * .27) : 128;
    for (const k in P) pos[k] = [P[k][0] * W, P[k][1] * H];
    render();
  }
  function render() {
    const r = rates(), u = use();
    const lc = u < .6 ? C.okl : u < .9 ? C.gold2 : C.bad;
    let s = '';
    for (const [a, b] of EDGES) {
      const [x1, y1] = pos[a], [x2, y2] = pos[b], key = a + '-' + b, link = key === 'chip-cpu';
      const act = r[key] !== undefined;
      s += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${link ? (on.size ? lc : '#2c4a7d') : act ? '#3c6fb8' : '#2c4a7d'}" stroke-width="${link ? 10 : 4}" stroke-linecap="round"/>`;
    }
    for (const k in NODES) {
      const [x, y] = pos[k], big = k === 'cpu' || k === 'chip';
      s += `<rect x="${x - nw / 2}" y="${y - 20}" width="${nw}" height="40" rx="10" fill="${big ? '#24497f' : '#13305c'}" stroke="${big ? C.gold2 : '#2c5290'}" stroke-width="2"/><text x="${x}" y="${y + 5}" text-anchor="middle" font-size="${W < 480 ? 12 : 13}" font-weight="600" font-family="Inter" fill="#fff">${NODES[k]}</text>`;
    }
    const [lx, ly] = pos.chip;
    s += `<text x="${lx + 12}" y="${(ly + pos.cpu[1]) / 2 + 4}" font-size="12" font-family="Inter" fill="${C.mut}" style="paint-order:stroke;stroke:#0d1f3d;stroke-width:4px">enlace</text>`;
    s += '<g id="cspk"></g>';
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.innerHTML = s;
    const pct = Math.round(u * 100);
    $('#csuse').textContent = pct + '%';
    $('#csstate').textContent = !on.size ? 'Libre' : u < .6 ? 'Fluido' : u < .9 ? 'Ocupado' : u <= 1 ? 'Al límite' : 'Saturado';
  }
  function explain() {
    const u = use();
    if (!on.size) { say($('#cssay'), 'Activa una tarea para ver por dónde viajan los datos.'); return; }
    const last = TASKS.filter(t => on.has(t.id)).map(t => t.t).join(' ');
    let extra = '';
    if (u > 1) extra = `<br><b>Cuello de botella:</b> se piden ${(u * cap).toFixed(1)} GB/s por un enlace de ${cap} GB/s. Todas las tareas del chipset se frenan y se reparten lo que hay.`;
    else if (u > .85) extra = '<br><b>Al límite:</b> una tarea más y todo lo conectado al chipset irá más lento.';
    say($('#cssay'), last + extra, u > 1 ? 'no' : '');
  }
  $('#cstasks').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const id = b.dataset.id; on.has(id) ? on.delete(id) : on.add(id); b.classList.toggle('on', on.has(id)); b.setAttribute('aria-pressed', on.has(id)); render(); explain(); });
  group($('#csplat'), b => { cap = b.dataset.p === 'intel' ? 16 : 8; render(); explain(); });
  new ResizeObserver(layout).observe(fig);
  let acc = {};
  loop(fig, (now, dt) => {
    const g = $('#cspk', svg); if (!g) return;
    const r = rates(), sat = use() > 1;
    for (const key in r) {
      const rate = Math.abs(r[key]); acc[key] = (acc[key] || 0) + dt * Math.min(8, 1 + rate * .9);
      while (acc[key] > 1) { acc[key] -= 1; const [a, b] = key.split('-'); const dirs = key === 'chip-cpu' && on.has('copy') ? [1, -1] : [r[key] < 0 ? -1 : 1]; dirs.forEach(d => parts.push({a, b, f: 0, d, key})); }
    }
    for (const k in acc) if (!(k in r)) delete acc[k];
    const sp = sat ? .35 : .7;
    parts = parts.filter(p => (p.f += dt * sp) < 1 && p.key in r);
    g.innerHTML = parts.map(p => { const [x1, y1] = pos[p.d > 0 ? p.a : p.b], [x2, y2] = pos[p.d > 0 ? p.b : p.a]; const x = x1 + (x2 - x1) * p.f, y = y1 + (y2 - y1) * p.f; return `<circle cx="${x}" cy="${y}" r="5" fill="${p.d > 0 ? C.gold2 : C.okl}"/>`; }).join('');
  });
  layout();
});

/* ================= memoria: ilustración DDR4 vs DDR5 ================= */
safe('ramfig', () => {
  const mod = (y, name, notch, col) => {
    let s = `<text x="10" y="${y - 8}" font-family="Outfit" font-weight="600" font-size="16" fill="${C.navy}">${name}</text>`;
    s += `<path d="M10 ${y} h500 v62 h-${500 - notch - 8} v8 h-8 v-8 h-${notch} z" fill="${col}"/>`;
    for (let i = 0; i < 8; i++) s += `<rect x="${30 + i * 58 + (i > 3 ? 14 : 0)}" y="${y + 12}" width="42" height="32" rx="3" fill="#10161f"/>`;
    for (let x = 16; x < 506; x += 6) if (Math.abs(x - (10 + notch + 4)) > 7) s += `<rect x="${x}" y="${y + 52}" width="3" height="10" fill="${C.gold}"/>`;
    s += `<line x1="${10 + notch + 4}" y1="${y + 74}" x2="${10 + notch + 4}" y2="${y + 86}" stroke="${C.bad}" stroke-width="2"/><text x="${10 + notch + 4}" y="${y + 100}" text-anchor="middle" font-family="Inter" font-size="13" fill="${C.bad}">muesca</text>`;
    return s;
  };
  $('#ramfig').innerHTML = mod(22, 'DDR4', 222, '#1f6b4e') + `<g transform="translate(0,104)">${mod(0, '', 0, '')}</g>`.replace(/.*/, '') + mod(126, 'DDR5', 244, '#24497f');
});

/* ================= 5. canales de memoria ================= */
safe('canales', () => {
  const c = cv($('#chcv')), st = {A1: false, A2: true, B1: false, B2: true};
  let mt = 6000, parts = [];
  function update() {
    $$('#ram .slot').forEach(s => { s.classList.toggle('in', st[s.dataset.s]); s.setAttribute('aria-pressed', st[s.dataset.s]); });
    const on = Object.keys(st).filter(k => st[k]), a = on.filter(k => k[0] === 'A').length, b = on.filter(k => k[0] === 'B').length;
    const ch = (a ? 1 : 0) + (b ? 1 : 0), per = mt * 8 / 1000;
    $('#rbw').textContent = (ch * per).toFixed(1).replace('.', ',') + ' GB/s';
    let mode, d, cls = '';
    if (!on.length) { mode = 'Sin memoria'; d = 'Sin RAM el equipo no pasa el POST: el LED DRAM queda encendido.'; cls = 'no'; }
    else if (on.length === 1) { mode = 'Canal simple'; d = on[0][1] === '2' ? 'Correcto para un módulo: la ranura recomendada es A2 (en la lección 2 verás por qué).' : 'Funciona, pero con un solo módulo lo recomendado es A2.'; }
    else if (on.length === 2 && a && b) { mode = 'Doble canal'; d = st.A2 && st.B2 ? '<b>Ideal:</b> un módulo en cada canal, en las ranuras del final. El CPU lee de los dos a la vez.' : 'Doble canal, aunque lo recomendado es A2 y B2 por el eco de la señal (lección 2).'; cls = 'ok'; }
    else if (on.length === 2) { mode = 'Canal simple'; d = `Los dos módulos están en el canal ${a ? 'A' : 'B'}: comparten un camino y se turnan. <b>Pierdes la mitad del ancho de banda.</b> Pon uno en cada canal.`; cls = 'no'; }
    else if (on.length === 3) { mode = 'Mixto'; d = 'Funciona, pero un canal tiene más memoria que el otro y una parte trabaja en canal simple. Usa 2 o 4 módulos.'; }
    else { mode = 'Doble canal, 2 por canal'; d = 'Máxima capacidad. Pero cada canal carga dos módulos, la señal se exige más y la velocidad máxima estable suele bajar, sobre todo con DDR5.'; cls = 'ok'; }
    $('#rmode').textContent = mode; say($('#rsay'), d, cls);
  }
  $('#ram').addEventListener('click', e => { const s = e.target.closest('.slot'); if (!s) return; st[s.dataset.s] = !st[s.dataset.s]; update(); });
  group($('#rspeed'), b => { mt = +b.dataset.s; update(); });
  let acc = 0;
  loop($('#chcv'), (now, dt) => {
    const {ctx, w, h} = c; if (!w) return;
    ctx.clearRect(0, 0, w, h);
    const cx = 14, cw = 58, ys = {A: h * .3, B: h * .72}, xs = [w * .55, w * .8];
    rrect(ctx, cx, h * .1, cw, h * .8, 10); ctx.fillStyle = '#c8ccd6'; ctx.fill();
    ctx.fillStyle = C.navy; ctx.font = '700 15px Outfit'; ctx.textAlign = 'center'; ctx.fillText('CPU', cx + cw / 2, h / 2 + 5);
    for (const k of ['A', 'B']) {
      const has = st[k + '1'] || st[k + '2'], y = ys[k];
      ctx.strokeStyle = has ? '#5d8fe0' : '#2c4a7d'; ctx.lineWidth = has ? 6 : 4; ctx.setLineDash(has ? [] : [6, 6]);
      ctx.beginPath(); ctx.moveTo(cx + cw, y); ctx.lineTo(xs[1], y); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = C.mut; ctx.font = '600 13px Inter'; ctx.textAlign = 'left'; ctx.fillText('Canal ' + k, cx + cw + 8, y - 12);
      xs.forEach((x, i) => {
        const id = k + (i + 1), inn = st[id];
        rrect(ctx, x - 9, y - 34, 18, 68, 3); ctx.fillStyle = inn ? '#2c7a5f' : '#182d50'; ctx.fill();
        ctx.strokeStyle = inn ? C.okl : '#3a5a8c'; ctx.lineWidth = 2; ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.font = '600 12px Inter'; ctx.textAlign = 'center'; ctx.fillText(id, x, y + 50);
      });
    }
    acc += dt * (mt / 1000);
    while (acc > .5) { acc -= .5; for (const k of ['A', 'B']) if (st[k + '1'] || st[k + '2']) parts.push({k, f: 0, back: Math.random() < .5}); }
    const sp = .5 + mt / 8000;
    parts = parts.filter(p => (p.f += dt * sp) < 1);
    for (const p of parts) {
      const last = st[p.k + '2'] ? xs[1] : xs[0];
      const x0 = cx + cw, x = p.back ? last - (last - x0) * p.f : x0 + (last - x0) * p.f;
      ctx.fillStyle = p.back ? C.okl : C.gold2; ctx.beginPath(); ctx.arc(x, ys[p.k] + (p.back ? 6 : -6), 4, 0, 7); ctx.fill();
    }
  });
  update();
});

/* ================= 6. eco de la señal ================= */
safe('eco', () => {
  const c = cv($('#echocv'));
  let mode = 'A1', t0 = -10;
  const T = 2.6;
  const MSG = {
    A1: ['<b>Hay eco.</b> La señal pasó por A1 (el módulo), siguió hasta el final vacío de la pista en A2, <b>rebotó</b> y volvió. Ese eco (rojo) llega a A1 cuando ya viene el siguiente dato y lo ensucia. Mira el gráfico: la señal tiembla.', 'no'],
    A2: ['<b>Señal limpia.</b> El módulo está al final de la pista y absorbe la señal: no queda ningún tramo vacío donde rebotar. Por eso, con un módulo por canal, se usa A2.', 'ok'],
    both: ['<b>Señal limpia.</b> El último módulo (A2) cierra la pista y absorbe la señal. Con dos módulos por canal no hay eco, aunque la carga eléctrica es mayor.', 'ok']
  };
  group($('#echopos'), b => { mode = b.dataset.p; t0 = -10; say($('#echosay'), 'Ahora pulsa <b>Enviar señal</b>.'); });
  $('#echogo').onclick = () => { t0 = performance.now() / 1000; say($('#echosay'), 'La señal viaja por la pista…'); setTimeout(() => say($('#echosay'), ...MSG[mode]), reduce ? 0 : T * 1000); };
  const gauss = (x, m, s) => Math.exp(-((x - m) ** 2) / (2 * s * s));
  loop($('#echocv'), now => {
    const {ctx, w, h} = c; if (!w) return;
    ctx.clearRect(0, 0, w, h);
    const ty = h * .26, x0 = 70, xA1 = w * .55, xA2 = w * .86;
    const hasA1 = mode !== 'A2', hasA2 = mode !== 'A1';
    rrect(ctx, 8, ty - 26, 54, 52, 8); ctx.fillStyle = '#c8ccd6'; ctx.fill();
    ctx.fillStyle = C.navy; ctx.font = '700 14px Outfit'; ctx.textAlign = 'center'; ctx.fillText('CPU', 35, ty + 5);
    ctx.strokeStyle = '#5d8fe0'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x0, ty); ctx.lineTo(xA2, ty); ctx.stroke();
    [[xA1, 'A1', hasA1], [xA2, 'A2', hasA2]].forEach(([x, n, on]) => {
      rrect(ctx, x - 9, ty - 30, 18, 60, 3); ctx.fillStyle = on ? '#2c7a5f' : '#182d50'; ctx.fill(); ctx.strokeStyle = on ? C.okl : '#3a5a8c'; ctx.lineWidth = 2; ctx.setLineDash(on ? [] : [4, 4]); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = '#fff'; ctx.font = '600 12px Inter'; ctx.fillText(n + (on ? '' : ' vacía'), x, ty + 46);
    });
    const el = reduce && t0 > 0 ? T : now - t0, f = el / T;
    const L1 = xA2 - x0, v = (L1 * (mode === 'A1' ? 1.75 : 1)) / (T * .75);
    if (f >= 0 && f < 1.4) {
      let d = el * v, x, back = false;
      if (d <= L1) x = x0 + d; else if (mode === 'A1' && d <= L1 + (xA2 - xA1)) { x = xA2 - (d - L1); back = true; } else x = null;
      if (x !== null) { ctx.fillStyle = back ? C.badl : C.gold2; ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 14; ctx.beginPath(); ctx.arc(x, ty, 8, 0, 7); ctx.fill(); ctx.shadowBlur = 0; }
    }
    // osciloscopio
    const gy = h * .6, gh = h * .36, gx = 12, gw = w - 24;
    rrect(ctx, gx, gy, gw, gh, 8); ctx.fillStyle = '#0b1730'; ctx.fill();
    ctx.fillStyle = C.mut; ctx.font = '13px Inter'; ctx.textAlign = 'left'; ctx.fillText('Señal que recibe el módulo', gx + 2, gy - 6);
    ctx.strokeStyle = '#1e3358'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(gx + 8, gy + gh * .72); ctx.lineTo(gx + gw - 8, gy + gh * .72); ctx.stroke();
    const upto = Math.max(0, Math.min(1, f));
    ctx.strokeStyle = mode === 'A1' ? C.badl : C.okl; ctx.lineWidth = 2.5; ctx.beginPath();
    for (let i = 0; i <= 200 * upto; i++) {
      const tt = i / 200, edge = 1 / (1 + Math.exp(-(tt - .3) * 60));
      const echo = mode === 'A1' ? .45 * gauss(tt, .55, .035) * Math.cos((tt - .55) * 70) - .25 * gauss(tt, .62, .03) : 0;
      const y = gy + gh * .72 - (edge * .5 + echo * .5) * gh;
      const x = gx + 10 + tt * (gw - 20);
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    }
    ctx.stroke();
  });
});

/* ================= 7. reloj DDR ================= */
safe('ddr', () => {
  const c = cv($('#ddrcv'));
  let m = 2, off = 0;
  const upd = () => {
    const clk = +$('#ddrclk').value, mt = clk * m;
    $('#ddrclkv').textContent = clk + ' MHz';
    $('#ddrmt').textContent = mt.toLocaleString('es') + ' MT/s';
    $('#ddrname').textContent = m === 1 ? 'SDR (memoria antigua)' : mt >= 4800 ? 'DDR5-' + mt : mt >= 1600 ? 'DDR4-' + mt + (mt > 3200 ? ' (con XMP)' : '') : 'DDR3 o anterior';
  };
  group($('#ddrmode'), b => { m = +b.dataset.m; upd(); });
  $('#ddrclk').addEventListener('input', upd);
  loop($('#ddrcv'), (now, dt) => {
    const {ctx, w, h} = c; if (!w) return;
    ctx.clearRect(0, 0, w, h);
    const per = 120; off = (off + dt * 50) % per;
    const yH = h * .16, yL = h * .48;
    ctx.fillStyle = C.mut; ctx.font = '13px Inter'; ctx.textAlign = 'left';
    ctx.fillText('Reloj', 8, h * .1); ctx.fillText('Datos transferidos', 8, h * .66);
    ctx.strokeStyle = '#5d8fe0'; ctx.lineWidth = 3; ctx.beginPath();
    let first = true;
    for (let x = -per - off; x < w + per; x += per) {
      const pts = [[x, yL], [x, yH], [x + per / 2, yH], [x + per / 2, yL], [x + per, yL]];
      for (const [px, py] of pts) { if (first) { ctx.moveTo(px, py); first = false; } else ctx.lineTo(px, py); }
    }
    ctx.stroke();
    let k = 0;
    for (let x = -per - off; x < w + per; x += per) {
      const edges = m === 2 ? [x, x + per / 2] : [x];
      edges.forEach((ex, j) => {
        const up = j === 0;
        ctx.fillStyle = up ? C.gold2 : C.okl; ctx.beginPath(); ctx.arc(ex, up ? yH : yL, 6, 0, 7); ctx.fill();
        ctx.strokeStyle = 'rgba(226,189,69,.35)'; ctx.setLineDash([3, 4]); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(ex, up ? yH : yL); ctx.lineTo(ex, h * .74); ctx.stroke(); ctx.setLineDash([]);
        rrect(ctx, ex - 14, h * .74, 28, 26, 5); ctx.fillStyle = up ? '#3a3216' : '#11433a'; ctx.fill(); ctx.strokeStyle = up ? C.gold2 : C.okl; ctx.lineWidth = 1.5; ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.font = '600 12px Inter'; ctx.textAlign = 'center'; ctx.fillText(String((k * 7 + j * 3) % 2), ex, h * .74 + 17); k++;
      });
    }
  });
  upd();
});

/* ================= 8. PCIe ================= */
safe('pcie', () => {
  const c = cv($('#pcv'));
  const PER = {3: .985, 4: 1.969, 5: 3.938};
  const DEV = [
    {n: 'Tarjeta de video moderna (x16)', need: 26, l: 16, t: 'Las tarjetas de video usan el bus en ráfagas, al cargar texturas. En juegos pierden poco con la mitad del ancho (pocos %), pero con x4 de PCIe 3.0 la pérdida ya se nota.'},
    {n: 'SSD NVMe Gen 4 (x4)', need: 7, l: 4, t: 'Un SSD Gen 4 lee hasta unos 7 GB/s; necesita x4 de PCIe 4.0 para dar todo.'},
    {n: 'SSD NVMe Gen 5 (x4)', need: 14, l: 4, t: 'Un SSD Gen 5 llega a unos 14 GB/s: solo una ranura PCIe 5.0 x4 lo aprovecha completo.'},
    {n: 'Tarjeta de red 10 Gb/s (x4)', need: 1.25, l: 4, t: '10 Gb/s son unos 1,25 GB/s: le basta con poco.'},
    {n: 'Tarjeta Wi-Fi (x1)', need: .3, l: 1, t: 'El Wi-Fi necesita muy poco: una sola línea basta y sobra.'}
  ];
  let g = 4, ln = 4, dev = 1, cars = [];
  $('#pdev').innerHTML = DEV.map((d, i) => `<option value="${i}"${i === dev ? ' selected' : ''}>${d.n}</option>`).join('');
  const used = () => Math.min(ln, DEV[dev].l);
  function upd() {
    const d = DEV[dev], u = used(), offer = PER[g] * u, ratio = offer / d.need;
    $('#pbw').textContent = (offer < 10 ? offer.toFixed(1) : Math.round(offer)).toString().replace('.', ',') + ' GB/s';
    $('#pneed').textContent = (d.need < 10 ? d.need.toFixed(1) : Math.round(d.need)).toString().replace('.', ',') + ' GB/s';
    let t = `PCIe ${g}.0 da unos ${PER[g].toFixed(1).replace('.', ',')} GB/s por línea; se usan <b>${u} de ${ln}</b> líneas`;
    t += d.l < ln ? ` (el dispositivo solo tiene ${d.l}: las demás quedan sin usar).` : ln < d.l ? ` (el dispositivo tiene ${d.l}, pero la ranura solo conecta ${ln}).` : '.';
    t += ratio >= 1 ? ' <b>Le sobra ancho de banda.</b> ' : ` <b>Limitado:</b> máximo ~${Math.round(ratio * 100)}% de su velocidad. `;
    say($('#psay'), t + d.t, ratio >= 1 ? 'ok' : 'no');
  }
  group($('#pgen'), b => { g = +b.dataset.g; upd(); });
  group($('#plan'), b => { ln = +b.dataset.l; upd(); });
  $('#pdev').addEventListener('change', e => { dev = +e.target.value; upd(); });
  let acc = 0;
  loop($('#pcv'), (now, dt) => {
    const {ctx, w, h} = c; if (!w) return;
    ctx.clearRect(0, 0, w, h);
    const x0 = 58, x1 = w - 58, top = 14, lh = Math.min(30, (h - 28) / ln), u = used();
    rrect(ctx, 4, h / 2 - 26, 48, 52, 8); ctx.fillStyle = '#c8ccd6'; ctx.fill();
    ctx.fillStyle = C.navy; ctx.font = '700 13px Outfit'; ctx.textAlign = 'center'; ctx.fillText('CPU', 28, h / 2 + 5);
    rrect(ctx, w - 52, h / 2 - 26, 48, 52, 8); ctx.fillStyle = '#2c7a5f'; ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '600 11px Inter'; ctx.fillText('Disp.', w - 28, h / 2 + 4);
    const y0 = top + (h - 28 - lh * ln) / 2;
    for (let i = 0; i < ln; i++) {
      const y = y0 + i * lh, act = i < u;
      ctx.fillStyle = act ? '#1f3a66' : '#131f36'; ctx.fillRect(x0, y + 1, x1 - x0, lh - 2);
      if (lh > 10) { ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.setLineDash([10, 10]); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x0, y + lh / 2); ctx.lineTo(x1, y + lh / 2); ctx.stroke(); ctx.setLineDash([]); }
    }
    const sp = {3: 70, 4: 140, 5: 280}[g];
    acc += dt * sp / 34;
    while (acc > 1) { acc -= 1; for (let i = 0; i < u; i++) cars.push({i, x: x0 - 20 - Math.random() * 20}); }
    cars = cars.filter(cr => (cr.x += dt * sp) < x1 && cr.i < u);
    ctx.fillStyle = C.gold2;
    for (const cr of cars) { const y = y0 + cr.i * lh; rrect(ctx, Math.max(x0, cr.x), y + lh * .25, 16, Math.max(3, lh * .5), 3); ctx.fill(); }
  });
  upd();
});

/* ================= 9. M.2 ================= */
safe('m2', () => {
  const DEV = [{id: 'nvme', n: 'SSD NVMe (llave M)', notch: [60], proto: 'nvme', col: '#1f2a3a'}, {id: 'sata', n: 'SSD M.2 SATA (llave B+M)', notch: [60, 108], proto: 'sata', col: '#2a2f22'}, {id: 'wifi', n: 'Wi-Fi (llave E)', notch: [84], proto: 'pcie', col: '#2a6b4a'}];
  const SLOT = [{id: 's-nvme', n: 'Llave M · solo NVMe', tooth: 60, proto: ['nvme']}, {id: 's-both', n: 'Llave M · NVMe y SATA', tooth: 60, proto: ['nvme', 'sata']}, {id: 's-e', n: 'Llave E · Wi-Fi', tooth: 84, proto: ['pcie']}];
  let di = 0, si = 0;
  $('#m2dev').innerHTML = DEV.map((d, i) => `<button class="btn${i ? '' : ' on'}" id="md-${d.id}" data-i="${i}">${d.n}</button>`).join('');
  $('#m2slot').innerHTML = SLOT.map((d, i) => `<button class="btn${i ? '' : ' on'}" id="ms-${d.id}" data-i="${i}">${d.n}</button>`).join('');
  const svg = $('#m2svg');
  function draw() {
    const d = DEV[di], s = SLOT[si], phys = d.notch.includes(s.tooth), proto = s.proto.includes(d.proto);
    let o = `<rect x="14" y="40" width="34" height="96" rx="4" fill="#0b0f18"/><rect x="40" y="48" width="10" height="80" fill="#1c2232"/>`;
    o += `<rect x="38" y="${s.tooth - 5 + 0}" width="14" height="10" fill="#8d94a3"/>`;
    o += `<text x="31" y="158" text-anchor="middle" font-size="12" font-family="Inter" fill="#9fb0cc">ranura</text>`;
    let card = `<rect x="0" y="48" width="260" height="80" rx="4" fill="${d.col}" stroke="#3a4b66"/>`;
    for (let y = 52; y < 126; y += 5) if (!d.notch.some(n => Math.abs(n - y - 1) < 6)) card += `<rect x="0" y="${y}" width="10" height="3" fill="${C.gold}"/>`;
    d.notch.forEach(n => card += `<rect x="-1" y="${n - 4}" width="12" height="8" fill="#0b1c38"/>`);
    if (d.id === 'wifi') card += `<rect x="70" y="62" width="60" height="52" rx="3" fill="#c8ccd6"/><circle cx="220" cy="70" r="6" fill="${C.gold}"/><circle cx="220" cy="106" r="6" fill="${C.gold}"/>`;
    else card += `<rect x="40" y="58" width="56" height="60" rx="3" fill="#10161f"/><rect x="108" y="58" width="56" height="60" rx="3" fill="#10161f"/><rect x="176" y="70" width="34" height="36" rx="3" fill="#10161f"/>`;
    card += `<circle cx="252" cy="88" r="7" fill="#0b1c38" stroke="#8d94a3"/>`;
    const endX = phys ? 42 : 66;
    o += `<g id="m2card" style="transition:transform .8s cubic-bezier(.2,.8,.25,1.1);transform:translate(150px,0)">${card}</g>`;
    svg.innerHTML = o;
    const g = $('#m2card', svg);
    requestAnimationFrame(() => requestAnimationFrame(() => { g.style.transform = `translate(${endX}px,0)`; }));
    setTimeout(() => { if (!phys) { g.classList.remove('shake'); void g.getBBox(); g.classList.add('shake'); } }, reduce ? 0 : 800);
    if (!phys) say($('#m2say'), `<b>No entra.</b> El diente de la ranura (gris) no coincide con ninguna muesca de la tarjeta. La llave impide conectar algo que podría dañarse.`, 'no');
    else if (!proto) say($('#m2say'), `<b>Entra, pero no funciona.</b> La llave B+M cabe en una ranura M, pero esta ranura solo habla NVMe y la unidad habla SATA. El sistema no la verá. Revisa en el manual qué protocolos acepta cada ranura.`, 'no');
    else say($('#m2say'), `<b>Entra y funciona.</b> La muesca coincide con el diente y la ranura habla el mismo protocolo (${d.proto === 'nvme' ? 'NVMe' : d.proto === 'sata' ? 'SATA' : 'PCIe para Wi-Fi'}).`, 'ok');
  }
  group($('#m2dev'), b => { di = +b.dataset.i; draw(); });
  group($('#m2slot'), b => { si = +b.dataset.i; draw(); });
  draw();
});

/* ================= 10. carrera de copia ================= */
safe('carrera', () => {
  const D = [{n: 'Disco duro', seq: .18, lat: .010}, {n: 'SSD SATA', seq: .55, lat: .0003}, {n: 'NVMe Gen 3', seq: 3.5, lat: .00015}, {n: 'NVMe Gen 4', seq: 7, lat: .00012}, {n: 'NVMe Gen 5', seq: 14, lat: .0001}];
  let kind = 'big', run = 0;
  const times = () => D.map(d => kind === 'big' ? 50 / d.seq : 20000 * d.lat + 2 / d.seq);
  const fmt = s => s >= 60 ? `${Math.floor(s / 60)} min ${Math.round(s % 60)} s` : s >= 10 ? Math.round(s) + ' s' : s.toFixed(1).replace('.', ',') + ' s';
  function bars() { $('#race').innerHTML = D.map((d, i) => `<div class="bar"><span>${d.n}</span><div class="t"><div class="f${i === 0 ? ' g' : ''}" id="rf${i}"></div></div><span class="v" id="rv${i}">—</span></div>`).join(''); }
  group($('#racek'), b => { kind = b.dataset.k; run++; bars(); say($('#racesay'), kind === 'big' ? 'Un archivo grande: casi todo es lectura continua. Aquí manda la velocidad máxima de cada unidad.' : '20 000 archivos de 100 KB (2 GB en total): cada archivo exige buscarlo. Aquí manda el tiempo de respuesta.'); });
  $('#racego').onclick = () => {
    const id = ++run, ts = times(), max = Math.max(...ts), t0 = performance.now();
    $('#platter').classList.add('spin'); bars();
    const tick = () => {
      if (id !== run) return;
      const el = (performance.now() - t0) / 1000;
      let all = true;
      ts.forEach((t, i) => {
        const anim = reduce ? 0 : t / max * 8, f = anim ? Math.min(1, el / anim) : 1;
        $('#rf' + i).style.width = f * 100 + '%';
        if (f >= 1) $('#rv' + i).textContent = fmt(t); else all = false;
      });
      const arm = $('#arm'); if (arm) arm.style.transform = `rotate(${kind === 'small' ? rnd(-14, 14) : Math.sin(el * 2) * 6}deg)`;
      if (!all) requestAnimationFrame(tick);
      else {
        $('#platter').classList.remove('spin');
        const r = ts[0] / ts[4];
        say($('#racesay'), kind === 'big'
          ? `El NVMe Gen 5 terminó unas <b>${Math.round(r)} veces</b> más rápido que el disco duro. Con archivos grandes, la velocidad máxima lo decide todo.`
          : `Mira la diferencia entre NVMe Gen 3 y Gen 5: es pequeña. Con miles de archivos lo que importa es el <b>tiempo de respuesta</b>, y ahí cualquier SSD le gana por mucho al disco duro, que pierde unos 10 ms buscando cada archivo.`, 'ok');
      }
    };
    requestAnimationFrame(tick);
  };
  bars();
});

/* ================= 11. panel trasero ================= */
safe('io', () => {
  const P = [
    {id: 'flash', x: 14, y: 26, w: 30, h: 30, r: 15, col: '#c9a227', t: '<b>BIOS Flashback:</b> actualiza el firmware desde una USB sin CPU ni RAM. Sirve cuando el BIOS no reconoce un procesador nuevo.'},
    {id: 'cmos', x: 14, y: 72, w: 30, h: 30, r: 15, col: '#d05050', t: '<b>Clear CMOS:</b> borra la configuración del UEFI y vuelve a la de fábrica. Úsalo si un overclock o el XMP dejan el equipo sin arrancar.'},
    {id: 'usb2', x: 60, y: 22, w: 34, h: 14, col: '#1c2232', t: '<b>USB 2.0</b> (480 Mb/s): suficiente para teclado y ratón. Deja libres los puertos rápidos.', n: 2, dy: 22},
    {id: 'usb5', x: 60, y: 76, w: 34, h: 14, col: '#2f6fd8', t: '<b>USB-A 5 Gb/s</b> (USB 3.2 Gen 1). El azul es una costumbre de los fabricantes, no una regla.', n: 2, dy: 22},
    {id: 'hdmi', x: 112, y: 26, w: 56, h: 22, col: '#1c2232', t: '<b>HDMI:</b> salida de video. Solo funciona si el CPU tiene gráficos integrados; si tienes tarjeta de video, conecta el monitor a ella.'},
    {id: 'dp', x: 112, y: 70, w: 56, h: 22, col: '#1c2232', t: '<b>DisplayPort:</b> salida de video común en monitores de alta frecuencia. Igual que el HDMI, depende de los gráficos del CPU.'},
    {id: 'usb10', x: 186, y: 22, w: 34, h: 14, col: '#d14b4b', t: '<b>USB-A 10 Gb/s</b> (USB 3.2 Gen 2): para discos externos rápidos.', n: 2, dy: 22},
    {id: 'usbc', x: 186, y: 84, w: 34, h: 12, r: 6, col: '#1c2232', t: '<b>USB-C:</b> conector reversible. Puede ser de 10, 20 o 40 Gb/s (USB4); el manual dice cuál es.', n: 2, dy: 24},
    {id: 'lan', x: 240, y: 20, w: 46, h: 40, col: '#1c2232', t: '<b>Red RJ45 (Ethernet):</b> hoy es común a 2,5 Gb/s. Más estable y con menos retraso que el Wi-Fi.'},
    {id: 'usb5b', x: 246, y: 76, w: 34, h: 14, col: '#2f6fd8', t: '<b>USB-A 5 Gb/s</b> junto a la red: muchas placas los agrupan así.', n: 2, dy: 22},
    {id: 'wifi', x: 312, y: 40, w: 30, h: 30, r: 15, col: '#c8ccd6', t: '<b>Antenas Wi-Fi y Bluetooth:</b> sin las antenas atornilladas la señal es muy débil.', n: 2, dx: 44},
    {id: 'audio', x: 520, y: 18, w: 28, h: 28, r: 14, col: '#6cc04a', t: '<b>Audio:</b> verde = salida para bocinas o audífonos, rosa = micrófono, azul = entrada de línea.', n: 3, dy: 40, cols: ['#6cc04a', '#e07aa6', '#4b8fe0']},
    {id: 'spdif', x: 572, y: 24, w: 30, h: 22, col: '#1c2232', t: '<b>Óptico S/PDIF:</b> audio digital por luz hacia un equipo de sonido.'}
  ];
  let s = `<rect x="2" y="2" width="636" height="146" rx="10" fill="#c8ccd6"/><rect x="8" y="8" width="624" height="134" rx="8" fill="#a9b1c0"/>`;
  for (const p of P) {
    let inner = '';
    for (let i = 0; i < (p.n || 1); i++) {
      const x = p.x + (p.dx || 0) * i, y = p.y + (p.dy || 0) * i, col = p.cols ? p.cols[i] : p.col;
      inner += p.r && p.w === p.h ? `<circle cx="${x + p.r}" cy="${y + p.r}" r="${p.r}" fill="${col}" stroke="#56627a" stroke-width="1"/><circle cx="${x + p.r}" cy="${y + p.r}" r="${p.r * .35}" fill="#0b0f18"/>` : `<rect x="${x}" y="${y}" width="${p.w}" height="${p.h}" rx="${p.r || 3}" fill="${col}" stroke="#56627a" stroke-width="1"/>`;
      if (p.id === 'lan') inner += `<rect x="${x + 10}" y="${y + 6}" width="${p.w - 20}" height="10" fill="#0b0f18"/><circle cx="${x + 6}" cy="${y + 6}" r="2.5" fill="#2fae84"/><circle cx="${x + p.w - 6}" cy="${y + 6}" r="2.5" fill="#e0a800"/>`;
    }
    s += `<g class="port" data-id="${p.id}" tabindex="0" role="button" aria-label="${p.t.replace(/<[^>]+>/g, '').split(':')[0]}">${inner}</g>`;
  }
  s += `<text x="320" y="128" text-anchor="middle" font-size="13" font-family="Inter" fill="#0d1626">Toca cada puerto</text>`;
  $('#iosvg').innerHTML = s;
  const pick = g => { $$('#iosvg .port').forEach(x => x.classList.toggle('on', x === g)); say($('#iosay'), P.find(p => p.id === g.dataset.id).t); };
  $('#iosvg').addEventListener('click', e => { const g = e.target.closest('.port'); if (g) pick(g); });
  $('#iosvg').addEventListener('keydown', e => { const g = e.target.closest('.port'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); pick(g); } });
});

/* ================= 12. panel frontal ================= */
safe('fpanel', () => {
  const CAB = [{id: 'pw', n: 'POWER SW', col: '#e46a4f', cls: 'c1', ok: 6}, {id: 'rs', n: 'RESET SW', col: '#3c8dff', cls: 'c2', ok: 5}, {id: 'hd', n: 'HDD LED', col: '#5fd1a8', cls: 'c3', ok: 1, led: true}, {id: 'pl', n: 'POWER LED', col: '#d26bd6', cls: 'c4', ok: 2, led: true}];
  const TOP = [2, 4, 6, 8, 10], BOT = [1, 3, 5, 7, 9];
  let sel = null, place = {}, flip = {};
  const occ = () => { const o = {}; for (const id in place) { o[place[id]] = id; o[place[id] + 2] = id; } return o; };
  function render() {
    const o = occ();
    $('#fppins').innerHTML = [...TOP, ...BOT].map(n => {
      const id = o[n], c = CAB.find(x => x.id === id);
      let plus = '';
      if (c && c.led) plus = (n === place[id]) !== !!flip[id] ? '+' : '−';
      return `<button class="pin${n === 10 ? ' none' : ''}${c ? ' ' + c.cls : ''}" id="pin-${n}" data-n="${n}" aria-label="Pin ${n}${c ? ', ' + c.n : ''}"><i></i><small>${plus || n}</small></button>`;
    }).join('');
    $('#fpcables').innerHTML = CAB.map(c => `<button class="cable${sel === c.id ? ' sel' : ''}${place[c.id] ? ' used' : ''}" id="cab-${c.id}" data-id="${c.id}" style="background:${c.col}">${c.n}${place[c.id] ? ' ✓' : ''}</button>`).join('');
  }
  $('#fpcables').addEventListener('click', e => { const b = e.target.closest('.cable'); if (!b) return; sel = b.dataset.id; delete place[sel]; render(); say($('#fpsay'), `Elegiste <b>${CAB.find(c => c.id === sel).n}</b>. Toca el pin donde empieza.`); });
  $('#fppins').addEventListener('click', e => {
    const b = e.target.closest('.pin'); if (!b || !sel) return;
    const n = +b.dataset.n, o = occ();
    if (n === 10 || n === 9 || n === 8 || !(n + 2 <= 9 || [2, 4, 6].includes(n))) { say($('#fpsay'), 'Ahí no cabe: el cable ocupa este pin y el siguiente de la misma fila.', 'no'); return; }
    if ((o[n] && o[n] !== sel) || (o[n + 2] && o[n + 2] !== sel)) { say($('#fpsay'), 'Esos pines ya están ocupados.', 'no'); return; }
    place[sel] = n; const c = CAB.find(x => x.id === sel); sel = null; render();
    say($('#fpsay'), `Conectaste <b>${c.n}</b> en los pines ${n} y ${n + 2}.${c.led ? ' El + quedó en el pin ' + (flip[c.id] ? n + 2 : n) + '.' : ''}`);
  });
  $('#fpflip').onclick = () => {
    const id = sel || Object.keys(place).reverse().find(k => CAB.find(c => c.id === k).led);
    const c = CAB.find(x => x.id === id);
    if (!c || !c.led) { say($('#fpsay'), 'Elige primero un cable de LED (HDD LED o POWER LED).'); return; }
    flip[id] = !flip[id]; render(); say($('#fpsay'), `Invertiste <b>${c.n}</b>.`);
  };
  $('#fpreset').onclick = () => { sel = null; place = {}; flip = {}; render(); $('#ledpw').style.background = ''; $('#ledhd').style.background = ''; $('#fpstate').textContent = 'Equipo apagado'; say($('#fpsay'), 'Elige un cable para empezar.'); };
  $('#fptest').onclick = () => {
    const res = [], on = place.pw === 6;
    const ledOk = id => place[id] === CAB.find(c => c.id === id).ok && !flip[id];
    res.push(on ? '✓ <b>POWER SW</b> en 6-8: al pulsar el botón, la placa enciende.' : place.pw ? `✗ <b>POWER SW</b> está en ${place.pw}-${place.pw + 2}; el encendido va en <b>6 y 8</b>. Pulsas el botón y no pasa nada.` : '✗ Falta conectar <b>POWER SW</b>: el botón no hace nada.');
    if (place.rs === 5) res.push('✓ <b>RESET SW</b> en 5-7.'); else res.push(place.rs ? `✗ <b>RESET SW</b> va en <b>5 y 7</b>.` : '✗ Falta <b>RESET SW</b> (el equipo funciona igual, pero sin botón de reinicio).');
    for (const id of ['pl', 'hd']) {
      const c = CAB.find(x => x.id === id), pins = c.ok + '-' + (c.ok + 2);
      if (ledOk(id)) res.push(`✓ <b>${c.n}</b> en ${pins} con el + en el pin ${c.ok}.`);
      else if (place[id] === c.ok) res.push(`✗ <b>${c.n}</b> está al revés: un LED es un diodo y solo deja pasar la corriente en un sentido. No se daña, pero no enciende.`);
      else res.push(place[id] ? `✗ <b>${c.n}</b> va en <b>${pins}</b>, con el + en el pin ${c.ok}.` : `✗ Falta <b>${c.n}</b>.`);
    }
    $('#ledpw').style.background = on && ledOk('pl') ? C.okl : '';
    $('#ledhd').style.background = '';
    $('#ledhd').classList.toggle('blink', on && ledOk('hd'));
    if (on && ledOk('hd')) $('#ledhd').style.background = C.gold2;
    $('#fpstate').textContent = on ? 'Equipo encendido' : 'Equipo apagado';
    const all = on && place.rs === 5 && ledOk('pl') && ledOk('hd');
    say($('#fpsay'), (all ? '<b>¡Perfecto!</b> Todo conectado como el estándar de Intel que usan casi todas las placas.<br>' : '') + res.join('<br>'), all ? 'ok' : on ? '' : 'no');
  };
  render();
});

/* ================= 13. ventilador ================= */
safe('fan', () => {
  const c = cv($('#fancv'));
  let mode = 'pwm', ang = 0, rpm = 0;
  function calc() {
    const d = +$('#fanduty').value / 100;
    $('#fandutyv').textContent = Math.round(d * 100) + '%';
    if (mode === 'pwm') rpm = d === 0 ? 0 : Math.round(300 + d * 1700);
    else { const v = 12 * d; rpm = v < 6 ? 0 : Math.round(300 + (v - 6) / 6 * 1700); }
    $('#fanrpm').textContent = rpm.toLocaleString('es') + ' RPM';
    const v = (12 * d).toFixed(1).replace('.', ',');
    let t;
    if (mode === 'pwm') t = rpm ? `El ventilador recibe siempre 12 V. La señal PWM está encendida el <b>${Math.round(d * 100)}%</b> del tiempo y el ventilador gira a ${rpm} RPM, incluso muy lento.` : 'Con 0% muchos ventiladores PWM se detienen por completo (modo silencioso).';
    else t = rpm ? `La placa le da <b>${v} V</b> y gira a ${rpm} RPM.` : `Con solo <b>${v} V</b> el motor no tiene fuerza para arrancar: <b>se detiene</b>. Por eso un ventilador de 3 pines no puede girar tan lento como uno PWM.`;
    say($('#fansay'), t, rpm ? '' : 'no');
  }
  group($('#fanmode'), b => { mode = b.dataset.m; calc(); });
  $('#fanduty').addEventListener('input', calc);
  let off = 0;
  loop($('#fancv'), (now, dt) => {
    const {ctx, w, h} = c; if (!w) return;
    const d = +$('#fanduty').value / 100;
    ctx.clearRect(0, 0, w, h);
    const top = 22, bot = h - 18, per = 60;
    ctx.fillStyle = C.mut; ctx.font = '12px Inter'; ctx.textAlign = 'left';
    ctx.fillText(mode === 'pwm' ? '12 V con pulsos PWM' : 'Voltaje continuo', 4, 14);
    ctx.strokeStyle = '#1e3358'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, bot); ctx.lineTo(w, bot); ctx.stroke();
    off = (off + dt * 40) % per;
    ctx.strokeStyle = C.gold2; ctx.lineWidth = 3; ctx.beginPath();
    if (mode === 'pwm') {
      let first = true;
      for (let x = -per - off; x < w + per; x += per) {
        const on = per * d;
        const pts = d === 0 ? [[x, bot], [x + per, bot]] : d === 1 ? [[x, top], [x + per, top]] : [[x, bot], [x, top], [x + on, top], [x + on, bot], [x + per, bot]];
        for (const [px, py] of pts) { first ? ctx.moveTo(px, py) : ctx.lineTo(px, py); first = false; }
      }
    } else { const y = bot - (bot - top) * d; ctx.moveTo(0, y); ctx.lineTo(w, y); }
    ctx.stroke();
    ang = (ang + dt * rpm * .35) % 360;
    $('#blades').style.transform = `rotate(${ang}deg)`;
  });
  calc();
});

/* ================= 14. VRM ================= */
safe('vrm', () => {
  const c = cv($('#vrmcv'));
  let kick = -10, off = 0;
  const N = () => +$('#vph').value, Wt = () => +$('#vw').value;
  function stats() {
    const n = N(), w = Wt(), a = w / 1.25, p = a / n, rip = 40 * (w / 150) / n;
    $('#vphv').textContent = n; $('#vwv').textContent = w + ' W';
    $('#vamp').textContent = Math.round(a) + ' A'; $('#vper').textContent = p.toFixed(1).replace('.', ',') + ' A';
    $('#vrip').textContent = rip.toFixed(1).replace('.', ',') + ' mV';
    const v = p < 15 ? ['<b>Holgado:</b> cada fase lleva poca corriente y trabaja fría.', 'ok'] : p < 30 ? ['<b>Normal:</b> con un buen disipador, sin problema.', ''] : p < 45 ? ['<b>Exigente:</b> necesita fases de calidad y buen flujo de aire.', ''] : ['<b>Al límite:</b> cada fase lleva mucha corriente, se calienta y el CPU puede bajar su velocidad (throttling).', 'no'];
    say($('#vsay'), v[0] + ` Observa el gráfico: con ${n} fase${n > 1 ? 's' : ''} el voltaje tiembla ${rip.toFixed(1).replace('.', ',')} mV.${n < 4 ? ' Sube las fases y mira cómo se calma.' : ''}`, v[1]);
  }
  $('#vph').addEventListener('input', stats); $('#vw').addEventListener('input', stats);
  $('#vkick').onclick = () => { kick = performance.now() / 1000; };
  loop($('#vrmcv'), (now, dt) => {
    const {ctx, w, h} = c; if (!w) return;
    const n = N(), load = Wt();
    ctx.clearRect(0, 0, w, h);
    off = (off + dt * .35) % 1;
    const rows = Math.min(n, 8), rh = Math.min(18, (h * .52) / rows), duty = .14, per = 1;
    ctx.font = '12px Inter'; ctx.textAlign = 'left';
    ctx.fillStyle = C.mut; ctx.fillText('Pulsos de cada fase (se turnan)', 6, 13);
    const span = 3; // periodos visibles
    for (let i = 0; i < rows; i++) {
      const y = 22 + i * rh, ph = i / n;
      ctx.fillStyle = '#0b1730'; ctx.fillRect(40, y, w - 46, rh - 3);
      ctx.fillStyle = C.mut; ctx.fillText('F' + (i + 1), 6, y + rh - 6);
      ctx.fillStyle = C.gold2;
      for (let k = -1; k <= span + 1; k++) {
        const t = (k + ph - off) / span; const x = 40 + t * (w - 46), pw = duty / span * (w - 46);
        if (x + pw > 40 && x < w - 6) ctx.fillRect(Math.max(40, x), y + 2, Math.min(pw, w - 6 - x), rh - 7);
      }
    }
    if (n > 8) { ctx.fillStyle = C.mut; ctx.fillText(`+ ${n - 8} fases más`, 40, 22 + rows * rh + 12); }
    // salida
    const gy = h * .66, gh = h * .3;
    ctx.fillStyle = C.mut; ctx.fillText('Voltaje que recibe el CPU', 6, gy - 6);
    rrect(ctx, 6, gy, w - 12, gh, 6); ctx.fillStyle = '#0b1730'; ctx.fill();
    const mid = gy + gh * .4;
    ctx.strokeStyle = '#1e3358'; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(10, mid); ctx.lineTo(w - 10, mid); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = '#6b7c99'; ctx.fillText('1,25 V', w - 52, mid - 4);
    const rip = 40 * (load / 150) / n, scale = gh * .4 / 45, since = now - kick;
    ctx.strokeStyle = C.okl; ctx.lineWidth = 2; ctx.beginPath();
    for (let x = 10; x <= w - 10; x += 2) {
      const tt = (x - 10) / (w - 20) * span + off;
      const saw = ((tt * n) % 1) - .5;
      const tAgo = since - (1 - (x - 10) / (w - 20)) * 1.2;
      const dip = tAgo > 0 && tAgo < 2 ? (60 / Math.sqrt(n)) * Math.exp(-tAgo * (2 + n * .5)) : 0;
      const y = mid + (saw * rip + dip) * scale;
      x === 10 ? ctx.moveTo(x, Math.min(gy + gh - 2, y)) : ctx.lineTo(x, Math.min(gy + gh - 2, y));
    }
    ctx.stroke();
  });
  stats();
});

/* ================= 15. simulador de arranque ================= */
const LEDS = [['cpu', 'CPU', '#ff6b6b'], ['dram', 'DRAM', '#ffc53d'], ['vga', 'VGA', '#ffffff'], ['boot', 'BOOT', '#5fd1a8']];
const FAULTS = {
  none: {n: 'Ninguna: todo bien conectado', log: ['El POST revisó CPU, memoria, video y disco sin problemas.', 'El gestor de arranque carga el sistema operativo.']},
  power: {n: 'Cable POWER SW desconectado', nothing: true, log: ['Pulsas el botón… y no pasa nada: ni ventiladores ni luces.', 'El botón solo avisa a la placa por dos pines; si el cable no llega, la placa nunca se entera.']},
  eps: {n: 'Falta el conector EPS de 8 pines', stop: 'cpu', log: ['La fuente arranca y los ventiladores giran.', 'El LED CPU se queda fijo: el CPU no recibe su energía propia y no puede iniciar.']},
  bios: {n: 'El BIOS no soporta este CPU', stop: 'cpu', log: ['Los ventiladores giran.', 'El LED CPU se queda fijo: el CPU tiene energía, pero el firmware no trae las instrucciones (microcódigo) para ese modelo.']},
  ram: {n: 'RAM mal insertada', stop: 'dram', log: ['El CPU inicia bien.', 'El LED DRAM se queda fijo: el POST no encuentra memoria utilizable y sin RAM no hay dónde trabajar.']},
  gpu: {n: 'Sin tarjeta de video y CPU sin gráficos (“F”)', stop: 'vga', log: ['CPU y memoria pasan.', 'El LED VGA se queda fijo: no hay ningún chip capaz de generar imagen.']},
  port: {n: 'Monitor en la placa, con tarjeta de video instalada', screen: 'Sin señal', log: ['Todos los LED pasan: el equipo arrancó bien.', 'Pero la imagen sale por la tarjeta de video y el monitor está en el HDMI de la placa: no recibe nada.']},
  disk: {n: 'Sin disco de arranque', stop: 'boot', screen: 'Reboot and Select proper Boot device<br>or Insert Boot Media in selected Boot device', log: ['CPU, memoria y video pasan.', 'El LED BOOT se queda fijo: el firmware no encuentra ningún disco con sistema operativo.']},
  fan: {n: 'Ventilador del CPU desconectado', screen: 'CPU Fan Error!<br>Press F1 to Run SETUP', log: ['El POST pasa, pero la placa revisa el header CPU_FAN y no detecta vueltas.', 'Se detiene para avisar: sin ventilador el CPU podría sobrecalentarse.']}
};
function bootSim(o) {
  let id = 0;
  o.leds.innerHTML = LEDS.map(([k, n, c]) => `<div class="led" id="${o.p}-${k}" style="--c:${c}"><i></i>${n}</div>`).join('');
  const led = k => LEDS.forEach(([x]) => $('#' + o.p + '-' + x).classList.toggle('on', x === k));
  const scr = (html, cls = '') => { o.screen.className = 'screen' + (cls ? ' ' + cls : ''); o.screen.innerHTML = html; };
  const log = t => { if (o.log) o.log.insertAdjacentHTML('beforeend', `<div>${t}</div>`); };
  function off() { id++; led(null); scr('Pantalla apagada'); o.pwr.classList.remove('on'); if (o.fan) o.fan.textContent = 'Ventiladores detenidos'; if (o.log) o.log.innerHTML = ''; }
  function run(fk, done) {
    off(); const my = id, f = FAULTS[fk];
    const wait = ms => new Promise(r => setTimeout(r, reduce ? 0 : ms));
    (async () => {
      o.pwr.classList.add('on');
      log('Pulsas el botón de encendido.');
      if (f.nothing) { await wait(900); if (my !== id) return; log(f.log[0]); log(f.log[1]); o.pwr.classList.remove('on'); done && done(); return; }
      if (o.fan) o.fan.textContent = 'Ventiladores girando';
      log('La fuente envía la señal “Power Good” y empieza el POST.');
      for (const [k, n] of LEDS) {
        led(k); await wait(800); if (my !== id) return;
        if (f.stop === k) { f.log.forEach(log); if (f.screen) scr(f.screen); else scr('Sin señal'); done && done(); return; }
        log(`${n}: revisado.`);
      }
      led(null); scr('PLACA MADRE<br><span style="font:13px Inter;color:#9fb0cc">Supr: UEFI · F11: menú de arranque</span>', 'logo'); await wait(1100); if (my !== id) return;
      if (fk === 'port' || fk === 'fan') { f.log.forEach(log); scr(f.screen); done && done(); return; }
      scr('Iniciando el sistema operativo…', 'win'); await wait(1000); if (my !== id) return;
      scr('<div><div style="font:600 22px Outfit">Bienvenido</div><div style="font-size:13px;opacity:.8">El equipo arrancó correctamente</div></div>', 'win');
      f.log.forEach(log); done && done();
    })();
  }
  off();
  return {run, off};
}
safe('arranque', () => {
  const sel = $('#simfault');
  sel.innerHTML = Object.entries(FAULTS).map(([k, f]) => `<option value="${k}">${f.n}</option>`).join('');
  const sim = bootSim({p: 'sl', screen: $('#simscreen'), leds: $('#simleds'), pwr: $('#simpwr'), fan: $('#simfan'), log: $('#simlog')});
  $('#simpwr').onclick = () => sim.run(sel.value);
  sel.addEventListener('change', () => sim.off());
});

/* ================= 16. montaje ================= */
safe('montaje', () => {
  const svg = $('#msvg');
  drawBoard(svg, true);
  const parts = `
  <rect id="mp-esd" class="mp off" x="3" y="3" width="604" height="482" rx="10" fill="none" stroke="#e2bd45" stroke-width="6"/>
  <g id="mp-cpu" class="mp off" style="transform:translateY(-60px)"><rect x="128" y="82" width="120" height="120" rx="6" fill="#2a6b4a"/><rect x="142" y="96" width="92" height="92" rx="6" fill="#d9dde4"/><path d="M130 200 l14 0 l-14 -14z" fill="#e2bd45"/></g>
  <g id="mp-m2" class="mp off" style="transform:translateX(-120px)"><rect x="108" y="296" width="196" height="18" rx="2" fill="#1f2a3a" stroke="#5d7194"/><rect x="130" y="299" width="40" height="12" fill="#10161f"/><rect x="180" y="299" width="40" height="12" fill="#10161f"/><rect x="232" y="299" width="24" height="12" fill="#10161f"/></g>
  <g id="mp-ram" class="mp off" style="transform:translateY(-70px)"><rect x="336" y="20" width="16" height="228" rx="2" fill="#2c7a5f" stroke="#5fd1a8"/><rect x="376" y="20" width="16" height="228" rx="2" fill="#2c7a5f" stroke="#5fd1a8"/></g>
  <circle id="mp-paste" class="mp off" cx="188" cy="142" r="11" fill="#c8ccd6" stroke="#8d94a3"/>
  <g id="mp-cooler" class="mp off" style="transform:translateY(-80px)"><circle cx="188" cy="142" r="84" fill="#1c2232" opacity=".95"/><circle cx="188" cy="142" r="76" fill="#2c3448"/><g class="fanblades" style="transform-box:fill-box;transform-origin:center"><g fill="#8fa0bf">${[0, 72, 144, 216, 288].map(a => `<path d="M188 142 C180 100 205 72 226 78 C222 110 206 130 188 142z" transform="rotate(${a} 188 142)"/>`).join('')}</g></g><circle cx="188" cy="142" r="16" fill="#c9a227"/><path d="M272 40 C300 40 300 22 300 22" stroke="#111" stroke-width="3" fill="none"/></g>
  <g id="mp-screws" class="mp off">${[[12, 8], [598, 8], [12, 478], [598, 478], [300, 240], [598, 260]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7" fill="#e2bd45"/><path d="M${x - 4} ${y} h8 M${x} ${y - 4} v8" stroke="#7a5d0a" stroke-width="2"/>`).join('')}</g>
  <path id="mp-w24" class="wire" d="M640 142 C610 142 600 142 598 142" stroke="#0b0f18" stroke-width="22" fill="none"/>
  <path id="mp-weps" class="wire" d="M34 -30 C34 0 34 8 34 20" stroke="#0b0f18" stroke-width="14" fill="none"/>
  <g id="mp-front"><path class="wire" d="M560 520 C560 495 556 480 554 464" stroke="#e46a4f" stroke-width="4" fill="none"/><path class="wire" d="M548 520 C548 495 545 480 544 464" stroke="#3c8dff" stroke-width="4" fill="none"/><path class="wire" d="M572 520 C572 495 568 480 566 464" stroke="#d26bd6" stroke-width="4" fill="none"/><path class="wire" d="M590 520 C590 330 590 300 587 240" stroke="#2f6fd8" stroke-width="6" fill="none"/></g>
  <g id="mp-gpu" class="mp off" style="transform:translateY(-90px)"><rect x="46" y="236" width="350" height="78" rx="8" fill="#1c2232" stroke="#56627a"/><circle cx="130" cy="275" r="30" fill="#2c3448"/><circle cx="250" cy="275" r="30" fill="#2c3448"/><g class="gfan" style="transform-box:fill-box;transform-origin:center"><circle cx="130" cy="275" r="22" fill="none" stroke="#8fa0bf" stroke-width="6" stroke-dasharray="10 6"/></g><g class="gfan" style="transform-box:fill-box;transform-origin:center"><circle cx="250" cy="275" r="22" fill="none" stroke="#8fa0bf" stroke-width="6" stroke-dasharray="10 6"/></g><rect x="320" y="250" width="60" height="10" rx="2" fill="#c9a227"/></g>`;
  svg.insertAdjacentHTML('beforeend', parts);
  const S = [
    {t: 'Descarga la estática', p: 'Toca una parte metálica sin pintar del gabinete o usa una pulsera antiestática. Trabaja sobre una mesa, con la placa sobre su caja de cartón.', w: 'Tu cuerpo acumula electricidad estática de miles de voltios. No la sientes, pero una descarga puede dañar un chip sin dejar marca visible. La bolsa antiestática conduce por fuera: no pongas la placa encima.', on: ['esd']},
    {t: 'Instala el procesador', p: 'Abre la palanca, alinea el triángulo dorado con la marca del socket, deja caer el CPU sin empujar y cierra la palanca.', w: 'Afuera del gabinete hay luz y espacio: ves el triángulo y no arriesgas doblar pines.', on: ['cpu']},
    {t: 'Coloca el SSD M.2', p: 'Quita el disipador de la ranura M.2, inserta el SSD inclinado, bájalo y fíjalo. Quita el plástico protector del disipador antes de volver a ponerlo.', w: 'La primera ranura M.2 suele quedar justo debajo de la tarjeta de video: después ya no la alcanzas.', on: ['cpu', 'm2']},
    {t: 'Inserta la RAM en A2 y B2', p: 'Abre los seguros, alinea la muesca y presiona con firmeza en ambos extremos hasta oír el clic.', w: 'A2 y B2 activan el doble canal y están al final de la pista, sin eco. Si un seguro no cerró, el módulo no hace contacto y el LED DRAM se queda fijo.', on: ['cpu', 'm2', 'ram']},
    {t: 'Pasta térmica', p: 'Una gota del tamaño de un guisante en el centro del CPU.', w: 'El CPU y el disipador parecen lisos, pero tienen microrrayas llenas de aire, y el aire aísla el calor. La pasta llena esos huecos; la presión del disipador la extiende sola.', on: ['cpu', 'm2', 'ram', 'paste']},
    {t: 'Disipador y CPU_FAN', p: 'Atornilla el disipador en cruz, poco a poco, y conecta su ventilador al header CPU_FAN.', w: 'En cruz, para que la presión sea pareja. Va en CPU_FAN porque la placa vigila ese header: si el ventilador falla, avisa o apaga para proteger el CPU.', on: ['cpu', 'm2', 'ram', 'paste', 'cooler']},
    {t: 'Atornilla la placa en el gabinete', p: 'Pon el escudo trasero si no viene integrado, revisa los separadores y atornilla sin apretar de más.', w: 'Los separadores (standoffs) dejan aire entre la placa y el metal. Uno de más, donde la placa no tiene agujero, puede tocar una pista y causar un corto.', on: ['cpu', 'm2', 'ram', 'paste', 'cooler', 'screws']},
    {t: 'Conecta la energía', p: 'Primero el ATX de 24 pines, a la derecha; luego el EPS de 8 pines, arriba a la izquierda.', w: 'El de 24 pines alimenta la placa; el EPS alimenta el VRM del CPU. Sin el EPS, los ventiladores giran pero no hay imagen.', on: ['cpu', 'm2', 'ram', 'paste', 'cooler', 'screws'], wires: ['w24', 'weps']},
    {t: 'Panel frontal y USB del frente', p: 'Conecta F_PANEL, el header USB 3.x y el HD_AUDIO siguiendo el manual.', w: 'Sin el cable POWER SW, el botón del gabinete no puede encender el equipo.', on: ['cpu', 'm2', 'ram', 'paste', 'cooler', 'screws'], wires: ['w24', 'weps', 'front']},
    {t: 'Tarjeta de video', p: 'En la ranura PCIe x16 superior, hasta oír el clic del seguro. Atorníllala al gabinete y conecta su energía.', w: 'La ranura superior es la que va directo al CPU con 16 líneas. Por eso el M.2 se instaló antes: ahora queda tapado.', on: ['cpu', 'm2', 'ram', 'paste', 'cooler', 'screws', 'gpu'], wires: ['w24', 'weps', 'front']},
    {t: 'Primer encendido', p: 'Conecta el monitor a la tarjeta de video y enciende. Entra al UEFI, revisa que detecte todo y activa XMP/EXPO.', w: 'Con DDR5 la pantalla puede quedar negra varios minutos la primera vez: la placa está entrenando la memoria. No apagues.', on: ['cpu', 'm2', 'ram', 'paste', 'cooler', 'screws', 'gpu'], wires: ['w24', 'weps', 'front'], power: true}
  ];
  const ALL = ['esd', 'cpu', 'm2', 'ram', 'paste', 'cooler', 'screws', 'gpu'];
  const WIRES = {w24: ['#mp-w24'], weps: ['#mp-weps'], front: ['#mp-front .wire']};
  let cur = 0, auto = 0;
  $('#mstep').innerHTML = S.map((s, i) => `<button id="ms-${i}" data-i="${i}" aria-label="Paso ${i + 1}: ${s.t}">${i + 1}</button>`).join('');
  function show(i) {
    cur = i; const s = S[i];
    ALL.forEach(k => { const el = $('#mp-' + k, svg); const on = s.on.includes(k); el.classList.toggle('off', !on); el.style.transform = on ? 'none' : el.dataset.t || (el.dataset.t = el.style.transform || 'none'); });
    Object.entries(WIRES).forEach(([k, sels]) => sels.forEach(q => $$(q, svg).forEach(el => el.classList.toggle('on', !!(s.wires && s.wires.includes(k))))));
    $$('.fanblades,.gfan', svg).forEach(el => el.classList.toggle('spin', !!s.power && !reduce));
    $$('#mstep button').forEach((b, j) => { b.classList.toggle('done', j < i); b.classList.toggle('cur', j === i); });
    $('#mtitle').textContent = `Paso ${i + 1}. ${s.t}`; $('#mtext').textContent = s.p;
    say($('#mwhy'), '<b>¿Por qué?</b> ' + s.w);
    $('#mprev').disabled = i === 0; $('#mnext').textContent = i === S.length - 1 ? 'Volver al inicio' : 'Siguiente →';
  }
  // guardar transformaciones iniciales
  ALL.forEach(k => { const el = $('#mp-' + k, svg); el.dataset.t = el.style.transform || 'scale(.6)'; if (k === 'paste' || k === 'esd') el.style.transformOrigin = 'center', el.style.transformBox = 'fill-box'; });
  $('#mstep').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { clearInterval(auto); show(+b.dataset.i); } });
  $('#mprev').onclick = () => { clearInterval(auto); if (cur) show(cur - 1); };
  $('#mnext').onclick = () => { clearInterval(auto); show(cur < S.length - 1 ? cur + 1 : 0); };
  $('#mall').onclick = () => { clearInterval(auto); show(0); auto = setInterval(() => { if (cur >= S.length - 1) clearInterval(auto); else show(cur + 1); }, 2600); };
  show(0);
});

/* ================= glosario ================= */
safe('glosario', () => {
  const gl = [['AIO', 'Enfriamiento líquido “todo en uno”; su bomba va al header AIO_PUMP.'], ['ARGB', 'Iluminación direccionable de 5 V y 3 pines.'], ['BGA', 'CPU soldado a la placa; típico en laptops.'], ['BIOS Flashback', 'Botón para actualizar el firmware sin CPU ni RAM.'], ['Chipset (PCH)', 'Chip que gestiona USB, SATA, red y líneas PCIe extra.'], ['Clear CMOS', 'Restablecer la configuración del firmware a la de fábrica.'], ['CMOS', 'Memoria de configuración mantenida por la pila CR2032.'], ['Cuello de botella', 'Punto donde el tráfico supera la capacidad y todo se frena.'], ['Daisy chain', 'Pista en cadena: pasa por A1 y termina en A2.'], ['DDR', 'Double Data Rate: dos transferencias por ciclo de reloj.'], ['DIMM', 'Módulo de memoria de escritorio; SO-DIMM es el de laptop.'], ['DMI', 'Enlace entre CPU y chipset en plataformas Intel.'], ['Doble canal', 'Usar los dos canales de memoria a la vez: duplica el ancho de banda.'], ['ECC', 'Memoria que detecta y corrige errores.'], ['EPS', 'Conector de 8 pines que alimenta al VRM del CPU.'], ['EXPO / XMP', 'Perfiles de velocidad de RAM de AMD e Intel.'], ['Factor de forma', 'Tamaño y distribución estándar: ATX, Micro-ATX, Mini-ITX.'], ['Fase (VRM)', 'Cada etapa del regulador que entrega energía por turnos.'], ['Firmware', 'Programa grabado en la placa: BIOS o UEFI.'], ['GPT / MBR', 'Esquemas de partición de discos; UEFI usa GPT.'], ['Header', 'Conector interno de pines en la placa.'], ['Lane (línea)', 'Carril PCIe con un par para enviar y otro para recibir.'], ['LGA', 'Socket con los pines en la placa.'], ['M.2', 'Formato físico para SSD y tarjetas Wi-Fi.'], ['Microcódigo', 'Instrucciones del firmware para un modelo de CPU concreto.'], ['MOSFET', 'Interruptor electrónico rápido usado en el VRM.'], ['MT/s', 'Millones de transferencias por segundo.'], ['NVMe', 'Protocolo de SSD sobre PCIe, mucho más rápido que SATA.'], ['PAM4', 'Señal de 4 niveles que usa PCIe 6.0.'], ['PCB', 'Placa de circuito impreso, de varias capas.'], ['PCIe', 'Bus de expansión de alta velocidad en serie.'], ['PGA', 'Socket con los pines en el procesador.'], ['PMIC', 'Regulador de energía que DDR5 lleva en el propio módulo.'], ['POST', 'Autoprueba del hardware al encender.'], ['PWM', 'Control por pulsos; regula ventiladores de 4 pines.'], ['QVL', 'Lista de componentes probados por el fabricante.'], ['SATA', 'Interfaz para discos, hasta 6 Gb/s.'], ['Secure Boot', 'Solo arranca software firmado y de confianza.'], ['Socket', 'Zócalo donde se instala el procesador.'], ['Standoff', 'Separador metálico entre la placa y el gabinete.'], ['Throttling', 'Bajada de velocidad para evitar sobrecalentamiento.'], ['TPM', 'Chip de seguridad para claves y cifrado; requisito de Windows 11.'], ['UEFI', 'Firmware moderno que reemplazó al BIOS.'], ['VRM', 'Regulador que convierte 12 V al voltaje del CPU.']];
  const g = $('#gloss');
  const f = q => { q = q.trim().toLowerCase(); const l = gl.filter(([a, b]) => (a + ' ' + b).toLowerCase().includes(q)); g.innerHTML = l.length ? l.map(([a, b]) => `<div><b>${a}</b>${b}</div>`).join('') : '<div>No hay términos con esa palabra.</div>'; };
  $('#gq').addEventListener('input', e => f(e.target.value)); f('');
});

/* ================= navegación ================= */
safe('nav', () => {
  const links = $$('#navwrap a[href^="#"]'), secs = links.map(a => document.querySelector(a.getAttribute('href')));
  const on = () => {
    const h = document.documentElement, p = h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight);
    $('#bar').style.width = p * 100 + '%';
    let cur = 0; secs.forEach((s, i) => { if (s && s.getBoundingClientRect().top < 120) cur = i; });
    links.forEach((a, i) => a.classList.toggle('cur', i === cur));
  };
  addEventListener('scroll', on, {passive: true}); on();
});

/* ================= PRÁCTICA ================= */
const score = {p1: 0, p2: 0, p3: 0, p4: 0};
function total() {
  const t = score.p1 + score.p2 + score.p3 + score.p4, pct = t / 30;
  $('#total').textContent = t; $('#meter').style.width = pct * 100 + '%';
  const [n, d] = pct >= .9 ? ['Nivel experto', 'Dominas la placa madre: puedes elegir, montar y diagnosticar entendiendo el porqué.'] : pct >= .7 ? ['Nivel avanzado', 'Muy bien. Repasa las preguntas que fallaste y estarás listo.'] : pct >= .45 ? ['Nivel intermedio', 'Buen avance. Vuelve a los laboratorios de memoria, chipset y arranque.'] : ['Nivel básico', 'Vas empezando: recorre los laboratorios con calma y vuelve a intentarlo.'];
  $('#lvlname').textContent = t ? n : 'Tu resultado';
  $('#lvltext').textContent = t ? d : 'Completa las cuatro partes para ver tu nivel.';
}
let resetP1, resetP2, resetP3, resetP4;

safe('p1', () => {
  const b2 = $('#board2'); drawBoard(b2);
  const ids = ['cpu', 'dimm', 'chipset', 'atx24', 'm2', 'cmos', 'fp', 'vrm', 'sata', 'pcie16', 'eps', 'bios', 'debug'];
  let rounds = [], ri = 0, busy = false;
  const ask = () => { $('#p1pts').textContent = `${score.p1} / 8`; $('#p1q').innerHTML = ri >= 8 ? `¡Terminaste! Acertaste <span>${score.p1} de 8</span>.` : `${ri + 1} de 8 · Toca: <span>${byId[rounds[ri]].n}</span>`; total(); };
  resetP1 = () => { rounds = shuffle(ids).slice(0, 8); ri = 0; score.p1 = 0; busy = false; $$('.comp', b2).forEach(g => g.classList.remove('good', 'miss')); $('#p1fb').textContent = ''; ask(); };
  const pick = id => {
    if (busy || ri >= 8) return; busy = true;
    const want = rounds[ri], gw = $(`.comp[data-id="${want}"]`, b2), gp = $(`.comp[data-id="${id}"]`, b2), fb = $('#p1fb');
    if (id === want) { score.p1++; gw.classList.add('good'); fb.className = 'fb ok'; fb.textContent = '¡Correcto! ' + byId[want].d; }
    else { gp.classList.add('miss'); gw.classList.add('good'); fb.className = 'fb no'; fb.textContent = `Eso es: ${byId[id].n}. Lo que buscabas está marcado en verde.`; }
    setTimeout(() => { gw.classList.remove('good'); gp.classList.remove('miss'); ri++; busy = false; ask(); }, reduce ? 500 : 1500);
  };
  b2.addEventListener('click', e => { const g = e.target.closest('.comp'); if (g) pick(g.dataset.id); });
  b2.addEventListener('keydown', e => { const g = e.target.closest('.comp'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); pick(g.dataset.id); } });
});

safe('p2', () => {
  const CPUS = [{id: 'r9700', n: 'Ryzen 7 9700X', s: 'AM5', gpu: true, z9: true}, {id: 'r5600', n: 'Ryzen 5 5600', s: 'AM4', gpu: false}, {id: 'u265k', n: 'Core Ultra 7 265K', s: 'LGA1851', gpu: true, k: true}, {id: 'i12400f', n: 'Core i5-12400F', s: 'LGA1700', gpu: false}];
  const MBS = [{id: 'b650m', n: 'B650M · AM5 · DDR5 · Micro-ATX', s: 'AM5', m: 'DDR5', f: 2, old: true}, {id: 'x870e', n: 'X870E · AM5 · DDR5 · ATX', s: 'AM5', m: 'DDR5', f: 3}, {id: 'z890', n: 'Z890 · LGA1851 · DDR5 · ATX', s: 'LGA1851', m: 'DDR5', f: 3, z: true}, {id: 'b860m', n: 'B860M · LGA1851 · DDR5 · Micro-ATX', s: 'LGA1851', m: 'DDR5', f: 2}, {id: 'b760m', n: 'B760M DDR4 · LGA1700 · Micro-ATX', s: 'LGA1700', m: 'DDR4', f: 2}, {id: 'b550i', n: 'B550I · AM4 · DDR4 · Mini-ITX', s: 'AM4', m: 'DDR4', f: 1}];
  const RAMS = [{id: 'DDR4', n: '2 × 16 GB DDR4-3200'}, {id: 'DDR5', n: '2 × 16 GB DDR5-6000'}];
  const CASES = [{id: 1, n: 'Gabinete Mini-ITX'}, {id: 2, n: 'Gabinete Micro-ATX'}, {id: 3, n: 'Gabinete ATX'}];
  const FF = {1: 'Mini-ITX', 2: 'Micro-ATX', 3: 'ATX'};
  const opt = a => '<option value="">Elige…</option>' + a.map(o => `<option value="${o.id}">${o.n}</option>`).join('');
  $('#bcpu').innerHTML = opt(CPUS); $('#bmb').innerHTML = opt(MBS); $('#bram').innerHTML = opt(RAMS); $('#bcase').innerHTML = opt(CASES);
  const RETOS = [{n: 'Un Ryzen 5 5600 en un gabinete Mini-ITX.', ok: b => b.cpu.id === 'r5600' && b.cs === 1}, {n: 'Un Core Ultra 7 265K con overclock del procesador.', ok: b => b.cpu.id === 'u265k' && b.mb.z}, {n: 'Un Core i5-12400F en un gabinete Micro-ATX.', ok: b => b.cpu.id === 'i12400f' && b.cs === 2}, {n: 'Un Ryzen 7 9700X en un gabinete Micro-ATX.', ok: b => b.cpu.id === 'r9700' && b.cs === 2}];
  let done = [false, false, false, false];
  const draw = () => { $('#retos').innerHTML = RETOS.map((r, i) => `<div class="reto${done[i] ? ' done' : ''}"><i></i><span>${r.n}</span></div>`).join(''); score.p2 = done.filter(Boolean).length; $('#p2pts').textContent = `${score.p2} / 4`; total(); };
  function check() {
    const cpu = CPUS.find(c => c.id === $('#bcpu').value), mb = MBS.find(c => c.id === $('#bmb').value), rm = $('#bram').value, cs = +$('#bcase').value, v = $('#verdict');
    if (!cpu || !mb || !rm || !cs) { v.className = 'verdict'; v.innerHTML = '<span class="mut">Elige las cuatro piezas para revisar la compatibilidad.</span>'; return; }
    const err = [], warn = [];
    if (cpu.s !== mb.s) err.push(`El ${cpu.n} usa socket ${cpu.s} y la placa es ${mb.s}: el procesador no entra.`);
    if (rm !== mb.m) err.push(`La placa usa ${mb.m} y elegiste ${rm}: la muesca no coincide.`);
    if (mb.f > cs) err.push(`Una placa ${FF[mb.f]} no cabe en un gabinete ${FF[cs]}.`);
    if (!err.length) {
      if (!cpu.gpu) warn.push('Este CPU no tiene gráficos integrados: necesitas una tarjeta de video para tener imagen.');
      if (cpu.k && !mb.z) warn.push('Funciona, pero sin chipset Z no podrás hacer overclock al CPU “K”.');
      if (cpu.z9 && mb.old) warn.push('Placa serie 600 con Ryzen 9000: verifica que tenga un BIOS actualizado (o usa BIOS Flashback).');
      if (mb.f < cs) warn.push(`La placa ${FF[mb.f]} cabe en el gabinete ${FF[cs]}; sobra espacio.`);
    }
    if (err.length) { v.className = 'verdict no'; v.innerHTML = `<b>No es compatible</b><ul>${err.map(e => `<li>${e}</li>`).join('')}</ul>`; return; }
    const b = {cpu, mb, cs}, nuevo = [];
    RETOS.forEach((r, i) => { if (r.ok(b) && !done[i]) { done[i] = true; nuevo.push(i + 1); } });
    v.className = 'verdict ok'; v.innerHTML = `<b>¡Compatible!</b>${nuevo.length ? ` Completaste el reto ${nuevo.join(' y ')}.` : ''}${warn.length ? `<ul>${warn.map(e => `<li>${e}</li>`).join('')}</ul>` : ''}`;
    draw();
  }
  ['#bcpu', '#bmb', '#bram', '#bcase'].forEach(s => $(s).addEventListener('change', check));
  resetP2 = () => { done = [false, false, false, false]; ['#bcpu', '#bmb', '#bram', '#bcase'].forEach(s => $(s).value = ''); check(); draw(); };
});

safe('p3', () => {
  const sim = bootSim({p: 'dg', screen: $('#dscreen'), leds: $('#dleds'), pwr: $('#dpwr'), log: $('#dlog')});
  const keys = Object.keys(FAULTS).filter(k => k !== 'none');
  let cases = [], ci = 0, ran = false, answered = false;
  const FAULT_LOG = {};
  function setCase() {
    ran = false; answered = false; sim.off();
    $('#dopts').innerHTML = '';
    if (ci >= 3) { $('#dcase').textContent = 'Terminaste los 3 casos'; say($('#dsay'), `Diagnosticaste correctamente <b>${score.p3} de 3</b> fallas.`, score.p3 === 3 ? 'ok' : ''); return; }
    $('#dcase').textContent = `Caso ${ci + 1} de 3`;
    say($('#dsay'), 'Pulsa el botón de encendido y observa.');
  }
  // el registro del simulador revela la causa; en la práctica mostramos solo lo observable
  $('#dpwr').onclick = () => {
    if (ci >= 3 || answered) return;
    const f = cases[ci];
    sim.run(f, () => {
      ran = true;
      const l = $('#dlog'); l.innerHTML = '';
      const F = FAULTS[f];
      const obs = F.nothing ? 'No giran ventiladores ni se encienden luces.' : F.stop ? `Los ventiladores giran y el LED ${LEDS.find(x => x[0] === F.stop)[1]} se queda encendido.` : 'Todos los LED pasaron. Mira la pantalla.';
      l.innerHTML = `<div>${obs}</div>`;
      const opts = shuffle([f, ...shuffle(keys.filter(k => k !== f)).slice(0, 3)]);
      $('#dopts').innerHTML = opts.map((k, i) => `<button class="opt" id="dopt-${i}" data-k="${k}">${FAULTS[k].n}</button>`).join('');
      say($('#dsay'), '¿Cuál es la causa?');
    });
  };
  $('#dopts').addEventListener('click', e => {
    const b = e.target.closest('.opt'); if (!b || answered) return; answered = true;
    const f = cases[ci], good = b.dataset.k === f;
    $$('#dopts .opt').forEach(o => { o.disabled = true; if (o.dataset.k === f) o.classList.add('ok'); });
    if (good) score.p3++; else b.classList.add('bad');
    $('#p3pts').textContent = `${score.p3} / 3`; total();
    say($('#dsay'), (good ? '<b>¡Correcto!</b> ' : '<b>No era eso.</b> ') + FAULTS[f].log.join(' '), good ? 'ok' : 'no');
    setTimeout(() => { ci++; setCase(); }, reduce ? 800 : 3800);
  });
  resetP3 = () => { cases = shuffle(keys).slice(0, 3); ci = 0; score.p3 = 0; $('#p3pts').textContent = '0 / 3'; setCase(); };
  void FAULT_LOG;
});

safe('p4', () => {
  const QS = [
    {q: '¿Por qué con un solo módulo por canal se recomienda la ranura A2?', o: ['Está al final de la pista y evita el eco de la señal', 'Está más cerca del CPU', 'Es la única que acepta XMP'], a: 0},
    {q: 'Tienes dos módulos. ¿Qué pasa si los pones en A1 y A2?', o: ['Ambos quedan en el canal A y no se duplica el ancho de banda', 'El equipo no arranca', 'Funcionan en doble canal'], a: 0},
    {q: '¿Por qué una DDR5-6000 tiene un reloj de 3000 MHz?', o: ['Transfiere un dato en la subida y otro en la bajada del reloj', 'La mitad de la memoria está apagada', 'El CPU la limita a la mitad'], a: 0},
    {q: '¿Por qué el chipset puede volverse un cuello de botella?', o: ['Todo lo conectado a él comparte un solo enlace con el CPU', 'Es más lento que un disco duro', 'No tiene memoria propia'], a: 0},
    {q: '¿Por qué conviene instalar el SSD del sistema en el M.2 conectado al CPU?', o: ['No comparte el enlace del chipset con USB, red y otros discos', 'Ahí el SSD dura más años', 'El chipset no acepta NVMe'], a: 0},
    {q: '¿Por qué un VRM con más fases se calienta menos?', o: ['La corriente se reparte y cada fase lleva menos', 'Usa menos voltaje de la fuente', 'Apaga núcleos del CPU'], a: 0},
    {q: '¿Para qué sirve el conector EPS de 8 pines?', o: ['Lleva 12 V exclusivos al VRM del procesador', 'Alimenta los ventiladores', 'Conecta los USB del frente'], a: 0},
    {q: 'El LED de encendido del gabinete no prende. ¿Causa más probable?', o: ['Está conectado al revés: un LED solo deja pasar corriente en un sentido', 'El botón de encendido está al revés', 'Falta la pila CMOS'], a: 0},
    {q: '¿Por qué un ventilador de 4 pines puede girar más lento que uno de 3?', o: ['Recibe siempre 12 V y se controla con pulsos PWM, sin detenerse', 'Tiene más aspas', 'Funciona con 5 V'], a: 0},
    {q: '¿Por qué un disco duro es tan lento con 20 000 archivos pequeños?', o: ['Su brazo debe buscar cada archivo, unos 10 ms por búsqueda', 'SATA no acepta archivos pequeños', 'Se llena la memoria RAM'], a: 0},
    {q: 'Un SSD M.2 SATA en una ranura M.2 “solo NVMe”…', o: ['Puede entrar físicamente, pero no será detectado', 'Funciona igual', 'Funciona a la mitad de velocidad'], a: 0},
    {q: '¿Por qué el HDMI de la placa no da imagen con un Core i5-12400F?', o: ['La “F” indica que no tiene gráficos integrados', 'Falta activar XMP', 'El HDMI de la placa solo funciona en Linux'], a: 0},
    {q: 'Encendiste y el LED DRAM se queda fijo. ¿Qué revisas primero?', o: ['Que la RAM esté bien insertada', 'El disco de arranque', 'La tarjeta de video'], a: 0},
    {q: '¿Por qué un gabinete ATX acepta una placa Micro-ATX?', o: ['Comparten la esquina del panel trasero y varios agujeros', 'Los gabinetes se ajustan solos', 'Usan otros tornillos'], a: 0},
    {q: '¿Por qué el CPU solo entra en una posición en el socket?', o: ['Las muescas y el triángulo evitan conectar pines equivocados', 'Por estética', 'Para que entre más aire'], a: 0}
  ];
  const EX = ['La señal rebota en una pista vacía; el módulo del final la absorbe.', 'A1 y A2 son del mismo canal: se turnan el camino.', 'DDR = doble tasa de datos: 3000 MHz × 2 = 6000 MT/s.', 'USB, SATA, red y M.2 extra van juntos por un enlace de 8 a 16 GB/s.', 'Las líneas directas del CPU no compiten con nada más.', 'Corriente total ÷ fases = corriente por fase.', 'El CPU consume mucho más que el resto de la placa.', 'Los botones no tienen polaridad; los LED sí.', 'Con 3 pines, por debajo de 5–7 V el motor se detiene.', 'Un SSD responde en una décima de milisegundo.', 'La llave B+M cabe en una ranura M, pero el protocolo no coincide.', 'Las salidas de la placa usan los gráficos del CPU.', 'El LED fijo señala la pieza donde se detuvo el POST.', 'El estándar fija esquina y agujeros comunes.', 'Así no se puede poner un pin de energía donde va uno de datos.'];
  resetP4 = () => {
    score.p4 = 0; $('#p4pts').textContent = '0 / 15';
    $('#quiz').innerHTML = QS.map((x, i) => { const order = shuffle(x.o.map((_, j) => j)); return `<div class="q"><h3>${i + 1}. ${x.q}</h3><div class="opts">${order.map(j => `<button class="opt" id="q${i}o${j}" data-q="${i}" data-j="${j}">${x.o[j]}</button>`).join('')}</div><div class="ex"></div></div>`; }).join('');
  };
  $('#quiz').addEventListener('click', e => {
    const b = e.target.closest('.opt'); if (!b || b.disabled) return;
    const i = +b.dataset.q, x = QS[i], box = b.closest('.q'), good = +b.dataset.j === x.a;
    $$('.opt', box).forEach(o => { o.disabled = true; if (+o.dataset.j === x.a) o.classList.add('ok'); });
    if (good) score.p4++; else b.classList.add('bad');
    $('.ex', box).textContent = (good ? '¡Correcto! ' : 'No exactamente. ') + EX[i];
    $('#p4pts').textContent = `${score.p4} / 15`; total();
  });
});

function resetAll() { [resetP1, resetP2, resetP3, resetP4].forEach(f => f && safe('reset', f)); total(); }
$('#resetAll').addEventListener('click', resetAll);
resetAll();
}
