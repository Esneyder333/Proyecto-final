<?php
require_once __DIR__ . "/db.php";
require_once __DIR__ . "/sesion_cliente.php";
requerirCliente();

$cid    = (int)$_SESSION["cliente_id"];
$metodo = $_SERVER["REQUEST_METHOD"];

try {
    if ($metodo === "GET") {
        $q = $conexion->prepare("SELECT producto_id, cantidad FROM carrito WHERE cliente_id = ?");
        $q->execute([$cid]);
        echo json_encode($q->fetchAll());

    } elseif ($metodo === "POST") {
        // Reemplaza todo el carrito del cliente por la lista recibida
        $d     = json_decode(file_get_contents("php://input"), true);
        $items = is_array($d["items"] ?? null) ? $d["items"] : [];

        $conexion->beginTransaction();
        $conexion->prepare("DELETE FROM carrito WHERE cliente_id = ?")->execute([$cid]);

        $ins = $conexion->prepare(
            "INSERT INTO carrito (cliente_id, producto_id, cantidad)
             SELECT ?, id, ? FROM productos WHERE id = ?"
        );
        foreach ($items as $it) {
            $pid = filter_var($it["producto_id"] ?? null, FILTER_VALIDATE_INT);
            $cant = filter_var($it["cantidad"] ?? null, FILTER_VALIDATE_INT);
            if ($pid && $cant && $cant > 0) {
                $ins->execute([$cid, $cant, $pid]);
            }
        }
        $conexion->commit();
        echo json_encode(["mensaje" => "Carrito guardado."]);

    } else {
        http_response_code(405);
        echo json_encode(["error" => "Método no permitido."]);
    }
} catch (PDOException $e) {
    if ($conexion->inTransaction()) $conexion->rollBack();
    http_response_code(500);
    echo json_encode(["error" => "No se pudo guardar el carrito."]);
}
