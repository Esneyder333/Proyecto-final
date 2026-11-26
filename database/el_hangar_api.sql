-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Servidor: 127.0.0.1
-- Tiempo de generación: 01-11-2026 a las 20:36:18
-- Versión del servidor: 10.4.32-MariaDB
-- Versión de PHP: 8.2.12

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Base de datos: `el_hangar_api`
--

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `accesos_clientes`
--

CREATE TABLE `accesos_clientes` (
  `id` int(11) NOT NULL,
  `cliente_id` int(11) NOT NULL,
  `accion` enum('registro','login','logout') NOT NULL,
  `fecha` datetime NOT NULL DEFAULT current_timestamp(),
  `ip` varchar(45) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `accesos_clientes`
--

INSERT INTO `accesos_clientes` (`id`, `cliente_id`, `accion`, `fecha`, `ip`) VALUES
(1, 1, 'registro', '2026-11-01 13:12:47', '::1'),
(2, 1, 'logout', '2026-11-01 13:16:23', '::1'),
(3, 1, 'login', '2026-11-01 13:16:30', '::1'),
(4, 1, 'logout', '2026-11-01 13:28:20', '::1'),
(5, 1, 'login', '2026-11-01 13:51:29', '::1'),
(6, 1, 'logout', '2026-11-01 14:12:56', '::1'),
(7, 1, 'login', '2026-11-01 14:13:11', '::1'),
(8, 1, 'logout', '2026-11-01 14:14:47', '::1'),
(9, 1, 'login', '2026-11-01 14:21:47', '::1'),
(10, 1, 'logout', '2026-11-01 14:21:50', '::1'),
(11, 1, 'login', '2026-11-01 14:23:05', '::1'),
(12, 1, 'logout', '2026-11-01 14:24:02', '::1'),
(13, 1, 'login', '2026-11-01 14:26:28', '::1'),
(14, 1, 'login', '2026-11-01 14:26:55', '::1'),
(15, 1, 'logout', '2026-11-01 14:27:49', '::1'),
(16, 1, 'logout', '2026-11-01 14:28:10', '::1'),
(17, 1, 'login', '2026-11-01 14:28:17', '::1'),
(18, 1, 'logout', '2026-11-01 14:28:37', '::1'),
(19, 1, 'login', '2026-11-01 14:29:30', '::1'),
(20, 1, 'logout', '2026-11-01 14:30:07', '::1');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `carrito`
--

CREATE TABLE `carrito` (
  `cliente_id` int(11) NOT NULL,
  `producto_id` int(11) NOT NULL,
  `cantidad` int(11) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `carrito`
--

INSERT INTO `carrito` (`cliente_id`, `producto_id`, `cantidad`) VALUES
(1, 8, 1);

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `clientes`
--

CREATE TABLE `clientes` (
  `id` int(11) NOT NULL,
  `nombre` varchar(100) NOT NULL,
  `email` varchar(120) NOT NULL,
  `telefono` varchar(20) NOT NULL,
  `clave_hash` varchar(255) NOT NULL,
  `creado` datetime DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `clientes`
--

INSERT INTO `clientes` (`id`, `nombre`, `email`, `telefono`, `clave_hash`, `creado`) VALUES
(1, 'David Medina', 'kl69714@gmail.com', '3206562360', '$2y$10$vf/2aBtOapmF230GOHRRWO1ym5rgmZUwAEVKK6XKmGY6YBSxfOf7e', '2026-11-01 13:12:47');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `configuracion`
--

CREATE TABLE `configuracion` (
  `clave` varchar(50) NOT NULL,
  `valor` varchar(255) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `configuracion`
--

INSERT INTO `configuracion` (`clave`, `valor`) VALUES
('meta_mensual', '5000000');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `detalle_venta`
--

CREATE TABLE `detalle_venta` (
  `id` int(11) NOT NULL,
  `venta_id` int(11) NOT NULL,
  `producto_id` int(11) NOT NULL,
  `cantidad` int(11) NOT NULL,
  `precio` decimal(10,2) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `detalle_venta`
--

INSERT INTO `detalle_venta` (`id`, `venta_id`, `producto_id`, `cantidad`, `precio`) VALUES
(13, 5, 8, 1, 6500.00),
(14, 5, 7, 1, 4000.00),
(15, 5, 6, 1, 5500.00),
(16, 5, 5, 1, 8500.00),
(17, 5, 4, 1, 4000.00),
(18, 5, 3, 1, 4500.00),
(19, 5, 2, 1, 8000.00),
(20, 5, 1, 1, 7500.00),
(21, 6, 5, 3, 8500.00),
(22, 7, 5, 1, 8500.00);

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `productos`
--

CREATE TABLE `productos` (
  `id` int(11) NOT NULL,
  `nombre` varchar(100) NOT NULL,
  `categoria` varchar(50) NOT NULL,
  `precio` decimal(10,2) NOT NULL,
  `stock` int(11) NOT NULL,
  `imagen` varchar(255) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `productos`
--

INSERT INTO `productos` (`id`, `nombre`, `categoria`, `precio`, `stock`, `imagen`) VALUES
(1, 'Aguila', 'Importada', 7500.00, 37, 'Aguila.jpg'),
(2, 'Corona', 'Importada', 8000.00, 14, 'corona.jpg'),
(3, 'Club Colombia', 'Nacional', 4500.00, 18, 'club_colombia.jpg'),
(4, 'Aguila Light', 'Nacional', 4000.00, 23, 'aguila_light.jpg'),
(5, 'Poker', 'Nacional', 8500.00, 23, 'poker.jpg'),
(6, 'Budweiser', 'Importada', 5500.00, 24, 'budweiser.jpg'),
(7, 'Andina', 'Nacional', 4000.00, 24, 'andina.png'),
(8, 'Costeña', 'Nacional', 6500.00, 29, 'costeña.jpg');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `proveedores`
--

CREATE TABLE `proveedores` (
  `id` int(11) NOT NULL,
  `nombre` varchar(100) NOT NULL,
  `telefono` varchar(20) NOT NULL,
  `correo` varchar(100) DEFAULT NULL,
  `direccion` varchar(150) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `proveedores`
--

INSERT INTO `proveedores` (`id`, `nombre`, `telefono`, `correo`, `direccion`) VALUES
(1, 'Distribuidora Bavaria', '3001234567', 'bavaria@ejemplo.com', 'Villavicencio'),
(2, 'Proveedor Central', '3107654321', 'central@ejemplo.com', 'Tunja'),
(3, 'Proveedor de prueba', '3005551234', 'prueba@ejemplo.com', 'Villavicencio'),
(4, 'luis', '3266266266', 'luis@tt', 'villavicencio');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `proveedor_productos`
--

CREATE TABLE `proveedor_productos` (
  `proveedor_id` int(11) NOT NULL,
  `producto_id` int(11) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `proveedor_productos`
--

INSERT INTO `proveedor_productos` (`proveedor_id`, `producto_id`) VALUES
(1, 1),
(1, 3),
(1, 4),
(1, 5),
(1, 7),
(1, 8),
(2, 2),
(2, 6);

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `usuarios`
--

CREATE TABLE `usuarios` (
  `id` int(11) NOT NULL,
  `usuario` varchar(50) NOT NULL,
  `clave_hash` varchar(255) NOT NULL,
  `creado` datetime DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `usuarios`
--

INSERT INTO `usuarios` (`id`, `usuario`, `clave_hash`, `creado`) VALUES
(1, 'admin', '$2y$10$HwPC8tkUn1YIMt/NqcQGN.yG0t7L/mo6EzR7FEqo29T8JUuWgjjhm', '2026-11-01 12:47:25');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `ventas`
--

CREATE TABLE `ventas` (
  `id` int(11) NOT NULL,
  `fecha` datetime DEFAULT current_timestamp(),
  `total` decimal(10,2) NOT NULL,
  `cliente_nombre` varchar(100) DEFAULT NULL,
  `cliente_telefono` varchar(20) DEFAULT NULL,
  `medio_pago` varchar(20) DEFAULT NULL,
  `estado` enum('Pendiente','Entregado','Cancelado') NOT NULL DEFAULT 'Pendiente',
  `pagado` tinyint(1) NOT NULL DEFAULT 0,
  `cliente_id` int(11) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `ventas`
--

INSERT INTO `ventas` (`id`, `fecha`, `total`, `cliente_nombre`, `cliente_telefono`, `medio_pago`, `estado`, `pagado`, `cliente_id`) VALUES
(5, '2026-11-01 13:13:10', 48500.00, 'David Medina', '3206562360', 'Tarjeta', 'Entregado', 1, 1),
(6, '2026-11-01 13:20:37', 25500.00, 'David Medina', '3206562360', 'Efectivo', 'Cancelado', 0, 1),
(7, '2026-11-01 13:51:34', 8500.00, 'David Medina', '3206562360', 'Efectivo', 'Pendiente', 1, 1);

--
-- Índices para tablas volcadas
--

--
-- Indices de la tabla `accesos_clientes`
--
ALTER TABLE `accesos_clientes`
  ADD PRIMARY KEY (`id`),
  ADD KEY `cliente_id` (`cliente_id`),
  ADD KEY `idx_accesos_fecha` (`fecha`);

--
-- Indices de la tabla `carrito`
--
ALTER TABLE `carrito`
  ADD PRIMARY KEY (`cliente_id`,`producto_id`),
  ADD KEY `producto_id` (`producto_id`);

--
-- Indices de la tabla `clientes`
--
ALTER TABLE `clientes`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `email` (`email`);

--
-- Indices de la tabla `configuracion`
--
ALTER TABLE `configuracion`
  ADD PRIMARY KEY (`clave`);

--
-- Indices de la tabla `detalle_venta`
--
ALTER TABLE `detalle_venta`
  ADD PRIMARY KEY (`id`),
  ADD KEY `venta_id` (`venta_id`),
  ADD KEY `producto_id` (`producto_id`);

--
-- Indices de la tabla `productos`
--
ALTER TABLE `productos`
  ADD PRIMARY KEY (`id`);

--
-- Indices de la tabla `proveedores`
--
ALTER TABLE `proveedores`
  ADD PRIMARY KEY (`id`);

--
-- Indices de la tabla `proveedor_productos`
--
ALTER TABLE `proveedor_productos`
  ADD PRIMARY KEY (`proveedor_id`,`producto_id`),
  ADD KEY `producto_id` (`producto_id`);

--
-- Indices de la tabla `usuarios`
--
ALTER TABLE `usuarios`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `usuario` (`usuario`);

--
-- Indices de la tabla `ventas`
--
ALTER TABLE `ventas`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_ventas_fecha_estado` (`fecha`,`estado`),
  ADD KEY `idx_ventas_cliente_id` (`cliente_id`);

--
-- AUTO_INCREMENT de las tablas volcadas
--

--
-- AUTO_INCREMENT de la tabla `accesos_clientes`
--
ALTER TABLE `accesos_clientes`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=21;

--
-- AUTO_INCREMENT de la tabla `clientes`
--
ALTER TABLE `clientes`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT de la tabla `detalle_venta`
--
ALTER TABLE `detalle_venta`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=23;

--
-- AUTO_INCREMENT de la tabla `productos`
--
ALTER TABLE `productos`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=10;

--
-- AUTO_INCREMENT de la tabla `proveedores`
--
ALTER TABLE `proveedores`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT de la tabla `usuarios`
--
ALTER TABLE `usuarios`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT de la tabla `ventas`
--
ALTER TABLE `ventas`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=8;

--
-- Restricciones para tablas volcadas
--

--
-- Filtros para la tabla `accesos_clientes`
--
ALTER TABLE `accesos_clientes`
  ADD CONSTRAINT `acc_cliente` FOREIGN KEY (`cliente_id`) REFERENCES `clientes` (`id`) ON DELETE CASCADE;

--
-- Filtros para la tabla `carrito`
--
ALTER TABLE `carrito`
  ADD CONSTRAINT `car_cliente` FOREIGN KEY (`cliente_id`) REFERENCES `clientes` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `car_producto` FOREIGN KEY (`producto_id`) REFERENCES `productos` (`id`) ON DELETE CASCADE;

--
-- Filtros para la tabla `detalle_venta`
--
ALTER TABLE `detalle_venta`
  ADD CONSTRAINT `detalle_venta_ibfk_1` FOREIGN KEY (`venta_id`) REFERENCES `ventas` (`id`),
  ADD CONSTRAINT `detalle_venta_ibfk_2` FOREIGN KEY (`producto_id`) REFERENCES `productos` (`id`);

--
-- Filtros para la tabla `proveedor_productos`
--
ALTER TABLE `proveedor_productos`
  ADD CONSTRAINT `pp_producto` FOREIGN KEY (`producto_id`) REFERENCES `productos` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `pp_proveedor` FOREIGN KEY (`proveedor_id`) REFERENCES `proveedores` (`id`) ON DELETE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
