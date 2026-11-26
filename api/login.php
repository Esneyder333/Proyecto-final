<?php
require_once __DIR__ . "/db.php";
require_once __DIR__ . "/auth.php";

$metodo = $_SERVER["REQUEST_METHOD"];

// Estado de la sesión (lo usa el panel para saber si hay que ir al login)
if ($metodo === "GET") {
    echo json_encode([
        "autenticado" => !empty($_SESSION["admin_id"]),
        "usuario"     => $_SESSION["admin_usuario"] ?? null
    ]);
    exit;
}

if ($metodo !== "POST") {
    header("Allow: GET, POST");
    http_response_code(405);
    echo json_encode(["error" => "Método no permitido."]);
    exit;
}

$datos  = json_decode(file_get_contents("php://input"), true);
$accion = is_array($datos) ? ($datos["accion"] ?? "login") : "login";

// Cerrar sesión
if ($accion === "logout") {
    $_SESSION = [];
    if (ini_get("session.use_cookies")) {
        $p = session_get_cookie_params();
        setcookie(session_name(), "", time() - 3600, $p["path"], $p["domain"], $p["secure"], $p["httponly"]);
    }
    session_destroy();
    echo json_encode(["mensaje" => "Sesión cerrada."]);
    exit;
}

// Iniciar sesión
$usuario = trim((string)($datos["usuario"] ?? ""));
$clave   = (string)($datos["clave"] ?? "");

if ($usuario === "" || $clave === "") {
    http_response_code(400);
    echo json_encode(["error" => "Escribe tu usuario y tu clave."]);
    exit;
}

// Freno básico: 5 intentos fallidos = 60 segundos de espera
$ahora = time();
if (($_SESSION["bloqueado_hasta"] ?? 0) > $ahora) {
    http_response_code(429);
    echo json_encode(["error" => "Demasiados intentos. Espera " . ($_SESSION["bloqueado_hasta"] - $ahora) . " segundos."]);
    exit;
}

try {
    $consulta = $conexion->prepare("SELECT id, usuario, clave_hash FROM usuarios WHERE usuario = ?");
    $consulta->execute([$usuario]);
    $fila = $consulta->fetch();

    // Se compara siempre contra un hash para que el tiempo de respuesta no delate si el usuario existe
    $hash = $fila["clave_hash"] ?? '$2y$10$y2FIxB5KWGhhIvXd4rxj2.NbmySkRGRlQUGjp82FEsXQE2WG0maxe';
    $ok   = password_verify($clave, $hash) && $fila;

    if (!$ok) {
        $_SESSION["intentos"] = ($_SESSION["intentos"] ?? 0) + 1;
        if ($_SESSION["intentos"] >= 5) {
            $_SESSION["bloqueado_hasta"] = $ahora + 60;
            $_SESSION["intentos"] = 0;
        }
        usleep(500000);
        http_response_code(401);
        echo json_encode(["error" => "Usuario o clave incorrectos."]);
        exit;
    }

    session_regenerate_id(true);
    $_SESSION["admin_id"]      = (int)$fila["id"];
    $_SESSION["admin_usuario"] = $fila["usuario"];
    $_SESSION["intentos"]      = 0;

    echo json_encode(["mensaje" => "Bienvenido.", "usuario" => $fila["usuario"]]);

} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(["error" => "No se pudo consultar los usuarios. ¿Ejecutaste admin.sql?"]);
}
