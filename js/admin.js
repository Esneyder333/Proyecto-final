const URL_LOGIN = "api/login.php";
const URL_ADMIN = "api/admin.php";
const URL_PROVEEDORES = "api/proveedores.php";

const COLORES = [
    "#eab447", "#5aa9e6", "#7bc67e", "#e56b6f",
    "#b48ead", "#f4a261", "#4dd0c4", "#c9ced6"
];

let datos = null;
let proveedores = [];
let catalogo = [];
let periodoBarras = "mes";

/* ---------- Utilidades ---------- */

function cop(valor) {
    return "$" + Math.round(Number(valor) || 0).toLocaleString("es-CO");
}

function compacto(valor) {
    const n = Number(valor) || 0;

    if (n >= 1000000) {
        const m = n / 1000000;
        return "$" + (Number.isInteger(m) ? m : m.toFixed(1)).toString().replace(".", ",") + "M";
    }
    if (n >= 1000) {
        return "$" + Math.round(n / 1000) + "k";
    }
    return "$" + Math.round(n);
}

function $(id) {
    return document.getElementById(id);
}

function crear(etiqueta, atributos, hijos) {
    const nodo = document.createElement(etiqueta);

    Object.entries(atributos || {}).forEach(function([clave, valor]) {
        if (clave === "texto") {
            nodo.textContent = valor;
        } else {
            nodo.setAttribute(clave, valor);
        }
    });

    (hijos || []).forEach(function(hijo) {
        nodo.appendChild(typeof hijo === "string" ? document.createTextNode(hijo) : hijo);
    });

    return nodo;
}

function svg(etiqueta, atributos) {
    const nodo = document.createElementNS("http://www.w3.org/2000/svg", etiqueta);

    Object.entries(atributos || {}).forEach(function([clave, valor]) {
        if (clave === "texto") {
            nodo.textContent = valor;
        } else {
            nodo.setAttribute(clave, valor);
        }
    });

    return nodo;
}

let temporizadorAviso = null;

function aviso(texto, esError) {
    const caja = $("aviso");
    caja.textContent = texto;
    caja.className = "aviso" + (esError ? " error" : "");
    caja.hidden = false;

    clearTimeout(temporizadorAviso);
    temporizadorAviso = setTimeout(function() {
        caja.hidden = true;
    }, 4000);
}

async function pedir(url, opciones) {
    const respuesta = await fetch(url, Object.assign({ credentials: "same-origin" }, opciones));

    if (respuesta.status === 401) {
        window.location.replace("login.html");
        throw new Error("Sesión no iniciada.");
    }

    let cuerpo;
    try {
        cuerpo = await respuesta.json();
    } catch (error) {
        throw new Error("El servidor no respondió bien. Revisa XAMPP y que hayas ejecutado admin.sql.");
    }

    if (!respuesta.ok) {
        throw new Error(cuerpo.error || cuerpo.mensaje || "Ocurrió un error.");
    }

    return cuerpo;
}

function enviarJSON(metodo, cuerpo) {
    return {
        method: metodo,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(cuerpo)
    };
}

/* ---------- Indicadores y meta ---------- */

