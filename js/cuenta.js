const API = "api/cliente.php";
let modoRegistro = false;

const $ = (id) => document.getElementById(id);

async function llamar(cuerpo) {
    const r = await fetch(API, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(cuerpo)
    });
    const datos = await r.json();
    if (!r.ok) throw new Error(datos.error || "Error inesperado.");
    return datos;
}

function mostrarError(t) {
    $("error").textContent = t;
    $("error").hidden = false;
}

function vistaAcceso() {
    $("vista-cuenta").hidden = true;
    $("vista-acceso").hidden = false;
    $("acceso-admin").hidden = false;
}

function mensajeCuenta(texto, error) {
    $("msg-cuenta").textContent = texto;
    $("msg-cuenta").style.color = error ? "#e56b6f" : "#7bc67e";
}

function insignia(texto, clase) {
    const e = document.createElement("span");
    e.className = "insignia " + clase;
    e.textContent = texto;
    return e;
}

async function cargarPedidos() {
    const cont = $("pedidos");
    try {
        const r = await fetch("api/mis_pedidos.php");
        const lista = await r.json();
        if (!r.ok) throw new Error(lista.error);

        cont.innerHTML = "";
        if (lista.length === 0) {
            cont.innerHTML = "<p>Aún no tienes pedidos.</p>";
            return;
        }
        lista.forEach((p) => {
            const caja = document.createElement("div");
            caja.className = "pedido";

            const cab = document.createElement("div");
            cab.className = "pedido-cab";
            const titulo = document.createElement("strong");
            titulo.textContent = "Pedido #" + p.id + " · " + p.fecha;

            const marcas = document.createElement("div");
            marcas.className = "insignias";
            marcas.appendChild(insignia(p.estado, "i-" + p.estado.toLowerCase()));
            if (p.estado !== "Cancelado") {
                marcas.appendChild(Number(p.pagado) === 1
                    ? insignia("Pagado", "i-pagado")
                    : insignia("Sin pagar", "i-sinpagar"));
            }
            cab.append(titulo, marcas);

            const detalle = document.createElement("p");
            detalle.textContent = p.detalle;
            const total = document.createElement("p");
            total.textContent = "Total: $" + Number(p.total).toLocaleString("es-CO") +
                (p.medio_pago ? " · " + p.medio_pago : "");

            caja.append(cab, detalle, total);
            cont.appendChild(caja);
        });
    } catch (e) {
        cont.textContent = e.message;
    }
}

async function vistaCuenta(nombre) {
    $("vista-acceso").hidden = true;
    $("vista-cuenta").hidden = false;
    $("acceso-admin").hidden = true;
    $("saludo").textContent = nombre;

    try {
        const r = await fetch(API + "?perfil=1");
        const p = await r.json();
        $("p-nombre").value = p.nombre;
        $("p-email").value = p.email;
        $("p-telefono").value = p.telefono;
    } catch (e) { /* se queda vacío */ }

    cargarPedidos();
}

$("form-perfil").addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
        const d = await llamar({
            accion: "actualizar",
            nombre: $("p-nombre").value,
            email: $("p-email").value,
            telefono: $("p-telefono").value
        });
        $("saludo").textContent = d.nombre;
        mensajeCuenta(d.mensaje);
    } catch (err) { mensajeCuenta(err.message, true); }
});

$("form-clave").addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
        const d = await llamar({
            accion: "cambiar_clave",
            clave_actual: $("c-actual").value,
            clave_nueva: $("c-nueva").value
        });
        $("form-clave").reset();
        mensajeCuenta(d.mensaje);
    } catch (err) { mensajeCuenta(err.message, true); }
});

$("cambiar").addEventListener("click", (e) => {
    e.preventDefault();
    modoRegistro = !modoRegistro;
    $("campos-registro").hidden = !modoRegistro;
    $("titulo-acceso").innerHTML = modoRegistro ? "Crear <span>cuenta</span>" : "Inicia <span>sesión</span>";
    $("enviar").textContent = modoRegistro ? "REGISTRARME ↗" : "ENTRAR ↗";
    $("cambiar").textContent = modoRegistro ? "¿Ya tienes cuenta? Inicia sesión" : "¿No tienes cuenta? Regístrate";
    $("error").hidden = true;
});

$("form-cuenta").addEventListener("submit", async (e) => {
    e.preventDefault();
    $("error").hidden = true;
    $("enviar").disabled = true;
    try {
        const cuerpo = {
            accion: modoRegistro ? "registro" : "login",
            email: $("email").value,
            clave: $("clave").value
        };
        if (modoRegistro) {
            cuerpo.nombre = $("nombre").value;
            cuerpo.telefono = $("telefono").value;
        }
        await llamar(cuerpo);

        // Si venía de los productos, lo devolvemos allá
        if (new URLSearchParams(location.search).get("volver") === "productos") {
            location.href = "productos.html";
        } else {
            location.reload();
        }
    } catch (err) {
        mostrarError(err.message);
    } finally {
        $("enviar").disabled = false;
    }
});

$("salir").addEventListener("click", async () => {
    await llamar({ accion: "logout" });
    location.href = "index.html";
});

(async function iniciar() {
    try {
        const r = await fetch(API);
        const d = await r.json();
        d.autenticado ? vistaCuenta(d.nombre) : vistaAcceso();
    } catch (e) {
        vistaAcceso();
        mostrarError("No se pudo conectar con el servidor.");
    }
})();
