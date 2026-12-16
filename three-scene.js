// ======================================================
//  CENA 3D DE FUNDO (Three.js)
//  A câmera "desce" pela cena conforme a página rola
//  e se move levemente seguindo o mouse.
// ======================================================

import * as THREE from "three";

const canvas = document.getElementById("bg3d");
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const isMobile = matchMedia("(max-width: 768px)").matches;
const isTouch = matchMedia("(hover: none)").matches;

let renderer;
try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: !isMobile, alpha: true });
} catch (err) {
    // Sem WebGL: o site continua funcionando sem o fundo 3D
    canvas.remove();
    throw err;
}

renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobile ? 1.5 : 2));
renderer.setSize(window.innerWidth, window.innerHeight);

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x0b0b0f, 0.045);

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(0, 0, 8);

// ---------- Luzes ----------

scene.add(new THREE.AmbientLight(0xffffff, 0.35));

const light1 = new THREE.PointLight(0xa855f7, 80, 40);
light1.position.set(5, 3, 6);
scene.add(light1);

const light2 = new THREE.PointLight(0x6d28d9, 60, 40);
light2.position.set(-6, -4, 5);
scene.add(light2);

// ---------- Materiais ----------

const PURPLE = 0x8b5cf6;
const PURPLE_LIGHT = 0xa855f7;

const solidMat = new THREE.MeshStandardMaterial({
    color: 0x1a1030,
    metalness: 0.7,
    roughness: 0.25,
    flatShading: true,
    emissive: 0x2a0f5c,
    emissiveIntensity: 0.5,
});

const wireMat = (opacity = 0.55, color = PURPLE) =>
    new THREE.LineBasicMaterial({ color, transparent: true, opacity });

const edges = (geometry, opacity, color) =>
    new THREE.LineSegments(new THREE.EdgesGeometry(geometry), wireMat(opacity, color));

// ---------- Objetos ----------
// DEPTH = distância vertical total que a câmera percorre do topo ao fim da página

const DEPTH = 34;
const floating = [];

function place(obj, { x, y, z = 0, spin = [0.2, 0.3], float = 0.25 }) {
    obj.position.set(x, y, z);
    obj.userData = { baseX: x, baseY: y, spin, float, phase: Math.random() * Math.PI * 2 };
    scene.add(obj);
    floating.push(obj);
    return obj;
}

// 1) Início: núcleo facetado + casca em wireframe + anéis orbitando
const hero = new THREE.Group();

const core = new THREE.Mesh(new THREE.IcosahedronGeometry(1.25, 0), solidMat);
const shell = edges(new THREE.IcosahedronGeometry(1.9, 1), 0.45);

const ring1 = new THREE.Mesh(
    new THREE.TorusGeometry(2.7, 0.015, 8, 120),
    new THREE.MeshBasicMaterial({ color: PURPLE_LIGHT, transparent: true, opacity: 0.7 })
);
ring1.rotation.x = Math.PI / 2.4;

const ring2 = ring1.clone();
ring2.scale.setScalar(1.18);
ring2.rotation.set(Math.PI / 3, Math.PI / 5, 0);

hero.add(core, shell, ring1, ring2);
place(hero, { x: 3.4, y: 0, z: -1.5, spin: [0.12, 0.22], float: 0.2 });

// 2) Sobre: torus knot em wireframe
place(edges(new THREE.TorusKnotGeometry(1.3, 0.38, 90, 10), 0.28), {
    x: -5.2, y: -9, z: -3, spin: [0.15, 0.1],
});

// 3) Projetos: octaedro sólido + cubo em wireframe
const octa = new THREE.Group();
octa.add(new THREE.Mesh(new THREE.OctahedronGeometry(1, 0), solidMat));
octa.add(edges(new THREE.OctahedronGeometry(1.45, 0), 0.5));
place(octa, { x: 5.6, y: -15, z: -3, spin: [0.25, 0.35] });

place(edges(new THREE.BoxGeometry(1.8, 1.8, 1.8), 0.35, PURPLE_LIGHT), {
    x: -5.8, y: -21, z: -4, spin: [0.2, 0.25],
});

