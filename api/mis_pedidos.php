<?php
require_once __DIR__ . "/db.php";
require_once __DIR__ . "/sesion_cliente.php";
requerirCliente();

try {
    $q = $conexion->prepare(
        "SELECT v.id, DATE_FORMAT(v.fecha, '%Y-%m-%d %H:%i') AS fecha, v.total, v.medio_pago, v.estado, v.pagado,
                GROUP_CONCAT(CONCAT(d.cantidad, ' x ', p.nombre) SEPARATOR ', ') AS detalle
         FROM ventas v
         JOIN detalle_venta d ON d.venta_id = v.id
         JOIN productos p ON p.id = d.producto_id
         WHERE v.cliente_id = ?
         GROUP BY v.id, v.fecha, v.total, v.medio_pago, v.estado, v.pagado
         ORDER BY v.id DESC"
    );
    $q->execute([$_SESSION["cliente_id"]]);
    echo json_encode($q->fetchAll());
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(["error" => "No se pudieron cargar tus pedidos."]);
}
