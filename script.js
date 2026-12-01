// ===== EFFET DE RÉVÉLATION DE LA PHOTO =====
// La version stylisée apparaît là où passe la souris (ou le doigt), puis s'efface.

const zone = document.getElementById("heroPhoto");
const canvas = document.getElementById("revealCanvas");
const ctx = canvas.getContext("2d");

const imageStylisee = new Image();
imageStylisee.src = "images/photo-stylisee.png";

const masque = document.createElement("canvas"); // canvas invisible qui sert de pochoir
const mctx = masque.getContext("2d");

let points = [];        // la traînée du curseur
const RAYON = 70;       // taille du pinceau
const DUREE = 900;      // temps avant que la traînée s'efface (ms)

function redimensionner() {
  const r = zone.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  canvas.width = masque.width = r.width * dpr;
  canvas.height = masque.height = r.height * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  mctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener("resize", redimensionner);
redimensionner();

function ajouterPoint(clientX, clientY) {
  const r = zone.getBoundingClientRect();
  points.push({ x: clientX - r.left, y: clientY - r.top, t: performance.now() });
}
zone.addEventListener("mousemove", e => ajouterPoint(e.clientX, e.clientY));
zone.addEventListener("touchmove", e => {
  const t = e.touches[0];
  ajouterPoint(t.clientX, t.clientY);
}, { passive: true });

// Dessine l'image en mode "cover" (remplit la zone sans déformer)
function dessinerCover(c, img, w, h) {
  const ratio = Math.max(w / img.width, h / img.height);
  const iw = img.width * ratio, ih = img.height * ratio;
  c.drawImage(img, (w - iw) / 2, (h - ih) / 2, iw, ih);
}

function boucle() {
  const w = zone.clientWidth, h = zone.clientHeight;
  const maintenant = performance.now();
  points = points.filter(p => maintenant - p.t < DUREE);

  // 1) On dessine la traînée sur le pochoir
  mctx.clearRect(0, 0, w, h);
  for (const p of points) {
    const vie = 1 - (maintenant - p.t) / DUREE;
    const g = mctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, RAYON);
    g.addColorStop(0, `rgba(0,0,0,${vie})`);
    g.addColorStop(1, "rgba(0,0,0,0)");
    mctx.fillStyle = g;
    mctx.beginPath();
    mctx.arc(p.x, p.y, RAYON, 0, Math.PI * 2);
    mctx.fill();
  }

  // 2) On affiche l'image stylisée seulement à travers le pochoir
  ctx.clearRect(0, 0, w, h);
  if (imageStylisee.complete && imageStylisee.naturalWidth) {
    ctx.save();
    ctx.drawImage(masque, 0, 0, w, h);
    ctx.globalCompositeOperation = "source-in";
    dessinerCover(ctx, imageStylisee, w, h);
    ctx.restore();
  }
  requestAnimationFrame(boucle);
}
boucle();

// ===== APPARITION DES SECTIONS AU SCROLL =====
const observateur = new IntersectionObserver(entrees => {
  entrees.forEach(e => {
    if (e.isIntersecting) e.target.classList.add("visible");
  });
}, { threshold: 0.15 });
document.querySelectorAll(".reveal").forEach(el => observateur.observe(el));