place(edges(new THREE.TorusGeometry(1.3, 0.45, 12, 36), 0.25), {
    x: 5.4, y: -26, z: -4, spin: [0.18, 0.12],
});

// 4) Contato: dodecaedro
const dodeca = new THREE.Group();
dodeca.add(new THREE.Mesh(new THREE.DodecahedronGeometry(1.1, 0), solidMat));
dodeca.add(edges(new THREE.DodecahedronGeometry(1.6, 0), 0.45));
place(dodeca, { x: -4.8, y: -32, z: -2.5, spin: [0.2, 0.3] });

// ---------- Partículas (campo de estrelas) ----------

const COUNT = isMobile ? 900 : 2200;
const positions = new Float32Array(COUNT * 3);
const colors = new Float32Array(COUNT * 3);
const c1 = new THREE.Color(PURPLE);
const c2 = new THREE.Color(0xffffff);

for (let i = 0; i < COUNT; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 34;
    positions[i * 3 + 1] = 8 - Math.random() * (DEPTH + 16);
    positions[i * 3 + 2] = -18 + Math.random() * 20;

    const c = c1.clone().lerp(c2, Math.random() * 0.6);
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
}

const particlesGeo = new THREE.BufferGeometry();
particlesGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
particlesGeo.setAttribute("color", new THREE.BufferAttribute(colors, 3));

const particles = new THREE.Points(
    particlesGeo,
    new THREE.PointsMaterial({
        size: 0.045,
        vertexColors: true,
        transparent: true,
        opacity: 0.6,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
    })
);
scene.add(particles);

// ---------- Códigos flutuantes (tema programação) ----------

const CODE_TOKENS = [
    "</>", "{ }", "=>", "[ ]", "&&", "===", ";", "#",
    "<div>", "</div>", "<html>", "<body>", "<section>",
    "const", "let", "function()", "return", "async", "await", "null",
    "if (ok) {", "try { }", "console.log()", "var x = 0;", "// TODO",
    "display: flex;", ".css", "@media", "npm run dev",
    "git push", "git commit", "git merge",
    "SELECT * FROM", "WHERE id = 1", "JOIN",
    "C#", "using System;", "public class", ".NET", "MVC",
    "01001010", "101101", "0x8B5CF6", "200 OK",
];

const CODE_COLORS = ["#A855F7", "#8B5CF6", "#C4B5FD", "#E9D5FF", "#7C3AED"];

try {
    await Promise.race([
        document.fonts.load('700 64px "JetBrains Mono"'),
        new Promise((resolve) => setTimeout(resolve, 1500)),
    ]);
} catch (e) {
    /* usa a fonte monoespaçada padrão */
}

function makeCodeSprite(text, color) {
    const fontSize = 64;
    const font = `700 ${fontSize}px "JetBrains Mono", Consolas, monospace`;
    const ctx = document.createElement("canvas").getContext("2d");
    ctx.font = font;
    const pad = 24;
    const w = Math.ceil(ctx.measureText(text).width) + pad * 2;
    const h = fontSize + pad * 2;
    ctx.canvas.width = w;
    ctx.canvas.height = h;

    ctx.font = font;
    ctx.textBaseline = "middle";
    ctx.shadowColor = color;
    ctx.shadowBlur = 18;
    ctx.fillStyle = color;
    ctx.fillText(text, pad, h / 2);

    const texture = new THREE.CanvasTexture(ctx.canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;

    const sprite = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false, opacity: 0, fog: false })
    );
    const height = 0.42 + Math.random() * 0.4;
    sprite.scale.set((w / h) * height, height, 1);
    return sprite;
}

const codeSprites = [];
const CODE_COUNT = isMobile ? 26 : 60;
const CODE_TOP = 7;
const CODE_BOTTOM = -(DEPTH + 7);

