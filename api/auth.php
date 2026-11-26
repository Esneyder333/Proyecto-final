<?php
// Sesión del administrador. Se incluye en las APIs protegidas.
if (session_status() === PHP_SESSION_NONE) {
    session_name("hangar_admin");
    session_set_cookie_params([
        "lifetime" => 0,
        "path"     => "/",
        "httponly" => true,
        "samesite" => "Strict",
        "secure"   => !empty($_SERVER["HTTPS"])
    ]);
    session_start();
}

function requerirAdmin(): void
{
    if (empty($_SESSION["admin_id"])) {
        http_response_code(401);
        echo json_encode(["error" => "Debes iniciar sesión."]);
        exit;
    }
}
