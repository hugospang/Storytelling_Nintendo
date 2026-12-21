/* =========================================================
   script.js · Nintendo, una historia en consolas
   GSAP + ScrollTrigger + Lenis + model-viewer
   Docs: https://gsap.com/docs/v3/Plugins/ScrollTrigger/
   ========================================================= */

// Truco: abre index.html?marcadores y verás los marcadores de inicio y fin
const verMarcadores = window.location.search.includes("marcadores");

// ¿El sistema pide "reducir movimiento"?
const reducirMovimiento = window.matchMedia(
  "(prefers-reduced-motion: reduce)",
).matches;

/* ---------- 0 · PREPARAR: plugin y Lenis sincronizado con ScrollTrigger ---------- */
gsap.registerPlugin(ScrollTrigger);

const lenis = new Lenis({
  anchors: true, // los enlaces del menú bajan suave hasta su sección
});

lenis.on("scroll", ScrollTrigger.update); // cada vez que Lenis mueve la página, ScrollTrigger se entera
gsap.ticker.add(function (tiempo) {
  lenis.raf(tiempo * 1000); // GSAP cuenta en segundos y Lenis en milisegundos
});
gsap.ticker.lagSmoothing(0);

/* ---------- 0.1 · PANTALLA DE CARGA ----------
   Bloqueamos el scroll hasta que se ve el logo en 3D.
   model-viewer avisa con eventos: "progress", "load" y "error" */
const cargaWeb = document.querySelector("#carga-web");
const cargaRelleno = document.querySelector("#carga-web-relleno");
const cargaPorcentaje = document.querySelector("#carga-web-porcentaje");
const logo = document.querySelector("#logo-3d");

let webLista = false;
let intro = null; // la crea animarPagina(): con movimiento reducido no hay intro

lenis.stop();

logo.addEventListener("progress", function (evento) {
  const porcentaje = Math.round(evento.detail.totalProgress * 100);
  cargaRelleno.style.width = porcentaje + "%";
  cargaPorcentaje.textContent = porcentaje;
});

logo.addEventListener("load", empezar);
logo.addEventListener("error", empezar); // si el modelo falla, la web se abre igual
setTimeout(empezar, 12000); // y si la conexión es muy lenta, no esperamos más de 12 s

function empezar() {
  if (webLista) {
    return; // solo la primera vez
  }
  webLista = true;

  cargaWeb.classList.add("oculta");
  lenis.start();
  ScrollTrigger.refresh(); // recalcula posiciones con todo ya cargado

  if (intro) {
    intro.play();
  }
}

/* ---------- 0.2 · CARGA DE LOS VISORES 3D ----------
   Cada consola se descarga al acercarnos a ella y enseña su propia barra */
document.querySelectorAll(".visor").forEach(function (visor) {
  const carga = visor.querySelector(".visor-carga");
  const relleno = visor.querySelector(".visor-relleno");
  const porcentaje = visor.querySelector(".visor-porcentaje");

  visor.addEventListener("progress", function (evento) {
    const progreso = Math.round(evento.detail.totalProgress * 100);
    relleno.style.width = progreso + "%";
    porcentaje.textContent = progreso;
  });

  visor.addEventListener("load", function () {
    carga.classList.add("oculta");
  });

  visor.addEventListener("error", function () {
    carga.textContent = "No se ha podido cargar el modelo 3D.";
  });
});

/* ---------- 1 · MENÚ MÓVIL ----------
   Seleccionar, escuchar y cambiar: abre y cierra el menú poniendo y quitando "hidden" */
const botonMenu = document.querySelector("#boton-menu");
const menu = document.querySelector("#menu");
const enlacesMenu = document.querySelectorAll("#menu a");

function cerrarMenu() {
  menu.classList.add("hidden");
  botonMenu.setAttribute("aria-expanded", "false");
  botonMenu.textContent = "Menú";
}

botonMenu.addEventListener("click", function () {
  menu.classList.toggle("hidden");

  const estaAbierto = !menu.classList.contains("hidden");
  botonMenu.setAttribute("aria-expanded", estaAbierto);
  botonMenu.textContent = estaAbierto ? "Cerrar" : "Menú";
});

// Al pulsar un enlace, el menú se cierra (y Lenis baja suave hasta la sección)
enlacesMenu.forEach(function (enlace) {
  enlace.addEventListener("click", cerrarMenu);
});

// Con la tecla Escape también se cierra
document.addEventListener("keydown", function (evento) {
  if (evento.key === "Escape") {
    cerrarMenu();
  }
});

