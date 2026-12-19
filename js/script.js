/* =========================================================
   script.js · Nintendo, una historia en consolas
   GSAP + ScrollTrigger + Lenis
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
  anchors: { offset: -64 },
});

lenis.on("scroll", ScrollTrigger.update); // cada vez que Lenis mueve la página, ScrollTrigger se entera
gsap.ticker.add(function (tiempo) {
  lenis.raf(tiempo * 1000); // GSAP cuenta en segundos y Lenis en milisegundos
});
gsap.ticker.lagSmoothing(0);

/* ---------- 0.1 · PANTALLA DE CARGA ----------
   Bloqueamos el scroll hasta que la web (imágenes y tipografías) ha cargado */
const cargaWeb = document.querySelector("#carga-web");
lenis.stop();

window.addEventListener("load", function () {
  cargaWeb.classList.add("oculta");
  lenis.start();
  ScrollTrigger.refresh(); // recalcula posiciones con todo ya cargado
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
  /* Aquí irán las animaciones de cada sección, cada una en su rama:
       1 · Orígenes (pin + scrub con las cartas Hanafuda)
       2 · NES y Switch (modelo 3D que gira con el scroll)
       3 · Game Boy (zoom y cambio de color)
       4 · 16 y 64 bits (scroll horizontal)
       ... */
}
