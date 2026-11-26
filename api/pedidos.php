<?php
// Pedidos y accesos de clientes: solo para el administrador
require_once __DIR__ . "/db.php";
require_once __DIR__ . "/auth.php";
requerirAdmin();

$metodo = $_SERVER["REQUEST_METHOD"];

try {
    if ($metodo === "GET" && ($_GET["vista"] ?? "") === "accesos") {
        $conexion->exec(
            "DELETE FROM accesos_clientes
             WHERE fecha < CURRENT_TIMESTAMP - INTERVAL 365 DAY"
        );
        echo json_encode($conexion->query(
            "SELECT a.accion, c.nombre, c.email, a.ip,
                    DATE_FORMAT(a.fecha, '%Y-%m-%d %H:%i') AS fecha
             FROM accesos_clientes a JOIN clientes c ON c.id = a.cliente_id
             ORDER BY a.id DESC LIMIT 30"
        )->fetchAll());

    } elseif ($metodo === "GET") {
        $pedidos = $conexion->query(
            "SELECT v.id, DATE_FORMAT(v.fecha, '%Y-%m-%d %H:%i') AS fecha, v.total, v.medio_pago,
                    v.estado, v.pagado, v.cliente_nombre, v.cliente_telefono,
                    GROUP_CONCAT(CONCAT(d.cantidad, ' x ', p.nombre) SEPARATOR ', ') AS detalle
             FROM ventas v
             LEFT JOIN detalle_venta d ON d.venta_id = v.id
             LEFT JOIN productos p ON p.id = d.producto_id
             GROUP BY v.id
             ORDER BY (v.estado = 'Pendiente') DESC, v.id DESC
             LIMIT 200"
        )->fetchAll();

        foreach ($pedidos as &$p) {
            $p["id"]     = (int)$p["id"];
            $p["total"]  = (float)$p["total"];
            $p["pagado"] = (int)$p["pagado"];
        }
        echo json_encode($pedidos);

    } elseif ($metodo === "POST") {
        // Cambiar estado y/o pago:  { id, estado?, pagado? }
        $d  = json_decode(file_get_contents("php://input"), true) ?: [];
        $id = filter_var($d["id"] ?? null, FILTER_VALIDATE_INT);
        if (!$id) throw new InvalidArgumentException("Pedido no válido.");

        $conexion->beginTransaction();
        $q = $conexion->prepare("SELECT estado FROM ventas WHERE id = ? FOR UPDATE");
        $q->execute([$id]);
        $actual = $q->fetchColumn();
        if ($actual === false) throw new InvalidArgumentException("El pedido no existe.");

        if (isset($d["estado"])) {
            $nuevo = (string)$d["estado"];
            if (!in_array($nuevo, ["Pendiente", "Entregado", "Cancelado"], true)) {
                throw new InvalidArgumentException("Estado no válido.");
            }
            if ($actual === "Cancelado" && $nuevo !== "Cancelado") {
                throw new InvalidArgumentException("Un pedido cancelado no se puede reabrir.");
            }
            if ($nuevo === "Cancelado" && $actual !== "Cancelado") {
                // Se devuelven las unidades al inventario
                $conexion->prepare(
                    "UPDATE productos p JOIN detalle_venta d ON d.producto_id = p.id
                     SET p.stock = p.stock + d.cantidad WHERE d.venta_id = ?"
                )->execute([$id]);
            }
            $conexion->prepare("UPDATE ventas SET estado = ? WHERE id = ?")->execute([$nuevo, $id]);
        }

        if (isset($d["pagado"])) {
            $conexion->prepare("UPDATE ventas SET pagado = ? WHERE id = ?")
                     ->execute([$d["pagado"] ? 1 : 0, $id]);
        }

        $conexion->commit();
        echo json_encode(["mensaje" => "Pedido #$id actualizado."]);

    } else {
        http_response_code(405);
        echo json_encode(["error" => "Método no permitido."]);
    }
} catch (InvalidArgumentException $e) {
    if ($conexion->inTransaction()) $conexion->rollBack();
    http_response_code(400);
    echo json_encode(["error" => $e->getMessage()]);
} catch (PDOException $e) {
    if ($conexion->inTransaction()) $conexion->rollBack();
    http_response_code(500);
    echo json_encode(["error" => "Error de base de datos. ¿Ejecutaste pedidos.sql?"]);
}
