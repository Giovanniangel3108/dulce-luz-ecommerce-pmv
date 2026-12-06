-- ============================================================================
-- PROYECTO: Dulce & Luz Artesanal - Plataforma E-Commerce B2C / B2B
-- ARCHIVO: database/esquema.sql (DDL - Estructura Física de Base de Datos)
-- MOTOR: MySQL 8.0 | SENA Regional Cauca - ADSO (Ficha 3066446)
-- ============================================================================

DROP DATABASE IF EXISTS dulce_luz_db;
CREATE DATABASE dulce_luz_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE dulce_luz_db;

-- 1. Tabla de Usuarios (Clientes B2C, Clientes Corporativos B2B y Administrador)
CREATE TABLE usuarios (
    id_usuario INT AUTO_INCREMENT PRIMARY KEY,
    nombre_completo VARCHAR(120) NOT NULL,
    correo VARCHAR(120) NOT NULL UNIQUE,
    telefono VARCHAR(20) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    rol ENUM('cliente_b2c', 'cliente_b2b', 'admin') NOT NULL DEFAULT 'cliente_b2c',
    empresa_nit VARCHAR(30) NULL,
    activo TINYINT(1) NOT NULL DEFAULT 1,
    fecha_registro TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 2. Tabla de Categorías de Producto
CREATE TABLE categorias (
    id_categoria INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(80) NOT NULL UNIQUE,
    descripcion VARCHAR(255) NULL
) ENGINE=InnoDB;

-- 3. Tabla de Productos (Catálogo e Inventario)
CREATE TABLE productos (
    id_producto INT AUTO_INCREMENT PRIMARY KEY,
    id_categoria INT NOT NULL,
    nombre VARCHAR(120) NOT NULL,
    descripcion TEXT NOT NULL,
    precio_cop DECIMAL(10, 2) NOT NULL,
    stock INT NOT NULL DEFAULT 0,
    es_b2b TINYINT(1) NOT NULL DEFAULT 0,
    imagen_url VARCHAR(255) NULL,
    activo TINYINT(1) NOT NULL DEFAULT 1,
    fecha_creacion TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_productos_categoria
        FOREIGN KEY (id_categoria) REFERENCES categorias(id_categoria)
        ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

-- 4. Tabla de Pedidos (Encabezado Transaccional)
CREATE TABLE pedidos (
    id_pedido INT AUTO_INCREMENT PRIMARY KEY,
    codigo_orden VARCHAR(20) NOT NULL UNIQUE,
    id_usuario INT NOT NULL,
    fecha_pedido TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    subtotal_cop DECIMAL(12, 2) NOT NULL,
    costo_envio_cop DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    total_cop DECIMAL(12, 2) NOT NULL,
    estado ENUM('pendiente', 'en_preparacion', 'en_camino', 'entregado', 'cancelado') NOT NULL DEFAULT 'pendiente',
    autorizacion_datos TINYINT(1) NOT NULL DEFAULT 1,
    CONSTRAINT fk_pedidos_usuario
        FOREIGN KEY (id_usuario) REFERENCES usuarios(id_usuario)
        ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

-- 5. Tabla de Detalle de Pedidos (Ítems y Personalización)
CREATE TABLE detalle_pedidos (
    id_detalle INT AUTO_INCREMENT PRIMARY KEY,
    id_pedido INT NOT NULL,
    id_producto INT NOT NULL,
    cantidad INT NOT NULL,
    precio_unitario_cop DECIMAL(10, 2) NOT NULL,
    personalizacion VARCHAR(255) NULL,
    subtotal_linea_cop DECIMAL(12, 2) NOT NULL,
    CONSTRAINT fk_detalle_pedido
        FOREIGN KEY (id_pedido) REFERENCES pedidos(id_pedido)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_detalle_producto
        FOREIGN KEY (id_producto) REFERENCES productos(id_producto)
        ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

-- 6. Tabla de Entregas Logísticas (Relación 1:1 con Pedidos)
CREATE TABLE entregas (
    id_entrega INT AUTO_INCREMENT PRIMARY KEY,
    id_pedido INT NOT NULL UNIQUE,
    modalidad ENUM('domicilio_local', 'pickup_taller', 'envio_intermunicipal') NOT NULL DEFAULT 'domicilio_local',
    direccion_entrega VARCHAR(200) NOT NULL,
    municipio VARCHAR(80) NOT NULL DEFAULT 'Santander de Quilichao',
    fecha_programada DATE NOT NULL,
    franja_horaria VARCHAR(50) NOT NULL,
    observaciones_logistica VARCHAR(255) NULL,
    CONSTRAINT fk_entregas_pedido
        FOREIGN KEY (id_pedido) REFERENCES pedidos(id_pedido)
        ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB;