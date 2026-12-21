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

  /* ---------- 6 · TEXTOS QUE APARECEN: toggleActions ----------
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
