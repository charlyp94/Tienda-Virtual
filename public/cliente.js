// =========================================================================
// 1. PANTALLA DE LOGIN (INICIO DE SESIÓN CON VALIDACIÓN REAL)
// =========================================================================
const formLogin = document.getElementById('formLogin');

if (formLogin) {
    formLogin.addEventListener('submit', async function(event) {
        event.preventDefault();

        const email = document.getElementById('email').value.trim();
        const password = document.getElementById('password').value;

        if (email === "" || password === "") {
            Swal.fire({
                title: 'Campos vacíos',
                text: 'Por favor, completá todos los campos para ingresar.',
                icon: 'warning',
                confirmButtonColor: '#f39c12'
            });
            return;
        }

        console.log("Datos de login listos para enviar:", { email });
        
        try {
            const respuesta = await fetch('/api/login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ email, password })
            });

            const datos = await respuesta.json();

            if (respuesta.ok) {
                Swal.fire({
                    title: '¡Ingreso exitoso!',
                    text: datos.mensaje || 'Redirigiendo al catálogo de la tienda...',
                    icon: 'success',
                    confirmButtonColor: '#27ae60',
                    timer: 1500,
                    showConfirmButton: false
                }).then(() => {
                    localStorage.setItem('usuarioNombre', datos.usuario.nombre); 
                    localStorage.setItem('usuarioId', datos.usuario.id);
                    window.location.href = 'index.html'; 
                });
            } else {
                Swal.fire({
                    title: 'Error de acceso',
                    text: datos.error || 'Credenciales incorrectas.',
                    icon: 'error',
                    confirmButtonColor: '#e74c3c'
                });
            }

        } catch (error) {
            console.error("Error en la conexión del login:", error);
            Swal.fire({
                title: 'Error de red',
                text: 'No se pudo conectar con el servidor. Asegurate de tener Node.js encendido.',
                icon: 'error',
                confirmButtonColor: '#c0392b'
            });
        }
    });
}

// =========================================================================
// 2. PANTALLA DE REGISTRO (CONEXIÓN CON NODE.JS Y MYSQL)
// =========================================================================
const formRegistro = document.getElementById('formRegistro');

if (formRegistro) {
    formRegistro.addEventListener('submit', async function(event) {
        event.preventDefault();

        const nombre = document.getElementById('nombre').value.trim();
        const email = document.getElementById('emailRegistro').value.trim();
        const password = document.getElementById('passRegistro').value;

        if (password.length < 6) {
            Swal.fire({
                title: 'Contraseña corta',
                text: 'La contraseña debe tener al menos 6 caracteres.',
                icon: 'warning',
                confirmButtonColor: '#f39c12'
            });
            return;
        }

        try {
            const respuesta = await fetch('/api/registro', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ nombre, email, password })
            });

            const datos = await respuesta.json();

            if (respuesta.ok) {
                Swal.fire({
                    title: '¡Bienvenido a la tienda!',
                    text: 'Tu cuenta fue creada con éxito. Ya podés ingresar.',
                    icon: 'success',
                    confirmButtonColor: '#3498db',
                    confirmButtonText: 'Ir al Login'
                }).then(() => {
                    window.location.href = 'login.html'; 
                });
            } else {
                Swal.fire({
                    title: '¡Ops! Algo salió mal',
                    text: datos.error,
                    icon: 'error',
                    confirmButtonColor: '#e74c3c'
                });
            }

        } catch (error) {
            console.error("Error en la conexión:", error);
            Swal.fire({
                title: 'Error de conexión',
                text: 'No se pudo conectar con el servidor. Asegurate de tener Node.js encendido.',
                icon: 'error',
                confirmButtonColor: '#c0392b'
            });
        }
    }); 
}

// =========================================================================
// 3. LÓGICA DEL CARRITO DE COMPRAS (CON BLOQUEO PARA VISITANTES)
// =========================================================================
let carrito = [];

