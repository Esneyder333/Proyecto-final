const URL_PRODUCTOS = "api/productos.php";
const URL_VENTAS = "api/ventas.php";
const CARRITO_INVITADO = "hangar_carrito_invitado";

let productos = [];
let cantidades = {};
let cliente = null;          // datos de la sesión
let guardadoListo = false;   // evita guardar mientras se carga
let temporizador = null;

// Guarda el carrito en el servidor (espera 400 ms desde el último cambio)
function programarGuardado() {
    if (!guardadoListo) return;
    clearTimeout(temporizador);
    const items = obtenerSeleccionados().map(function(producto) {
        return { producto_id: Number(producto.id), cantidad: Number(cantidades[producto.id]) };
    });

    if (!cliente || !cliente.autenticado) {
        localStorage.setItem(CARRITO_INVITADO, JSON.stringify(items));
        return;
    }

    temporizador = setTimeout(function() {
        fetch("api/carrito.php", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ items: items })
        }).then(function(respuesta) {
            if (!respuesta.ok) {
                throw new Error("No se pudo guardar el carrito.");
            }
            localStorage.removeItem(CARRITO_INVITADO);
        }).catch(console.error);
    }, 400);
}

function precioCOP(valor) {
    return "$" + Number(valor).toLocaleString("es-CO");
}

async function cargarProductos() {
    const lista = document.getElementById("lista-productos");
    const mensaje = document.getElementById("mensaje");

    try {
        const respuesta = await fetch(URL_PRODUCTOS);
        const datos = await respuesta.json();

        if (!respuesta.ok || !Array.isArray(datos)) {
            throw new Error("No se pudo cargar el catálogo.");
        }

        let guardado = [];
        if (cliente && cliente.autenticado) {
            const rc = await fetch("api/carrito.php");
            if (!rc.ok) {
                throw new Error("No se pudo recuperar tu carrito.");
            }
            guardado = await rc.json();
        }

        let carritoInvitado = [];
        const carritoLocal = localStorage.getItem(CARRITO_INVITADO);
        if (carritoLocal) {
            try {
                const parseado = JSON.parse(carritoLocal);
                if (Array.isArray(parseado)) {
                    carritoInvitado = parseado;
                } else {
                    throw new Error("El formato del carrito guardado no es válido.");
                }
            } catch (error) {
                console.error("No se pudo recuperar el carrito guardado.", error);
                localStorage.removeItem(CARRITO_INVITADO);
            }
        }

        const previo = {};
        guardado.forEach(function(g) { previo[g.producto_id] = Number(g.cantidad); });
        carritoInvitado.forEach(function(item) {
            const productoId = Number(item.producto_id);
            const cantidad = Number(item.cantidad);
            if (Number.isInteger(productoId) && Number.isInteger(cantidad) && cantidad > 0) {
                previo[productoId] = cantidad;
            }
        });

        productos = datos;
        lista.innerHTML = "";
        cantidades = {};

        productos.forEach(function(producto) {
            cantidades[producto.id] = Math.min(previo[producto.id] || 0, Number(producto.stock));
            lista.appendChild(crearTarjeta(producto));
        });

        mensaje.textContent =
            productos.length + " productos disponibles.";

        actualizarTotales();
        guardadoListo = true;
        if (cliente && cliente.autenticado && carritoInvitado.length > 0) {
            programarGuardado();
        }

    } catch (error) {
        console.error(error);
        mensaje.textContent =
            "Error al cargar el catálogo. Revisa XAMPP y la API.";
    }
}