function pintarResumen() {
    const r = datos.resumen;

    $("kpi-mes").textContent = cop(r.ingresos_mes);
    $("kpi-mes-detalle").textContent =
        r.ventas_mes + (r.ventas_mes === 1 ? " venta" : " ventas") + " en " + r.mes_nombre;

    $("kpi-promedio").textContent = cop(r.promedio_mensual);
    $("kpi-promedio-detalle").textContent = r.meses_con_ventas > 0
        ? "Promedio de " + r.meses_con_ventas + (r.meses_con_ventas === 1 ? " mes" : " meses") + " con ventas"
        : "Aún no hay ventas";

    $("kpi-ticket").textContent = cop(r.ticket_promedio);
    $("kpi-ticket-detalle").textContent = "Promedio diario del mes: " + cop(r.promedio_diario_mes);

    $("kpi-total").textContent = cop(r.ingresos_totales);
    $("kpi-total-detalle").textContent =
        r.ventas_totales + (r.ventas_totales === 1 ? " venta registrada" : " ventas registradas");

    // Meta
    const porcentaje = Math.min(100, Number(r.progreso_meta) || 0);
    const barra = $("barra-meta");

    $("meta-actual").textContent = cop(r.ingresos_mes);
    $("meta-texto").textContent = "de " + cop(r.meta_mensual) + " (" + String(r.progreso_meta).replace(".", ",") + "%)";
    $("barra-meta-relleno").style.width = porcentaje + "%";
    barra.setAttribute("aria-valuenow", String(Math.round(porcentaje)));
    barra.classList.toggle("cumplida", r.meta_mensual > 0 && r.ingresos_mes >= r.meta_mensual);

    if (r.meta_mensual > 0 && r.ingresos_mes >= r.meta_mensual) {
        $("meta-falta").textContent = "¡Meta cumplida! Superaste por " + cop(r.ingresos_mes - r.meta_mensual);
    } else {
        $("meta-falta").textContent = "Faltan " + cop(r.falta_meta) + " para la meta";
    }

    $("meta-proyeccion").textContent =
        "Con este ritmo cerrarías el mes en " + cop(r.proyeccion_mes) + " (día " + r.dia_actual + " de " + r.dias_del_mes + ")";

    $("meta-input").value = Math.round(r.meta_mensual);
}

/* ---------- Pastel ---------- */

function trazoArco(a0, a1, rInterno, rExterno) {
    const grande = a1 - a0 > Math.PI ? 1 : 0;
    const x = function(r, a) { return (100 + r * Math.sin(a)).toFixed(3); };
    const y = function(r, a) { return (100 - r * Math.cos(a)).toFixed(3); };

    return "M" + x(rExterno, a0) + " " + y(rExterno, a0) +
        " A" + rExterno + " " + rExterno + " 0 " + grande + " 1 " + x(rExterno, a1) + " " + y(rExterno, a1) +
        " L" + x(rInterno, a1) + " " + y(rInterno, a1) +
        " A" + rInterno + " " + rInterno + " 0 " + grande + " 0 " + x(rInterno, a0) + " " + y(rInterno, a0) + " Z";
}

function pintarPastel() {
    const caja = $("pastel");
    caja.replaceChildren();

    const lista = datos.por_producto.filter(function(p) { return p.ingresos > 0; });
    const total = lista.reduce(function(suma, p) { return suma + p.ingresos; }, 0);

    if (lista.length === 0) {
        caja.appendChild(crear("p", { class: "vacio", texto: "Todavía no hay ventas para graficar." }));
        return;
    }

    const grafico = svg("svg", {
        viewBox: "0 0 200 200",
        role: "img",
        "aria-label": "Gráfica de pastel con los ingresos por cerveza"
    });

    let angulo = 0;

    lista.forEach(function(producto, i) {
        const parte = producto.ingresos / total;
        const fin = Math.min(angulo + parte * Math.PI * 2, angulo + Math.PI * 2 - 0.0001);
        const color = COLORES[i % COLORES.length];

        const trozo = svg("path", {
            d: trazoArco(angulo, fin, 58, 92),
            fill: color,
            stroke: "#111419",
            "stroke-width": "2"
        });
        trozo.appendChild(svg("title", {
            texto: producto.nombre + ": " + cop(producto.ingresos) +
                " (" + producto.unidades + " und., " + Math.round(parte * 100) + "%)"
        }));
        grafico.appendChild(trozo);

        angulo += parte * Math.PI * 2;
    });

    grafico.appendChild(svg("text", {
        x: "100", y: "96", "text-anchor": "middle",
        fill: "#8a909a", "font-size": "9", "letter-spacing": "1.5", texto: "TOTAL"
    }));
    grafico.appendChild(svg("text", {
        x: "100", y: "114", "text-anchor": "middle",
        fill: "#ffffff", "font-size": "15", "font-weight": "800", texto: compacto(total)
    }));

    const leyenda = crear("ul", { class: "pastel-leyenda" });

    lista.forEach(function(producto, i) {
        const pct = Math.round(producto.ingresos / total * 100);

        leyenda.appendChild(crear("li", {}, [
            crear("i", { style: "background:" + COLORES[i % COLORES.length] }),
            crear("span", { class: "nombre", texto: producto.nombre }),
            crear("span", { class: "valor", texto: producto.unidades + " und." }),
            crear("span", { class: "pct", texto: pct + "%" })
        ]));
    });

    caja.append(grafico, leyenda);
}

