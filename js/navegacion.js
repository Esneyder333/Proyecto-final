document.addEventListener("DOMContentLoaded", async function() {
    const navegacion = document.querySelector(".encabezado nav");
    if (!navegacion) return;

    async function consultarSesion(url) {
        try {
            const respuesta = await fetch(url, {
                credentials: "same-origin",
                cache: "no-store"
            });
            if (!respuesta.ok) {
                throw new Error("No se pudo consultar " + url + ".");
            }
            return await respuesta.json();
        } catch (error) {
            console.error(error);
            return null;
        }
    }

    const [cliente, admin] = await Promise.all([
        consultarSesion("api/cliente.php"),
        consultarSesion("api/login.php")
    ]);
    const textoCuenta = cliente && cliente.autenticado ? "Mi cuenta" : "Iniciar sesión";

    document.querySelectorAll("[data-enlace-cuenta]").forEach(function(enlace) {
        enlace.textContent = textoCuenta;
    });

    const enlaces = [
        { texto: "Inicio", href: "index.html" },
        { texto: "Productos", href: "productos.html" },
        { texto: "Contacto", href: "contacto.html" },
        { texto: "Nosotros", href: "acerca.html" },
        { texto: "Ubicación", href: "mapa.html" },
        {
            texto: textoCuenta,
            href: "cuenta.html"
        }
    ];

    if (admin && admin.autenticado) {
        enlaces.push({
            texto: "Panel de administración",
            href: "admin.php"
        });
    }

    const paginaActual = window.location.pathname.split("/").pop() || "index.html";
    navegacion.replaceChildren();

    enlaces.forEach(function(item) {
        const enlace = document.createElement("a");
        enlace.href = item.href;
        enlace.textContent = item.texto;
        if (paginaActual === item.href) {
            enlace.classList.add("activo");
        }
        navegacion.appendChild(enlace);
    });
});
