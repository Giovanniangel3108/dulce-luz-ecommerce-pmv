// ============================================================================
// ESTADO GLOBAL DE LA APLICACIÓN
// ============================================================================
let productos = [];
let carrito = [];
let token = localStorage.getItem('dulce_luz_token') || null;
let usuarioActual = JSON.parse(localStorage.getItem('dulce_luz_usuario') || 'null');

// ============================================================================
// REFERENCIAS AL DOM
// ============================================================================
const contenedorProductos = document.getElementById('lista-productos');
const selectProducto = document.getElementById('producto');
const formularioPedido = document.getElementById('form-pedido');
const contenedorResumen = document.getElementById('detalle-resumen');
const textoTotal = document.getElementById('total-pagar');
const selectModalidad = document.getElementById('modalidad');

// ============================================================================
// 1. GESTIÓN DE AUTENTICACIÓN (LOGIN / REGISTRO / LOGOUT)
// ============================================================================
const tabLogin = document.getElementById('tab-login');
const tabRegistro = document.getElementById('tab-registro');
const formLogin = document.getElementById('form-login');
const formRegistro = document.getElementById('form-registro');
const authMensaje = document.getElementById('auth-mensaje');

tabLogin.addEventListener('click', () => {
    tabLogin.classList.add('activo');
    tabRegistro.classList.remove('activo');
    formLogin.style.display = 'grid';
    formRegistro.style.display = 'none';
    authMensaje.textContent = '';
});

tabRegistro.addEventListener('click', () => {
    tabRegistro.classList.add('activo');
    tabLogin.classList.remove('activo');
    formRegistro.style.display = 'grid';
    formLogin.style.display = 'none';
    authMensaje.textContent = '';
});

