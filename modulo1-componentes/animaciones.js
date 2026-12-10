/* ============================================
   ANIMACIONES E INTERACTIVOS
   Cada figura tiene un atributo data-figura="nombre".
   Este archivo busca las figuras de la página y activa
   solo las que existen. Así un mismo archivo sirve para todas.
   ============================================ */

// Atajo: busca la figura por nombre. Si no existe en esta página, devuelve null.
const figura = nombre => document.querySelector(`[data-figura="${nombre}"]`);
const esperar = ms => new Promise(r => setTimeout(r, ms));

/* ---------- 1. DIAGRAMAS PARA EXPLORAR ----------
   Sirve para todas las figuras con clase "explorable" (placa, puertos,
   conectores, GPU) y "decodificador" (nombres y etiquetas).
   Cada parte guarda su explicación en data-titulo y data-texto. */
document.querySelectorAll(".explorable, .decodificador").forEach(fig => {
  const partes = fig.querySelectorAll(".parte, .seg");
  const titulo = fig.querySelector(".figura-info strong");
  const texto = fig.querySelector(".figura-info p");

  function elegir(p) {
    partes.forEach(x => x.classList.remove("activa"));
    p.classList.add("activa");
    titulo.textContent = p.dataset.titulo;
    texto.textContent = p.dataset.texto;
  }

  partes.forEach(p => {
    p.addEventListener("click", () => elegir(p));
    p.addEventListener("keydown", e => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); elegir(p); }
    });
  });
});

/* ---------- 2. PROCESADOR: ciclo de instrucción ---------- */
(function () {
  const fig = figura("ciclo");
  if (!fig) return;
  const pasos = fig.querySelectorAll(".paso");
  const dato = fig.querySelector(".dato");
  const texto = fig.querySelector(".figura-texto");
  const boton = fig.querySelector('[data-accion="pausa"]');
  const explicaciones = [
    "1 · Buscar: la CPU trae la siguiente instrucción desde la RAM.",
    "2 · Decodificar: la unidad de control interpreta qué significa la instrucción.",
    "3 · Ejecutar: la ALU (unidad aritmético-lógica) hace el cálculo.",
    "4 · Guardar: el resultado se escribe en un registro o se envía de vuelta a la RAM."
  ];
  let paso = 0, pausado = false;

  function mostrar() {
    pasos.forEach((p, i) => p.classList.toggle("activo", i === paso));
    texto.textContent = explicaciones[paso];
    // El punto viaja a la CPU al buscar y regresa a la RAM al guardar
    dato.style.transform = (paso === 0 || paso === 1 || paso === 2) ? "translateX(190px)" : "translateX(0)";
    dato.classList.toggle("procesando", paso === 2);
  }

  setInterval(() => {
    if (pausado) return;
    paso = (paso + 1) % 4;
    mostrar();
  }, 1800);
  mostrar();

  boton.addEventListener("click", () => {
    pausado = !pausado;
    boton.textContent = pausado ? "▶ Continuar" : "❚❚ Pausar";
  });
})();