if (reducirMovimiento) {
  // Sin animaciones: quitamos la clase .js y la web se ve "normal"
  document.documentElement.classList.remove("js");
} else {
  animarPagina();
}

function animarPagina() {
  /* ---------- 2 · BARRA DE PROGRESO: scrub de toda la página ----------
     Con steps() avanza a saltos en lugar de suave */
  gsap.to(".barra-progreso", {
    scaleX: 1,
    ease: "steps(40)",
    scrollTrigger: {
      start: 0, // desde arriba del todo
      end: "max", // hasta abajo del todo
      scrub: 0.3,
    },
  });

  /* ---------- 3 · INTRO: se enciende la tele ----------
     Timeline en pausa: la lanza empezar() cuando termina la carga */
  gsap.set(".portada", { clipPath: "inset(49.8% 0% 49.8% 0%)" }); // apagada hasta que empiece

  intro = gsap.timeline({
    paused: true,
    defaults: { duration: 0.8, ease: "power3.out" },
  });

  intro
    .fromTo(
      ".portada",
      { clipPath: "inset(49.8% 0% 49.8% 0%)" }, // una línea en el centro...
      {
        clipPath: "inset(0% 0% 0% 0%)", // ...que se abre a toda la pantalla
        duration: 0.7,
        ease: "power4.inOut",
      },
      0.3,
    )
    .from(".portada-logo", { autoAlpha: 0, duration: 0.4 }, "-=0.2")
    .from(".portada .linea-texto", { yPercent: 110, stagger: 0.12 }, "<")
    .from(".portada-sub", { autoAlpha: 0, y: 20, stagger: 0.15 }, "-=0.4");

  /* ---------- 4 · PORTADA: pin + scrub ----------
     El logo da una vuelta mientras bajas. GSAP cambia un número (el ángulo) y
     en cada paso se lo damos a la cámara del modelo. */
  const giroLogo = { angulo: 0 };

  const portada = gsap.timeline({
    defaults: { ease: "none" },
    scrollTrigger: {
      trigger: ".portada",
      start: "top top",
      end: "+=100%", // durante una pantalla de scroll
      pin: true,
      scrub: 1,
      invalidateOnRefresh: true, // recalcular al cambiar el tamaño de la ventana
      markers: verMarcadores,
    },
  });

  portada
    .to(giroLogo, {
      angulo: 360,
      duration: 1,
      onUpdate: function () {
        // cameraOrbit = giro horizontal, giro vertical y distancia
        logo.cameraOrbit = giroLogo.angulo + "deg 90deg auto";
      },
    })
    .to(".portada-textos", { autoAlpha: 0, y: -40, duration: 0.4 }, 0)
    .to(
      ".portada-logo",
      {
        // baja hacia el centro, al hueco que deja el texto
        y: function () {
          return window.innerHeight * 0.16;
        },
        scale: 1.15,
        duration: 1,
      },
      0,
    )
    .to(".portada", { backgroundColor: "#ede4d6", duration: 0.5 }, 0.5);

  /* ---------- 5 · 1889, LAS CARTAS: pin + scrub ----------
     La baraja empieza junta y boca abajo. Se reparte y cada carta se da la
     vuelta: se estrecha (scaleX: 0), quitamos el dorso y se vuelve a abrir. */
  gsap.set(".paso", { autoAlpha: 0 });
  gsap.set(".paso:first-child", { autoAlpha: 1 });

  const cartas = gsap.timeline({
    defaults: { duration: 1, ease: "power1.inOut" },
    scrollTrigger: {
      trigger: ".origenes-escena",
      start: "top top",
      end: "+=250%",
      pin: true,
      scrub: 1,
      markers: verMarcadores,
    },
  });

  cartas
    // Se reparten
    .from(".carta-1", { xPercent: 120, rotation: -6 }, 0)
    .from(".carta-3", { xPercent: -120, rotation: 6 }, 0)
    // Cambia el texto
    .to(".paso:nth-child(1)", { autoAlpha: 0, y: -20, duration: 0.4 }, 1)
    .fromTo(
      ".paso:nth-child(2)",
      { autoAlpha: 0, y: 20 },
      { autoAlpha: 1, y: 0, duration: 0.4 },
      1.4,
    )
    // Se dan la vuelta, una detrás de otra
    .to(".carta", { scaleX: 0, duration: 0.4, stagger: 0.5 }, 1.4)
    .to(".carta-dorso", { autoAlpha: 0, duration: 0.01, stagger: 0.5 }, 1.8)
    .to(".carta", { scaleX: 1, duration: 0.4, stagger: 0.5 }, 1.81)
    // Último texto, y las cartas se abren en abanico
    .to(".paso:nth-child(2)", { autoAlpha: 0, y: -20, duration: 0.4 }, 3.6)
    .fromTo(
      ".paso:nth-child(3)",
      { autoAlpha: 0, y: 20 },
      { autoAlpha: 1, y: 0, duration: 0.4 },
      4,
    )
    .to(".carta-1", { rotation: -8, y: 16 }, 3.8)
    .to(".carta-3", { rotation: 8, y: 16 }, 3.8)
    // Una pausa para leer antes de soltar la sección
    .to({}, { duration: 0.8 });

  /* ---------- 6 · 1980, GAME & WATCH: pin + scrub ----------
     La bola no se desplaza: encendemos un segmento y apagamos el anterior */
  const visorGw = document.querySelector("#gw-3d");
  const giroGw = { angulo: -40 };

  gsap.set(".gw-texto", { autoAlpha: 0 });
  gsap.set(".gw-texto:first-child", { autoAlpha: 1 });

  const gameWatch = gsap.timeline({
    defaults: { duration: 0.4, ease: "none" },
    scrollTrigger: {
      trigger: ".gw-escena",
      start: "top top",
      end: "+=250%",
      pin: true,
      scrub: 1,
      markers: verMarcadores,
    },
  });

  gameWatch
    // La consola se gira hacia nosotros durante todo el tramo
    .to(
      giroGw,
      {
        angulo: 25,
        duration: 4.4,
        onUpdate: function () {
          visorGw.cameraOrbit = giroGw.angulo + "deg 80deg 72%";
        },
      },
      0,
    )
    // Los textos se turnan
    .to(".gw-texto:nth-child(1)", { autoAlpha: 0, y: -20 }, 0.8)
    .fromTo(
      ".gw-texto:nth-child(2)",
      { autoAlpha: 0, y: 20 },
      { autoAlpha: 1, y: 0 },
      1.2,
    )
    .to(".gw-texto:nth-child(2)", { autoAlpha: 0, y: -20 }, 2.4)
    .fromTo(
      ".gw-texto:nth-child(3)",
      { autoAlpha: 0, y: 20 },
      { autoAlpha: 1, y: 0 },
      2.8,
    );

  // La bola va y vuelve: cada segmento se enciende 0.3 y se apaga de golpe
  const bolas = gsap.utils.toArray(".gw-bola");
  const recorridoBola = [0, 1, 2, 3, 4, 5, 6, 5, 4, 3, 2, 1, 0];

  recorridoBola.forEach(function (posicion, paso) {
    gameWatch
      .set(bolas[posicion], { opacity: 1 }, 0.1 + paso * 0.33)
      .set(bolas[posicion], { opacity: 0.12 }, 0.1 + (paso + 1) * 0.33);
  });

  /* ---------- 7 · 1983, NES: pin + scrub ----------
     Empieza a oscuras con el "game over". Se hace la luz, aparece la consola,
     gira 360 grados y van entrando los datos. */
  const visorNes = document.querySelector("#nes-3d");
  const ventas = document.querySelector("#nes-ventas");
  const giroNes = { angulo: 0 };
  const contadorNes = { valor: 0 };

  gsap.set(".nes-escena", { backgroundColor: "#16171d" });
  gsap.set("#nes-titulo", { color: "#ffffff" });

  const nes = gsap.timeline({
    defaults: { duration: 0.6, ease: "none" },
    scrollTrigger: {
      trigger: ".nes-escena",
      start: "top top",
      end: "+=300%",
      pin: true,
      scrub: 1,
      markers: verMarcadores,
    },
  });

  nes
    .to(".nes-crisis", { autoAlpha: 0, y: -60 }, 0.6)
    .to(".nes-escena", { backgroundColor: "#ffffff" }, 1)
    .to("#nes-titulo", { color: "#16171d" }, 1)
    .from(".nes-visor", { autoAlpha: 0, y: 120 }, 1.2)
    .to(
      giroNes,
      {
        angulo: 360,
        duration: 3,
        onUpdate: function () {
          visorNes.cameraOrbit = giroNes.angulo + "deg 70deg 65%";
        },
      },
      1.2,
    )
    .from(".nes-dato", { autoAlpha: 0, y: 40, duration: 0.4, stagger: 0.7 }, 1.8)
    // Las ventas cuentan desde 0, con coma decimal
    .to(
      contadorNes,
      {
        valor: 61.9,
        duration: 0.8,
        onUpdate: function () {
          ventas.textContent = contadorNes.valor.toFixed(1).replace(".", ",");
        },
      },
      3.2,
    )
    // Una pausa para leer antes de soltar la sección
    .to({}, { duration: 0.6 });

  /* ---------- 8 · 1989, EN EL BOLSILLO: pin + scrub ----------
     Zoom a la pantalla de la Game Boy. Cuando el verde lo llena todo,
     enseñamos .gb-pantalla y empiezan a caer las piezas. */
  const visorGb = document.querySelector("#gb-3d");
  const giroGb = { angulo: -50 };

  gsap.set(".gb-pantalla", { autoAlpha: 0 });

  const gameBoy = gsap.timeline({
    defaults: { duration: 0.6, ease: "none" },
    scrollTrigger: {
      trigger: ".gb-escena",
      start: "top top",
      end: "+=350%",
      pin: true,
      scrub: 1,
      invalidateOnRefresh: true,
      markers: verMarcadores,
    },
  });

  gameBoy
    // Se pone de frente
    .to(giroGb, {
      angulo: 0,
      duration: 1,
      onUpdate: function () {
        visorGb.cameraOrbit = giroGb.angulo + "deg 90deg 110%";
      },
    })
    // Zoom hacia la pantalla (transformOrigin: el punto que se queda quieto)
    .to(".gb-fuera", { autoAlpha: 0 }, 1.1)
    .to(
      ".gb-visor",
      {
        scale: 11.5,
        transformOrigin: "50% 31%",
        // y baja un poco, para que la pantalla quede en el centro
        y: function () {
          return window.innerHeight * 0.15;
        },
        duration: 1.2,
        ease: "power2.in",
      },
      1.1,
    )
    .to(".gb-pantalla", { autoAlpha: 1, duration: 0.3 }, 2.05)
    .from(".gb-dentro", { autoAlpha: 0, y: 40 }, 2.4)
    // Las piezas caen a saltos, como en el juego
    .from(
      ".pieza",
      { y: -20, duration: 0.8, ease: "steps(14)", stagger: 0.25 },
      2.4,
    )
    // Una pausa para leer antes de soltar la sección
    .to({}, { duration: 0.4 });

  // Game Boy Color y Advance SP giran mientras cruzan la pantalla (sin pin)
  gsap.utils.toArray(".heredera-visor").forEach(function (visor) {
    const giro = { angulo: -50 };

    gsap.to(giro, {
      angulo: 30,
      ease: "none",
      onUpdate: function () {
        visor.cameraOrbit = giro.angulo + "deg 80deg auto";
      },
      scrollTrigger: {
        trigger: visor,
        start: "top bottom",
        end: "bottom top",
        scrub: 1,
        markers: verMarcadores,
      },
    });
  });

  /* ---------- 9 · 1990, MÁS POTENCIA: scroll horizontal ----------
     La escena se queda fija y movemos la tira hacia la izquierda.
     xPercent es un % del ancho de la tira: un panel es un tercio. */
  const consolasBits = gsap.utils.toArray(".bits-visor");
  const monedas = gsap.utils.toArray(".bits-moneda");

  // Las tres consolas se descargan al acercarnos, aunque dos aún no se vean
  ScrollTrigger.create({
    trigger: "#bits",
    start: "top bottom",
    onEnter: function () {
      consolasBits.forEach(function (visor) {
        visor.loading = "eager";
      });
    },
  });

  const bits = gsap.timeline({
    defaults: { duration: 1, ease: "power1.inOut" },
    scrollTrigger: {
      trigger: ".bits-escena",
      start: "top top",
      end: "+=400%",
      pin: true,
      scrub: 1,
      markers: verMarcadores,
    },
  });

  bits
    // Pausa en Super Nintendo y pasamos a Nintendo 64
    .to(".bits-tira", { xPercent: -100 / 3 }, 0.8)
    // Pausa en Nintendo 64 y pasamos a GameCube
    .to(".bits-tira", { xPercent: -200 / 3 }, 2.6)
    // La pausa de GameCube, antes de soltar la sección
    .to({}, { duration: 0.8 }, 3.6);

  // Cada moneda gira sobre sí misma cuando llega su panel, como en los juegos
  monedas.forEach(function (moneda, i) {
    bits.from(moneda, { scaleX: 0, duration: 0.5, ease: "none" }, i * 1.8);
  });

  // Cada consola gira mientras su panel cruza la pantalla
  consolasBits.forEach(function (visor, i) {
    const giro = { angulo: -40 };

    bits.to(
      giro,
      {
        angulo: 40,
        duration: 2.2,
        ease: "none",
        onUpdate: function () {
          visor.cameraOrbit = giro.angulo + "deg 65deg 110%";
        },
      },
      // La primera empieza en 0; las demás, cuando asoman
      Math.max(0, i * 1.8 - 0.8),
    );
  });

  /* ---------- 10 · 2004, DOS PANTALLAS: tapa, lápiz y 3D ---------- */
  const visorDs = document.querySelector("#ds-3d");
  const visor3ds = document.querySelector("#tresds-3d");
  const giroDs = { angulo: -40 };
  const giro3ds = { angulo: 30 };

  // La pantalla de arriba se abre como una tapa mientras llega la sección
  gsap.from(".ds-arriba", {
    rotationX: -100,
    transformPerspective: 1200,
    transformOrigin: "50% 100%",
    ease: "none",
    scrollTrigger: {
      trigger: "#ds",
      start: "top 70%",
      end: "top top",
      scrub: 1,
      markers: verMarcadores,
    },
  });

  // El trazo mide 1 (pathLength) y empieza escondido
  gsap.set(".ds-estrella", {
    strokeDasharray: "1 2",
    strokeDashoffset: 1,
    fillOpacity: 0,
  });

  const dosPantallas = gsap.timeline({
    defaults: { duration: 0.4, ease: "none" },
    scrollTrigger: {
      trigger: ".ds-escena",
      start: "top top",
      end: "+=350%",
      pin: true,
      scrub: 1,
      markers: verMarcadores,
    },
  });

  dosPantallas
    .to(giroDs, {
      angulo: 25,
      duration: 2.2,
      onUpdate: function () {
        visorDs.cameraOrbit = giroDs.angulo + "deg 70deg 105%";
      },
    })
    .to(".ds-estrella", { strokeDashoffset: 0, duration: 1.5 }, 0.1);

  // El lápiz va de punta en punta. Las cinco líneas miden lo mismo,
  // así que cada una dura una quinta parte del trazo (1.5 / 5 = 0.3)
  const puntas = [
    { x: 76.5, y: 88.4 },
    { x: 7.2, y: 38.1 },
    { x: 92.8, y: 38.1 },
    { x: 23.5, y: 88.4 },
    { x: 50, y: 7 },
  ];
  puntas.forEach(function (punta, i) {
    dosPantallas.to(
      ".ds-lapiz",
      { x: punta.x, y: punta.y, duration: 0.3 },
      0.1 + i * 0.3,
    );
  });

  dosPantallas
    .to(".ds-estrella", { fillOpacity: 1, duration: 0.2 }, 1.6)
    // Cambio de partida: sale la DS y entra la 3DS
    .to(".ds-uno", { autoAlpha: 0 }, 2.2)
    .from(".ds-dos", { autoAlpha: 0 }, 2.5)
    // La roja y la azul se juntan: aparece el efecto 3D
    .from(".tres-d-copia.text-mario", { x: -40, duration: 1 }, 2.6)
    .from(".tres-d-copia.text-joycon", { x: 40, duration: 1 }, 2.6)
    // La consola crece hasta salirse de la pantalla
    .fromTo(visor3ds, { scale: 0.5 }, { scale: 1, duration: 1.2 }, 2.6)
    .to(
      giro3ds,
      {
        angulo: -25,
        duration: 1.4,
        onUpdate: function () {
          visor3ds.cameraOrbit = giro3ds.angulo + "deg 70deg 85%";
        },
      },
      2.6,
    )
    // Una pausa para leer antes de soltar la sección
    .to({}, { duration: 0.4 });

  /* ---------- 11 · TEXTOS QUE APARECEN: toggleActions ----------
     Cualquier elemento con la clase .aparecer entra al verse en pantalla */
  gsap.utils.toArray(".aparecer").forEach(function (elemento) {
    gsap.from(elemento, {
      y: 50,
      autoAlpha: 0,
      duration: 0.8,
      ease: "power3.out",
      scrollTrigger: {
        trigger: elemento,
        start: "top 85%",
        // al entrar, al salir por arriba, al volver a entrar, al salir por abajo
        toggleActions: "play none none reverse",
        markers: verMarcadores,
      },
    });
  });
}
