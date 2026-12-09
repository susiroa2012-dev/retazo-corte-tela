// =========================================================================
// Retazo · Mesa de corte interactiva y optimizador de desperdicio de tela
// Código en JavaScript puro, sin librerías externas.
// =========================================================================

const NS_SVG = "http://www.w3.org/2000/svg";
const ESCALA = 4; // 1 cm real = 4 unidades en el SVG

// Umbrales del semáforo (% de tela desperdiciada sobre el área total cortada).
// En patronaje real, por las curvas de sisas, escotes y mangas, <= 25% suele ser bueno.
const UMBRAL_VERDE = 25;
const UMBRAL_AMARILLO = 40;

// Catálogo de prendas con medidas reales aproximadas (en cm) y factor de forma
// factorArea descuenta el área vacía de escotes, sisas y copa de manga frente al rectángulo.
const PRENDAS = {
  polera: {
    nombre: "Polera / Camiseta",
    largoRollo: 110,
    piezas: [
      { id: "delantero", nombre: "Delantero", tipo: "delantero", ancho: 48, alto: 66, factorArea: 0.86, color: "#88c29a" },
      { id: "espalda", nombre: "Espalda", tipo: "espalda", ancho: 48, alto: 66, factorArea: 0.90, color: "#e3bf76" },
      { id: "manga-izq", nombre: "Manga izq.", tipo: "manga", ancho: 38, alto: 28, factorArea: 0.78, color: "#8eb9d9" },
      { id: "manga-der", nombre: "Manga der.", tipo: "manga", ancho: 38, alto: 28, factorArea: 0.78, color: "#c3a6d8" }
    ]
  },
  vestido: {
    nombre: "Vestido recto",
    largoRollo: 140,
    piezas: [
      { id: "vestido-del", nombre: "Delantero", tipo: "vestido-delantero", ancho: 48, alto: 90, factorArea: 0.84, color: "#88c29a" },
      { id: "vestido-esp", nombre: "Espalda", tipo: "vestido-espalda", ancho: 48, alto: 90, factorArea: 0.87, color: "#e3bf76" },
      { id: "bolsillo-1", nombre: "Bolsillo 1", tipo: "bolsillo", ancho: 18, alto: 22, factorArea: 0.95, color: "#8eb9d9" },
      { id: "bolsillo-2", nombre: "Bolsillo 2", tipo: "bolsillo", ancho: 18, alto: 22, factorArea: 0.95, color: "#c3a6d8" },
      { id: "vista-cuello", nombre: "Vista cuello", tipo: "bolsillo", ancho: 26, alto: 12, factorArea: 0.90, color: "#e2a696" }
    ]
  }
};

// Estado actual de la aplicación
let prendaActual = "polera";
let anchoTela = 150;
let largoRollo = PRENDAS.polera.largoRollo;
let altoCanvasCm = 190;
let piezasEstado = []; // [{ ...datosPieza, x, y, rotada }]
let idSeleccionada = null;
let arrastre = null; // { id, offsetX, offsetY }

// Referencias del DOM
const svg = document.getElementById("mesa-corte");
const inputAnchoTela = document.getElementById("ancho-tela");
const inputMargen = document.getElementById("margen-corte");
const checkRotacion = document.getElementById("permitir-rotacion");
const botonesAncho = document.querySelectorAll(".btn-chip");
const btnPrendaPolera = document.getElementById("btn-prenda-polera");
const btnPrendaVestido = document.getElementById("btn-prenda-vestido");
const btnOptimizar = document.getElementById("btn-optimizar");
const btnGirar = document.getElementById("btn-girar-seleccionada");
const btnReiniciar = document.getElementById("btn-reiniciar");
const indicadorPiezaEl = document.getElementById("indicador-pieza");

let capaFondo = null;
let capaPiezas = null;
let rectTelaGastada = null;
let lineaCorte = null;
let textoLineaCorte = null;

