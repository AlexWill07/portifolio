// ==========================
//  MENU MOBILE
// ==========================

const header = document.getElementById("header");
const nav = document.getElementById("nav");
const menuBtn = document.getElementById("menu-mobile");

function setMenu(open) {
    nav.classList.toggle("open", open);
    menuBtn.setAttribute("aria-expanded", open);
    menuBtn.setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu");
    menuBtn.innerHTML = open
        ? '<i class="fa-solid fa-xmark"></i>'
        : '<i class="fa-solid fa-bars"></i>';
    document.body.classList.toggle("menu-open", open);
}

menuBtn.addEventListener("click", () => setMenu(!nav.classList.contains("open")));

nav.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => setMenu(false));
});

document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") setMenu(false);
});

// ==========================
//  HEADER, LINK ATIVO E VOLTAR AO TOPO
// ==========================

const backToTop = document.getElementById("back-to-top");
const sections = document.querySelectorAll("main section[id]");
const navLinks = nav.querySelectorAll('a[href^="#"]');

function onScroll() {
    const y = window.scrollY;

    header.classList.toggle("scrolled", y > 40);
    backToTop.classList.toggle("show", y > 600);

    let current = "inicio";
    sections.forEach((section) => {
        if (y >= section.offsetTop - 160) current = section.id;
    });

    navLinks.forEach((link) => {
        link.classList.toggle("active", link.getAttribute("href") === "#" + current);
    });
}

window.addEventListener("scroll", onScroll, { passive: true });
onScroll();

// ==========================
//  ANIMAÇÃO AO ROLAR
// ==========================

const revealItems = document.querySelectorAll(".reveal");

if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
        (entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    entry.target.classList.add("visible");
                    observer.unobserve(entry.target);
                }
            });
        },
        { threshold: 0.12 }
    );
    revealItems.forEach((item) => observer.observe(item));
} else {
    revealItems.forEach((item) => item.classList.add("visible"));
}

// ==========================
//  ANO ATUAL NO RODAPÉ
// ==========================

document.getElementById("ano").textContent = new Date().getFullYear();

// ==========================
//  INCLINAÇÃO 3D (TILT) NOS CARDS E IMAGENS
// ==========================

const canTilt =
    matchMedia("(hover: hover) and (pointer: fine)").matches &&
    !matchMedia("(prefers-reduced-motion: reduce)").matches;

if (canTilt) {
    document.querySelectorAll("[data-tilt]").forEach((el) => {
        const max = parseFloat(el.dataset.tilt) || 8;

        el.addEventListener("pointermove", (e) => {
            // espera a animação de entrada terminar
            if (el.classList.contains("reveal") && !el.classList.contains("visible")) return;

            const r = el.getBoundingClientRect();
            const x = (e.clientX - r.left) / r.width;
            const y = (e.clientY - r.top) / r.height;

            el.classList.add("tilting");
            el.style.setProperty("--mx", `${x * 100}%`);
            el.style.setProperty("--my", `${y * 100}%`);
            el.style.setProperty("--px", (x - 0.5).toFixed(3));
            el.style.setProperty("--py", (y - 0.5).toFixed(3));
            el.style.transform =
                `perspective(1000px) rotateX(${(0.5 - y) * max}deg) rotateY(${(x - 0.5) * max}deg) translateY(-6px)`;
        });

        el.addEventListener("pointerleave", () => {
            el.classList.remove("tilting");
            el.style.transform = "";
            el.style.setProperty("--px", 0);
            el.style.setProperty("--py", 0);
        });
    });
}

// ==========================
//  PROFUNDIDADE NO TOPO: camadas do texto se movem com o mouse
// ==========================

const heroSection = document.querySelector(".hero");

if (canTilt && heroSection) {
    heroSection.addEventListener("pointermove", (e) => {
        heroSection.style.setProperty("--hx", (e.clientX / window.innerWidth - 0.5).toFixed(3));
        heroSection.style.setProperty("--hy", (e.clientY / window.innerHeight - 0.5).toFixed(3));
    });

    heroSection.addEventListener("pointerleave", () => {
        heroSection.style.setProperty("--hx", 0);
        heroSection.style.setProperty("--hy", 0);
    });
}

// ==========================
//  CUBO 3D: arrastar para girar
// ==========================

const cube = document.querySelector(".cube");

if (cube) {
    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    let rotX = -20;
    let rotY = 0;

    cube.parentElement.addEventListener("pointerdown", (e) => {
        dragging = true;
        lastX = e.clientX;
        lastY = e.clientY;

        // continua do ângulo atual da animação
        const m = new DOMMatrix(getComputedStyle(cube).transform);
        rotY = (Math.atan2(-m.m31, m.m11) * 180) / Math.PI;
        rotX = -20;

        cube.classList.add("manual");
        cube.style.transform = `rotateX(${rotX}deg) rotateY(${rotY}deg)`;
        cube.parentElement.setPointerCapture(e.pointerId);
    });

    cube.parentElement.addEventListener("pointermove", (e) => {
        if (!dragging) return;
        rotY += (e.clientX - lastX) * 0.6;
        rotX -= (e.clientY - lastY) * 0.6;
        lastX = e.clientX;
        lastY = e.clientY;
        cube.style.transform = `rotateX(${rotX}deg) rotateY(${rotY}deg)`;
    });

    const stop = () => (dragging = false);
    cube.parentElement.addEventListener("pointerup", stop);
    cube.parentElement.addEventListener("pointercancel", stop);
}

// ==========================
//  COPIAR E-MAIL
// ==========================

document.querySelectorAll(".copy-email").forEach((btn) => {
    const label = btn.querySelector("span");
    const icon = btn.querySelector("i");

    btn.addEventListener("click", async () => {
        const email = btn.dataset.email;

        try {
            await navigator.clipboard.writeText(email);
        } catch {
            // navegadores sem acesso à área de transferência
            const temp = document.createElement("textarea");
            temp.value = email;
            document.body.appendChild(temp);
            temp.select();
            document.execCommand("copy");
            temp.remove();
        }

        btn.classList.add("copied");
        label.textContent = "E-mail copiado!";
        icon.className = "fa-solid fa-check";

        setTimeout(() => {
            btn.classList.remove("copied");
            label.textContent = "Copiar e-mail";
            icon.className = "fa-regular fa-copy";
        }, 2200);
    });
});

// ==========================
//  CARROSSEL NO CELULAR (Serviços e Projetos)
//  Os cards deslizam para o lado; as bolinhas mostram a posição.
// ==========================

document.querySelectorAll(".carousel").forEach((track) => {
    const items = [...track.children];
    const dots = document.createElement("div");
    dots.className = "carousel-dots";

    items.forEach((item, i) => {
        const dot = document.createElement("button");
        dot.type = "button";
        dot.setAttribute("aria-label", `Ir para o item ${i + 1}`);
        dot.addEventListener("click", () => {
            track.scrollTo({ left: item.offsetLeft - track.offsetLeft - (track.clientWidth - item.clientWidth) / 2, behavior: "smooth" });
        });
        dots.appendChild(dot);
    });

    track.after(dots);

    const update = () => {
        const center = track.scrollLeft + track.clientWidth / 2;
        let active = 0;
        let best = Infinity;
        items.forEach((item, i) => {
            const itemCenter = item.offsetLeft - track.offsetLeft + item.clientWidth / 2;
            const dist = Math.abs(itemCenter - center);
            if (dist < best) {
                best = dist;
                active = i;
            }
        });
        [...dots.children].forEach((d, i) => d.classList.toggle("active", i === active));
    };

    track.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    update();
});