/* ---------- 3. RAM: memoria volátil ---------- */
(function () {
  const fig = figura("volatil");
  if (!fig) return;
  const ram = fig.querySelector('[data-tipo="ram"]');
  const ssd = fig.querySelector('[data-tipo="ssd"]');
  const texto = fig.querySelector(".figura-texto");
  const boton = fig.querySelector('[data-accion="energia"]');
  // Qué celdas tienen datos (1) y cuáles están libres (0)
  const patron = [1,1,0,1,1,1,0,0,1,1,1,0,1,0,0,1,1,1,1,0,0,1,1,0];
  let encendido = true, ocupado = false;

  patron.forEach(v => {
    ram.insertAdjacentHTML("beforeend", `<span class="celda ${v ? "llena" : ""}"></span>`);
    ssd.insertAdjacentHTML("beforeend", `<span class="celda ${v ? "llena" : ""}"></span>`);
  });
  const celdasRam = ram.querySelectorAll(".celda");

  boton.addEventListener("click", async () => {
    if (ocupado) return;
    ocupado = true;
    encendido = !encendido;
    fig.classList.toggle("apagado", !encendido);

    if (!encendido) {
      for (const c of celdasRam) { c.classList.remove("llena"); await esperar(35); }
      texto.textContent = "Sin energía, la RAM pierde todo su contenido. El SSD conserva los datos porque es memoria permanente.";
      boton.textContent = "⏻ Encender equipo";
    } else {
      texto.textContent = "Al encender, los datos se vuelven a cargar desde el almacenamiento a la RAM. Por eso el arranque tarda unos segundos.";
      for (let i = 0; i < patron.length; i++) {
        if (patron[i]) { celdasRam[i].classList.add("llena", "cargando"); await esperar(90); }
      }
      boton.textContent = "⏻ Apagar equipo";
    }
    ocupado = false;
  });
})();

/* ---------- 4. ALMACENAMIENTO: carrera de velocidad ---------- */
(function () {
  const fig = figura("carrera");
  if (!fig) return;
  const boton = fig.querySelector('[data-accion="carrera"]');
  const carriles = fig.querySelectorAll(".carril");
  const MB = 10000; // 10 GB ≈ 10 000 MB

  boton.addEventListener("click", () => {
    boton.disabled = true;
    carriles.forEach(c => {
      const avance = c.querySelector(".avance");
      const tiempo = c.querySelector(".carril-tiempo");
      const segundosReales = MB / Number(c.dataset.mbs);
      // Reinicia la barra sin animación, luego la anima
      avance.style.transition = "none";
      avance.style.width = "0";
      tiempo.textContent = "…";
      void avance.offsetWidth; // fuerza al navegador a aplicar el reinicio
      avance.style.transition = `width ${segundosReales / 10}s linear`;
      avance.style.width = "100%";
      setTimeout(() => {
        tiempo.textContent = `≈ ${Math.round(segundosReales * 10) / 10} s`;
      }, segundosReales * 100);
    });
    setTimeout(() => { boton.disabled = false; boton.textContent = "↻ Repetir"; }, (MB / 150) * 100 + 200);
  });
})();

/* ---------- 5. FUENTE: calculadora de potencia ---------- */
(function () {
  const fig = figura("watts");
  if (!fig) return;
  const selects = fig.querySelectorAll("select");
  const BASE = 75; // placa madre + RAM + ventiladores
  const comerciales = [450, 550, 650, 750, 850, 1000, 1200];

  function calcular() {
    let total = BASE;
    selects.forEach(s => total += Number(s.value));
    const conMargen = total * 1.3;
    const fuente = comerciales.find(w => w >= conMargen) || 1200;
    document.getElementById("calc-consumo").textContent = total + " W";
    document.getElementById("calc-fuente").textContent = fuente + " W";
  }
  selects.forEach(s => s.addEventListener("change", calcular));
  calcular();
})();