formRegistro.addEventListener('submit', async (e) => {
    e.preventDefault();
    authMensaje.textContent = 'Registrando cuenta...';

    const payload = {
        nombre_completo: document.getElementById('reg-nombre').value.trim(),
        correo: document.getElementById('reg-correo').value.trim(),
        telefono: document.getElementById('reg-telefono').value.trim(),
        password: document.getElementById('reg-password').value,
        rol: document.getElementById('reg-rol').value,
        empresa_nit: document.getElementById('reg-nit').value.trim() || null
    };

    try {
        const res = await fetch('/api/auth/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        const data = await res.json();

        if (!res.ok) {
            authMensaje.textContent = `Error: ${data.error}`;
            return;
        }

        authMensaje.textContent = 'Cuenta creada con contraseña cifrada. Ahora inicia sesión.';
        formRegistro.reset();
        tabLogin.click();
    } catch (error) {
        authMensaje.textContent = 'No se pudo conectar con el servidor.';
    }
});

formLogin.addEventListener('submit', async (e) => {
    e.preventDefault();
    authMensaje.textContent = 'Verificando credenciales...';

    const payload = {
        correo: document.getElementById('login-correo').value.trim(),
        password: document.getElementById('login-password').value
    };

    try {
        const res = await fetch('/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        const data = await res.json();

        if (!res.ok) {
            authMensaje.textContent = `Error: ${data.error}`;
            return;
        }

        token = data.token;
        usuarioActual = data.usuario;
        localStorage.setItem('dulce_luz_token', token);
        localStorage.setItem('dulce_luz_usuario', JSON.stringify(usuarioActual));

        formLogin.reset();
        authMensaje.textContent = '';
        actualizarInterfazSesion();
    } catch (error) {
        authMensaje.textContent = 'Error de conexión con el servidor.';
    }
});

document.getElementById('btn-logout').addEventListener('click', () => {
    token = null;
    usuarioActual = null;
    localStorage.removeItem('dulce_luz_token');
    localStorage.removeItem('dulce_luz_usuario');
    actualizarInterfazSesion();
});

function actualizarInterfazSesion() {
    const bloqueAcceso = document.getElementById('bloque-acceso');
    const bloqueSesion = document.getElementById('bloque-sesion');
    const seccionPedidos = document.getElementById('seccion-pedidos');
    const seccionAdmin = document.getElementById('seccion-admin');

    if (token && usuarioActual) {
        bloqueAcceso.style.display = 'none';
        bloqueSesion.style.display = 'flex';
        document.getElementById('usuario-nombre').textContent = usuarioActual.nombre_completo;
        document.getElementById('usuario-rol').textContent = usuarioActual.rol.toUpperCase();
        document.getElementById('usuario-correo').textContent = usuarioActual.correo;

        seccionPedidos.style.display = 'block';
        const esAdmin = usuarioActual.rol === 'admin';
        seccionAdmin.style.display = esAdmin ? 'block' : 'none';
        document.getElementById('col-admin-accion').style.display = esAdmin ? 'table-cell' : 'none';
        document.getElementById('titulo-pedidos').textContent = esAdmin
            ? 'Panel Administrador: Todos los Pedidos'
            : 'Mis Pedidos Registrados';

        cargarPedidos();
    } else {
        bloqueAcceso.style.display = 'block';
        bloqueSesion.style.display = 'none';
        seccionPedidos.style.display = 'none';
        seccionAdmin.style.display = 'none';
    }
    cargarCatalogo();
}

// ============================================================================
// 2. CARGAR CATÁLOGO REAL DESDE MYSQL (/api/productos)
// ============================================================================
async function cargarCatalogo() {
    try {
        const res = await fetch('/api/productos');
        productos = await res.json();

        contenedorProductos.innerHTML = '';
        selectProducto.innerHTML = '';

        const esAdmin = usuarioActual && usuarioActual.rol === 'admin';

        productos.forEach((producto) => {
            const precio = Number(producto.precio_cop);
            const etiquetaB2B = producto.es_b2b ? ' · Paquete Eventos B2B' : '';

            contenedorProductos.innerHTML += `
                <article class="tarjeta">
                    <h3>${producto.nombre}</h3>
                    <p>${producto.descripcion}</p>
                    <span class="precio">$${precio.toLocaleString('es-CO')} COP</span>
                    <span class="stock-tag">Categoría: ${producto.categoria_nombre}${etiquetaB2B} | Disponibles: ${producto.stock}</span>
                    ${esAdmin ? `<button type="button" class="btn-peligro" style="margin-top:0.6rem;" onclick="desactivarProducto(${producto.id_producto})">Desactivar</button>` : ''}
                </article>
            `;

            if (producto.stock > 0) {
                selectProducto.innerHTML += `
                    <option value="${producto.id_producto}">
                        ${producto.nombre} ($${precio.toLocaleString('es-CO')})
                    </option>
                `;
            }
        });
    } catch (error) {
        contenedorProductos.innerHTML = '<p>Error al cargar los productos desde MySQL.</p>';
    }
}

// ============================================================================
// 3. CARRITO Y RESUMEN DEL PEDIDO
// ============================================================================
function obtenerCostoEnvio() {
    return selectModalidad.value === 'domicilio_local' ? 5000 : 0;
}

selectModalidad.addEventListener('change', actualizarResumen);

function actualizarResumen() {
    if (carrito.length === 0) {
        contenedorResumen.innerHTML = '<p>Aún no has agregado productos a tu pedido.</p>';
        textoTotal.textContent = '$0 COP';
        return;
    }

    contenedorResumen.innerHTML = '';
    let subtotalProductos = 0;

    carrito.forEach((item, indice) => {
        subtotalProductos += item.subtotal_linea_cop;
        contenedorResumen.innerHTML += `
            <div style="margin-bottom: 0.8rem; border-bottom: 1px dashed #ead7c5; padding-bottom: 0.5rem;">
                <strong>${item.cantidad}x ${item.nombre}</strong>
                <button type="button" class="btn-peligro" style="float:right;" onclick="eliminarDelCarrito(${indice})">Quitar</button><br>
                <small>Detalle: ${item.personalizacion}</small><br>
                <span>Subtotal: $${item.subtotal_linea_cop.toLocaleString('es-CO')} COP</span>
            </div>
        `;
    });

    const envio = obtenerCostoEnvio();
    const totalGeneral = subtotalProductos + envio;
    textoTotal.textContent = `$${totalGeneral.toLocaleString('es-CO')} COP (incluye envío: $${envio.toLocaleString('es-CO')})`;
}

window.eliminarDelCarrito = function (indice) {
    carrito.splice(indice, 1);
    actualizarResumen();
};

formularioPedido.addEventListener('submit', (evento) => {
    evento.preventDefault();

    const idSeleccionado = Number(selectProducto.value);
    const detalleEscrito = document.getElementById('detalle').value.trim();
    const cantidadElegida = Number(document.getElementById('cantidad').value);

    const productoEncontrado = productos.find((prod) => Number(prod.id_producto) === idSeleccionado);
    if (!productoEncontrado) return;

    const precioUnitario = Number(productoEncontrado.precio_cop);

    carrito.push({
        id_producto: productoEncontrado.id_producto,
        nombre: productoEncontrado.nombre,
        personalizacion: detalleEscrito,
        cantidad: cantidadElegida,
        precio_unitario_cop: precioUnitario,
        subtotal_linea_cop: precioUnitario * cantidadElegida
    });

    actualizarResumen();
    formularioPedido.reset();
});

// ============================================================================
// 4. CONFIRMAR PEDIDO EN MYSQL (/api/pedidos)
// ============================================================================
document.getElementById('form-checkout').addEventListener('submit', async (e) => {
    e.preventDefault();
    const checkoutMensaje = document.getElementById('checkout-mensaje');

    if (!token || !usuarioActual) {
        checkoutMensaje.textContent = 'Debes iniciar sesión o crear una cuenta arriba antes de confirmar tu pedido.';
        return;
    }

    if (carrito.length === 0) {
        checkoutMensaje.textContent = 'Agrega al menos un producto al resumen antes de confirmar.';
        return;
    }

    checkoutMensaje.textContent = 'Guardando pedido en MySQL...';

    const payload = {
        items: carrito,
        costo_envio_cop: obtenerCostoEnvio(),
        entrega: {
            modalidad: selectModalidad.value,
            direccion_entrega: document.getElementById('direccion').value.trim(),
            municipio: 'Santander de Quilichao',
            fecha_programada: document.getElementById('fecha-entrega').value,
            franja_horaria: document.getElementById('franja').value
        }
    };

    try {
        const res = await fetch('/api/pedidos', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(payload)
        });
        const data = await res.json();

        if (!res.ok) {
            checkoutMensaje.textContent = `Error: ${data.error}`;
            return;
        }

        checkoutMensaje.textContent = `¡Pedido ${data.codigo_orden} registrado con éxito por $${Number(data.total_cop).toLocaleString('es-CO')} COP!`;
        carrito = [];
        actualizarResumen();
        document.getElementById('form-checkout').reset();
        cargarCatalogo();
        cargarPedidos();
    } catch (error) {
        checkoutMensaje.textContent = 'Error de comunicación con el servidor.';
    }
});

// ============================================================================
// 5. LISTADO DE PEDIDOS Y ACCIONES ADMINISTRADOR
// ============================================================================
async function cargarPedidos() {
    if (!token) return;
    const tbody = document.getElementById('tabla-pedidos-body');
    const esAdmin = usuarioActual && usuarioActual.rol === 'admin';

    try {
        const res = await fetch('/api/pedidos', {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const pedidos = await res.json();

        if (pedidos.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6">Aún no hay pedidos registrados.</td></tr>';
            return;
        }

        tbody.innerHTML = pedidos.map((p) => {
            const fecha = p.fecha_programada ? p.fecha_programada.slice(0, 10) : 'Por definir';
            const infoCliente = esAdmin ? `<strong>${p.nombre_completo}</strong> (${p.rol})<br>` : '';
            const controlAdmin = esAdmin
                ? `<td>
                    <select onchange="cambiarEstadoPedido(${p.id_pedido}, this.value)">
                        <option value="pendiente" ${p.estado === 'pendiente' ? 'selected' : ''}>pendiente</option>
                        <option value="en_preparacion" ${p.estado === 'en_preparacion' ? 'selected' : ''}>en_preparacion</option>
                        <option value="listo_entrega" ${p.estado === 'listo_entrega' ? 'selected' : ''}>listo_entrega</option>
                        <option value="entregado" ${p.estado === 'entregado' ? 'selected' : ''}>entregado</option>
                        <option value="cancelado" ${p.estado === 'cancelado' ? 'selected' : ''}>cancelado</option>
                    </select>
                   </td>`
                : '';

            return `
                <tr>
                    <td><strong>${p.codigo_orden}</strong></td>
                    <td>${infoCliente}${p.direccion_entrega || 'Recoger en taller'}</td>
                    <td>${fecha} (${p.franja_horaria || ''})</td>
                    <td>$${Number(p.total_cop).toLocaleString('es-CO')} COP</td>
                    <td><strong>${p.estado.toUpperCase()}</strong></td>
                    ${controlAdmin}
                </tr>
            `;
        }).join('');
    } catch (error) {
        tbody.innerHTML = '<tr><td colspan="6">Error al consultar pedidos.</td></tr>';
    }
}

window.cambiarEstadoPedido = async function (idPedido, nuevoEstado) {
    await fetch(`/api/pedidos/${idPedido}/estado`, {
        method: 'PATCH',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ estado: nuevoEstado })
    });
    cargarPedidos();
};

window.desactivarProducto = async function (idProducto) {
    if (!confirm('¿Deseas desactivar este producto del catálogo?')) return;
    await fetch(`/api/productos/${idProducto}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
    });
    cargarCatalogo();
};

document.getElementById('form-nuevo-producto').addEventListener('submit', async (e) => {
    e.preventDefault();
    const adminMensaje = document.getElementById('admin-mensaje');

    const payload = {
        id_categoria: Number(document.getElementById('admin-categoria').value),
        nombre: document.getElementById('admin-nombre').value.trim(),
        descripcion: document.getElementById('admin-descripcion').value.trim(),
        precio_cop: Number(document.getElementById('admin-precio').value),
        stock: Number(document.getElementById('admin-stock').value),
        es_b2b: Number(document.getElementById('admin-b2b').value)
    };

    const res = await fetch('/api/productos', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
    });

    if (res.ok) {
        adminMensaje.textContent = 'Producto agregado correctamente a MySQL.';
        e.target.reset();
        cargarCatalogo();
    } else {
        const data = await res.json();
        adminMensaje.textContent = `Error: ${data.error}`;
    }
});

// Inicializar vista al cargar
actualizarInterfazSesion();