/* ---------- Barras ---------- */

function limiteAgradable(maximo) {
    if (maximo <= 0) return 1000;

    const potencia = Math.pow(10, Math.floor(Math.log10(maximo)));
    const pasos = [1, 2, 2.5, 5, 10];

    for (let i = 0; i < pasos.length; i++) {
        if (pasos[i] * potencia >= maximo) {
            return pasos[i] * potencia;
        }
    }
    return 10 * potencia;
}

function pintarBarras() {
    const caja = $("barras");
    caja.replaceChildren();

    const serie = periodoBarras === "mes" ? datos.por_mes : datos.por_dia;
    $("barras-titulo").textContent = periodoBarras === "mes" ? "Últimos 6 meses" : "Últimos 14 días";

    const ancho = 640, alto = 280;
    const margen = { izq: 52, der: 12, sup: 26, inf: 30 };
    const areaAncho = ancho - margen.izq - margen.der;
    const areaAlto = alto - margen.sup - margen.inf;

    const maximo = limiteAgradable(Math.max.apply(null, serie.map(function(s) { return s.ingresos; })));

    const grafico = svg("svg", {
        viewBox: "0 0 " + ancho + " " + alto,
        role: "img",
        "aria-label": "Gráfica de barras de ingresos"
    });

    // Líneas guía
    for (let i = 0; i <= 4; i++) {
        const valor = maximo / 4 * i;
        const y = margen.sup + areaAlto - (valor / maximo) * areaAlto;

        grafico.appendChild(svg("line", {
            x1: margen.izq, x2: ancho - margen.der, y1: y, y2: y,
            stroke: "#ffffff", "stroke-opacity": i === 0 ? "0.25" : "0.08"
        }));
        grafico.appendChild(svg("text", {
            x: margen.izq - 8, y: y + 4, "text-anchor": "end", texto: compacto(valor)
        }));
    }

    const hueco = areaAncho / serie.length;
    const anchoBarra = Math.min(54, hueco * 0.62);
    const mostrarValores = serie.length <= 7;

    serie.forEach(function(punto, i) {
        const altura = (punto.ingresos / maximo) * areaAlto;
        const x = margen.izq + hueco * i + (hueco - anchoBarra) / 2;
        const y = margen.sup + areaAlto - altura;
        const esUltima = i === serie.length - 1;

        if (punto.ingresos > 0) {
            const barra = svg("rect", {
                x: x, y: y, width: anchoBarra, height: Math.max(altura, 1),
                rx: "4", fill: esUltima ? "#ffd77a" : "#eab447",
                "fill-opacity": esUltima ? "1" : "0.78"
            });
            barra.appendChild(svg("title", { texto: punto.etiqueta + ": " + cop(punto.ingresos) }));
            grafico.appendChild(barra);

            if (mostrarValores) {
                grafico.appendChild(svg("text", {
                    x: x + anchoBarra / 2, y: y - 6, "text-anchor": "middle",
                    class: "valor-barra", texto: compacto(punto.ingresos)
                }));
            }
        }

        grafico.appendChild(svg("text", {
            x: x + anchoBarra / 2, y: alto - 9, "text-anchor": "middle", texto: punto.etiqueta
        }));
    });

    caja.appendChild(grafico);

    if (serie.every(function(s) { return s.ingresos === 0; })) {
        caja.appendChild(crear("p", { class: "vacio", texto: "No hay ventas en este periodo." }));
    }
}

/* ---------- Clientes ---------- */

function pintarClientes() {
    const caja = $("clientes");
    caja.replaceChildren();

    if (datos.top_clientes.length === 0) {
        caja.appendChild(crear("p", {
            class: "vacio",
            texto: "Aún no hay compras con nombre de cliente. Aparecerán aquí cuando se hagan pedidos desde la página de productos."
        }));
    }

    datos.top_clientes.forEach(function(cliente, i) {
        caja.appendChild(crear("div", { class: "top-cliente" }, [
            crear("span", { class: "puesto", texto: String(i + 1) }),
            crear("div", {}, [
                crear("h3", { texto: cliente.nombre || "Sin nombre" }),
                crear("p", { texto: cliente.telefono + " · " + cliente.compras + (cliente.compras === 1 ? " compra" : " compras") })
            ]),
            crear("div", { class: "monto" }, [
                cop(cliente.total),
                crear("small", { texto: "total comprado" })
            ])
        ]));
    });

    const nota = $("nota-clientes");
    nota.textContent = datos.ventas_sin_cliente > 0
        ? datos.ventas_sin_cliente + (datos.ventas_sin_cliente === 1 ? " venta anterior no tiene" : " ventas anteriores no tienen") +
          " datos del cliente, por eso no entran en este ranking."
        : "";
}

/* ---------- Proveedores ---------- */

function fila(icono, texto) {
    return crear("li", {}, [
        crear("span", { texto: icono, "aria-hidden": "true" }),
        crear("span", { texto: texto })
    ]);
}

function pintarProveedores() {
    const caja = $("proveedores");
    caja.replaceChildren();

    if (proveedores.length === 0) {
        caja.appendChild(crear("p", { class: "vacio", texto: "No hay proveedores registrados." }));
        return;
    }

    proveedores.forEach(function(prov) {
        const contacto = crear("ul", { class: "contacto" }, [
            fila("📞", prov.telefono)
        ]);
        if (prov.correo) contacto.appendChild(fila("✉", prov.correo));
        if (prov.direccion) contacto.appendChild(fila("📍", prov.direccion));

        const chips = crear("div", { class: "chips" });
        if (prov.productos.length === 0) {
            chips.appendChild(crear("span", { class: "chip sin", texto: "Sin productos asignados" }));
        } else {
            prov.productos.forEach(function(producto) {
                chips.appendChild(crear("span", { class: "chip", texto: producto.nombre }));
            });
        }

        const editar = crear("button", { type: "button", class: "boton-gris", texto: "EDITAR" });
        editar.addEventListener("click", function() { abrirFormulario(prov); });

        const borrar = crear("button", { type: "button", class: "boton-peligro", texto: "ELIMINAR" });
        borrar.addEventListener("click", function() { eliminarProveedor(prov); });

        caja.appendChild(crear("article", { class: "proveedor" }, [
            crear("h3", { texto: prov.nombre }),
            contacto,
            crear("div", { class: "suministra" }, [
                crear("small", { texto: "NOS SUMINISTRA" }),
                chips
            ]),
            crear("div", { class: "proveedor-acciones" }, [editar, borrar])
        ]));
    });
}

const dialogo = $("dialogo-proveedor");

function abrirFormulario(prov) {
    const edicion = Boolean(prov);

    $("dialogo-titulo").textContent = edicion ? "Editar proveedor" : "Nuevo proveedor";
    $("prov-id").value = edicion ? prov.id : "";
    $("prov-nombre").value = edicion ? prov.nombre : "";
    $("prov-telefono").value = edicion ? prov.telefono : "";
    $("prov-correo").value = edicion && prov.correo ? prov.correo : "";
    $("prov-direccion").value = edicion && prov.direccion ? prov.direccion : "";

    const seleccionados = new Set(edicion ? prov.productos.map(function(p) { return p.id; }) : []);
    const contenedor = $("prov-productos");
    contenedor.replaceChildren();

    catalogo.forEach(function(producto) {
        const casilla = crear("input", { type: "checkbox", value: String(producto.id) });
        casilla.checked = seleccionados.has(Number(producto.id));

        contenedor.appendChild(crear("label", {}, [casilla, producto.nombre]));
    });

    dialogo.showModal();
}