function agregarAlCarrito(nombreProducto, precioProducto) {
    const usuarioLogueado = localStorage.getItem('usuarioId');

    if (!usuarioLogueado) {
        Swal.fire({
            title: '¡Identificate para comprar!',
            text: 'Para poder armar tu carrito de útiles y realizar pedidos, necesitas ingresar a tu cuenta.',
            icon: 'info',
            showCancelButton: true,
            confirmButtonColor: '#3498db',
            cancelButtonColor: '#7f8c8d',
            confirmButtonText: '🔑 Iniciar Sesión',
            cancelButtonText: 'Seguir mirando catálogo'
        }).then((result) => {
            if (result.isConfirmed) {
                window.location.href = 'login.html';
            }
        });
        return; 
    }

    const productoExistente = carrito.find(item => item.nombre === nombreProducto);

    if (productoExistente) {
        productoExistente.cantidad += 1;
    } else {
        carrito.push({
            nombre: nombreProducto,
            precio: Number(precioProducto), 
            cantidad: 1
        });
    }
    actualizarInterfazCarrito();
}

function actualizarInterfazCarrito() {
    const listaCarrito = document.getElementById('lista-carrito');
    const contadorCarrito = document.getElementById('contador-carrito');
    const precioTotal = document.getElementById('precio-total');
    const btnComprar = document.getElementById('btn-comprar');

    if (!listaCarrito) return;

    listaCarrito.innerHTML = '';

    if (carrito.length === 0) {
        listaCarrito.innerHTML = '<p class="carrito-vacio">El carrito está vacío</p>';
        if (contadorCarrito) contadorCarrito.innerText = '0';
        if (precioTotal) precioTotal.innerText = '$0';
        if (btnComprar) btnComprar.disabled = true;
        return;
    }

    let totalAcumulado = 0;
    let cantidadTotalDeUtiles = 0;

    carrito.forEach((producto, indice) => {
        const subtotal = producto.precio * producto.cantidad;
        totalAcumulado += subtotal;
        cantidadTotalDeUtiles += producto.cantidad;

        const itemHTML = document.createElement('div');
        itemHTML.style.display = 'flex';
        itemHTML.style.justifyContent = 'space-between';
        itemHTML.style.alignItems = 'center';
        itemHTML.style.marginBottom = '10px';
        itemHTML.style.fontSize = '14px';

        itemHTML.innerHTML = `
            <div>
                <strong>${producto.nombre}</strong> <br>
                <span style="color: #7f8c8d;">$${producto.precio.toLocaleString('es-AR')} x ${producto.cantidad}</span>
            </div>
            <div style="font-weight: bold; color: #2c3e50;">
                $${subtotal.toLocaleString('es-AR')}
                <button onclick="eliminarDelCarrito(${indice})" style="background: none; border: none; color: #e74c3c; cursor: pointer; margin-left: 8px;">❌</button>
            </div>
        `;
        listaCarrito.appendChild(itemHTML);
    });

    if (contadorCarrito) contadorCarrito.innerText = cantidadTotalDeUtiles;
    if (precioTotal) precioTotal.innerText = `$${totalAcumulado.toLocaleString('es-AR')}`;
    if (btnComprar) btnComprar.disabled = false;
}

function eliminarDelCarrito(indice) {
    if (carrito[indice].cantidad > 1) {
        carrito[indice].cantidad -= 1;
    } else {
        carrito.splice(indice, 1);
    }
    actualizarInterfazCarrito();
}

