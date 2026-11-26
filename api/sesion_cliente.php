<?php
// Sesión del CLIENTE (distinta a la del admin). Se incluye en las APIs de cliente.
if (session_status() === PHP_SESSION_NONE) {
    session_name("hangar_cliente");
    session_set_cookie_params([
        "lifetime" => 0,
        "path"     => "/",
        "httponly" => true,
        "samesite" => "Strict"
    ]);
    session_start();
}

function requerirCliente(): void
{
    if (empty($_SESSION["cliente_id"])) {
        http_response_code(401);
        echo json_encode(["error" => "Inicia sesión para continuar."]);
        exit;
    }
}