$("nuevo-proveedor").addEventListener("click", function() { abrirFormulario(null); });
$("prov-cancelar").addEventListener("click", function() { dialogo.close(); });

$("form-proveedor").addEventListener("submit", async function(evento) {
    evento.preventDefault();

    const id = $("prov-id").value;
    const boton = $("prov-guardar");
    boton.disabled = true;

    const cuerpo = {
        id: id ? Number(id) : undefined,
        nombre: $("prov-nombre").value,
        telefono: $("prov-telefono").value,
        correo: $("prov-correo").value,
        direccion: $("prov-direccion").value,
        productos: Array.from($("prov-productos").querySelectorAll("input:checked")).map(function(c) {
            return Number(c.value);
        })
    };

    try {
        const resultado = await pedir(URL_PROVEEDORES, enviarJSON(id ? "PUT" : "POST", cuerpo));
        dialogo.close();
        aviso(resultado.mensaje);
        await cargarProveedores();

    } catch (error) {
        aviso(error.message, true);

    } finally {
        boton.disabled = false;
    }
});

async function eliminarProveedor(prov) {
    if (!confirm("¿Eliminar al proveedor \"" + prov.nombre + "\"? Esta acción no se puede deshacer.")) {
        return;
    }

    try {
        const resultado = await pedir(URL_PROVEEDORES + "?id=" + encodeURIComponent(prov.id), { method: "DELETE" });
        aviso(resultado.mensaje);
        await cargarProveedores();

    } catch (error) {
        aviso(error.message, true);
    }
}

async function cargarProveedores() {
    const respuesta = await pedir(URL_PROVEEDORES);
    proveedores = respuesta.proveedores;
    catalogo = respuesta.catalogo;
    pintarProveedores();
}

/* ---------- Pedidos y accesos ---------- */

let pedidos = [];
let filtroEstado = "";

function tabla(columnas, filas) {
    const t = crear("table", { class: "tabla-admin" });
    t.appendChild(crear("thead", {}, [crear("tr", {}, columnas.map(function(c) { return crear("th", { texto: c }); }))]));
    t.appendChild(crear("tbody", {}, filas));
    return t;
}

function pintarPedidos() {
    const caja = $("pedidos");
    caja.replaceChildren();

    const lista = pedidos.filter(function(p) { return !filtroEstado || p.estado === filtroEstado; });
    if (lista.length === 0) {
        caja.appendChild(crear("p", { class: "vacio", texto: "No hay pedidos en esta lista." }));
        return;
    }

    const filas = lista.map(function(p) {
        const estado = crear("select", { "aria-label": "Estado del pedido " + p.id });
        ["Pendiente", "Entregado", "Cancelado"].forEach(function(e) {
            const o = crear("option", { value: e, texto: e });
            if (e === p.estado) o.selected = true;
            estado.appendChild(o);
        });
        estado.disabled = p.estado === "Cancelado";
        estado.addEventListener("change", function() {
            if (estado.value === "Cancelado" && !confirm("¿Cancelar el pedido #" + p.id + "? Se devolverá el stock.")) {
                estado.value = p.estado;
                return;
            }
            actualizarPedido({ id: p.id, estado: estado.value });
        });

        const pagado = crear("input", { type: "checkbox", "aria-label": "Pagado pedido " + p.id });
        pagado.checked = p.pagado === 1;
        pagado.disabled = p.estado === "Cancelado";
        pagado.addEventListener("change", function() {
            actualizarPedido({ id: p.id, pagado: pagado.checked });
        });

        return crear("tr", { class: "estado-" + p.estado.toLowerCase() }, [
            crear("td", { texto: "#" + p.id }),
            crear("td", { texto: p.fecha }),
            crear("td", { texto: (p.cliente_nombre || "—") + (p.cliente_telefono ? " · " + p.cliente_telefono : "") }),
            crear("td", { texto: p.detalle || "—" }),
            crear("td", { texto: cop(p.total) + (p.medio_pago ? " · " + p.medio_pago : "") }),
            crear("td", {}, [estado]),
            crear("td", {}, [pagado])
        ]);
    });

    caja.appendChild(tabla(["Pedido", "Fecha", "Cliente", "Detalle", "Total", "Estado", "Pagado"], filas));
}