const btnComprar = document.getElementById('btn-comprar');
if (btnComprar) {
    console.log("¡Botón de comprar mapeado con éxito!");
    
    btnComprar.addEventListener('click', function() {
        const montoTotal = carrito.reduce((acc, item) => acc + (item.precio * item.cantidad), 0);

        Swal.fire({
            title: '¿Confirmar tu compra?',
            text: `Se registrará el pedido de tus útiles escolares por un total de $${montoTotal.toLocaleString('es-AR')}`,
            icon: 'question',
            showCancelButton: true,
            confirmButtonColor: '#27ae60',
            cancelButtonColor: '#7f8c8d',
            confirmButtonText: 'Sí, comprar',
            cancelButtonText: 'Cancelar'
        }).then(async (result) => {
            if (result.isConfirmed) {
                try {
                    console.log("Enviando datos al servidor Node...");

                    Swal.fire({
                        title: 'Procesando pedido...',
                        text: 'Por favor, aguardá un momento.',
                        allowOutsideClick: false,
                        didOpen: () => {
                            Swal.showLoading();
                        }
                    });

                    const usuarioId = localStorage.getItem('usuarioId'); 
                    const nombreUsuario = localStorage.getItem('usuarioNombre'); 

                    const respuesta = await fetch('/api/comprar', {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json'
                        },
                        body: JSON.stringify({
                            usuario_id: usuarioId,      
                            nombre_usuario: nombreUsuario, 
                            total: montoTotal,
                            utiles: carrito
                        })
                    });

                    const datos = await respuesta.json();
                    console.log("Respuesta de la API:", datos);

                    if (respuesta.ok) {
                        Swal.fire({
                            title: '¡Compra Guardada!',
                            text: `Pedido registrado con éxito. ID de Pedido: ${datos.pedido_id}`,
                            icon: 'success',
                            confirmButtonColor: '#3498db'
                        });
                        carrito = [];
                        actualizarInterfazCarrito();
                        verificarHistorialBotón();
                    } else {
                        Swal.fire({
                            title: 'Error en base de datos',
                            text: datos.error || 'No se pudo guardar el detalle.',
                            icon: 'error',
                            confirmButtonColor: '#e74c3c'
                        });
                    }
                } catch (error) {
                    console.error("Error de red:", error);
                    Swal.fire({
                        title: 'Error de red',
                        text: 'No hay conexión con el backend de Node.js.',
                        icon: 'error',
                        confirmButtonColor: '#c0392b'
                    });
                }
            }
        });
    });
}

// =========================================================================
// 4. VISTA DE DETALLE DE PRODUCTO (TIPO MERCADO LIBRE)
// =========================================================================
function verDetalle(nombre, urlImagen, descripcionCompleta, precio) {
    Swal.fire({
        html: `
            <div style="display: flex; flex-direction: column; align-items: center; text-align: left; font-family: 'Segoe UI', sans-serif;">
                <img src="${urlImagen}" alt="${nombre}" style="width: 100%; max-height: 250px; object-fit: contain; margin-bottom: 20px; background-color: #fafafa; border-radius: 8px; padding: 10px;">
                <h2 style="margin: 0 0 10px 0; color: #2c3e50; font-size: 22px; width: 100%;">${nombre}</h2>
                <p style="font-size: 26px; font-weight: bold; color: #27ae60; margin: 0 0 15px 0; width: 100%;">$${precio.toLocaleString('es-AR')}</p>
                <hr style="width: 100%; border: 0; border-top: 1px solid #eee; margin-bottom: 15px;">
                <h4 style="margin: 0 0 5px 0; color: #7f8c8d; text-transform: uppercase; font-size: 12px; letter-spacing: 1px;">Descripción del producto</h4>
                <p style="color: #34495e; font-size: 15px; line-height: 1.5; margin: 0 0 20px 0;">${descripcionCompleta}</p>
            </div>
        `,
        showCancelButton: true,
        confirmButtonColor: '#3498db',
        cancelButtonColor: '#7f8c8d',
        confirmButtonText: '🛒 Agregar al Carrito',
        cancelButtonText: 'Volver al catálogo',
        reverseButtons: true
    }).then((result) => {
        if (result.isConfirmed) {
            let nombreCorto = nombre; 
            if(nombre.includes("Mochila")) nombreCorto = "Mochila Escolar";
            if(nombre.includes("Cuaderno")) nombreCorto = "Cuaderno A4";
            if(nombre.includes("Lápices")) nombreCorto = "Lápices x12";
            if(nombre.includes("Cartuchera")) nombreCorto = "Cartuchera";
            if(nombre.includes("Clásica")) nombreCorto = "Carpeta 3 Anillos";
            if(nombre.includes("Selección")) nombreCorto = "Carpeta Selección";
            if(nombre.includes("Boca")) nombreCorto = "Carpeta Boca";
            if(nombre.includes("River")) nombreCorto = "Carpeta River";
            if(nombre.includes("Geometría")) nombreCorto = "Set Geometría";

            agregarAlCarrito(nombreCorto, precio);
        }
    });
}