// =========================================================================
// 1. GENERADOR DE SILUETAS REALES DE PATRONES (SVG PATH)
// Dibuja escote, sisas y copa ondulada de manga dentro de la caja (0..w, 0..h)
// =========================================================================
function generarPathPatron(tipo, w, h) {
  if (tipo === "delantero") {
    // Delantero con hombros caídos, escote delantero pronunciado y sisas curvas
    return [
      `M ${0.30 * w} ${0.02 * h}`,
      `Q ${0.50 * w} ${0.22 * h}, ${0.70 * w} ${0.02 * h}`, // Escote delantero
      `L ${0.88 * w} ${0.08 * h}`,                          // Hombro derecho
      `Q ${0.80 * w} ${0.27 * h}, ${w} ${0.34 * h}`,        // Sisa derecha
      `L ${w} ${h}`,                                        // Costado derecho
      `L 0 ${h}`,                                           // Dobladillo / ruedo
      `L 0 ${0.34 * h}`,                                    // Costado izquierdo
      `Q ${0.20 * w} ${0.27 * h}, ${0.12 * w} ${0.08 * h}`, // Sisa izquierda
      "Z"
    ].join(" ");
  }

  if (tipo === "espalda") {
    // Espalda con escote más alto y suave + sisas curvas
    return [
      `M ${0.30 * w} ${0.01 * h}`,
      `Q ${0.50 * w} ${0.09 * h}, ${0.70 * w} ${0.01 * h}`, // Escote trasero
      `L ${0.88 * w} ${0.08 * h}`,
      `Q ${0.81 * w} ${0.27 * h}, ${w} ${0.34 * h}`,
      `L ${w} ${h}`,
      `L 0 ${h}`,
      `L 0 ${0.34 * h}`,
      `Q ${0.19 * w} ${0.27 * h}, ${0.12 * w} ${0.08 * h}`,
      "Z"
    ].join(" ");
  }

  if (tipo === "manga") {
    // Manga clásica con copa superior ondulada (curva en campana) y puño más angosto
    return [
      `M 0 ${0.44 * h}`,
      `C ${0.15 * w} ${0.44 * h}, ${0.24 * w} 0, ${0.50 * w} 0`,         // Mitad izquierda de la copa
      `C ${0.76 * w} 0, ${0.85 * w} ${0.44 * h}, ${w} ${0.44 * h}`,      // Mitad derecha de la copa
      `L ${0.86 * w} ${h}`,                                              // Costado derecho hacia puño
      `L ${0.14 * w} ${h}`,                                              // Puño inferior
      "Z"
    ].join(" ");
  }

  if (tipo === "vestido-delantero" || tipo === "vestido-espalda") {
    const profundidadEscote = tipo === "vestido-delantero" ? 0.14 * h : 0.05 * h;
    return [
      `M ${0.32 * w} ${0.01 * h}`,
      `Q ${0.50 * w} ${profundidadEscote}, ${0.68 * w} ${0.01 * h}`, // Escote
      `L ${0.82 * w} ${0.05 * h}`,                                   // Hombro derecho
      `Q ${0.76 * w} ${0.19 * h}, ${0.90 * w} ${0.24 * h}`,          // Sisa derecha sin manga
      `Q ${0.84 * w} ${0.42 * h}, ${w} ${h}`,                        // Cintura y falda derecha
      `L 0 ${h}`,                                                    // Ruedo inferior
      `Q ${0.16 * w} ${0.42 * h}, ${0.10 * w} ${0.24 * h}`,          // Falda y cintura izquierda
      `Q ${0.24 * w} ${0.19 * h}, ${0.18 * w} ${0.05 * h}`,          // Sisa izquierda
      "Z"
    ].join(" ");
  }

  // Bolsillo o vista con esquinas inferiores suavemente redondeadas
  return [
    `M 0 0`,
    `L ${w} 0`,
    `L ${w} ${0.72 * h}`,
    `Q ${w} ${h}, ${0.72 * w} ${h}`,
    `L ${0.28 * w} ${h}`,
    `Q 0 ${h}, 0 ${0.72 * h}`,
    "Z"
  ].join(" ");
}

// =========================================================================
// 2. UTILIDADES DE GEOMETRÍA Y SVG
// =========================================================================
function crearElementoSvg(etiqueta, atributos = {}) {
  const el = document.createElementNS(NS_SVG, etiqueta);
  for (const [clave, valor] of Object.entries(atributos)) {
    el.setAttribute(clave, valor);
  }
  return el;
}

