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

const lenis = new Lenis({ anchors: true }); // sin autoRaf: lo mueve el reloj de GSAP

lenis.on("scroll", ScrollTrigger.update); // cada vez que Lenis mueve la página, ScrollTrigger se entera
gsap.ticker.add(function (tiempo) {
  lenis.raf(tiempo * 1000); // GSAP cuenta en segundos y Lenis en milisegundos
});
gsap.ticker.lagSmoothing(0);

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