// =========================================================================
// 5. NAVBAR DINÁMICA: DETECTAR VISITANTE O USUARIO LOGUEADO
// =========================================================================
document.addEventListener('DOMContentLoaded', function() {
    const menuVisitante = document.getElementById('menu-visitante');
    const menuUsuario = document.getElementById('menu-usuario');
    const contenedorNombre = document.getElementById('nombre-usuario-logueado');
    
    const nombreGuardado = localStorage.getItem('usuarioNombre');
    const idGuardado = localStorage.getItem('usuarioId');

    if (idGuardado && nombreGuardado) {
        if (menuVisitante) menuVisitante.style.display = 'none';
        if (menuUsuario) menuUsuario.style.display = 'flex';
        if (contenedorNombre) contenedorNombre.innerText = nombreGuardado;
    } else {
        if (menuVisitante) menuVisitante.style.display = 'flex';
        if (menuUsuario) menuUsuario.style.display = 'none';
    }

    verificarHistorialBotón(); 
    actualizarInterfazCarrito();
});

const btnCerrarSesion = document.getElementById('btn-cerrar-sesion');
if (btnCerrarSesion) {
    btnCerrarSesion.addEventListener('click', function(e) {
        e.preventDefault(); 
        localStorage.removeItem('usuarioNombre');
        localStorage.removeItem('usuarioId');
        window.location.reload();
    });
}

// =========================================================================
// 6. FUNCIÓN PARA MOSTRAR / OCULTAR CONTRASEÑA EN EL LOGIN
// =========================================================================
const btnMostrarPass = document.getElementById('btn-mostrar-pass');
const inputPassword = document.getElementById('password');

if (btnMostrarPass && inputPassword) {
    btnMostrarPass.addEventListener('click', function () {
        if (inputPassword.type === 'password') {
            inputPassword.type = 'text';
            btnMostrarPass.innerText = '🙈'; 
        } else {
            inputPassword.type = 'password';
            btnMostrarPass.innerText = '👁️'; 
        }
    });
}

// =========================================================================
// 7. CONTROL DEL BOTÓN DE HISTORIAL EN LA BARRA LATERAL
// =========================================================================
function verificarHistorialBotón() {
    const usuarioId = localStorage.getItem('usuarioId');
    const seccionHistorial = document.getElementById('seccion-historial');

    if (!seccionHistorial) return;

    if (usuarioId) {
        seccionHistorial.style.display = 'block';
    } else {
        seccionHistorial.style.display = 'none';
    }
}

// =========================================================================
// 8. FUNCIONES PARA EL MENÚ LATERAL Y FILTRADO (CATEGORÍAS COMPLETAS)
// =========================================================================
function toggleSidebar() {
    const sidebar = document.getElementById("sidebar-categorias");
    if (!sidebar) return;
    
    if (sidebar.style.width === "280px") {
        sidebar.style.width = "0";
    } else {
        sidebar.style.width = "280px";
    }
}

function filtrarProductos(categoria) {
    const tarjetas = document.querySelectorAll('.tarjeta-producto');
    
    tarjetas.forEach(tarjeta => {
        const tituloElemento = tarjeta.querySelector('h3');
        if (!tituloElemento) return;
        
        const textoTitulo = tituloElemento.innerText.toLowerCase();
        
        if (categoria === 'todos') {
            tarjeta.style.display = 'block';
        } else if (categoria === 'mochilas' && textoTitulo.includes('mochila')) {
            tarjeta.style.display = 'block';
        } else if (categoria === 'cuadernos' && textoTitulo.includes('cuaderno')) {
            tarjeta.style.display = 'block';
        } else if (categoria === 'blocks' && (textoTitulo.includes('block') || textoTitulo.includes('bloc'))) {
            tarjeta.style.display = 'block';
        } else if (categoria === 'carpetas' && textoTitulo.includes('carpeta')) {
            tarjeta.style.display = 'block';
        } else if (categoria === 'utiles' && (
            textoTitulo.includes('set') || 
            textoTitulo.includes('lápices') || 
            textoTitulo.includes('lapicera') || 
            textoTitulo.includes('bolígrafo') || 
            textoTitulo.includes('cartuchera')
        )) {
            tarjeta.style.display = 'block';
        } else {
            tarjeta.style.display = 'none';
        }
    });
    
    toggleSidebar();
}