for (let i = 0; i < CODE_COUNT; i++) {
    const text = CODE_TOKENS[i % CODE_TOKENS.length];
    const sprite = makeCodeSprite(text, CODE_COLORS[i % CODE_COLORS.length]);

    // espalha pelas laterais e ao fundo, deixando o centro mais livre para o texto
    const side = i % 2 === 0 ? 1 : -1;
    const x = side * (3 + Math.random() * 11);
    const y = CODE_TOP - Math.random() * (CODE_TOP - CODE_BOTTOM);
    const z = -3 - Math.random() * 9;

    sprite.position.set(x, y, z);
    sprite.userData = {
        x,
        speed: 0.12 + Math.random() * 0.25,
        sway: Math.random() * Math.PI * 2,
        // mais perto = mais forte, mais longe = mais apagado
        targetOpacity: 0.6 - ((-z - 3) / 9) * 0.35,
    };
    scene.add(sprite);
    codeSprites.push(sprite);
}

const screenPos = new THREE.Vector3();

function animateCode(t, dt) {
    codeSprites.forEach((s) => {
        const d = s.userData;
        // sobe devagar, como linhas de código rolando
        s.position.y += d.speed * dt * motion;
        if (s.position.y > CODE_TOP) s.position.y = CODE_BOTTOM;
        s.position.x = d.x + Math.sin(t * 0.3 + d.sway) * 0.3 * motion;

        // surge suavemente ao carregar
        // mais apagado no centro da TELA (posição já com perspectiva), onde fica o texto
        screenPos.copy(s.position).project(camera);
        const nearText = Math.abs(screenPos.x) < 0.72 ? 0.12 : 1;
        s.material.opacity += (d.targetOpacity * nearText - s.material.opacity) * 0.03;
    });
}

// ---------- Layout responsivo ----------
// Mantém cada objeto dentro da tela, nas laterais, longe do texto

// ---------- Âncora do objeto principal ----------
// Calcula onde fica o espaço .hero-image na tela (com a página no topo) e converte
// para coordenadas 3D. Assim o objeto fica exatamente no lugar da antiga imagem,
// no computador e no celular, e acompanha a rolagem junto com a página.

const heroAnchor = { x: 0, y: 0, wpp: 0.01 };

function pageTop(el) {
    let top = 0;
    while (el) {
        top += el.offsetTop;
        el = el.offsetParent;
    }
    return top;
}

function anchorHero() {
    const stageEl = document.querySelector(".hero-image");
    const w = window.innerWidth;
    const h = window.innerHeight;
    const dist = camera.position.z - hero.position.z;
    const halfH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * dist;
    const halfWz = halfH * camera.aspect;
    heroAnchor.wpp = (2 * halfH) / h; // unidades 3D por pixel

    if (!stageEl || !stageEl.offsetHeight) {
        heroAnchor.x = w > 992 ? halfWz * 0.45 : 0;
        heroAnchor.y = 0;
        hero.userData.baseScale = w > 992 ? 1.12 : 0.6;
        return;
    }

    const cx = stageEl.getBoundingClientRect().left + stageEl.offsetWidth / 2;
    const cy = pageTop(stageEl) + stageEl.offsetHeight / 2;

    heroAnchor.x = (cx / w - 0.5) * 2 * halfWz;
    heroAnchor.y = (0.5 - cy / h) * 2 * halfH;

    if (w > 992) {
        hero.userData.baseScale = 1.12;
    } else {
        // cabe no espaço reservado (raio externo dos anéis ≈ 3.2)
        const fit = (Math.min(stageEl.offsetWidth, stageEl.offsetHeight) / 2) * heroAnchor.wpp;
        hero.userData.baseScale = Math.min(1, (fit / 3.2) * 1.05);
    }
    hero.scale.setScalar(hero.userData.baseScale);
}

function layout() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);

    const halfW = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z * camera.aspect;
    const narrow = camera.aspect < 1;

    floating.forEach((obj) => {
        const side = Math.sign(obj.userData.baseX) || 1;
        if (obj === hero) {
            anchorHero();
        } else {
            obj.userData.x = side * Math.min(Math.abs(obj.userData.baseX), halfW * (narrow ? 0.95 : 0.8));
            obj.userData.yOffset = 0;
            obj.scale.setScalar(narrow ? 0.65 : 1);
        }
    });
}

