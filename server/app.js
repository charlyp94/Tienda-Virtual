const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');
const path = require('path');
// 1. IMPORTAR MERCADO PAGO
const { MercadoPagoConfig, Preference } = require('mercadopago');

const app = express();

// Middlewares fundamentales
app.use(cors());
app.use(express.json());

// Servir archivos estáticos
app.use(express.static(path.join(__dirname, '../public')));

// =========================================================================
// CONFIGURACIÓN DE LA CONEXIÓN A MYSQL
// =========================================================================
const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',          
    password: 'ies6039',  
    database: 'tienda_escolar'
});

db.connect((err) => {
    if (err) {
        console.error('Error al conectar a la base de datos:', err);
        return;
    }
    console.log('Conectado con éxito a la base de datos de la Tienda Escolar.');
});

// =========================================================================
// CONFIGURACIÓN INICIAL DE MERCADO PAGO 
// =========================================================================
// Reemplazarás 'TEST-...' por tu Access Token real de la plataforma de desarrollo
const client = new MercadoPagoConfig({ 
    accessToken: 'TEST-TU-ACCESS-TOKEN-AQUÍ' 
});


// =========================================================================
// RUTA 1: REGISTRO DE USUARIOS
// =========================================================================
app.post('/api/registro', (req, res) => {
    const { nombre, email, password } = req.body;

    if (!nombre || !email || !password) {
        return res.status(400).json({ error: "Todos los campos son obligatorios." });
    }

    const query = "INSERT INTO usuarios (nombre, email, password) VALUES (?, ?, ?)";
    db.query(query, [nombre, email, password], (err, result) => {
        if (err) {
            if (err.code === 'ER_DUP_ENTRY') {
                return res.status(400).json({ error: "El correo ya está registrado con otra cuenta." });
            }
            console.error(err);
            return res.status(500).json({ error: "Error interno al registrar el usuario." });
        }
        res.status(201).json({ mensaje: "Usuario registrado con éxito." });
    });
});

// =========================================================================
// RUTA NUEVA: LOGIN DE USUARIOS (VALIDACIÓN REAL)
// =========================================================================
app.post('/api/login', (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({ error: "Por favor, completa todos los campos." });
    }

    const query = "SELECT * FROM usuarios WHERE email = ?";
    db.query(query, [email], (err, results) => {
        if (err) {
            console.error("Error en el login:", err);
            return res.status(500).json({ error: "Error interno del servidor." });
        }

        if (results.length === 0) {
            return res.status(401).json({ error: "El correo electrónico no está registrado." });
        }

        const usuario = results[0];

        if (usuario.password !== password) {
            return res.status(401).json({ error: "Contraseña incorrecta. Inténtalo de nuevo." });
        }

        res.status(200).json({
            mensaje: "¡Inicio de sesión exitoso!",
            usuario: {
                id: usuario.id,
                nombre: usuario.nombre
            }
        });
    });
});

