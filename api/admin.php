<?php
require_once __DIR__ . "/db.php";
require_once __DIR__ . "/auth.php";
requerirAdmin();

date_default_timezone_set("America/Bogota");

$metodo = $_SERVER["REQUEST_METHOD"];

try {
    // ----- Guardar la meta mensual -----
    if ($metodo === "POST") {
        $datos = json_decode(file_get_contents("php://input"), true);
        $meta  = is_array($datos) ? ($datos["meta_mensual"] ?? null) : null;

        if (!is_numeric($meta) || $meta <= 0 || $meta > 10000000000) {
            http_response_code(400);
            echo json_encode(["error" => "Escribe una meta mayor a cero."]);
            exit;
        }

        $meta = (int)round($meta);
        $conexion->prepare(
            "INSERT INTO configuracion (clave, valor) VALUES ('meta_mensual', ?)
             ON DUPLICATE KEY UPDATE valor = VALUES(valor)"
        )->execute([(string)$meta]);

        echo json_encode(["mensaje" => "Meta actualizada.", "meta_mensual" => $meta]);
        exit;
    }

    if ($metodo !== "GET") {
        header("Allow: GET, POST");
        http_response_code(405);
        echo json_encode(["error" => "Método no permitido."]);
        exit;
    }

    // ----- Estadísticas -----
    $inicioMes  = date("Y-m-01 00:00:00");
    $inicioSig  = date("Y-m-01 00:00:00", strtotime("first day of next month"));
    $diaActual  = (int)date("j");
    $diasDelMes = (int)date("t");

    // Meta
    $fila = $conexion->query("SELECT valor FROM configuracion WHERE clave = 'meta_mensual'")->fetch();
    $meta = $fila ? (float)$fila["valor"] : 0.0;

    // Totales históricos
    $tot = $conexion->query(
        "SELECT COUNT(*) AS ventas, COALESCE(SUM(total), 0) AS ingresos FROM ventas WHERE estado <> 'Cancelado'"
    )->fetch();

    // Mes actual
    $q = $conexion->prepare(
        "SELECT COUNT(*) AS ventas, COALESCE(SUM(total), 0) AS ingresos
         FROM ventas WHERE fecha >= ? AND fecha < ? AND estado <> 'Cancelado'"
    );
    $q->execute([$inicioMes, $inicioSig]);
    $mes = $q->fetch();

    // Promedio de ingresos por mes (sobre los meses que tienen ventas)
    $prom = $conexion->query(
        "SELECT COALESCE(AVG(t), 0) AS promedio, COUNT(*) AS meses FROM (
            SELECT SUM(total) AS t FROM ventas WHERE estado <> 'Cancelado' GROUP BY DATE_FORMAT(fecha, '%Y-%m')
         ) m"
    )->fetch();

    $ingresosMes = (float)$mes["ingresos"];

    $resumen = [
        "ingresos_totales"   => (float)$tot["ingresos"],
        "ventas_totales"     => (int)$tot["ventas"],
        "ticket_promedio"    => (int)$tot["ventas"] > 0 ? round((float)$tot["ingresos"] / (int)$tot["ventas"]) : 0,
        "ingresos_mes"       => $ingresosMes,
        "ventas_mes"         => (int)$mes["ventas"],
        "meta_mensual"       => $meta,
        "progreso_meta"      => $meta > 0 ? round($ingresosMes / $meta * 100, 1) : 0,
        "falta_meta"         => max(0, $meta - $ingresosMes),
        "promedio_mensual"   => round((float)$prom["promedio"]),
        "meses_con_ventas"   => (int)$prom["meses"],
        "promedio_diario_mes"=> round($ingresosMes / max(1, $diaActual)),
        "proyeccion_mes"     => round($ingresosMes / max(1, $diaActual) * $diasDelMes),
        "dia_actual"         => $diaActual,
        "dias_del_mes"       => $diasDelMes,
        "mes_nombre"         => ["", "enero", "febrero", "marzo", "abril", "mayo", "junio", "julio",
                                 "agosto", "septiembre", "octubre", "noviembre", "diciembre"][(int)date("n")]
    ];

    // Ventas por cerveza (pastel)
    $porProducto = $conexion->query(
        "SELECT p.nombre,
                SUM(d.cantidad) AS unidades,
                SUM(d.cantidad * d.precio) AS ingresos
         FROM detalle_venta d
         JOIN productos p ON p.id = d.producto_id
         JOIN ventas v ON v.id = d.venta_id AND v.estado <> 'Cancelado'
         GROUP BY p.id, p.nombre
         ORDER BY ingresos DESC"
    )->fetchAll();

    foreach ($porProducto as &$p) {
        $p["unidades"] = (int)$p["unidades"];
        $p["ingresos"] = (float)$p["ingresos"];
    }
    unset($p);

    // Ingresos por mes: últimos 6 meses (barras)
    $meses = [];
    for ($i = 5; $i >= 0; $i--) {
        $clave = date("Y-m", strtotime("first day of -$i month"));
        $meses[$clave] = [
            "clave"    => $clave,
            "etiqueta" => ["", "Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"]
                          [(int)substr($clave, 5, 2)],
            "ingresos" => 0
        ];
    }
    $desdeMeses = date("Y-m-01 00:00:00", strtotime("first day of -5 month"));
    $q = $conexion->prepare(
        "SELECT DATE_FORMAT(fecha, '%Y-%m') AS m, SUM(total) AS t
         FROM ventas WHERE fecha >= ? AND estado <> 'Cancelado' GROUP BY m"
    );
    $q->execute([$desdeMeses]);
    foreach ($q->fetchAll() as $f) {
        if (isset($meses[$f["m"]])) {
            $meses[$f["m"]]["ingresos"] = (float)$f["t"];
        }
    }

    // Ingresos por día: últimos 14 días (barras)
    $dias = [];
    for ($i = 13; $i >= 0; $i--) {
        $clave = date("Y-m-d", strtotime("-$i day"));
        $dias[$clave] = [
            "clave"    => $clave,
            "etiqueta" => date("j/n", strtotime($clave)),
            "ingresos" => 0
        ];
    }
    $desdeDias = date("Y-m-d 00:00:00", strtotime("-13 day"));
    $q = $conexion->prepare(
        "SELECT DATE(fecha) AS d, SUM(total) AS t FROM ventas WHERE fecha >= ? AND estado <> 'Cancelado' GROUP BY d"
    );
    $q->execute([$desdeDias]);
    foreach ($q->fetchAll() as $f) {
        if (isset($dias[$f["d"]])) {
            $dias[$f["d"]]["ingresos"] = (float)$f["t"];
        }
    }

    // Clientes que más compran (por teléfono, así "Juan" y "juan p." cuentan como uno)
    $clientes = $conexion->query(
        "SELECT MAX(cliente_nombre) AS nombre,
                cliente_telefono AS telefono,
                COUNT(*) AS compras,
                SUM(total) AS total
         FROM ventas
         WHERE cliente_telefono IS NOT NULL AND cliente_telefono <> '' AND estado <> 'Cancelado'
         GROUP BY cliente_telefono
         ORDER BY total DESC
         LIMIT 5"
    )->fetchAll();

    foreach ($clientes as &$c) {
        $c["compras"] = (int)$c["compras"];
        $c["total"]   = (float)$c["total"];
    }
    unset($c);

    $sinCliente = (int)$conexion->query(
        "SELECT COUNT(*) FROM ventas WHERE cliente_telefono IS NULL OR cliente_telefono = ''"
    )->fetchColumn();

    echo json_encode([
        "resumen"          => $resumen,
        "por_producto"     => $porProducto,
        "por_mes"          => array_values($meses),
        "por_dia"          => array_values($dias),
        "top_clientes"     => $clientes,
        "ventas_sin_cliente" => $sinCliente
    ]);

} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(["error" => "No se pudieron calcular las estadísticas. ¿Ejecutaste admin.sql?"]);
}