async function cargarPedidos() {
    pedidos = await pedir("api/pedidos.php");
    pintarPedidos();
}

async function actualizarPedido(cambio) {
    try {
        const r = await pedir("api/pedidos.php", enviarJSON("POST", cambio));
        aviso(r.mensaje);
        await Promise.all([cargarPedidos(), cargarEstadisticas()]);
    } catch (error) {
        aviso(error.message, true);
        cargarPedidos();
    }
}

async function cargarAccesos() {
    const lista = await pedir("api/pedidos.php?vista=accesos");
    const caja = $("accesos");
    caja.replaceChildren();

    if (lista.length === 0) {
        caja.appendChild(crear("p", { class: "vacio", texto: "Aún no hay registros de clientes." }));
        return;
    }
    const nombres = { registro: "Se registró", login: "Inició sesión", logout: "Cerró sesión" };
    caja.appendChild(tabla(["Fecha", "Cliente", "Correo", "Acción"], lista.map(function(a) {
        return crear("tr", {}, [
            crear("td", { texto: a.fecha }), crear("td", { texto: a.nombre }),
            crear("td", { texto: a.email }), crear("td", { texto: nombres[a.accion] || a.accion })
        ]);
    })));
}

$("filtro-pedidos").querySelectorAll("button").forEach(function(b) {
    b.addEventListener("click", function() {
        filtroEstado = b.dataset.estado;
        $("filtro-pedidos").querySelectorAll("button").forEach(function(o) {
            o.classList.toggle("activo", o === b);
        });
        pintarPedidos();
    });
});

/* ---------- Carga general ---------- */

async function cargarEstadisticas() {
    datos = await pedir(URL_ADMIN);

    pintarResumen();
    pintarPastel();
    pintarBarras();
    pintarClientes();
}

async function cargarTodo() {
    const estado = $("estado");

    try {
        await Promise.all([cargarEstadisticas(), cargarProveedores(), cargarPedidos(), cargarAccesos()]);
        estado.className = "admin-estado";
        estado.textContent = "Actualizado a las " +
            new Date().toLocaleTimeString("es-CO", { hour: "2-digit", minute: "2-digit" });

    } catch (error) {
        console.error(error);
        estado.className = "admin-estado error";
        estado.textContent = error.message;
    }
}

/* ---------- Eventos ---------- */

$("form-meta").addEventListener("submit", async function(evento) {
    evento.preventDefault();

    try {
        const resultado = await pedir(
            URL_ADMIN,
            enviarJSON("POST", { meta_mensual: Number($("meta-input").value) })
        );
        aviso(resultado.mensaje);
        await cargarEstadisticas();

    } catch (error) {
        aviso(error.message, true);
    }
});

document.querySelectorAll(".selector button[data-periodo]").forEach(function(boton) {
    boton.addEventListener("click", function() {
        periodoBarras = boton.dataset.periodo;

        document.querySelectorAll(".selector button[data-periodo]").forEach(function(otro) {
            otro.classList.toggle("activo", otro === boton);
        });

        if (datos) pintarBarras();
    });
});

$("cerrar-sesion").addEventListener("click", async function() {
    try {
        await fetch(URL_LOGIN, Object.assign({ credentials: "same-origin" }, enviarJSON("POST", { accion: "logout" })));
    } finally {
        window.location.replace("login.html");
    }
});

(async function iniciar() {
    try {
        const sesion = await (await fetch(URL_LOGIN, { credentials: "same-origin" })).json();

        if (!sesion.autenticado) {
            window.location.replace("login.html");
            return;
        }

        $("nombre-usuario").textContent = sesion.usuario;
        $("nombre-usuario").closest(".admin-barra-usuario").hidden = false;
        document.querySelector(".admin-contenido").hidden = false;
        cargarTodo();

    } catch (error) {
        console.error(error);
        window.location.replace("login.html");
    }
})();
