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
  smoothWheel: !reducirMovimiento,
  // Los enlaces del menú bajan suave hasta su sección (o saltan, con movimiento reducido)
  anchors: reducirMovimiento ? { immediate: true } : true,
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
let irAlAncla = null; // solo si se abre la web con un enlace directo a una Switch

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
  lenis.resize(); // y Lenis vuelve a medir la página, que ahora es más larga

  if (intro) {
    intro.play();
  }

  if (irAlAncla) {
    irAlAncla();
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

/* ---------- 0.3 · CÁMARA DE LOS VISORES 3D ----------
   Coloca la cámara: giro horizontal, giro vertical y distancia (en %).
   El 100 % es la distancia a la que model-viewer calcula que cabe entera; con
   menos se ve más grande. Si el hueco es más alto que ancho, la consola tocaría
   los lados al girar: en ese caso nunca nos acercamos más del 100 %. */
function colocarCamara(visor, angulo, altura, distancia) {
  if (visor.clientWidth < visor.clientHeight) {
    distancia = Math.max(distancia, 100);
  }
  visor.cameraOrbit = angulo + "deg " + altura + "deg " + distancia + "%";
}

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
  empezar(); // no hay pantalla de carga: el scroll funciona desde el principio
} else {
  animarPagina();
}

function animarPagina() {
  /* ---------- 2 · INTRO: se enciende la tele ----------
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

  /* ---------- 3 · PORTADA: pin + scrub ----------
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

  /* ---------- 4 · 1889, LAS CARTAS: pin + scrub ----------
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

  /* ---------- 5 · 1980, GAME & WATCH: pin + scrub ----------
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
          colocarCamara(visorGw, giroGw.angulo, 80, 82);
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

  /* ---------- 6 · 1983, NES: pin + scrub ----------
     Empieza a oscuras con el "game over". Se hace la luz, aparece la consola,
     gira 360 grados y van entrando los datos. */
  const visorNes = document.querySelector("#nes-3d");
  const ventas = document.querySelector("#nes-ventas");
  // La distancia es la de la cámara: cuanto menor, más grande se ve la consola
  const giroNes = { angulo: 0, distancia: 100 };
  const contadorNes = { valor: 0 };

  const girarNes = function () {
    colocarCamara(visorNes, giroNes.angulo, 70, giroNes.distancia);
  };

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
    // Da la vuelta entera de lejos, para que no se corte...
    .to(giroNes, { angulo: 360, duration: 2.4, onUpdate: girarNes }, 1.2)
    // ...y al quedar de frente se acerca
    .to(
      giroNes,
      { distancia: 72, duration: 0.8, ease: "power1.out", onUpdate: girarNes },
      3.4,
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

  /* ---------- 7 · 1989, EN EL BOLSILLO: pin + scrub ----------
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
        visorGb.cameraOrbit = giroGb.angulo + "deg 90deg 100%";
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

  /* ---------- 8 · 1990, MÁS POTENCIA: scroll horizontal ----------
     La escena se queda fija y movemos la tira hacia la izquierda.
     xPercent es un % del ancho de la tira: un panel es un tercio. */
  const consolasBits = gsap.utils.toArray(".bits-visor");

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

  // La Nintendo 64 es muy ancha: se acerca todo lo que deja su hueco (de 100 a
  // 82) y en los huecos altos y estrechos se aleja un poco para no cortarse
  const distanciaN64 = function (visor) {
    const proporcion = visor.clientWidth / visor.clientHeight;
    return proporcion < 1
      ? 106
      : gsap.utils.clamp(82, 100, 107 / proporcion);
  };

  consolasBits.forEach(function (visor, i) {
    const giro = { angulo: -35 };
    // Momento en el que su panel ya está quieto en pantalla
    const llegada = i * 1.8;

    const girar = function () {
      const distancia = visor.id === "n64-3d" ? distanciaN64(visor) : 100;
      colocarCamara(visor, giro.angulo, 65, distancia);
    };

    // Las que vienen de fuera dan casi una vuelta mientras entran
    if (i > 0) {
      giro.angulo = -330;
      bits.to(
        giro,
        { angulo: -35, ease: "power1.out", onUpdate: girar },
        llegada - 1,
      );
    }

    // Ya paradas, giran despacio para verlas por los dos lados
    bits.to(
      giro,
      { angulo: 35, duration: 0.8, ease: "none", onUpdate: girar },
      llegada,
    );
  });

  /* ---------- 9 · 2004, DOS PANTALLAS: pin + scrub ----------
     La DS gira hasta quedar de espaldas. Ahí la cambiamos por la 3DS,
     que termina la vuelta. El ojo lo ve como una transformación. */
  const visorDs = document.querySelector("#ds-3d");
  const visor3ds = document.querySelector("#tresds-3d");
  const textosDs = gsap.utils.toArray(".ds-texto");
  const giroDs = { angulo: -35 };
  const giro3ds = { angulo: -180 };

  const girarDs = function () {
    colocarCamara(visorDs, giroDs.angulo, 70, 100);
  };
  const girar3ds = function () {
    colocarCamara(visor3ds, giro3ds.angulo, 70, 112);
  };

  gsap.set([visor3ds, textosDs[1]], { autoAlpha: 0 });
  // El trazo mide 1 (pathLength) y empieza escondido
  gsap.set(".ds-trazo", { strokeDasharray: "1 2", strokeDashoffset: 1 });

  const dosPantallas = gsap.timeline({
    defaults: { duration: 0.4, ease: "none" },
    scrollTrigger: {
      trigger: ".ds-escena",
      start: "top top",
      end: "+=300%",
      pin: true,
      scrub: 1,
      markers: verMarcadores,
    },
  });

  dosPantallas
    // Nintendo DS: gira despacio mientras el lápiz rodea la palabra "tocar"
    .to(giroDs, { angulo: 15, duration: 1, onUpdate: girarDs }, 0)
    .to(".ds-trazo", { strokeDashoffset: 0, duration: 0.5 }, 0.2)
    // Acelera hasta darnos la espalda
    .to(textosDs[0], { autoAlpha: 0, y: -40, duration: 0.3 }, 1.1)
    .to(
      giroDs,
      { angulo: 180, duration: 0.6, ease: "power1.in", onUpdate: girarDs },
      1,
    )
    // El cambio
    .to(visor3ds, { autoAlpha: 1, duration: 0.05 }, 1.6)
    .to(visorDs, { autoAlpha: 0, duration: 0.05 }, 1.62)
    // Nintendo 3DS: termina la vuelta y frena
    .to(
      giro3ds,
      { angulo: -15, duration: 0.6, ease: "power1.out", onUpdate: girar3ds },
      1.65,
    )
    .fromTo(
      textosDs[1],
      { autoAlpha: 0, y: 40 },
      { autoAlpha: 1, y: 0, duration: 0.3 },
      1.8,
    )
    // El año se ve doble hasta que la roja y la azul se juntan
    .from(".ds-copia.text-mario", { x: -24, duration: 0.7 }, 1.8)
    .from(".ds-copia.text-joycon", { x: 24, duration: 0.7 }, 1.8)
    .to(giro3ds, { angulo: 25, duration: 0.8, onUpdate: girar3ds }, 2.25);

  /* ---------- 10 · 2006, WII: pin + scrub ----------
     Cada texto entra con el gesto de un golpe de tenis: gira desde abajo,
     se pasa un poco y vuelve. La consola y sus mandos giran a la vez. */
  const visorWii = document.querySelector("#wii-3d");
  const textosWii = gsap.utils.toArray(".wii-texto");
  const giroWii = { angulo: -40 };

  const girarWii = function () {
    colocarCamara(visorWii, giroWii.angulo, 75, 97);
  };

  const wii = gsap.timeline({
    defaults: { duration: 0.6, ease: "none" },
    scrollTrigger: {
      trigger: ".wii-escena",
      start: "top top",
      end: "+=490%",
      pin: true,
      scrub: 1,
      markers: verMarcadores,
    },
  });

  textosWii.forEach(function (texto, i) {
    // Cada texto tiene 1.6 de timeline: el golpe y un rato para leer
    const inicio = i * 1.6;

    if (i > 0) {
      // Sale el texto anterior...
      wii.to(
        textosWii[i - 1],
        { autoAlpha: 0, x: -200, duration: 0.3, ease: "power2.in" },
        inicio - 0.3,
      );
      // ...y entra el siguiente
      wii.from(
        texto,
        {
          autoAlpha: 0,
          y: 60,
          rotation: 30,
          transformOrigin: "0% 0%",
          ease: "back.out(2)",
        },
        inicio,
      );
      // El golpe: una vuelta rápida que la deja otra vez de frente
      wii.to(
        giroWii,
        {
          angulo: "+=320",
          duration: 0.8,
          ease: "power2.inOut",
          onUpdate: girarWii,
        },
        inicio - 0.3,
      );
    }
    // Mientras se lee, gira despacio
    wii.to(
      giroWii,
      { angulo: "+=40", duration: 0.8, onUpdate: girarWii },
      inicio + 0.5,
    );
  });

  // Al final sale todo y solo queda el fondo azul
  wii
    .to(
      ["#wii-titulo", textosWii[2]],
      { autoAlpha: 0, x: -200, duration: 0.5, ease: "power2.in" },
      4.5,
    )
    .to(visorWii, { scale: 0, duration: 0.6, ease: "back.in(1.4)" }, 4.5)
    .to({}, { duration: 1.2 }); // el resto es la transición a 2017

  /* ---------- 10.1 · DE WII A SWITCH: el azul se convierte en un mando ----------
     La pantalla azul se recorta hasta quedar justo encima del mando del "20" */
  const escenaWii = document.querySelector(".wii-escena");
  const mandoAzul = document.querySelector("#switch-titulo .mando-izquierdo");
  const recorte = { avance: 0 }; // 0 = pantalla entera, 1 = el mando

  const recortarWii = function () {
    // Medimos el mando en cada paso: así acierta en cualquier pantalla
    const caja = mandoAzul.getBoundingClientRect();
    const esquina = parseFloat(getComputedStyle(mandoAzul).borderTopLeftRadius);
    const arriba = caja.top * recorte.avance;
    const derecha = (escenaWii.clientWidth - caja.right) * recorte.avance;
    const abajo = (escenaWii.clientHeight - caja.bottom) * recorte.avance;
    const izquierda = caja.left * recorte.avance;
    // Las esquinas se redondean el triple de rápido, para que parezca ya un mando
    const radio = esquina * Math.min(recorte.avance * 3, 1);

    escenaWii.style.clipPath =
      "inset(" +
      arriba + "px " + derecha + "px " + abajo + "px " + izquierda + "px" +
      " round " + radio + "px 0 0 " + radio + "px)";
  };

  gsap
    .timeline({
      defaults: { ease: "none" },
      scrollTrigger: {
        trigger: ".duo-escena",
        start: "top top",
        end: "+=100%",
        scrub: 1,
        markers: verMarcadores,
      },
    })
    .to(recorte, {
      avance: 1,
      duration: 0.6,
      ease: "power2.inOut",
      onUpdate: recortarWii,
    })
    // Ya tiene la forma del mando: se va y deja ver el "20"
    .to(escenaWii, { autoAlpha: 0, duration: 0.1 })
    // El 17 cae y encaja con el 20, como un mando en la consola
    .from(
      "#switch-titulo .mando-derecho",
      { yPercent: -140, duration: 0.4, ease: "bounce.out" },
      0.55,
    );

  /* ---------- 11 · 2017 y 2025, DE SWITCH A SWITCH 2: scroll horizontal ----------
     Una sola timeline: Switch, la tira se mueve de lado y Switch 2 */
  const visorSwitch = document.querySelector("#switch-3d");
  const visorSwitch2 = document.querySelector("#switch2-3d");
  const textosSwitch = gsap.utils.toArray(".switch-texto");
  const textosSwitch2 = gsap.utils.toArray(".switch2-texto");

  // "lejos": cuánto se aleja la cámara en las vueltas (en negativo, se acerca)
  const giroSwitch = { angulo: -35, altura: 75, lejos: 0 };
  // Switch 2 empieza vista desde arriba: solo se ve el canto
  const giroSwitch2 = { angulo: 0, altura: 4, lejos: 0 };

  // En pantallas apaisadas sobra sitio a los lados y la cámara se acerca más.
  // Se pregunta en cada paso: así acierta aunque se gire el móvil
  const apaisada = window.matchMedia("(min-aspect-ratio: 5/4)");

  // La misma distancia para las dos: así se ven igual de grandes
  const girarConsola = function (visor, giro) {
    const distancia = apaisada.matches ? 65 + giro.lejos : 100;
    colocarCamara(visor, giro.angulo, giro.altura, distancia);
  };
  const girarSwitch = function () {
    girarConsola(visorSwitch, giroSwitch);
  };
  const girarSwitch2 = function () {
    girarConsola(visorSwitch2, giroSwitch2);
  };
  girarSwitch();
  girarSwitch2();
  apaisada.addEventListener("change", function () {
    girarSwitch();
    girarSwitch2();
  });

  // Switch 2 está fuera de la pantalla: pedimos su modelo al acercarnos
  ScrollTrigger.create({
    trigger: "#switch",
    start: "top bottom",
    onEnter: function () {
      visorSwitch2.loading = "eager";
    },
  });

  const duo = gsap.timeline({
    defaults: { duration: 0.3, ease: "none" },
    scrollTrigger: {
      trigger: ".duo-escena",
      start: "top top",
      end: "+=850%",
      pin: true,
      scrub: 1,
      markers: verMarcadores,
    },
  });

  duo
    .addLabel("switch", 0)
    // SWITCH: gira despacio hasta mirarnos y se acerca
    .to(
      giroSwitch,
      {
        angulo: 0,
        altura: 85,
        lejos: -13,
        duration: 1,
        onUpdate: girarSwitch,
      },
      0,
    )
    // Da una vuelta entera mientras cambia el texto
    .to(
      giroSwitch,
      {
        angulo: 360,
        duration: 0.9,
        ease: "power2.inOut",
        onUpdate: girarSwitch,
      },
      1,
    )
    // Se aleja en mitad de la vuelta y regresa (yoyo), para que no se corte
    .to(
      giroSwitch,
      {
        lejos: 30,
        duration: 0.45,
        repeat: 1,
        yoyo: true,
        onUpdate: girarSwitch,
      },
      1,
    )
    .to(textosSwitch[0], { autoAlpha: 0, y: -30 }, 1.1)
    .fromTo(
      textosSwitch[1],
      { autoAlpha: 0, y: 30 },
      { autoAlpha: 1, y: 0 },
      1.5,
    )
    .to(
      giroSwitch,
      {
        angulo: 380,
        altura: 80,
        lejos: 0,
        duration: 0.9,
        onUpdate: girarSwitch,
      },
      1.9,
    )

    // LA TIRA se mueve de lado: xPercent es un % de su ancho y un panel es la mitad
    .to(
      ".duo-tira",
      { xPercent: -50, duration: 1.2, ease: "power1.inOut" },
      2.8,
    )
    // Los mandos de Switch 2 llevan imanes: las mitades del año se atraen
    .from(
      "#switch2-titulo .mando-izquierdo",
      { x: -120, duration: 0.7, ease: "power3.in" },
      3.3,
    )
    .from(
      "#switch2-titulo .mando-derecho",
      { x: 120, duration: 0.7, ease: "power3.in" },
      3.3,
    )
    .addLabel("switch2", 4)

    // SWITCH 2: se levanta hasta mirarnos y se acerca
    .to(
      giroSwitch2,
      {
        altura: 88,
        lejos: -13,
        duration: 0.9,
        ease: "power2.out",
        onUpdate: girarSwitch2,
      },
      4,
    )
    .from(textosSwitch2[0], { autoAlpha: 0, y: 30 }, 4.3)
    .to(
      giroSwitch2,
      {
        angulo: 14,
        altura: 82,
        lejos: 0,
        duration: 0.8,
        onUpdate: girarSwitch2,
      },
      4.9,
    )
    // Vuelta entera, alejándose y volviendo como la Switch
    .to(
      giroSwitch2,
      {
        angulo: 346,
        duration: 1.1,
        ease: "power2.inOut",
        onUpdate: girarSwitch2,
      },
      5.7,
    )
    .to(
      giroSwitch2,
      {
        lejos: 30,
        duration: 0.55,
        repeat: 1,
        yoyo: true,
        onUpdate: girarSwitch2,
      },
      5.7,
    )
    .to(textosSwitch2[0], { autoAlpha: 0, y: -30 }, 5.7)
    .from(textosSwitch2[1], { autoAlpha: 0, y: 30 }, 6.3)
    // Termina de frente y más cerca, con la última frase
    .to(
      giroSwitch2,
      {
        angulo: 360,
        altura: 90,
        lejos: -13,
        duration: 1.2,
        onUpdate: girarSwitch2,
      },
      6.8,
    )
    .to(textosSwitch2[1], { autoAlpha: 0, y: -30 }, 7.4)
    .from(textosSwitch2[2], { autoAlpha: 0, y: 30 }, 7.7)
    // Una pausa para leer antes de soltar la sección
    .to({}, { duration: 0.7 });

  // Todo empieza 1.2 más tarde: antes, el azul de la Wii termina de encogerse
  duo.shiftChildren(1.2, true);

  // Las dos consolas comparten escena: sus enlaces (menú y pie) van a su etiqueta
  document
    .querySelectorAll('a[href="#switch"], a[href="#switch2"]')
    .forEach(function (enlace) {
      const nombre = enlace.getAttribute("href").replace("#", "");

      enlace.addEventListener("click", function (evento) {
        evento.preventDefault();
        evento.stopPropagation(); // que Lenis no busque la sección por su cuenta
        lenis.scrollTo(duo.scrollTrigger.labelToScroll(nombre));
      });
    });

  // Si la web se abre con ese enlace (…/#switch2), el navegador no sabe encontrar
  // la etiqueta: saltamos nosotros cuando termina la carga
  const ancla = window.location.hash;
  if (ancla === "#switch" || ancla === "#switch2") {
    irAlAncla = function () {
      const destino = duo.scrollTrigger.labelToScroll(ancla.replace("#", ""));
      lenis.scrollTo(destino, { immediate: true });
    };
  }

  /* ---------- 12 · CONTINUE?: scrub sin pin ----------
     La línea crece con el scroll y enciende cada consola al llegar a ella */
  const pasosHistoria = gsap.utils.toArray(".historia-paso");

  const historia = gsap.timeline({
    defaults: { duration: 1, ease: "none" },
    scrollTrigger: {
      trigger: ".historia",
      start: "top 70%",
      end: "bottom 70%",
      scrub: 1,
      markers: verMarcadores,
    },
  });

  // Todos los pasos miden lo mismo: la línea tarda 1 en recorrer cada uno
  historia.from(
    ".historia-linea",
    { scaleY: 0, transformOrigin: "50% 0%", duration: pasosHistoria.length },
    0,
  );

  pasosHistoria.forEach(function (paso, i) {
    historia.from(paso, { autoAlpha: 0, y: 30 }, i);
    historia.from(
      paso.querySelector(".historia-punto"),
      { scale: 0, rotation: 180, ease: "back.out(2)" },
      i,
    );
  });

  // Al final de la línea aparece el botón
  gsap.from(".historia-boton", {
    scale: 0,
    duration: 0.6,
    ease: "back.out(2)",
    scrollTrigger: {
      trigger: ".historia",
      start: "bottom 75%",
      toggleActions: "play none none reverse",
      markers: verMarcadores,
    },
  });

  /* ---------- 13 · PIE: toggleActions + stagger ----------
     Los colores de la franja suben uno detrás de otro */
  gsap.from(".franja-color", {
    scaleY: 0,
    transformOrigin: "50% 100%",
    duration: 0.5,
    ease: "power3.out",
    stagger: 0.08,
    scrollTrigger: {
      trigger: "#pie",
      start: "top 90%",
      toggleActions: "play none none reverse",
      markers: verMarcadores,
    },
  });

  /* ---------- 14 · BARRA DE PROGRESO: sigue al año que se ve ----------
     Cada enlace del menú tiene su aviso: al llegar a su sección, la barra
     se coloca debajo de su año. Va al final porque necesita que las
     secciones fijas ya estén creadas. */
  const barra = document.querySelector(".barra-progreso");
  let anoActual = -1; // -1 = portada, todavía no hay año
  const avisos = [];

  const colocarBarra = function () {
    const enlace = enlacesMenu[Math.max(anoActual, 0)];
    // Con el botón "Menú" a la vista (móvil y tablet) los años no se ven
    const hayBoton = botonMenu.offsetWidth > 0;
    let x = 0;
    let ancho = 0;

    if (hayBoton) {
      // La barra se llena por partes: una por cada año
      const total = document.documentElement.clientWidth;
      ancho = (total * (anoActual + 1)) / enlacesMenu.length;
    } else {
      const caja = enlace.getBoundingClientRect();
      x = caja.left;
      ancho = anoActual < 0 ? 0 : caja.width;
    }

    gsap.to(barra, {
      x: x,
      width: ancho,
      duration: 0.5,
      ease: "power3.out",
      overwrite: true,
    });
  };

  // El año actual es el último cuyo aviso ya hemos pasado
  const marcarAno = function () {
    anoActual = -1;
    avisos.forEach(function (aviso, i) {
      if (window.scrollY >= aviso.start) {
        anoActual = i;
      }
    });
    enlacesMenu.forEach(function (enlace, i) {
      if (i === anoActual) {
        enlace.setAttribute("aria-current", "true");
      } else {
        enlace.removeAttribute("aria-current");
      }
    });
    colocarBarra();
  };

  enlacesMenu.forEach(function (enlace, i) {
    const nombre = enlace.getAttribute("href").replace("#", "");
    const esSwitch = nombre === "switch" || nombre === "switch2";

    avisos.push(
      ScrollTrigger.create({
        trigger: "#" + nombre,
        // Las dos Switch comparten escena: su año cambia media pantalla antes
        // de su etiqueta. Las demás, al ocupar media pantalla.
        start: function () {
          return esSwitch
            ? duo.scrollTrigger.labelToScroll(nombre) - window.innerHeight / 2
            : "top center";
        },
        end: "max",
        onEnter: marcarAno,
        onLeaveBack: marcarAno,
      }),
    );
  });

  // Si cambia el tamaño de la ventana, los años se mueven y la barra también
  ScrollTrigger.addEventListener("refresh", marcarAno);

  /* ---------- 15 · TEXTOS QUE APARECEN: toggleActions ----------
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