function obtenerMedidasActuales(pieza) {
  return pieza.rotada
    ? { ancho: pieza.alto, alto: pieza.ancho }
    : { ancho: pieza.ancho, alto: pieza.alto };
}

function estaDentroDelRollo(pieza) {
  const m = obtenerMedidasActuales(pieza);
  return (
    pieza.x >= 0 &&
    pieza.y >= 0 &&
    pieza.x + m.ancho <= anchoTela &&
    pieza.y + m.alto <= largoRollo
  );
}

function seEnciman(piezaA, piezaB) {
  const a = obtenerMedidasActuales(piezaA);
  const b = obtenerMedidasActuales(piezaB);
  return (
    piezaA.x < piezaB.x + b.ancho &&
    piezaA.x + a.ancho > piezaB.x &&
    piezaA.y < piezaB.y + b.alto &&
    piezaA.y + a.alto > piezaB.y
  );
}

// Convierte la posición del mouse en pantalla a centímetros reales del SVG
function obtenerCoordenadasCm(evento) {
  const rect = svg.getBoundingClientRect();
  const anchoViewBox = anchoTela * ESCALA;
  const altoViewBox = altoCanvasCm * ESCALA;

  const xSvg = ((evento.clientX - rect.left) / rect.width) * anchoViewBox;
  const ySvg = ((evento.clientY - rect.top) / rect.height) * altoViewBox;

  return {
    x: xSvg / ESCALA,
    y: ySvg / ESCALA
  };
}

// =========================================================================
// 3. CONSTRUCCIÓN INICIAL DEL LIENZO SVG Y BANDEJA DE PIEZAS
// =========================================================================
function calcularPosicionesBandeja(listaPiezas) {
  // Ubica las piezas ordenadamente debajo del rollo para que el usuario las arrastre
  const margenBandeja = 4;
  let x = margenBandeja;
  let y = largoRollo + 14;
  let altoFila = 0;

  const conPosicion = listaPiezas.map((p) => {
    if (x > margenBandeja && x + p.ancho > anchoTela - margenBandeja) {
      x = margenBandeja;
      y += altoFila + margenBandeja;
      altoFila = 0;
    }

    const posicionada = { ...p, x, y, rotada: false };
    x += p.ancho + margenBandeja;
    altoFila = Math.max(altoFila, p.alto);
    return posicionada;
  });

  altoCanvasCm = Math.max(largoRollo + 85, y + altoFila + 10);
  return conPosicion;
}