function crearTarjeta(producto) {
    const tarjeta = document.createElement("article");
    tarjeta.className = "cerveza-card";

    const cuadroImagen = document.createElement("div");
    cuadroImagen.className = "cerveza-imagen";

    const imagen = document.createElement("img");
    imagen.alt = producto.nombre;

    const placeholder = document.createElement("div");
    placeholder.className = "imagen-placeholder";
    placeholder.innerHTML =
        "<span>🍺</span><small>Imagen no disponible</small>";

  const imagenesCervezas = {
        "costeña": "costeña.png",
        "poker": "poker.png",
        "aguila light": "aguila_light.jpg",
        "aguila": "aguila.png",
        "corona": "corona.webp",
        "budweiser": "budweiser.webp",
        "club colombia": "club.webp",
        "andina": "andina.png"
    };

const nombreMarca = producto.nombre.toLowerCase();

const marcaEncontrada = Object.keys(imagenesCervezas).find(function(marca) {
    return nombreMarca.includes(marca);
});

if (marcaEncontrada) {
    imagen.src = "img/" + imagenesCervezas[marcaEncontrada];
} else {
    imagen.style.display = "none";
}
    imagen.onerror = function() {
        imagen.style.display = "none";
        placeholder.style.display = "flex";
    };

    imagen.onload = function() {
        placeholder.style.display = "none";
        imagen.style.display = "block";
    };

    cuadroImagen.append(imagen, placeholder);

    const categoria = document.createElement("span");
    categoria.className = "cerveza-categoria";
    categoria.textContent = producto.categoria || "Cerveza";

    const nombre = document.createElement("h3");
    nombre.textContent = producto.nombre;

    const precio = document.createElement("p");
    precio.className = "cerveza-precio";
    precio.textContent = precioCOP(producto.precio);

    const alertaStock = document.createElement("p");
    const stock = Number(producto.stock);

    if (stock <= 0) {
        alertaStock.className = "alerta-stock";
        alertaStock.textContent = "⚠ PRODUCTO AGOTADO";
    } else if (stock <= 5) {
        alertaStock.className = "alerta-stock";
        alertaStock.textContent = "⚠ STOCK BAJO: quedan " + stock;
    } else {
        alertaStock.className = "stock-normal";
        alertaStock.textContent = "Disponibles: " + stock;
    }

    const control = document.createElement("div");
    control.className = "control-cantidad";

    const menos = document.createElement("button");
    menos.type = "button";
    menos.textContent = "−";
    menos.setAttribute("aria-label", "Restar " + producto.nombre);

const cantidad = document.createElement("input");

cantidad.type = "text";
cantidad.value = String(cantidades[producto.id]);
cantidad.inputMode = "numeric";
cantidad.maxLength = 3;
cantidad.className = "cantidad-input";

cantidad.setAttribute(
    "aria-label",
    "Cantidad de " + producto.nombre
);

    const mas = document.createElement("button");
    mas.type = "button";
    mas.textContent = "+";
    mas.setAttribute("aria-label", "Sumar " + producto.nombre);

    if (stock <= 0) {
        mas.disabled = true;
        menos.disabled = true;
    }

    menos.addEventListener("click", function() {
        cambiarCantidad(producto, -1, cantidad);
    });

    mas.addEventListener("click", function() {
        cambiarCantidad(producto, 1, cantidad);
    });

    cantidad.addEventListener("focus", function() {
        if (cantidad.value === "0") {
            cantidad.value = "";
        }
    });

    cantidad.addEventListener("input", function() {
    cantidad.value = cantidad.value.replace(/\D/g, "").slice(0, 3);

    if (cantidad.value === "") {
        cantidades[producto.id] = 0;
        actualizarTotales();
        return;
    }

    const valor = Number(cantidad.value);

    if (
        Number.isInteger(valor) &&
        valor >= 0 &&
        valor <= Number(producto.stock)
    ) {
        cantidades[producto.id] = valor;
        actualizarTotales();
    }
});

cantidad.addEventListener("change", function() {
    let nueva = Number.parseInt(cantidad.value, 10);

    if (!Number.isFinite(nueva)) {
        nueva = 0;
    }

    nueva = Math.max(
        0,
        Math.min(nueva, Number(producto.stock))
    );

    cantidades[producto.id] = nueva;
    cantidad.value = String(nueva);

    actualizarTotales();
});

    control.append(menos, cantidad, mas);

    tarjeta.append(
        cuadroImagen,
        categoria,
        nombre,
        precio,
        alertaStock,
        control
    );

    return tarjeta;
}

function cambiarCantidad(producto, cambio, elemento) {
    const id = producto.id;
    const actual = Number(cantidades[id]) || 0;
    const nueva = actual + cambio;

    if (nueva < 0) return;

    if (nueva > Number(producto.stock)) {
        alert("No hay suficientes unidades disponibles.");
        return;
    }

    cantidades[id] = nueva;

if (elemento instanceof HTMLInputElement) {
    elemento.value = String(nueva);
} else {
    elemento.textContent = nueva;
}

actualizarTotales();
}

function obtenerSeleccionados() {
    return productos.filter(function(producto) {
        return Number(cantidades[producto.id]) > 0;
    });
}

function calcularTotal() {
    return obtenerSeleccionados().reduce(function(total, producto) {
        return total +
            Number(producto.precio) * Number(cantidades[producto.id]);
    }, 0);
}

function actualizarTotales() {
    const total = calcularTotal();

    document.getElementById("total-catalogo").textContent =
        precioCOP(total);

    document.getElementById("total-ticket").textContent =
        precioCOP(total);

    const unidades = obtenerSeleccionados().reduce(function(suma, producto) {
        return suma + Number(cantidades[producto.id]);
    }, 0);

    document.getElementById("cantidad-articulos").textContent =
        unidades + (unidades === 1
            ? " artículo seleccionado"
            : " artículos seleccionados");

    actualizarDetalleTicket();
    programarGuardado();
}