layout();
// No celular, a barra do navegador aparece/some ao rolar e muda só a altura da tela.
// Redimensionar o 3D nesses momentos causa "pulos"; só refazemos o layout quando
// a largura muda (ex.: girar o celular) ou a altura muda bastante.
let lastW = window.innerWidth;
let lastH = window.innerHeight;

window.addEventListener("resize", () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    if (isTouch && w === lastW && Math.abs(h - lastH) < 160) return;
    lastW = w;
    lastH = h;
    layout();
});

// ---------- Interação: rolagem e mouse ----------

let scrollTarget = 0;
let scrollCurrent = 0;
const mouse = { x: 0, y: 0 };
const mouseSmooth = { x: 0, y: 0 };

function readScroll() {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    scrollTarget = max > 0 ? window.scrollY / max : 0;
}

window.addEventListener("scroll", readScroll, { passive: true });
readScroll();

window.addEventListener("pointermove", (e) => {
    mouse.x = e.clientX / window.innerWidth - 0.5;
    mouse.y = e.clientY / window.innerHeight - 0.5;
});

// ---------- Piso de grade ondulante (estilo synthwave) ----------

const gridGeo = new THREE.PlaneGeometry(70, 45, isMobile ? 40 : 80, isMobile ? 26 : 50);
const gridMat = new THREE.MeshBasicMaterial({
    color: PURPLE,
    wireframe: true,
    transparent: true,
    opacity: 0.17,
});
const grid = new THREE.Mesh(gridGeo, gridMat);
grid.rotation.x = -Math.PI / 2;
grid.position.set(0, -4.4, -14);
scene.add(grid);

const gridPos = gridGeo.attributes.position;
const gridBase = gridPos.array.slice();

function waveGrid(t) {
    const arr = gridPos.array;
    for (let i = 0; i < arr.length; i += 3) {
        const x = gridBase[i];
        const y = gridBase[i + 1];
        // ondas que "correm" em direção à câmera
        arr[i + 2] =
            Math.sin(x * 0.3 + t * 0.9) * 0.45 +
            Math.cos(y * 0.35 + t * 1.2) * 0.45 +
            Math.max(0, Math.abs(x) - 8) * 0.18; // bordas sobem como montanhas
    }
    gridPos.needsUpdate = true;
}

waveGrid(0);

// ---------- Arrastar para girar o objeto principal ----------

const stage = document.querySelector(".hero-image");
const drag = { active: false, lastX: 0, lastY: 0, rx: 0, ry: 0, vx: 0, vy: 0 };
let heroHover = 0;

if (stage) {
    stage.addEventListener("pointerdown", (e) => {
        drag.active = true;
        drag.lastX = e.clientX;
        drag.lastY = e.clientY;
        stage.setPointerCapture(e.pointerId);
        stage.classList.add("grabbing");
    });

    stage.addEventListener("pointermove", (e) => {
        if (!drag.active) return;
        drag.vy = (e.clientX - drag.lastX) * 0.008;
        drag.vx = (e.clientY - drag.lastY) * 0.008;
        drag.rx += drag.vx;
        drag.ry += drag.vy;
        drag.lastX = e.clientX;
        drag.lastY = e.clientY;
    });

    const release = () => {
        drag.active = false;
        stage.classList.remove("grabbing");
    };
    stage.addEventListener("pointerup", release);
    stage.addEventListener("pointercancel", release);

    stage.addEventListener("pointerenter", () => (heroHover = 1));
    stage.addEventListener("pointerleave", () => (heroHover = 0));
}

let heroScale = 1;

// ---------- Loop de animação ----------

const clock = new THREE.Clock();
const motion = reduceMotion ? 0 : 1;

// ---------- Modo leve automático ----------
// Mede a velocidade nos primeiros segundos; se o aparelho estiver travando,
// reduz resolução e efeitos para manter a rolagem suave.