function inicializarMesa(reiniciarPosiciones = true) {
  const config = PRENDAS[prendaActual];

  if (reiniciarPosiciones) {
    largoRollo = config.largoRollo;
    piezasEstado = calcularPosicionesBandeja(config.piezas);
    idSeleccionada = null;
  } else {
    altoCanvasCm = Math.max(altoCanvasCm, largoRollo + 85);
  }

  // Configurar tamaño del SVG
  svg.setAttribute("viewBox", `0 0 ${anchoTela * ESCALA} ${altoCanvasCm * ESCALA}`);
  svg.innerHTML = "";

  // Patrón de rayas diagonales para mostrar la tela gastada / desperdicio
  const defs = crearElementoSvg("defs");
  const patronRayas = crearElementoSvg("pattern", {
    id: "trama-desperdicio",
    width: 12,
    height: 12,
    patternUnits: "userSpaceOnUse",
    patternTransform: "rotate(-45)"
  });
  patronRayas.appendChild(crearElementoSvg("rect", { width: 12, height: 12, fill: "#f2ede3" }));
  patronRayas.appendChild(crearElementoSvg("line", { x1: 0, y1: 0, x2: 0, y2: 12, stroke: "#dfd8c8", "stroke-width": 4 }));
  defs.appendChild(patronRayas);
  svg.appendChild(defs);

  // Capa de fondo (rollo de tela, tela consumida y bandeja)
  capaFondo = crearElementoSvg("g");

  // Rectángulo del rollo completo
  capaFondo.appendChild(
    crearElementoSvg("rect", {
      x: 0,
      y: 0,
      width: anchoTela * ESCALA,
      height: largoRollo * ESCALA,
      fill: "#ffffff",
      stroke: "#8c8577",
      "stroke-width": 2,
      "stroke-dasharray": "6 4"
    })
  );

  // Zona de tela que efectivamente se va a cortar (hasta la pieza más baja)
  rectTelaGastada = crearElementoSvg("rect", {
    x: 0,
    y: 0,
    width: anchoTela * ESCALA,
    height: 0,
    fill: "url(#trama-desperdicio)"
  });
  capaFondo.appendChild(rectTelaGastada);

  // Etiqueta de la bandeja inferior
  const tituloBandeja = crearElementoSvg("text", {
    x: 8,
    y: (largoRollo + 9) * ESCALA,
    "font-size": 13,
    "font-weight": "bold",
    fill: "#5d645f"
  });
  tituloBandeja.textContent = "Bandeja de piezas por acomodar (arrástralas al rollo superior)";
  capaFondo.appendChild(tituloBandeja);

  // Línea roja punteada que indica dónde se corta el rollo de tela
  lineaCorte = crearElementoSvg("line", {
    x1: 0,
    y1: 0,
    x2: anchoTela * ESCALA,
    y2: 0,
    stroke: "#c0392b",
    "stroke-width": 2.2,
    "stroke-dasharray": "8 4",
    visibility: "hidden"
  });
  capaFondo.appendChild(lineaCorte);

  textoLineaCorte = crearElementoSvg("text", {
    x: anchoTela * ESCALA - 8,
    y: 0,
    "text-anchor": "end",
    "font-size": 11,
    "font-weight": "bold",
    fill: "#c0392b",
    visibility: "hidden"
  });
  capaFondo.appendChild(textoLineaCorte);

  svg.appendChild(capaFondo);

  // Capa superior donde viven todas las piezas arrastrables
  capaPiezas = crearElementoSvg("g");
  svg.appendChild(capaPiezas);

  // Crear cada pieza SVG usando data-id fijo (evita bugs al reordenar el DOM)
  piezasEstado.forEach((pieza) => {
    const grupo = crearElementoSvg("g", {
      class: "pieza-patron",
      "data-id": pieza.id,
      tabindex: 0,
      role: "button",
      "aria-label": `${pieza.nombre} (${pieza.ancho} por ${pieza.alto} cm)`
    });

    const forma = crearElementoSvg("path", {
      class: "forma-patron",
      fill: pieza.color,
      "fill-opacity": "0.92"
    });

    const etiqueta = crearElementoSvg("text", { class: "etiqueta-pieza" });
    const subetiqueta = crearElementoSvg("text", { class: "subetiqueta-pieza" });

    grupo.appendChild(forma);
    grupo.appendChild(etiqueta);
    grupo.appendChild(subetiqueta);
    capaPiezas.appendChild(grupo);

    dibujarPieza(pieza);
  });

  actualizarEtiquetasRollo();
  actualizarSeleccionUI();
  medirDesperdicio();
}

function dibujarPieza(pieza) {
  // Buscamos la pieza por su data-id (NO por índice del DOM) para que al subirla
  // al frente con appendChild nunca se descoordine con otra pieza.
  const grupo = capaPiezas.querySelector(`[data-id="${pieza.id}"]`);
  if (!grupo) return;

  const wOrigPx = pieza.ancho * ESCALA;
  const hOrigPx = pieza.alto * ESCALA;
  const medidas = obtenerMedidasActuales(pieza);
  const wFinalPx = medidas.ancho * ESCALA;
  const hFinalPx = medidas.alto * ESCALA;

  // Ubicamos el grupo completo en (x, y)
  grupo.setAttribute("transform", `translate(${pieza.x * ESCALA}, ${pieza.y * ESCALA})`);

  // Dibujamos la silueta real y, si está rotada 90°, la giramos limpiamente dentro de su caja
  const forma = grupo.querySelector(".forma-patron");
  forma.setAttribute("d", generarPathPatron(pieza.tipo, wOrigPx, hOrigPx));
  if (pieza.rotada) {
    forma.setAttribute("transform", `translate(${hOrigPx}, 0) rotate(90)`);
  } else {
    forma.removeAttribute("transform");
  }

  // Centramos los textos siempre en horizontal para facilitar la lectura
  const etiqueta = grupo.querySelector(".etiqueta-pieza");
  etiqueta.setAttribute("x", wFinalPx / 2);
  etiqueta.setAttribute("y", hFinalPx / 2 - 2);
  etiqueta.textContent = pieza.nombre;

  const subetiqueta = grupo.querySelector(".subetiqueta-pieza");
  subetiqueta.setAttribute("x", wFinalPx / 2);
  subetiqueta.setAttribute("y", hFinalPx / 2 + 12);
  subetiqueta.textContent = `${medidas.ancho}×${medidas.alto} cm${pieza.rotada ? " ↻" : ""}`;
}

