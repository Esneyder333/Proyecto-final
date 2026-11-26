<?php
// Solo se puede ejecutar desde la consola, nunca desde el navegador.
// Uso (en XAMPP):  C:\xampp\php\php.exe cambiar_clave.php admin MiNuevaClave
if (php_sapi_name() !== "cli") {
    http_response_code(404);
    exit;
}

if ($argc < 3) {
    echo "Uso: php cambiar_clave.php USUARIO NUEVA_CLAVE\n";
    exit(1);
}

if (strlen($argv[2]) < 8) {
    echo "La clave debe tener al menos 8 caracteres.\n";
    exit(1);
}

require_once __DIR__ . "/db.php";

$hash = password_hash($argv[2], PASSWORD_BCRYPT);
$sql  = "INSERT INTO usuarios (usuario, clave_hash) VALUES (?, ?)
         ON DUPLICATE KEY UPDATE clave_hash = VALUES(clave_hash)";
$conexion->prepare($sql)->execute([$argv[1], $hash]);

echo "Listo: la clave de '" . $argv[1] . "' fue actualizada.\n";
