<?php
require_once __DIR__ . "/db.php";
require_once __DIR__ . "/sesion_cliente.php";

$metodo = $_SERVER["REQUEST_METHOD"];

// Datos completos del perfil (para editarlos)
if ($metodo === "GET" && isset($_GET["perfil"])) {
    requerirCliente();
    $q = $conexion->prepare("SELECT nombre, email, telefono FROM clientes WHERE id = ?");
    $q->execute([$_SESSION["cliente_id"]]);
    echo json_encode($q->fetch());
    exit;
}

// Estado de la sesión
if ($metodo === "GET") {
    echo json_encode([
        "autenticado" => !empty($_SESSION["cliente_id"]),
        "nombre"      => $_SESSION["cliente_nombre"] ?? null,
        "telefono"    => $_SESSION["cliente_telefono"] ?? null
    ]);
    exit;
}

if ($metodo !== "POST") {
    http_response_code(405);
    echo json_encode(["error" => "Método no permitido."]);
    exit;
}

$d      = json_decode(file_get_contents("php://input"), true) ?: [];
$accion = $d["accion"] ?? "";

function abrirSesion(array $c): void
{
    session_regenerate_id(true);
    $_SESSION["cliente_id"]       = (int)$c["id"];
    $_SESSION["cliente_nombre"]   = $c["nombre"];
    $_SESSION["cliente_telefono"] = $c["telefono"];
}

function registrarAcceso(PDO $c, int $id, string $accion): void
{
    try {
        $c->prepare("INSERT INTO accesos_clientes (cliente_id, accion, ip) VALUES (?, ?, ?)")
          ->execute([$id, $accion, $_SERVER["REMOTE_ADDR"] ?? null]);
    } catch (PDOException $e) { /* si falta pedidos.sql, no se bloquea el login */ }
}

function fallo(int $codigo, string $texto): void
{
    http_response_code($codigo);
    echo json_encode(["error" => $texto]);
    exit;
}

try {
    if ($accion === "logout") {
        if (!empty($_SESSION["cliente_id"])) registrarAcceso($conexion, (int)$_SESSION["cliente_id"], "logout");
        $_SESSION = [];
        session_destroy();
        echo json_encode(["mensaje" => "Sesión cerrada."]);

    } elseif ($accion === "registro") {
        $nombre   = trim((string)($d["nombre"] ?? ""));
        $email    = strtolower(trim((string)($d["email"] ?? "")));
        $telefono = preg_replace("/\D+/", "", (string)($d["telefono"] ?? ""));
        $clave    = (string)($d["clave"] ?? "");

        if ($nombre === "" || mb_strlen($nombre) > 100)  fallo(400, "Escribe tu nombre.");
        if (!filter_var($email, FILTER_VALIDATE_EMAIL))  fallo(400, "Correo no válido.");
        if (strlen($telefono) < 7 || strlen($telefono) > 15) fallo(400, "Teléfono no válido (7 a 15 dígitos).");
        if (strlen($clave) < 6)                          fallo(400, "La clave debe tener mínimo 6 caracteres.");

        $existe = $conexion->prepare("SELECT id FROM clientes WHERE email = ?");
        $existe->execute([$email]);
        if ($existe->fetch()) fallo(409, "Ese correo ya está registrado.");

        $conexion->prepare("INSERT INTO clientes (nombre, email, telefono, clave_hash) VALUES (?, ?, ?, ?)")
                 ->execute([$nombre, $email, $telefono, password_hash($clave, PASSWORD_DEFAULT)]);

        $nuevoId = (int)$conexion->lastInsertId();
        abrirSesion(["id" => $nuevoId, "nombre" => $nombre, "telefono" => $telefono]);
        registrarAcceso($conexion, $nuevoId, "registro");
        echo json_encode(["mensaje" => "Cuenta creada.", "nombre" => $nombre]);

    } elseif ($accion === "login") {
        $email = strtolower(trim((string)($d["email"] ?? "")));
        $clave = (string)($d["clave"] ?? "");

        $q = $conexion->prepare("SELECT id, nombre, telefono, clave_hash FROM clientes WHERE email = ?");
        $q->execute([$email]);
        $c = $q->fetch();

        if (!$c || !password_verify($clave, $c["clave_hash"])) {
            fallo(401, "Correo o clave incorrectos.");
        }

        abrirSesion($c);
        registrarAcceso($conexion, (int)$c["id"], "login");
        echo json_encode(["mensaje" => "Bienvenido.", "nombre" => $c["nombre"]]);

    } elseif ($accion === "actualizar") {
        requerirCliente();
        $nombre   = trim((string)($d["nombre"] ?? ""));
        $email    = strtolower(trim((string)($d["email"] ?? "")));
        $telefono = preg_replace("/\D+/", "", (string)($d["telefono"] ?? ""));

        if ($nombre === "" || mb_strlen($nombre) > 100)  fallo(400, "Escribe tu nombre.");
        if (!filter_var($email, FILTER_VALIDATE_EMAIL))  fallo(400, "Correo no válido.");
        if (strlen($telefono) < 7 || strlen($telefono) > 15) fallo(400, "Teléfono no válido (7 a 15 dígitos).");

        $otro = $conexion->prepare("SELECT id FROM clientes WHERE email = ? AND id <> ?");
        $otro->execute([$email, $_SESSION["cliente_id"]]);
        if ($otro->fetch()) fallo(409, "Ese correo ya lo usa otra cuenta.");

        $conexion->prepare("UPDATE clientes SET nombre = ?, email = ?, telefono = ? WHERE id = ?")
                 ->execute([$nombre, $email, $telefono, $_SESSION["cliente_id"]]);

        $_SESSION["cliente_nombre"]   = $nombre;
        $_SESSION["cliente_telefono"] = $telefono;
        echo json_encode(["mensaje" => "Datos actualizados.", "nombre" => $nombre]);

    } elseif ($accion === "cambiar_clave") {
        requerirCliente();
        $actual = (string)($d["clave_actual"] ?? "");
        $nueva  = (string)($d["clave_nueva"] ?? "");
        if (strlen($nueva) < 6) fallo(400, "La clave nueva debe tener mínimo 6 caracteres.");

        $q = $conexion->prepare("SELECT clave_hash FROM clientes WHERE id = ?");
        $q->execute([$_SESSION["cliente_id"]]);
        if (!password_verify($actual, (string)$q->fetchColumn())) fallo(401, "La clave actual no es correcta.");

        $conexion->prepare("UPDATE clientes SET clave_hash = ? WHERE id = ?")
                 ->execute([password_hash($nueva, PASSWORD_DEFAULT), $_SESSION["cliente_id"]]);
        echo json_encode(["mensaje" => "Clave actualizada."]);

    } else {
        fallo(400, "Acción no válida.");
    }
} catch (PDOException $e) {
    fallo(500, "Error de base de datos. ¿Ejecutaste clientes.sql?");
}