// =========================================================================
// 4. MEDICIÓN DE DESPERDICIO, COLISIONES Y SEMÁFORO
// =========================================================================
function medirDesperdicio() {
  let areaPiezasCm2 = 0;
  let piezasFuera = 0;
  let largoConsumido = 0;
  const idsEncimadas = new Set();

  piezasEstado.forEach((pieza, i) => {
    const dentro = estaDentroDelRollo(pieza);
    if (!dentro) {
      piezasFuera++;
      return;
    }

    const m = obtenerMedidasActuales(pieza);
    // Área real aproximada de la silueta del patrón (descontando escote, sisas o copa)
    areaPiezasCm2 += pieza.ancho * pieza.alto * pieza.factorArea;
    largoConsumido = Math.max(largoConsumido, pieza.y + m.alto);

    // Verificar colisiones con las demás piezas que estén dentro del rollo
    for (let j = i + 1; j < piezasEstado.length; j++) {
      const otra = piezasEstado[j];
      if (estaDentroDelRollo(otra) && seEnciman(pieza, otra)) {
        idsEncimadas.add(pieza.id);
        idsEncimadas.add(otra.id);
      }
    }
  });

  // Marcar visualmente en rojo cualquier pieza encimada
  piezasEstado.forEach((p) => {
    const grupo = capaPiezas.querySelector(`[data-id="${p.id}"]`);
    if (grupo) {
      grupo.classList.toggle("encimada", idsEncimadas.has(p.id));
    }
  });

  // Actualizar zona de tela gastada y línea de corte en el SVG
  if (largoConsumido > 0) {
    rectTelaGastada.setAttribute("height", largoConsumido * ESCALA);
    lineaCorte.setAttribute("y1", largoConsumido * ESCALA);
    lineaCorte.setAttribute("y2", largoConsumido * ESCALA);
    lineaCorte.setAttribute("visibility", "visible");

    textoLineaCorte.setAttribute("y", largoConsumido * ESCALA - 5);
    textoLineaCorte.textContent = `Corte a ${largoConsumido} cm (${(largoConsumido / 100).toFixed(2)} m)`;
    textoLineaCorte.setAttribute("visibility", "visible");
  } else {
    rectTelaGastada.setAttribute("height", 0);
    lineaCorte.setAttribute("visibility", "hidden");
    textoLineaCorte.setAttribute("visibility", "hidden");
  }

  // Calcular porcentajes (asegurando que no haya valores negativos si se enciman)
  const areaConsumidaCm2 = anchoTela * largoConsumido;
  const hayEncimadas = idsEncimadas.size > 0;
  const sobraCm2 = Math.max(0, areaConsumidaCm2 - areaPiezasCm2);
  const porcentajeDesperdicio =
    areaConsumidaCm2 > 0 ? Math.min(100, (sobraCm2 / areaConsumidaCm2) * 100) : 0;
  const porcentajeAprovechado = areaConsumidaCm2 > 0 ? 100 - porcentajeDesperdicio : 0;

  // Actualizar métricas en el panel izquierdo
  document.getElementById("metrica-largo").textContent = `${largoConsumido} cm`;
  document.getElementById("metrica-metros").textContent = `${(largoConsumido / 100).toFixed(2)} m`;
  document.getElementById("metrica-desperdicio").textContent = `${porcentajeDesperdicio.toFixed(1)}%`;
  document.getElementById("metrica-sobra-cm2").textContent = `${Math.round(sobraCm2)} cm²`;

  document.getElementById("texto-aprovechamiento").textContent = `${porcentajeAprovechado.toFixed(1)}%`;
  const barra = document.getElementById("barra-relleno");
  barra.style.width = `${porcentajeAprovechado.toFixed(1)}%`;

  const detalleEl = document.getElementById("detalle-areas");
  if (largoConsumido > 0) {
    detalleEl.textContent = `Tela cortada: ${anchoTela} × ${largoConsumido} cm (${Math.round(areaConsumidaCm2)} cm²). Área útil de patrones: ${Math.round(areaPiezasCm2)} cm².`;
  } else {
    detalleEl.textContent = "Todavía no hay piezas ubicadas sobre el rollo.";
  }

  // Mensajes de estado y semáforo
  const estadoEl = document.getElementById("estado-trazo");
  const mensajes = [];
  if (piezasFuera > 0) mensajes.push(`Faltan ${piezasFuera} pieza(s) por subir al rollo.`);
  if (hayEncimadas) mensajes.push("Hay piezas encimadas (borde rojo): sepáralas.");
  estadoEl.textContent = mensajes.join(" ") || "Todas las piezas están ubicadas correctamente.";
  estadoEl.classList.toggle("alerta", hayEncimadas);

  actualizarSemaforo(piezasFuera === 0 && !hayEncimadas && largoConsumido > 0, porcentajeDesperdicio);
}

