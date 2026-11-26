const URL_LOGIN = "api/login.php";

const formulario = document.getElementById("form-login");
const botonEntrar = document.getElementById("entrar");
const mensajeError = document.getElementById("error-login");

function mostrarError(texto) {
    mensajeError.textContent = texto;
    mensajeError.hidden = false;
}

// Si ya hay una sesión abierta, entra directo al panel
async function revisarSesion() {
    try {
        const respuesta = await fetch(URL_LOGIN, { credentials: "same-origin" });
        const datos = await respuesta.json();

        if (datos.autenticado) {
            window.location.replace("admin.php");
        }
    } catch (error) {
        console.error(error);
    }
}

formulario.addEventListener("submit", async function(evento) {
    evento.preventDefault();
    mensajeError.hidden = true;
    botonEntrar.disabled = true;

    try {
        const respuesta = await fetch(URL_LOGIN, {
            method: "POST",
            credentials: "same-origin",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                accion: "login",
                usuario: document.getElementById("usuario").value,
                clave: document.getElementById("clave").value
            })
        });

        const datos = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error(datos.error || "No se pudo iniciar sesión.");
        }

        window.location.replace("admin.php");

    } catch (error) {
        mostrarError(
            error instanceof SyntaxError
                ? "El servidor no respondió bien. Revisa que XAMPP (Apache y MySQL) esté encendido."
                : error.message
        );
        document.getElementById("clave").value = "";
        document.getElementById("clave").focus();

    } finally {
        botonEntrar.disabled = false;
    }
});

revisarSesion();
