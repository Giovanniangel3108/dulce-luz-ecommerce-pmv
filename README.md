# Dulce & Luz Artesanal — Plataforma E-Commerce (PMV)

Aplicación web full-stack desarrollada como **Proyecto Productivo con Enfoque Empresarial** para la etapa productiva del programa **Tecnólogo en Análisis y Desarrollo de Software (ADSO)** del **SENA — Centro de Comercio y Servicios, Regional Cauca**.

El sistema digitaliza la gestión comercial, el catálogo de productos y la recepción de pedidos personalizados de **Dulce & Luz Artesanal (Chocoalva)** en **Santander de Quilichao, Cauca**, atendiendo tanto a clientes individuales (**B2C**) como a pedidos corporativos y eventos (**B2B**).

---

## Funcionalidades Principales

* **Catálogo Dinámico en Tiempo Real:** Consulta productos, categorías, precios en COP y disponibilidad de inventario directamente desde MySQL.
* **Autenticación y Control de Roles:** Registro e inicio de sesión con contraseñas cifradas mediante **BCrypt** y tokens **JWT**, diferenciando permisos para `cliente_b2c`, `cliente_b2b` y `admin`.
* **Carrito y Pedidos Transaccionales:** Armado de pedido con personalización de sabores/mensajes, cálculo automático de costo de envío (domicilio local o recogida en taller), programación de fecha/franja horaria y descuento automático de stock mediante transacciones SQL (`COMMIT` / `ROLLBACK`).
* **Historial y Trazabilidad de Órdenes:** Visualización del estado de cada pedido (`pendiente`, `en_preparacion`, `listo_entrega`, `entregado`, `cancelado`).
* **Panel Administrativo (CRUD):** Creación y desactivación de productos del catálogo y actualización del estado logístico de los pedidos.

---

## Arquitectura y Stack Tecnológico

| Capa | Tecnologías | Descripción |
| :--- | :--- | :--- |
| **Frontend** | HTML5, CSS3, JavaScript (ES6+) | Interfaz web responsiva, manipulación del DOM, consumo de API REST con `fetch` y persistencia de sesión en `localStorage`. |
| **Backend** | Node.js, Express, CORS, Dotenv | Servidor API RESTful con middlewares de autenticación y autorización por roles. |
| **Seguridad** | `bcryptjs`, `jsonwebtoken` | Hash criptográfico de contraseñas y validación de sesiones mediante Bearer Tokens. |
| **Base de Datos** | MySQL 8 (`mysql2/promise`) | Modelo relacional normalizado (`dulce_luz_db`) con integridad referencial y control transaccional. |

---

## Estructura del Repositorio

```text
dulce-luz-ecommerce-pmv/
├── backend/
│   ├── .env.example        # Plantilla de variables de entorno
│   ├── db.js               # Pool de conexión a MySQL
│   ├── package.json        # Dependencias del servidor Node.js
│   └── server.js           # Endpoints de la API REST y middlewares
├── database/
│   └── ...                 # Scripts SQL (DDL/DML) y Diagrama Entidad-Relación (DER)
├── img/                    # Recursos gráficos del catálogo
├── .gitignore              # Exclusión de node_modules/ y credenciales (.env)
├── app.js                  # Lógica del cliente y conexión con la API
├── index.html              # Estructura principal de la tienda y paneles
├── styles.css              # Estilos visuales de la interfaz
└── README.md               # Documentación técnica del proyecto