function actualizarSemaforo(trazoValido, desperdicioPct) {
  const sem = document.getElementById("semaforo");
  const barra = document.getElementById("barra-relleno");

  if (!trazoValido) {
    sem.className = "semaforo";
    sem.textContent = "Acomoda todas las piezas dentro del rollo y sin encimar para ver el semáforo.";
    barra.style.backgroundColor = "#8c8577";
    return;
  }

  if (desperdicioPct <= UMBRAL_VERDE) {
    sem.className = "semaforo verde";
    sem.textContent = `Verde: desperdicio bajo (${desperdicioPct.toFixed(1)}%)`;
    barra.style.backgroundColor = "#2b7a4b";
  } else if (desperdicioPct <= UMBRAL_AMARILLO) {
    sem.className = "semaforo amarillo";
    sem.textContent = `Amarillo: desperdicio medio (${desperdicioPct.toFixed(1)}%)`;
    barra.style.backgroundColor = "#d9a21b";
  } else {
    sem.className = "semaforo rojo";
    sem.textContent = `Rojo: desperdicio alto (${desperdicioPct.toFixed(1)}%)`;
    barra.style.backgroundColor = "#c0392b";
  }
}

// =========================================================================
// 5. ALGORITMO DE OPTIMIZACIÓN AUTOMÁTICA (First-Fit Decreasing Height)
// Ordena piezas de mayor a menor altura y aprovecha huecos en filas previas.
// =========================================================================
function optimizarAcomodo() {
  const margen = Math.max(0, parseInt(inputMargen.value, 10) || 0);
  const permitirRotacion = checkRotacion.checked;
  const filas = []; // { y, alto, anchoUsado }

  // Paso 1: decidir orientación inicial de cada pieza
  const preparadas = piezasEstado.map((p) => {
    let rotada = false;
    if (permitirRotacion && p.alto > p.ancho && p.alto <= anchoTela) {
      // Acostamos piezas más altas que anchas para reducir el largo total del corte
      rotada = true;
    } else if (permitirRotacion && p.ancho > anchoTela && p.alto <= anchoTela) {
      rotada = true;
    }
    const anchoFinal = rotada ? p.alto : p.ancho;
    const altoFinal = rotada ? p.ancho : p.alto;
    return { pieza: p, rotada, anchoFinal, altoFinal };
  });

  // Paso 2: ordenar de mayor a menor altura (las grandes primero)
  preparadas.sort((a, b) => b.altoFinal - a.altoFinal || b.anchoFinal - a.anchoFinal);

  // Paso 3: intentar acomodar cada pieza en filas existentes antes de abrir una nueva
  for (const item of preparadas) {
    let ubicada = false;

    for (const fila of filas) {
      const xCandidata = fila.anchoUsado + margen;

      // Intento 1: orientación elegida
      if (item.altoFinal <= fila.alto && xCandidata + item.anchoFinal <= anchoTela) {
        item.pieza.x = xCandidata;
        item.pieza.y = fila.y;
        item.pieza.rotada = item.rotada;
        fila.anchoUsado = xCandidata + item.anchoFinal;
        ubicada = true;
        break;
      }

      // Intento 2: si se permite rotar, probar girada 90° en el hueco sobrante
      if (
        permitirRotacion &&
        item.anchoFinal <= fila.alto &&
        xCandidata + item.altoFinal <= anchoTela
      ) {
        item.pieza.x = xCandidata;
        item.pieza.y = fila.y;
        item.pieza.rotada = !item.rotada;
        fila.anchoUsado = xCandidata + item.altoFinal;
        ubicada = true;
        break;
      }
    }

    // Si no cupo en ninguna fila existente, abrimos una fila nueva debajo
    if (!ubicada) {
      const yNueva =
        filas.length === 0 ? 0 : filas[filas.length - 1].y + filas[filas.length - 1].alto + margen;
      item.pieza.x = 0;
      item.pieza.y = yNueva;
      item.pieza.rotada = item.rotada;
      filas.push({
        y: yNueva,
        alto: item.altoFinal,
        anchoUsado: item.anchoFinal
      });
    }
  }

  // Si el acomodo supera el largo visual del rollo, ampliamos el rollo automáticamente
  const largoNecesario =
    filas.length === 0 ? largoRollo : filas[filas.length - 1].y + filas[filas.length - 1].alto;
  if (largoNecesario > largoRollo) {
    largoRollo = largoNecesario + 10;
    inicializarMesa(false);
    return;
  }

  piezasEstado.forEach((p) => dibujarPieza(p));
  actualizarSeleccionUI();
  medirDesperdicio();
}