let perfFrames = 0;
let perfTime = 0;
let lightMode = false;

function checkPerformance(dt) {
    if (lightMode || perfFrames > 120) return;
    if (perfFrames > 10) perfTime += dt; // ignora os primeiros quadros (carregamento)
    perfFrames++;

    if (perfFrames === 120) {
        const fps = 110 / perfTime;
        if (fps < 40) {
            lightMode = true;
            renderer.setPixelRatio(1);
            particlesGeo.setDrawRange(0, Math.floor(COUNT / 2));
            codeSprites.forEach((sprite, i) => (sprite.visible = i % 2 === 0));
            grid.visible = false;
            renderer.setSize(window.innerWidth, window.innerHeight);
        }
    }
}

function tick() {
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;

    scrollCurrent += (scrollTarget - scrollCurrent) * 0.08;
    mouseSmooth.x += (mouse.x - mouseSmooth.x) * 0.05;
    mouseSmooth.y += (mouse.y - mouseSmooth.y) * 0.05;

    // Câmera percorre a cena de cima para baixo
    camera.position.y = -scrollCurrent * DEPTH - mouseSmooth.y * 0.8 * motion;
    camera.position.x = mouseSmooth.x * 1.2 * motion;
    camera.rotation.z = mouseSmooth.x * -0.03 * motion;
    camera.lookAt(camera.position.x * 0.5, camera.position.y, 0);

    floating.forEach((obj) => {
        const d = obj.userData;
        obj.rotation.x = t * d.spin[0] * motion + scrollCurrent * 4;
        obj.rotation.y = t * d.spin[1] * motion + scrollCurrent * 6;
        obj.position.x = d.x;
        obj.position.y = d.baseY + d.yOffset + Math.sin(t * 0.8 + d.phase) * d.float * motion;
    });

    // Objeto principal acompanha o espaço da página enquanto ela rola
    hero.position.x = heroAnchor.x;
    hero.position.y =
        -scrollCurrent * DEPTH +
        heroAnchor.y +
        window.scrollY * heroAnchor.wpp +
        Math.sin(t * 0.8 + hero.userData.phase) * hero.userData.float * motion;

    // Inércia do arraste
    if (!drag.active) {
        drag.vx *= 0.95;
        drag.vy *= 0.95;
        drag.rx += drag.vx;
        drag.ry += drag.vy;
    }

    // Objeto principal acompanha o mouse e o arraste
    hero.rotation.x += mouseSmooth.y * 0.9 * motion + drag.rx;
    hero.rotation.y += mouseSmooth.x * 1.2 * motion + drag.ry;

    // Cresce um pouco quando o mouse passa por cima
    const baseScale = hero.userData.baseScale || 1;
    heroScale += ((heroHover ? 1.12 : 1) - heroScale) * 0.08;
    hero.scale.setScalar(baseScale * heroScale);
    shell.material.opacity = 0.45 + (heroScale - 1) * 3;

    // Piso: ondula e some conforme a página desce
    if (motion) waveGrid(t);
    gridMat.opacity = 0.17 * Math.max(0, 1 - scrollCurrent * 9);
    grid.visible = !lightMode && gridMat.opacity > 0.01;

    // Anéis do objeto principal giram em sentidos opostos
    ring1.rotation.z = t * 0.4 * motion;
    ring2.rotation.z = -t * 0.3 * motion;
    core.rotation.y = -t * 0.5 * motion;

    particles.rotation.y = t * 0.015 * motion;

    animateCode(t, dt);

    checkPerformance(dt);

    renderer.render(scene, camera);
    requestAnimationFrame(tick);
}

tick();
document.documentElement.classList.add("has-3d");

// A classe has-3d troca a imagem do topo pelo espaço do objeto 3D:
// remede tudo depois dessa troca, das fontes e do carregamento completo.
requestAnimationFrame(() => {
    layout();
    readScroll();
});
document.fonts?.ready.then(() => {
    layout();
    readScroll();
});
window.addEventListener("load", () => {
    layout();
    readScroll();
});