// =========================================================================
// RUTA 3: PROCESAR COMPRA EN BLOQUE (LIBRERÍA TARTAGAL - EFECTIVO / MANUAL)
// =========================================================================
app.post('/api/comprar', (req, res) => {
    const { usuario_id, nombre_usuario, total, utiles } = req.body;

    if (!usuario_id || !nombre_usuario || !total || !utiles || utiles.length === 0) {
        return res.status(400).json({ error: "Faltan datos clave para procesar la compra." });
    }

    db.beginTransaction((err) => {
        if (err) {
            console.error("Error al iniciar transacción:", err);
            return res.status(500).json({ error: "Error del servidor al procesar el pedido." });
        }

        const queryPedido = "INSERT INTO pedidos (usuario_id, nombre_usuario, total) VALUES (?, ?, ?)";
        db.query(queryPedido, [usuario_id, nombre_usuario, total], (errorPedido, resultadoPedido) => {
            
            if (errorPedido) {
                return db.rollback(() => {
                    console.error("Error al insertar el pedido:", errorPedido);
                    res.status(500).json({ error: "No se pudo registrar la base del pedido." });
                });
            }

            const pedidoId = resultadoPedido.insertId;

            const valoresDetalle = utiles.map(item => [
                pedidoId,
                item.nombre,
                item.precio,
                item.cantidad
            ]);

            const queryDetalle = "INSERT INTO detalle_pedidos (pedido_id, producto_nombre, precio_unitario, cantidad) VALUES ?";
            
            db.query(queryDetalle, [valoresDetalle], (errorDetalle) => {
                if (errorDetalle) {
                    return db.rollback(() => {
                        console.error("Error al insertar los detalles:", errorDetalle);
                        res.status(500).json({ error: "Error al registrar los artículos del carrito." });
                    });
                }

                db.commit((errorCommit) => {
                    if (errorCommit) {
                        return db.rollback(() => {
                            console.error("Error en el Commit:", errorCommit);
                            res.status(500).json({ error: "No se pudieron asentar los cambios de la compra." });
                        });
                    }

                    res.status(200).json({ 
                        mensaje: "¡Compra registrada con éxito en Librería Tartagal!", 
                        pedido_id: pedidoId 
                    });
                });
            });
        });
    });
});

// =========================================================================
// NUEVA RUTA: CREAR PREFERENCIA EN MERCADO PAGO 
// =========================================================================
app.post('/api/create_preference', async (req, res) => {
    try {
        const { utiles } = req.body;

        // Mapeamos tus productos del carrito al formato que exige Mercado Pago
        const items = utiles.map(item => ({
            title: item.nombre,
            quantity: Number(item.cantidad),
            unit_price: Number(item.precio),
            currency_id: 'ARS'
        }));

        const body = {
            items: items,
            back_urls: {
                success: 'http://localhost:3000/index.html', 
                failure: 'http://localhost:3000/index.html', 
                pending: 'http://localhost:3000/index.html'  
            },
            auto_return: 'approved',
        };

        const preference = new Preference(client);
        const result = await preference.create({ body });

        // Devolvemos el ID generado para que el frontend lo use
        res.json({ id: result.id });
    } catch (error) {
        console.error("Error al crear preferencia de Mercado Pago:", error);
        res.status(500).json({ error: 'Error al generar la pasarela de pago.' });
    }
});

// =========================================================================
// RUTA 4: TRAER HISTORIAL DE PEDIDOS POR USUARIO (CORREGIDA)
// =========================================================================
app.get('/api/pedidos/:usuario_id', (req, res) => {
    const usuarioId = req.params.usuario_id;

    // CORRECCIÓN: Agregamos LEFT JOIN y expandimos el GROUP BY para traer todas las filas unidas correctamente
    const queryHistorial = `
        SELECT 
            p.id, 
            p.total, 
            p.fecha_hora AS fecha, 
            GROUP_CONCAT(CONCAT(d.producto_nombre, ' (x', d.cantidad, ')') SEPARATOR ', ') AS detalle_utiles
        FROM pedidos p
        LEFT JOIN detalle_pedidos d ON p.id = d.pedido_id
        WHERE p.usuario_id = ?
        GROUP BY p.id, p.total, p.fecha_hora
        ORDER BY p.fecha_hora DESC
    `;

    db.query(queryHistorial, [usuarioId], (err, results) => {
        if (err) {
            console.error("Error al obtener el historial de pedidos:", err);
            return res.status(500).json({ error: "Error interno del servidor al consultar el historial." });
        }
        res.status(200).json(results);
    });
});

// Redirección por defecto
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/index.html'));
});

// =========================================================================
// LEVANTAR EL SERVIDOR
// =========================================================================
const PUERTO = 3000;
app.listen(PUERTO, () => {
    console.log(`===========================================================`);
    console.log(` Servidor de la tienda corriendo en: http://localhost:${PUERTO}`);
    console.log(`===========================================================`);
});