// =========================================================================
// 6. INTERACCIÓN: ARRASTRE CON MOUSE/TÁCTIL, TECLADO Y BOTONES
// =========================================================================
function seleccionarPieza(id) {
  idSeleccionada = id;
  actualizarSeleccionUI();
}

function actualizarSeleccionUI() {
  piezasEstado.forEach((p) => {
    const grupo = capaPiezas.querySelector(`[data-id="${p.id}"]`);
    if (grupo) {
      grupo.classList.toggle("seleccionada", p.id === idSeleccionada);
    }
  });

  const sel = piezasEstado.find((p) => p.id === idSeleccionada);
  if (sel) {
    const m = obtenerMedidasActuales(sel);
    indicadorPiezaEl.textContent = `Seleccionada: ${sel.nombre} (${m.ancho}×${m.alto} cm)`;
  } else {
    indicadorPiezaEl.textContent = "Ninguna pieza seleccionada";
  }
}

function girarPiezaSeleccionada() {
  if (!idSeleccionada) return;
  const pieza = piezasEstado.find((p) => p.id === idSeleccionada);
  if (!pieza) return;

  pieza.rotada = !pieza.rotada;
  const m = obtenerMedidasActuales(pieza);
  pieza.x = Math.max(0, Math.min(anchoTela - m.ancho, pieza.x));
  pieza.y = Math.max(0, Math.min(altoCanvasCm - m.alto, pieza.y));

  dibujarPieza(pieza);
  actualizarSeleccionUI();
  medirDesperdicio();
}

function actualizarEtiquetasRollo() {
  document.getElementById("etiqueta-rollo").textContent = `Rollo de tela: ${anchoTela} cm de ancho`;
  document.getElementById("etiqueta-rollo-max").textContent = `${anchoTela} cm`;
}

// Arrastre con Pointer Events (funciona con mouse y pantalla táctil)
svg.addEventListener("pointerdown", (evento) => {
  const grupo = evento.target.closest(".pieza-patron");
  if (!grupo) return;

  const id = grupo.dataset.id;
  const pieza = piezasEstado.find((p) => p.id === id);
  if (!pieza) return;

  seleccionarPieza(id);

  // Subimos la pieza al frente visualmente (seguro porque buscamos por data-id)
  capaPiezas.appendChild(grupo);
  grupo.focus();

  const cursorCm = obtenerCoordenadasCm(evento);
  arrastre = {
    id,
    offsetX: cursorCm.x - pieza.x,
    offsetY: cursorCm.y - pieza.y
  };

  svg.setPointerCapture(evento.pointerId);
});

svg.addEventListener("pointermove", (evento) => {
  if (!arrastre) return;
  const pieza = piezasEstado.find((p) => p.id === arrastre.id);
  if (!pieza) return;

  const cursorCm = obtenerCoordenadasCm(evento);
  const m = obtenerMedidasActuales(pieza);

  // Redondeamos a 1 cm y evitamos que se salga fuera del SVG completo
  pieza.x = Math.max(0, Math.min(anchoTela - m.ancho, Math.round(cursorCm.x - arrastre.offsetX)));
  pieza.y = Math.max(0, Math.min(altoCanvasCm - m.alto, Math.round(cursorCm.y - arrastre.offsetY)));

  dibujarPieza(pieza);
  medirDesperdicio();
});

svg.addEventListener("pointerup", () => {
  arrastre = null;
});

svg.addEventListener("pointercancel", () => {
  arrastre = null;
});

// Controles por teclado: flechas mueven 1 cm, tecla R gira 90°
document.addEventListener("keydown", (evento) => {
  if (!idSeleccionada) return;
  // Evitar interferir si el usuario está escribiendo en un input numérico
  if (evento.target.tagName === "INPUT") return;

  const pieza = piezasEstado.find((p) => p.id === idSeleccionada);
  if (!pieza) return;

  if (evento.key === "r" || evento.key === "R") {
    girarPiezaSeleccionada();
    evento.preventDefault();
    return;
  }

  const pasos = {
    ArrowLeft: [-1, 0],
    ArrowRight: [1, 0],
    ArrowUp: [0, -1],
    ArrowDown: [0, 1]
  }[evento.key];

  if (pasos) {
    const m = obtenerMedidasActuales(pieza);
    pieza.x = Math.max(0, Math.min(anchoTela - m.ancho, pieza.x + pasos[0]));
    pieza.y = Math.max(0, Math.min(altoCanvasCm - m.alto, pieza.y + pasos[1]));
    dibujarPieza(pieza);
    medirDesperdicio();
    evento.preventDefault();
  }
});

// Botones de ancho del rollo
botonesAncho.forEach((btn) => {
  btn.addEventListener("click", () => {
    anchoTela = parseInt(btn.dataset.ancho, 10);
    inputAnchoTela.value = anchoTela;
    botonesAncho.forEach((b) => b.classList.remove("activo"));
    btn.classList.add("activo");
    inicializarMesa(true);
  });
});

inputAnchoTela.addEventListener("change", () => {
  anchoTela = Math.max(90, Math.min(200, parseInt(inputAnchoTela.value, 10) || 150));
  inputAnchoTela.value = anchoTela;
  botonesAncho.forEach((b) => {
    b.classList.toggle("activo", parseInt(b.dataset.ancho, 10) === anchoTela);
  });
  inicializarMesa(true);
});

// Botones de cambio de prenda
btnPrendaPolera.addEventListener("click", () => {
  prendaActual = "polera";
  btnPrendaPolera.classList.add("activo");
  btnPrendaVestido.classList.remove("activo");
  inicializarMesa(true);
});

btnPrendaVestido.addEventListener("click", () => {
  prendaActual = "vestido";
  btnPrendaVestido.classList.add("activo");
  btnPrendaPolera.classList.remove("activo");
  inicializarMesa(true);
});

btnOptimizar.addEventListener("click", optimizarAcomodo);
btnGirar.addEventListener("click", girarPiezaSeleccionada);
btnReiniciar.addEventListener("click", () => inicializarMesa(true));

// Arranque inicial
inicializarMesa(true);
