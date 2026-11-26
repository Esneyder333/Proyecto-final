<?php
require_once __DIR__ . "/api/auth.php";

if (empty($_SESSION["admin_id"])) {
    header("Location: login.html");
    exit;
}
?>
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Panel de administración | El Hangar</title>
    <link rel="stylesheet" href="css/style.css">
    <link rel="stylesheet" href="css/admin.css">
</head>
<body class="pagina-admin">

<header class="encabezado">
    <a class="marca" href="index.html">
        <span class="marca-icono">✈</span>
        <span>
            <strong>EL HANGAR</strong>
            <small>DONDE DESPEGA EL SABOR</small>
        </span>
    </a>

    <div class="admin-barra-usuario" hidden>
        <span>Sesión de <strong id="nombre-usuario">…</strong></span>
        <button type="button" id="cerrar-sesion" class="boton-salir">CERRAR SESIÓN</button>
    </div>
</header>

<main class="admin-contenido" hidden>

    <div class="admin-titulo">
        <div>
            <span class="texto-superior">✦ TORRE DE CONTROL</span>
            <h1>Panel de <span>administración</span></h1>
        </div>
        <p id="estado" class="admin-estado" role="status">Cargando datos…</p>
    </div>

    <!-- Pedidos -->
    <section class="panel" id="seccion-pedidos">
        <div class="panel-cabecera">
            <div>
                <span class="texto-superior">✦ PEDIDOS</span>
                <h2>Control de pedidos</h2>
            </div>
            <div class="selector" id="filtro-pedidos" role="group" aria-label="Filtrar pedidos">
                <button type="button" data-estado="" class="activo">Todos</button>
                <button type="button" data-estado="Pendiente">Pendientes</button>
                <button type="button" data-estado="Entregado">Entregados</button>
                <button type="button" data-estado="Cancelado">Cancelados</button>
            </div>
        </div>
        <div id="pedidos" class="tabla-scroll"></div>
    </section>

    <!-- Indicadores -->
    <section class="kpis" aria-label="Resumen">
        <article class="kpi">
            <small>Ingresos del mes</small>
            <strong id="kpi-mes">$0</strong>
            <span id="kpi-mes-detalle">—</span>
        </article>
        <article class="kpi">
            <small>Promedio mensual</small>
            <strong id="kpi-promedio">$0</strong>
            <span id="kpi-promedio-detalle">—</span>
        </article>
        <article class="kpi">
            <small>Promedio por venta</small>
            <strong id="kpi-ticket">$0</strong>
            <span id="kpi-ticket-detalle">—</span>
        </article>
        <article class="kpi">
            <small>Ingresos totales</small>
            <strong id="kpi-total">$0</strong>
            <span id="kpi-total-detalle">—</span>
        </article>
    </section>

    <!-- Meta mensual -->
    <section class="panel panel-meta" aria-label="Meta mensual">
        <div>
            <span class="texto-superior">✦ META MENSUAL</span>
            <div class="meta-cifras">
                <strong id="meta-actual">$0</strong>
                <span id="meta-texto">de $0</span>
            </div>
            <div class="barra-meta" id="barra-meta" role="progressbar"
                 aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" aria-label="Progreso de la meta">
                <div id="barra-meta-relleno"></div>
            </div>
            <div class="meta-detalle">
                <span id="meta-falta">—</span>
                <span id="meta-proyeccion">—</span>
            </div>
        </div>

        <form class="meta-form" id="form-meta">
            <label for="meta-input">CAMBIAR META DEL MES ($)</label>
            <div class="meta-form-fila">
                <input type="number" id="meta-input" min="1000" step="1000" inputmode="numeric" required>
                <button type="submit">GUARDAR</button>
            </div>
        </form>
    </section>

    <!-- Gráficas -->
    <section class="fila-graficas">
        <article class="panel">
            <span class="texto-superior">✦ VENTAS POR CERVEZA</span>
            <h2>¿Qué se vende más?</h2>
            <div id="pastel" class="pastel-caja"></div>
        </article>

        <article class="panel">
            <div class="panel-cabecera">
                <div>
                    <span class="texto-superior">✦ INGRESOS</span>
                    <h2 id="barras-titulo">Últimos 6 meses</h2>
                </div>
                <div class="selector" role="group" aria-label="Periodo de la gráfica">
                    <button type="button" data-periodo="mes" class="activo">Meses</button>
                    <button type="button" data-periodo="dia">Días</button>
                </div>
            </div>
            <div id="barras" class="barras-caja"></div>
        </article>
    </section>

    <!-- Clientes -->
    <section class="fila-clientes-prov">
        <article class="panel">
            <span class="texto-superior">✦ MEJORES CLIENTES</span>
            <h2>Quién más compra</h2>
            <div id="clientes"></div>
            <p id="nota-clientes" class="nota-clientes"></p>
        </article>
    </section>

    <!-- Accesos de clientes -->
    <section class="panel">
        <span class="texto-superior">✦ ACTIVIDAD</span>
        <h2>Registros y sesiones de clientes</h2>
        <div id="accesos" class="tabla-scroll"></div>
    </section>

    <!-- Proveedores -->
    <section class="panel" id="seccion-proveedores">
        <div class="panel-cabecera">
            <div>
                <span class="texto-superior">✦ PROVEEDORES</span>
                <h2>Proveedores y qué nos suministra cada uno</h2>
            </div>
            <button type="button" id="nuevo-proveedor">+ NUEVO PROVEEDOR</button>
        </div>
        <div id="proveedores" class="proveedores-grid"></div>
    </section>

</main>

<!-- Formulario de proveedor -->
<dialog id="dialogo-proveedor" class="dialogo">
    <form id="form-proveedor" method="dialog">
        <h2 id="dialogo-titulo">Nuevo proveedor</h2>
        <input type="hidden" id="prov-id">

        <label for="prov-nombre">NOMBRE</label>
        <input type="text" id="prov-nombre" maxlength="100" required>

        <label for="prov-telefono">TELÉFONO</label>
        <input type="tel" id="prov-telefono" maxlength="20" required>

        <label for="prov-correo">CORREO (OPCIONAL)</label>
        <input type="email" id="prov-correo" maxlength="100">

        <label for="prov-direccion">DIRECCIÓN / CIUDAD (OPCIONAL)</label>
        <input type="text" id="prov-direccion" maxlength="150">

        <label>QUÉ NOS SUMINISTRA</label>
        <div id="prov-productos" class="checks"></div>

        <div class="dialogo-botones">
            <button type="button" id="prov-cancelar" class="boton-gris">CANCELAR</button>
            <button type="submit" id="prov-guardar">GUARDAR</button>
        </div>
    </form>
</dialog>

<div id="aviso" class="aviso" role="status" hidden></div>

<script src="js/admin.js"></script>
</body>
</html>
