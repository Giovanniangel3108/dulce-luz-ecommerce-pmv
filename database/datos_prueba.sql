USE dulce_luz_db;

-- 1. Usuarios de prueba (Admin, Cliente B2C y Cliente Corporativo B2B)
INSERT INTO usuarios (nombre_completo, correo, telefono, password_hash, rol, empresa_nit) VALUES
('Henry Giovanni Angel Gonzalez', 'admin@dulceluz.co', '3125550101', '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'admin', '1061700123-1'),
('Laura Camila Restrepo', 'laura.b2c@gmail.com', '3154440202', '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'cliente_b2c', NULL),
('Eventos Corporativos Cauca S.A.S.', 'compras@eventoscauca.co', '3187770303', '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'cliente_b2b', '901456789-4');

-- 2. Categorías
INSERT INTO categorias (nombre, descripcion) VALUES
('Minidonas Artesanales', 'Cajas de minidonas frescas con coberturas y toppings personalizables'),
('Velas Personalizadas', 'Velas aromáticas artesanales en envase decorativo con etiqueta conmemorativa'),
('Paquetes Corporativos B2B', 'Combos por volumen para eventos empresariales, celebraciones y detalles institucionales');

-- 3. Productos
INSERT INTO productos (id_categoria, nombre, descripcion, precio_cop, stock, es_b2b, imagen_url) VALUES
(1, 'Caja de Minidonas x 12', 'Masa esponjosa artesanal con cobertura de chocolate, arequipe o glaseado y toppings a elección.', 18000.00, 40, 0, 'img/minidonas-12.jpg'),
(1, 'Caja de Minidonas x 24', 'Caja familiar o para compartir con hasta 4 sabores de cobertura y toppings variados.', 34000.00, 25, 0, 'img/minidonas-24.jpg'),
(2, 'Vela Aromática Personalizada', 'Vela artesanal en vaso de vidrio con aroma a vainilla o frutos rojos y etiqueta conmemorativa.', 15000.00, 35, 0, 'img/vela-personalizada.jpg'),
(2, 'Set Dúo Vela + Tarjeta Mensaje', 'Vela aromática de 120g empacada en caja kraft con tarjeta dedicatoria impresa.', 22000.00, 20, 0, 'img/set-vela.jpg'),
(3, 'Paquete Eventos B2B (24 Minidonas + 6 Velas)', 'Ideal para reuniones corporativas o celebraciones en Santander de Quilichao con empaque personalizado.', 110000.00, 15, 1, 'img/paquete-b2b.jpg');

-- 4. Pedidos de prueba
INSERT INTO pedidos (codigo_orden, id_usuario, subtotal_cop, costo_envio_cop, total_cop, estado, autorizacion_datos) VALUES
('ORD-2026-001', 2, 51000.00, 4000.00, 55000.00, 'en_preparacion', 1),
('ORD-2026-002', 3, 220000.00, 0.00, 220000.00, 'pendiente', 1);

-- 5. Detalle de pedidos
INSERT INTO detalle_pedidos (id_pedido, id_producto, cantidad, precio_unitario_cop, personalizacion, subtotal_linea_cop) VALUES
(1, 1, 2, 18000.00, 'Chocolate con chispas y arequipe - Feliz Cumpleaños Mamá', 36000.00),
(1, 3, 1, 15000.00, 'Aroma frutos rojos - Etiqueta: Con cariño para ti', 15000.00),
(2, 5, 2, 110000.00, 'Logo Eventos Cauca + cinta dorada institucional', 220000.00);

-- 6. Entregas asociadas
INSERT INTO entregas (id_pedido, modalidad, direccion_entrega, municipio, fecha_programada, franja_horaria, observaciones_logistica) VALUES
(1, 'domicilio_local', 'Calle 5 # 10-42 Barrio Centro', 'Santander de Quilichao', '2026-12-10', '2:00 PM - 4:00 PM', 'Entregar en portería principal'),
(2, 'pickup_taller', 'Taller Dulce & Luz - Barrio El Jardín', 'Santander de Quilichao', '2026-12-12', '10:00 AM - 12:00 PM', 'Recoge coordinador del evento');

-- Verificación de tablas cargadas
SELECT * FROM usuarios;
SELECT * FROM productos;
SELECT * FROM pedidos;