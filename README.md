# Nexo — control de depósito

Aplicación full stack para administrar inventario y movimientos de un depósito. Incluye interfaz responsive en español, API REST con Express, PostgreSQL, acceso por roles e inicio con datos de muestra.

## Requisitos

- Docker Desktop con Docker Compose

## Inicio rápido

1. Copiá `.env.example` a `.env`.
2. Completá `POSTGRES_PASSWORD`, `JWT_SECRET` (mínimo 32 caracteres aleatorios), `ADMIN_PASSWORD` y `OPERATOR_PASSWORD` con valores únicos.
3. Desde esta carpeta, ejecutá:

   ```sh
   docker compose up --build
   ```

3. Abrí [http://localhost:3000](http://localhost:3000).

La API queda disponible en [http://localhost:4000/api](http://localhost:4000/api). PostgreSQL escucha solo dentro de la red de Compose. La primera ejecución crea las tablas y carga productos de muestra; las cuentas iniciales se crean según las variables `ADMIN_*` y `OPERATOR_*`. `.env` está excluido de Git; no publiques tus credenciales.

## Roles

- **Administrador:** consulta el inventario, crea y edita productos, da productos de baja y registra movimientos.
- **Operador:** consulta inventario y reportes, y registra ingresos y salidas.

La sesión se mantiene en una cookie HTTP-only. Las salidas no pueden dejar stock negativo; cada movimiento y la actualización de existencias se guardan en una única transacción.

## Desarrollo local sin Compose

También se puede ejecutar cada aplicación por separado. Hace falta Node.js 22 o superior y PostgreSQL. Instalá las dependencias con `npm install` en `backend` y `frontend`; iniciá la API con `npm start` desde `backend` y la interfaz con `npm run dev` desde `frontend`. Configurá `DATABASE_URL`, `JWT_SECRET` y las credenciales de las cuentas en el entorno de la API. La interfaz usa `NEXT_PUBLIC_API_URL` (por defecto `http://localhost:4000`).

## Consideraciones

- Para un despliegue público, configurá credenciales únicas y fuertes en `.env`, HTTPS, `COOKIE_SECURE=true` y el origen de frontend adecuado en `FRONTEND_ORIGIN`.
- Los datos de PostgreSQL persisten en el volumen `postgres_data`. `docker compose down` conserva el volumen; no uses `docker compose down -v` salvo que quieras eliminar los datos.
- El CSV de reportes exporta el resumen actual del inventario por categoría. Los indicadores y la actividad se calculan a partir de los movimientos registrados.
