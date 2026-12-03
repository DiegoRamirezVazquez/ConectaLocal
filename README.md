# ConectaLocal

**Plataforma web para conectar personas con negocios y proveedores de servicios locales.**

ConectaLocal permite descubrir establecimientos cercanos, consultar sus servicios, compartir reseñas, participar en una comunidad y comunicarse directamente con negocios. La plataforma cuenta con tres roles: **usuario, trabajador y administrador**.

Repositorio: https://github.com/DiegoRamirezVazquez/ConectaLocal

---

## Tabla de contenido

- [Descripción](#descripción)
- [Roles y funcionalidades](#roles-y-funcionalidades)
- [Búsqueda geográfica](#búsqueda-geográfica)
- [Arquitectura y tecnologías](#arquitectura-y-tecnologías)
- [Estructura del proyecto](#estructura-del-proyecto)
- [Requisitos](#requisitos)
- [Instalación y ejecución](#instalación-y-ejecución)
- [Variables de entorno](#variables-de-entorno)
- [API](#api)
- [Autenticación y seguridad](#autenticación-y-seguridad)
- [Documentación de API](#documentación-de-api)
- [Estado y consideraciones](#estado-y-consideraciones)

## Descripción

ConectaLocal busca facilitar el encuentro entre personas que necesitan un servicio y negocios o trabajadores que lo ofrecen. La plataforma integra un directorio geográfico de establecimientos, búsqueda por categoría y proximidad, reseñas, mensajería privada y herramientas de administración y moderación.

La solución está organizada como una aplicación web con un frontend en React, una API REST desarrollada con Express y servicios de Supabase para autenticación, base de datos y almacenamiento.

## Roles y funcionalidades

### Usuario

El usuario puede:

- Crear una cuenta, iniciar sesión y acceder a su perfil.
- Consultar y actualizar su nombre, teléfono, avatar y biografía.
- Cambiar su contraseña y cerrar sesión.
- Explorar en el mapa los negocios registrados y validados por el administrador.
- Autorizar el acceso a su ubicación y visualizar su posición inicial.
- Filtrar negocios por categoría mediante búsqueda geográfica progresiva.
- Limpiar filtros y volver a consultar el directorio completo.
- Seleccionar un establecimiento para consultar su información.
- Consultar las reseñas y calificaciones de un negocio.
- Publicar reseñas y calificaciones, y editar o eliminar las propias.
- Consultar reseñas recientes de 1, 3 y 5 estrellas y abrir la vista de reseñas de un negocio.
- Iniciar conversaciones con negocios, enviar y recibir mensajes.
- Consultar indicadores de mensajes pendientes en el menú lateral.
- Consultar recomendaciones de reseñas.
- Crear publicaciones en el foro, editar y eliminar las propias.
- Reaccionar a publicaciones y consultar quiénes reaccionaron.
- Comentar publicaciones; editar y eliminar únicamente sus propios comentarios.
- Reportar publicaciones y reseñas creadas por otras personas.

### Trabajador

El trabajador puede:

- Acceder a un dashboard con el resumen de sus negocios, solicitudes y mensajes sin leer.
- Consultar sus negocios y actualizar su información y ubicación.
- Administrar la galería de imágenes, eliminar fotografías y cargar nuevas.
- Cambiar la fotografía principal o de portada del negocio.
- Registrar un negocio mediante una solicitud dirigida al administrador.
- Adjuntar hasta cinco imágenes en la solicitud.
- Consultar el estado y detalle de sus solicitudes.
- Filtrar solicitudes aprobadas, pendientes y rechazadas.
- Consultar el historial y el resumen de solicitudes por estado.
- Consultar sus negocios una vez que la solicitud correspondiente es aprobada.
- Recibir conversaciones iniciadas por usuarios y responder mensajes.
- Consultar las conversaciones asociadas a sus negocios, ordenadas según la actividad.
- Consultar las reseñas y calificaciones recibidas por cada negocio.
- Abrir la vista de detalle para consultar las reseñas de un negocio.
- Actualizar su nombre, teléfono, avatar y biografía.
- Cambiar su contraseña y cerrar sesión.

### Administrador

El administrador puede:

- Consultar un dashboard con solicitudes totales, pendientes, aprobadas y rechazadas.
- Consultar y filtrar solicitudes por estado.
- Revisar el detalle de cada solicitud.
- Aprobar solicitudes o rechazarlas indicando un motivo.
- Consultar las cuentas registradas y filtrarlas por rol: usuario, trabajador o administrador.
- Consultar información de las cuentas y eliminar usuarios.
- Consultar negocios y buscarlos por nombre o propietario.
- Consultar información y eliminar negocios.
- Consultar, crear y editar categorías.
- Eliminar categorías que no estén siendo utilizadas.
- Consultar publicaciones de la comunidad y reseñas.
- Consultar reportes relacionados con publicaciones y reseñas.
- Revisar el contenido reportado y la descripción del reporte.
- Aceptar o rechazar reportes y registrar observaciones.
- Cuando un reporte se acepta y el contenido se considera inapropiado, hacer que deje de estar visible para usuarios y trabajadores.

## Búsqueda geográfica

El mapa presenta los negocios disponibles y utiliza la geolocalización del navegador para centrar inicialmente la experiencia en la ubicación del usuario.

Al seleccionar una categoría, la búsqueda comienza con un radio de **1 km** y aumenta progresivamente en intervalos de **1 km**, hasta encontrar al menos **tres servicios** de la categoría seleccionada o alcanzar un máximo de **10 km**. El radio se representa visualmente en el mapa.

La opción para limpiar filtros restablece la búsqueda y permite volver a visualizar todos los negocios disponibles.

> La búsqueda geográfica descrita corresponde al comportamiento funcional indicado para la plataforma. La disponibilidad de resultados depende de que los negocios tengan coordenadas válidas.

## Arquitectura y tecnologías

### Frontend

Tecnologías y bibliotecas identificadas en `frontend/package.json`:

- React 19
- Vite 8
- React DOM
- React Router DOM 7
- Leaflet
- React Leaflet
- Lucide React
- Oxlint

### Backend

Tecnologías y bibliotecas identificadas en `backend/package.json`:

- Node.js
- Express 5
- Supabase JavaScript Client
- CORS
- Cookie Parser
- Dotenv
- CSRF Sync
- Multer
- File Type
- Swagger UI Express
- YAML
- Nodemon (desarrollo)

### Servicios de Supabase

El backend utiliza Supabase para:

- Autenticación de cuentas.
- Persistencia de información mediante la base de datos.
- Almacenamiento de imágenes.
- Funcionalidades de tiempo real, donde están integradas.

La configuración del cliente público se realiza en `backend/src/config/supabase.js`; el cliente administrativo se configura en `backend/src/config/supabaseAdmin.js`.

### Esquema general

```text
Navegador
   |
   v
Frontend React + Vite
   |
   | HTTP / API REST
   v
Backend Node.js + Express
   |
   +---- Supabase Auth
   |
   +---- Supabase Database
   |
   +---- Supabase Storage
   |
   +---- Servicios de tiempo real
```

## Estructura del proyecto

```text
ConectaLocal/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   ├── supabase.js
│   │   │   └── supabaseAdmin.js
│   │   ├── controllers/
│   │   ├── middlewares/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── utils/
│   │   └── app.js
│   ├── swagger/
│   │   └── openapi.yaml
│   ├── package.json
│   └── package-lock.json
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── image/
│   │   ├── pages/
│   │   │   ├── administrador/
│   │   │   ├── auth/
│   │   │   ├── trabajador/
│   │   │   └── usuario/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── package.json
│   ├── package-lock.json
│   └── vite.config.js
│
└── README.md
```

### Organización del backend

Los módulos principales identificados son:

| Área | Archivos principales |
|---|---|
| Administración | `administradorController.js`, `administradorService.js`, `administradorRoutes.js` |
| Autenticación | `authController.js`, `authRoutes.js` |
| Negocios | `negociosController.js`, `negociosService.js`, `negociosRoutes.js` |
| Solicitudes de trabajador | `solicitudesTrabajadorController.js`, `solicitudesTrabajadorService.js`, `solicitudesTrabajadorRoutes.js` |
| Mensajería | `mensajesController.js`, `mensajesService.js`, `mensajesRoutes.js` |
| Publicaciones | `publicacionesController.js`, `publicacionesService.js`, `publicacionesRoutes.js` |
| Reseñas | `resenasController.js`, `resenasService.js`, `resenasRoutes.js` |
| Fotografías de negocios | `fotosNegocioController.js`, `fotosNegocioService.js`, `fotosNegocioRoutes.js` |
| Tiempo real | `tiempoRealService.js` |
| Sesiones | `sessionService.js`, `protegerSesion.js` |

## Requisitos

- Node.js y npm compatibles con las versiones de dependencias del proyecto.
- Un proyecto de Supabase.
- Credenciales de Supabase para configurar el backend.
- Un navegador moderno con soporte de geolocalización para utilizar el mapa.

Se recomienda revisar los archivos `package.json` de ambos proyectos para conocer las versiones declaradas de las dependencias.

## Instalación y ejecución

### 1. Clonar el repositorio

```bash
git clone https://github.com/DiegoRamirezVazquez/ConectaLocal.git
cd ConectaLocal
```

### 2. Configurar el backend

```bash
cd backend
npm install
```

Crear el archivo `.env` dentro de `backend/` y configurar las variables necesarias (ver [Variables de entorno](#variables-de-entorno)).

Iniciar el servidor en modo desarrollo:

```bash
npm run dev
```

Iniciar el servidor normalmente:

```bash
npm start
```

El backend utiliza el puerto definido en `PORT`; si no se especifica, utiliza el puerto `3000`.

### 3. Configurar el frontend

En otra terminal:

```bash
cd frontend
npm install
```

Crear el archivo `.env` dentro de `frontend/` y configurar la URL de la API.

Iniciar el servidor de desarrollo:

```bash
npm run dev
```

Generar la compilación de producción:

```bash
npm run build
```

Previsualizar la compilación:

```bash
npm run preview
```

Ejecutar el análisis estático:

```bash
npm run lint
```

## Variables de entorno

### Backend

El código de configuración del backend requiere estas variables:

| Variable | Uso |
|---|---|
| `SUPABASE_URL` | URL del proyecto Supabase |
| `SUPABASE_ANON_KEY` | Clave pública/anon de Supabase |
| `SUPABASE_SERVICE_ROLE_KEY` | Clave privada de servicio para operaciones administrativas |
| `FRONTEND_URL` | Origen permitido para CORS y validación de origen |
| `PORT` | Puerto del servidor Express (opcional; predeterminado: `3000`) |

Ejemplo de referencia:

```env
SUPABASE_URL=https://tu-proyecto.supabase.co
SUPABASE_ANON_KEY=tu_clave_anon
SUPABASE_SERVICE_ROLE_KEY=tu_clave_service_role
FRONTEND_URL=http://localhost:5173
PORT=3000
```

### Frontend

| Variable | Uso |
|---|---|
| `VITE_API_URL` | URL base de la API del backend |

Ejemplo:

```env
VITE_API_URL=http://localhost:3000/api/v1
```

**Seguridad:** no subir archivos `.env` al repositorio. La clave `SUPABASE_SERVICE_ROLE_KEY` es confidencial y nunca debe exponerse en el frontend ni en código ejecutado en el navegador.

> El puerto del frontend puede variar según la configuración local de Vite. `FRONTEND_URL` debe coincidir exactamente con el origen desde el que se sirve el frontend.

## API

La API utiliza el prefijo:

```text
/api/v1
```

Los módulos de rutas montados por el servidor (`backend/src/app.js`) son:

| Prefijo | Módulo |
|---|---|
| `/api/v1/auth` | Autenticación, sesión y perfil |
| `/api/v1/solicitudes-trabajador` | Solicitudes de trabajadores |
| `/api/v1/administrador` | Operaciones administrativas |
| `/api/v1/negocios` | Directorio y administración de negocios |
| `/api/v1/mensajes` | Mensajería |
| `/api/v1/publicaciones` | Publicaciones y comunidad |
| `/api/v1/eventos` | Eventos y funcionalidades relacionadas |
| `/api/v1/resenas` | Reseñas y calificaciones |

Rutas de autenticación visibles en `authRoutes.js`:

| Método | Ruta | Descripción |
|---|---|---|
| `POST` | `/api/v1/auth/register` | Registro |
| `POST` | `/api/v1/auth/login` | Inicio de sesión |
| `GET` | `/api/v1/auth/me` | Consultar sesión actual |
| `GET` | `/api/v1/auth/csrf-token` | Obtener token CSRF |
| `POST` | `/api/v1/auth/logout` | Cerrar sesión |
| `PUT` | `/api/v1/auth/perfil` | Actualizar perfil |
| `PUT` | `/api/v1/auth/password` | Cambiar contraseña |

Rutas de negocios visibles en `negociosRoutes.js`:

| Método | Ruta | Descripción |
|---|---|---|
| `GET` | `/api/v1/negocios/mis-negocios` | Consultar negocios del trabajador |
| `PATCH` | `/api/v1/negocios/:negocioId/foto-principal` | Actualizar fotografía principal |
| `GET` | `/api/v1/negocios/publico/:negocioId` | Consultar un negocio público |
| `GET` | `/api/v1/negocios/publicos` | Consultar directorio público |
| `PATCH` | `/api/v1/negocios/:negocioId` | Actualizar datos del negocio |
| `GET` | `/api/v1/negocios/trabajador/mis-negocios` | Consultar resumen de reseñas de los negocios del trabajador |

Para consultar el catálogo completo de operaciones, revisar `backend/swagger/openapi.yaml`.

## Autenticación y seguridad

El backend valida los tokens de Supabase Auth mediante sus middlewares de autenticación. Las rutas protegidas requieren una sesión válida y las operaciones administrativas cuentan con mecanismos específicos de autorización.

Entre los mecanismos presentes en el código se encuentran:

- Validación de tokens de autenticación.
- Protección de sesiones.
- Middleware de autorización administrativa.
- Validación del origen de solicitudes que modifican información.
- Configuración CORS con credenciales.
- Protección CSRF.
- Validación de archivos mediante middleware de carga y detección de tipo.
- Separación entre el cliente Supabase público y el cliente administrativo.

Las claves privadas deben mantenerse exclusivamente en el entorno del backend.

## Documentación de API

El contrato OpenAPI se encuentra en:

```text
backend/swagger/openapi.yaml
```

Este archivo describe los endpoints, parámetros, cuerpos de solicitud y respuestas documentadas. La especificación incluye los servidores de desarrollo y una URL de ejemplo para despliegue; esta última debe sustituirse por el dominio real del entorno publicado.

## Estado y consideraciones

El repositorio contiene los módulos principales de usuario, trabajador y administrador descritos en este documento. La descripción funcional de cada rol también recoge el comportamiento reportado durante las pruebas de la plataforma.

Durante la revisión funcional se identificaron dos pendientes de autenticación que deben mantenerse visibles hasta su resolución:

1. **Registro con correo existente:** en una prueba de la interfaz se mostró una pantalla de éxito aunque no se creó un nuevo registro ni se recibió un correo. La especificación OpenAPI contempla una respuesta `409` para correo ya registrado; conviene verificar que la respuesta real del backend y el mensaje mostrado por el frontend coincidan.
2. **Recuperación de contraseña:** no se identificó una ruta de recuperación en `authRoutes.js`. El cambio de contraseña autenticado sí está expuesto mediante `PUT /auth/password`, pero no equivale a un flujo de recuperación para usuarios que no pueden iniciar sesión.

El script `test` del backend es actualmente un marcador de posición y no ejecuta una suite automatizada de pruebas. Para validar el comportamiento integral deben realizarse pruebas funcionales de los flujos de usuario, trabajador y administrador.

---