function actualizarDetalleTicket() {
    const detalle = document.getElementById("detalle-ticket");
    detalle.innerHTML = "";

    const seleccionados = obtenerSeleccionados();

    seleccionados.forEach(function(producto) {
        const cantidad = Number(cantidades[producto.id]);

        const fila = document.createElement("div");
        fila.className = "ticket-fila";

        const informacion = document.createElement("div");

        const nombre = document.createElement("p");
        nombre.className = "ticket-nombre";
        nombre.textContent = producto.nombre;

        const unidades = document.createElement("p");
        unidades.className = "ticket-detalle";
        unidades.textContent =
            cantidad + " × " + precioCOP(producto.precio);

        const subtotal = document.createElement("strong");
        subtotal.className = "ticket-subtotal";
        subtotal.textContent =
            precioCOP(cantidad * Number(producto.precio));

        informacion.append(nombre, unidades);
        fila.append(informacion, subtotal);
        detalle.appendChild(fila);
    });

    if (seleccionados.length === 0) {
        const vacio = document.createElement("p");
        vacio.className = "ticket-vacio";
        vacio.textContent = "Aún no has seleccionado productos.";
        detalle.appendChild(vacio);
    }
}

function mostrarTicket() {
    if (obtenerSeleccionados().length === 0) {
        alert("Selecciona al menos una cerveza antes de pedir.");
        return;
    }

    const ticket = document.getElementById("ticket-pedido");
    ticket.hidden = false;

    ticket.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}

function mostrarAvisoInicioSesion() {
    const dialogo = document.getElementById("dialogo-inicio-sesion");
    if (!dialogo.open) {
        dialogo.showModal();
    }
}

async function finalizarPedido() {
    const seleccionados = obtenerSeleccionados();

    if (seleccionados.length === 0) {
        alert("Selecciona al menos una cerveza.");
        return;
    }

    if (!cliente || !cliente.autenticado) {
        mostrarAvisoInicioSesion();
        return;
    }

    const boton = document.getElementById("finalizar-pedido");
    boton.disabled = true;

    try {
        const pedido = {
            medio_pago: document.getElementById("medio-pago").value,
            productos: seleccionados.map(function(producto) {
                return {
                    producto_id: Number(producto.id),
                    cantidad: Number(cantidades[producto.id])
                };
            })
        };

        const respuesta = await fetch(URL_VENTAS, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(pedido)
        });

        const resultado = await respuesta.json();

        if (respuesta.status === 401) {
            cliente = { autenticado: false };
            mostrarAvisoInicioSesion();
            return;
        }

        if (!respuesta.ok) {
            throw new Error(
                resultado.error || "No se pudo registrar la venta."
            );
        }

        alert(
            "¡Pedido #" + resultado.venta_id + " registrado!\n" +
            "Total: " + precioCOP(resultado.total) + "\n" +
            "Puedes ver su estado en Mi cuenta."
        );

        // Se limpia la selección y se recarga el catálogo con el stock actualizado
        localStorage.removeItem(CARRITO_INVITADO);
        guardadoListo = false;
        clearTimeout(temporizador);
        await cargarProductos();

    } catch (error) {
        alert(error.message);
    } finally {
        boton.disabled = false;
    }
}

document.addEventListener("DOMContentLoaded", async function() {
    try {
        const r = await fetch("api/cliente.php");
        cliente = await r.json();
    } catch (e) {
        console.error("No se pudo verificar la sesión del cliente.", e);
        cliente = null;
    }
    const saludo = document.getElementById("saludo-cliente");
    if (saludo && cliente && cliente.autenticado) {
        saludo.textContent = "Pedido a nombre de " + cliente.nombre;
    }

    cargarProductos();

    // "pedir-ahora" ya no existe en productos.html: sin esta revisión el código
    // fallaba aquí y el botón FINALIZAR PEDIDO nunca recibía su evento.
    const botonPedirAhora = document.getElementById("pedir-ahora");
    if (botonPedirAhora) {
        botonPedirAhora.addEventListener("click", mostrarTicket);
    }

    document.getElementById("finalizar-pedido")
        .addEventListener("click", finalizarPedido);

    const dialogoCompra = document.getElementById("dialogo-inicio-sesion");
    dialogoCompra.querySelector(".dialogo-compra-cerrar")
        .addEventListener("click", function() {
            dialogoCompra.close();
        });

    dialogoCompra.addEventListener("click", function(evento) {
        if (evento.target === dialogoCompra) {
            dialogoCompra.close();
        }
    });
});