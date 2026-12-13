const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'dulce_luz_sena_2026_secreto';

app.use(cors());
app.use(express.json());
// Sirve tu interfaz web actual (index.html, styles.css, app.js, img/)
app.use(express.static(path.join(__dirname, '..')));

// ============================================================================
// MIDDLEWARES DE AUTENTICACIÓN Y ROLES
// ============================================================================
function verificarToken(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Token no proporcionado' });
  }
  const token = authHeader.split(' ')[1];
  try {
    req.usuario = jwt.verify(token, JWT_SECRET);
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Token inválido o expirado' });
  }
}

function soloAdmin(req, res, next) {
  if (req.usuario.rol !== 'admin') {
    return res.status(403).json({ error: 'Acceso denegado: requiere rol administrador' });
  }
  next();
}

// ============================================================================
// 1. VERIFICACIÓN DE CONEXIÓN A MYSQL
// ============================================================================
app.get('/api/health', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT DATABASE() AS db, NOW() AS fecha');
    res.json({ ok: true, servidor: 'Dulce & Luz API', mysql: rows[0] });
  } catch (error) {
    res.status(500).json({ ok: false, error: error.message });
  }
});

// ============================================================================
// 2. REGISTRO E INICIO DE SESIÓN (CIFRADO CON BCRYPT)
// ============================================================================
app.post('/api/auth/register', async (req, res) => {
  try {
    const { nombre_completo, correo, telefono, password, rol, empresa_nit } = req.body;
    if (!nombre_completo || !correo || !telefono || !password) {
      return res.status(400).json({ error: 'Todos los campos obligatorios deben completarse' });
    }

    const rolValido = rol === 'cliente_b2b' ? 'cliente_b2b' : 'cliente_b2c';
    const password_hash = await bcrypt.hash(password, 10);

    const [result] = await pool.query(
      `INSERT INTO usuarios (nombre_completo, correo, telefono, password_hash, rol, empresa_nit)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [nombre_completo, correo, telefono, password_hash, rolValido, empresa_nit || null]
    );

    res.status(201).json({
      mensaje: 'Usuario registrado exitosamente',
      id_usuario: result.insertId,
      rol: rolValido
    });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'El correo ya se encuentra registrado' });
    }
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { correo, password } = req.body;
    const [rows] = await pool.query(
      'SELECT * FROM usuarios WHERE correo = ? AND activo = 1',
      [correo]
    );

    if (rows.length === 0) {
      return res.status(401).json({ error: 'Credenciales inválidas' });
    }

    const usuario = rows[0];
    const passwordValida = await bcrypt.compare(password, usuario.password_hash);
    if (!passwordValida) {
      return res.status(401).json({ error: 'Credenciales inválidas' });
    }

    const token = jwt.sign(
      { id_usuario: usuario.id_usuario, correo: usuario.correo, rol: usuario.rol },
      JWT_SECRET,
      { expiresIn: '8h' }
    );

    res.json({
      mensaje: 'Inicio de sesión exitoso',
      token,
      usuario: {
        id_usuario: usuario.id_usuario,
        nombre_completo: usuario.nombre_completo,
        correo: usuario.correo,
        rol: usuario.rol,
        empresa_nit: usuario.empresa_nit
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============================================================================
// 3. CATÁLOGO Y CRUD DE PRODUCTOS
// ============================================================================
app.get('/api/productos', async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT p.*, c.nombre AS categoria_nombre
      FROM productos p
      INNER JOIN categorias c ON p.id_categoria = c.id_categoria
      WHERE p.activo = 1
      ORDER BY p.id_producto ASC
    `);
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/productos', verificarToken, soloAdmin, async (req, res) => {
  try {
    const { id_categoria, nombre, descripcion, precio_cop, stock, es_b2b, imagen_url } = req.body;
    const [result] = await pool.query(
      `INSERT INTO productos (id_categoria, nombre, descripcion, precio_cop, stock, es_b2b, imagen_url)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [id_categoria, nombre, descripcion, precio_cop, stock || 0, es_b2b ? 1 : 0, imagen_url || 'img/default.jpg']
    );
    res.status(201).json({ mensaje: 'Producto creado', id_producto: result.insertId });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.put('/api/productos/:id', verificarToken, soloAdmin, async (req, res) => {
  try {
    const { nombre, descripcion, precio_cop, stock, es_b2b } = req.body;
    await pool.query(
      `UPDATE productos
       SET nombre = ?, descripcion = ?, precio_cop = ?, stock = ?, es_b2b = ?
       WHERE id_producto = ?`,
      [nombre, descripcion, precio_cop, stock, es_b2b ? 1 : 0, req.params.id]
    );
    res.json({ mensaje: 'Producto actualizado correctamente' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.delete('/api/productos/:id', verificarToken, soloAdmin, async (req, res) => {
  try {
    await pool.query('UPDATE productos SET activo = 0 WHERE id_producto = ?', [req.params.id]);
    res.json({ mensaje: 'Producto desactivado del catálogo' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============================================================================
// 4. PEDIDOS TRANSACCIONALES Y ENTREGAS
// ============================================================================
app.get('/api/pedidos', verificarToken, async (req, res) => {
  try {
    const esAdmin = req.usuario.rol === 'admin';
    const query = esAdmin
      ? `SELECT p.*, u.nombre_completo, u.rol, e.modalidad, e.direccion_entrega, e.fecha_programada, e.franja_horaria
         FROM pedidos p
         INNER JOIN usuarios u ON p.id_usuario = u.id_usuario
         LEFT JOIN entregas e ON p.id_pedido = e.id_pedido
         ORDER BY p.fecha_pedido DESC`
      : `SELECT p.*, e.modalidad, e.direccion_entrega, e.fecha_programada, e.franja_horaria
         FROM pedidos p
         LEFT JOIN entregas e ON p.id_pedido = e.id_pedido
         WHERE p.id_usuario = ?
         ORDER BY p.fecha_pedido DESC`;

    const [rows] = esAdmin
      ? await pool.query(query)
      : await pool.query(query, [req.usuario.id_usuario]);

    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/pedidos', verificarToken, async (req, res) => {
  const conn = await pool.getConnection();
  try {
    const { items, entrega, costo_envio_cop = 0 } = req.body;
    if (!items || items.length === 0 || !entrega) {
      return res.status(400).json({ error: 'El pedido requiere al menos un producto y datos de entrega' });
    }

    await conn.beginTransaction();

    let subtotal_cop = 0;
    for (const item of items) {
      subtotal_cop += Number(item.precio_unitario_cop) * Number(item.cantidad);
    }
    const total_cop = subtotal_cop + Number(costo_envio_cop);
    const codigo_orden = `ORD-2026-${Date.now().toString().slice(-4)}`;

    const [pedidoRes] = await conn.query(
      `INSERT INTO pedidos (codigo_orden, id_usuario, subtotal_cop, costo_envio_cop, total_cop, estado, autorizacion_datos)
       VALUES (?, ?, ?, ?, ?, 'pendiente', 1)`,
      [codigo_orden, req.usuario.id_usuario, subtotal_cop, costo_envio_cop, total_cop]
    );
    const id_pedido = pedidoRes.insertId;

    for (const item of items) {
      const subtotal_linea = Number(item.precio_unitario_cop) * Number(item.cantidad);
      await conn.query(
        `INSERT INTO detalle_pedidos (id_pedido, id_producto, cantidad, precio_unitario_cop, personalizacion, subtotal_linea_cop)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [id_pedido, item.id_producto, item.cantidad, item.precio_unitario_cop, item.personalizacion || null, subtotal_linea]
      );
      await conn.query(
        'UPDATE productos SET stock = GREATEST(stock - ?, 0) WHERE id_producto = ?',
        [item.cantidad, item.id_producto]
      );
    }

    await conn.query(
      `INSERT INTO entregas (id_pedido, modalidad, direccion_entrega, municipio, fecha_programada, franja_horaria, observaciones_logistica)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        id_pedido,
        entrega.modalidad || 'domicilio_local',
        entrega.direccion_entrega,
        entrega.municipio || 'Santander de Quilichao',
        entrega.fecha_programada,
        entrega.franja_horaria,
        entrega.observaciones_logistica || null
      ]
    );

    await conn.commit();
    res.status(201).json({ mensaje: 'Pedido registrado con éxito', codigo_orden, id_pedido, total_cop });
  } catch (error) {
    await conn.rollback();
    res.status(500).json({ error: error.message });
  } finally {
    conn.release();
  }
});

app.patch('/api/pedidos/:id/estado', verificarToken, soloAdmin, async (req, res) => {
  try {
    const { estado } = req.body;
    await pool.query('UPDATE pedidos SET estado = ? WHERE id_pedido = ?', [estado, req.params.id]);
    res.json({ mensaje: `Estado del pedido actualizado a ${estado}` });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`Servidor Dulce & Luz ejecutándose en http://localhost:${PORT}`);
});