// =========================================================================
// 9. FUNCIÓN PARA MOSTRAR EL HISTORIAL DE COMPRAS (CORREGIDA - MULTIPRODUCTOS)
// =========================================================================
async function verHistorial() {
    const usuarioId = localStorage.getItem('usuarioId');
    if (!usuarioId) return;

    try {
        Swal.fire({
            title: 'Cargando historial...',
            text: 'Buscando tus compras anteriores.',
            allowOutsideClick: false,
            didOpen: () => { Swal.showLoading(); }
        });

        const respuesta = await fetch(`/api/pedidos/${usuarioId}`);
        const pedidos = await respuesta.json();
        
        Swal.close();

        if (!respuesta.ok) {
            Swal.fire({ title: 'Error', text: 'No se pudo obtener el historial.', icon: 'error' });
            return;
        }

        if (pedidos.length === 0) {
            Swal.fire({
                title: 'Historial vacío',
                text: 'Todavía no realizaste ninguna compra en la Tienda Escolar.',
                icon: 'info',
                confirmButtonColor: '#3498db'
            });
            return;
        }

        let historialHTML = `
            <div style="max-height: 400px; overflow-y: auto; text-align: left; font-family: 'Segoe UI', sans-serif;">
                <p style="color: #7f8c8d; margin-bottom: 15px;">Acá tenés el registro de tus pedidos guardados:</p>
        `;

        pedidos.forEach(pedido => {
            const fechaFormateada = pedido.fecha ? new Date(pedido.fecha).toLocaleString('es-AR') : 'Fecha no registrada';
            
            // CLAVE: d.producto_nombre cambiada por pedido.detalle_utiles para renderizar el string agrupado por MySQL
            const listaProductos = pedido.detalle_utiles ? pedido.detalle_utiles : 'Sin detalles';

            historialHTML += `
                <div style="border-bottom: 1px solid #eee; padding: 12px 0; margin-bottom: 5px;">
                    <div style="display: flex; justify-content: space-between; font-weight: bold; color: #2c3e50;">
                        <span>📦 Pedido #${pedido.id}</span>
                        <span style="color: #27ae60;">$${Number(pedido.total).toLocaleString('es-AR')}</span>
                    </div>
                    <div style="font-size: 13px; color: #95a5a6; margin: 3px 0;">
                        📅 ${fechaFormateada}
                    </div>
                    <div style="font-size: 14px; color: #34495e; background: #f9f9f9; padding: 8px; border-radius: 4px; margin-top: 5px;">
                        <strong>Artículos:</strong> ${listaProductos}
                    </div>
                </div>
            `;
        });

        historialHTML += `</div>`;

        Swal.fire({
            title: '📋 Historial de Pedidos',
            html: historialHTML,
            confirmButtonText: 'Cerrar',
            confirmButtonColor: '#3498db',
            width: '550px'
        });

    } catch (error) {
        console.error("Error al cargar historial:", error);
        Swal.fire({ title: 'Error de red', text: 'No se pudo conectar con el servidor.', icon: 'error' });
    }
}

// Vincula la función al botón del menú lateral si no se usa onclick directo desde el HTML
document.addEventListener('DOMContentLoaded', () => {
    const btnHistorial = document.getElementById('btn-ver-historial'); 
    if (btnHistorial) {
        btnHistorial.addEventListener('click', (e) => {
            e.preventDefault();
            verHistorial();
        });
    }
});