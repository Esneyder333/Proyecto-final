<?php
require_once __DIR__ . "/db.php";
require_once __DIR__ . "/auth.php";
requerirAdmin();

$metodo = $_SERVER["REQUEST_METHOD"];

function leerProveedor(): array
{
    $d = json_decode(file_get_contents("php://input"), true);

    if (!is_array($d)) {
        throw new InvalidArgumentException("Datos no válidos.");
    }

    $nombre    = trim((string)($d["nombre"] ?? ""));
    $telefono  = trim((string)($d["telefono"] ?? ""));
    $correo    = trim((string)($d["correo"] ?? ""));
    $direccion = trim((string)($d["direccion"] ?? ""));

    if ($nombre === "" || mb_strlen($nombre) > 100) {
        throw new InvalidArgumentException("Escribe el nombre del proveedor (máximo 100 caracteres).");
    }
    if ($telefono === "" || mb_strlen($telefono) > 20) {
        throw new InvalidArgumentException("Escribe un teléfono válido (máximo 20 caracteres).");
    }
    if ($correo !== "" && (mb_strlen($correo) > 100 || !filter_var($correo, FILTER_VALIDATE_EMAIL))) {
        throw new InvalidArgumentException("El correo no es válido.");
    }
    if (mb_strlen($direccion) > 150) {
        throw new InvalidArgumentException("La dirección es muy larga (máximo 150 caracteres).");
    }

    $productos = [];
    foreach ((array)($d["productos"] ?? []) as $id) {
        $id = filter_var($id, FILTER_VALIDATE_INT);
        if ($id && $id > 0) {
            $productos[$id] = $id;
        }
    }

    return [
        "id"        => (int)($d["id"] ?? 0),
        "nombre"    => $nombre,
        "telefono"  => $telefono,
        "correo"    => $correo === "" ? null : $correo,
        "direccion" => $direccion === "" ? null : $direccion,
        "productos" => array_values($productos)
    ];
}

function guardarProductos(PDO $conexion, int $proveedorId, array $productos): void
{
    $conexion->prepare("DELETE FROM proveedor_productos WHERE proveedor_id = ?")->execute([$proveedorId]);

    $insertar = $conexion->prepare(
        "INSERT INTO proveedor_productos (proveedor_id, producto_id)
         SELECT ?, id FROM productos WHERE id = ?"
    );
    foreach ($productos as $productoId) {
        $insertar->execute([$proveedorId, $productoId]);
    }
}

try {
    if ($metodo === "GET") {
        $proveedores = $conexion->query("SELECT * FROM proveedores ORDER BY nombre")->fetchAll();

        $relaciones = $conexion->query(
            "SELECT pp.proveedor_id, p.id, p.nombre, p.categoria
             FROM proveedor_productos pp
             JOIN productos p ON p.id = pp.producto_id
             ORDER BY p.nombre"
        )->fetchAll();

        $porProveedor = [];
        foreach ($relaciones as $r) {
            $porProveedor[$r["proveedor_id"]][] = [
                "id"        => (int)$r["id"],
                "nombre"    => $r["nombre"],
                "categoria" => $r["categoria"]
            ];
        }

        foreach ($proveedores as &$p) {
            $p["id"] = (int)$p["id"];
            $p["productos"] = $porProveedor[$p["id"]] ?? [];
        }
        unset($p);

        $catalogo = $conexion->query("SELECT id, nombre, categoria FROM productos ORDER BY nombre")->fetchAll();

        echo json_encode(["proveedores" => $proveedores, "catalogo" => $catalogo]);

    } elseif ($metodo === "POST" || $metodo === "PUT") {
        $p = leerProveedor();
        $conexion->beginTransaction();

        if ($metodo === "POST") {
            $conexion->prepare(
                "INSERT INTO proveedores (nombre, telefono, correo, direccion) VALUES (?, ?, ?, ?)"
            )->execute([$p["nombre"], $p["telefono"], $p["correo"], $p["direccion"]]);
            $id = (int)$conexion->lastInsertId();
            http_response_code(201);
        } else {
            if ($p["id"] < 1) {
                throw new InvalidArgumentException("Falta el ID del proveedor.");
            }
            $existe = $conexion->prepare("SELECT COUNT(*) FROM proveedores WHERE id = ?");
            $existe->execute([$p["id"]]);
            if (!(int)$existe->fetchColumn()) {
                throw new InvalidArgumentException("El proveedor no existe.");
            }
            $conexion->prepare(
                "UPDATE proveedores SET nombre = ?, telefono = ?, correo = ?, direccion = ? WHERE id = ?"
            )->execute([$p["nombre"], $p["telefono"], $p["correo"], $p["direccion"], $p["id"]]);
            $id = $p["id"];
        }

        guardarProductos($conexion, $id, $p["productos"]);
        $conexion->commit();

        echo json_encode(["mensaje" => $metodo === "POST" ? "Proveedor registrado." : "Proveedor actualizado.", "id" => $id]);

    } elseif ($metodo === "DELETE") {
        $id = $_GET["id"] ?? "";

        if (!ctype_digit((string)$id) || (int)$id < 1) {
            http_response_code(400);
            echo json_encode(["error" => "Indica un ID válido."]);
            exit;
        }

        $consulta = $conexion->prepare("DELETE FROM proveedores WHERE id = ?");
        $consulta->execute([$id]);

        if ($consulta->rowCount() === 0) {
            http_response_code(404);
            echo json_encode(["error" => "Proveedor no encontrado."]);
        } else {
            echo json_encode(["mensaje" => "Proveedor eliminado."]);
        }

    } else {
        header("Allow: GET, POST, PUT, DELETE");
        http_response_code(405);
        echo json_encode(["error" => "Método no permitido."]);
    }

} catch (InvalidArgumentException $e) {
    if ($conexion->inTransaction()) {
        $conexion->rollBack();
    }
    http_response_code(400);
    echo json_encode(["error" => $e->getMessage()]);

} catch (PDOException $e) {
    if ($conexion->inTransaction()) {
        $conexion->rollBack();
    }
    http_response_code(500);
    echo json_encode(["error" => "No se pudo procesar la operación. ¿Ejecutaste admin.sql?"]);
}