/* ---------- 6. GPU: pintar en serie vs en paralelo ---------- */
(function () {
  const fig = figura("pintar");
  if (!fig) return;
  // Imagen de 16 × 10 píxeles: c = celeste, o = celeste oscuro, a = amarillo
  const imagen = [
    "ccccccccccccaacc",
    "cccccccccccaaaac",
    "cccccccccccaaaac",
    "ccccocccccccaacc",
    "cccooocccccccccc",
    "ccoooooccccocccc",
    "coooooooccoooooc",
    "oooooooooooooooo",
    "aaaaaaaaaaaaaaaa",
    "aaaaaaaaaaaaaaaa"
  ].join("");
  const lienzos = {};
  fig.querySelectorAll(".lienzo").forEach(l => {
    for (let i = 0; i < imagen.length; i++) l.insertAdjacentHTML("beforeend", '<span class="pixel"></span>');
    lienzos[l.dataset.modo] = l.querySelectorAll(".pixel");
  });
  const boton = fig.querySelector('[data-accion="pintar"]');
  const pasosCpu = fig.querySelector('.lienzo-pasos[data-modo="cpu"]');
  const pasosGpu = fig.querySelector('.lienzo-pasos[data-modo="gpu"]');

  const pintar = (px, i) => px.dataset.color = imagen[i];

  boton.addEventListener("click", async () => {
    boton.disabled = true;
    Object.values(lienzos).forEach(ps => ps.forEach(p => delete p.dataset.color));
    pasosCpu.textContent = "Pintando…";
    pasosGpu.textContent = "Pintando…";

    // GPU: todos los píxeles en un solo paso
    setTimeout(() => {
      lienzos.gpu.forEach(pintar);
      pasosGpu.textContent = "Lista en 1 paso";
    }, 150);

    // CPU: 4 núcleos → 4 píxeles por paso
    let pasos = 0;
    for (let i = 0; i < imagen.length; i += 4) {
      for (let k = i; k < i + 4 && k < imagen.length; k++) pintar(lienzos.cpu[k], k);
      pasos++;
      pasosCpu.textContent = `Paso ${pasos}…`;
      await esperar(55);
    }
    pasosCpu.textContent = `Lista en ${pasos} pasos`;
    boton.disabled = false;
    boton.textContent = "↻ Repetir";
  });
})();

/* ---------- 7. REFRIGERACIÓN: simulador de temperatura ---------- */
(function () {
  const fig = figura("temperatura");
  if (!fig) return;
  const btnVent = fig.querySelector('[data-accion="ventilador"]');
  const btnPasta = fig.querySelector('[data-accion="pasta"]');
  const nivel = document.getElementById("termo-nivel");
  const lectura = document.getElementById("termo-texto");
  const texto = fig.querySelector(".figura-texto");
  let ventilador = true, pasta = true, actual = 45, animacion;

  function actualizar() {
    const objetivo = 45 + (ventilador ? 0 : 35) + (pasta ? 0 : 25);
    fig.classList.toggle("sin-ventilador", !ventilador);
    fig.classList.toggle("sin-pasta", !pasta);

    if (objetivo <= 50) texto.textContent = "Temperatura normal. El calor pasa del procesador a la pasta, al disipador y el ventilador se lo lleva.";
    else if (objetivo < 90) texto.textContent = "La temperatura sube. El procesador empieza a reducir su velocidad para no dañarse (thermal throttling).";
    else texto.textContent = "¡Peligro! Sin refrigeración adecuada el procesador se apaga solo para protegerse.";

    // Sube o baja el número poco a poco hasta llegar al objetivo
    clearInterval(animacion);
    animacion = setInterval(() => {
      if (actual === objetivo) return clearInterval(animacion);
      actual += actual < objetivo ? 1 : -1;
      lectura.textContent = actual + " °C";
      nivel.style.transform = `scaleY(${Math.min(actual, 110) / 110})`;
      fig.dataset.nivel = actual >= 90 ? "alto" : actual >= 70 ? "medio" : "bajo";
    }, 40);
  }

  btnVent.addEventListener("click", () => {
    ventilador = !ventilador;
    btnVent.textContent = "Ventilador: " + (ventilador ? "encendido" : "apagado");
    btnVent.classList.toggle("activo", ventilador);
    btnVent.setAttribute("aria-pressed", ventilador);
    actualizar();
  });
  btnPasta.addEventListener("click", () => {
    pasta = !pasta;
    btnPasta.textContent = "Pasta térmica: " + (pasta ? "aplicada" : "sin pasta");
    btnPasta.classList.toggle("activo", pasta);
    btnPasta.setAttribute("aria-pressed", pasta);
    actualizar();
  });
  nivel.style.transform = `scaleY(${45 / 110})`;
  fig.dataset.nivel = "bajo";
})();


/* ---------- 8. BOTONES DE OPCIÓN (helper) ----------
   Marca como activo el botón pulsado dentro de un grupo. */
function grupoBotones(fig, alElegir) {
  const botones = fig.querySelectorAll(".controles .boton-mini");
  botones.forEach(b => b.addEventListener("click", () => {
    botones.forEach(x => x.classList.remove("activo"));
    b.classList.add("activo");
    alElegir(b);
  }));
  alElegir(fig.querySelector(".controles .activo"));
}

/* ---------- 9. ALMACENAMIENTO: GB del fabricante vs Windows ---------- */
(function () {
  const fig = figura("capacidad");
  if (!fig) return;
  grupoBotones(fig, b => {
    const gb = Number(b.dataset.gb);
    const bytes = gb * 1000 ** 3;              // el fabricante usa 1000
    const gibi = bytes / 1024 ** 3;             // Windows divide entre 1024
    document.getElementById("cap-caja").textContent = gb >= 1000 ? gb / 1000 + " TB" : gb + " GB";
    document.getElementById("cap-windows").textContent =
      gibi >= 1024 ? (gibi / 1024).toFixed(2) + " TB" : Math.round(gibi) + " GB";
  });
})();

/* ---------- 10. FUENTE: eficiencia 80 PLUS ---------- */
(function () {
  const fig = figura("eficiencia");
  if (!fig) return;
  const UTIL = 400;
  grupoBotones(fig, b => {
    const ef = Number(b.dataset.ef) / 100;
    const pared = Math.round(UTIL / ef);
    const calor = pared - UTIL;
    const max = 500;
    document.getElementById("ef-pared").style.setProperty("--v", pared / max * 100 + "%");
    document.getElementById("ef-util").style.setProperty("--v", UTIL / max * 100 + "%");
    document.getElementById("ef-calor").style.setProperty("--v", calor / max * 100 + "%");
    document.getElementById("ef-pared-n").textContent = pared + " W";
    document.getElementById("ef-calor-n").textContent = calor + " W";
  });
})();

/* ---------- 11. GPU: resoluciones ---------- */
(function () {
  const fig = figura("resolucion");
  if (!fig) return;
  const pantalla = document.getElementById("res-pantalla");
  grupoBotones(fig, b => {
    const w = Number(b.dataset.w), h = Number(b.dataset.h);
    const pixeles = w * h;
    pantalla.style.width = (w / 3840 * 100) + "%";   // 4K ocupa todo el marco
    document.getElementById("res-texto").textContent = `${w} × ${h}`;
    document.getElementById("res-detalle").innerHTML =
      `<strong>${(pixeles / 1e6).toFixed(1)} millones de píxeles</strong> en cada imagen. ` +
      `A 60 imágenes por segundo, la GPU calcula ${Math.round(pixeles * 60 / 1e6)} millones de píxeles cada segundo.`;
  });
})();

/* ---------- 12. GABINETE: ¿cabe la tarjeta? ---------- */
(function () {
  const fig = figura("cabe");
  if (!fig) return;
  const rango = document.getElementById("cabe-gpu");
  const caja = document.getElementById("cabe-caja");
  const ESCALA = 1; // 1 mm = 1 unidad del dibujo

  function revisar() {
    const gpu = Number(rango.value), max = Number(caja.value);
    document.getElementById("cabe-gpu-n").textContent = gpu + " mm";
    document.getElementById("cabe-gab").setAttribute("width", max * ESCALA);
    document.getElementById("cabe-tarjeta").setAttribute("width", gpu * ESCALA);
    const cabe = gpu <= max;
    fig.classList.toggle("no-cabe", !cabe);
    document.getElementById("cabe-texto").textContent = cabe
      ? `✓ Sí cabe. Sobran ${max - gpu} mm.`
      : `✗ No cabe: la tarjeta mide ${gpu - max} mm de más. Necesitas un gabinete más grande.`;
  }
  rango.addEventListener("input", revisar);
  caja.addEventListener("change", revisar);
  revisar();
})();
