# 🏡 Bungalós del Valle · Sistema de reservas full stack

Aplicación web para reservar bungalós de campo: los clientes ven la disponibilidad en un calendario, reservan sus fechas y pagan con una pasarela **simulada**; el administrador gestiona bungalós, reservas e indicadores del negocio.

Hecha con **React + Vite** en el frontend y **Node.js + Express + MongoDB** en el backend, con autenticación **JWT** y roles.

![Detalle del bungaló con calendario de disponibilidad](docs/capturas/02-detalle-calendario.png)

---

## ✨ Funciones

**Para clientes**
- Registro e inicio de sesión con JWT (contraseñas cifradas con bcrypt).
- Catálogo de bungalós y búsqueda por fechas y número de huéspedes.
- Calendario de disponibilidad de dos meses: las noches ocupadas aparecen tachadas y el rango elegido se resalta.
- Reserva con cálculo automático de noches y total.
- Las fechas quedan **apartadas 15 minutos** mientras se paga (con cuenta regresiva); si no se paga, se liberan solas.
- Pago con tarjeta **simulado** (validación de Luhn, vencimiento y CVV; tarjetas de prueba que aprueban o rechazan).
- "Mis reservas": próximas e historial, pagar pendientes y cancelar (gratis hasta 2 días antes, con reembolso simulado).

**Para el administrador**
- Resumen con ingresos cobrados, ocupación del mes, reservas por estado y llegadas de los próximos 7 días.
- Lista de reservas con búsqueda (código, nombre o correo), filtros por estado, bungaló y fechas, paginación y cancelación.
- Crear, editar, ocultar y eliminar bungalós (si tiene historial, se desactiva en lugar de borrarse).

**Detalles técnicos que vale la pena mirar**
- **Sin reservas duplicadas, ni siquiera al mismo tiempo:** cada noche reservada es un documento en `BookedNight` con un índice único `(bungaló, fecha)`. Si dos personas reservan a la vez las mismas fechas, MongoDB acepta solo una; la otra recibe un `409` claro. Hay una prueba automática que lo demuestra.
- Fechas manejadas como días calendario (`AAAA-MM-DD`) y "hoy" calculado en la zona horaria del negocio (`America/Lima`), para evitar errores de un día por zona horaria.
- El rol nunca viene del cliente: toda cuenta nueva es `cliente`.
- Nunca se guarda el número completo de la tarjeta: solo la marca y los últimos 4 dígitos.
- Validación de entradas con **zod**, manejo central de errores con mensajes en español, `helmet`, CORS restringido y límite de intentos en login.
- **29 pruebas automáticas** (Jest + Supertest) sobre autenticación, reservas, pagos, cancelaciones, permisos y panel de administración.

---

## 🧰 Tecnologías

| Capa | Herramientas |
| --- | --- |
| Frontend | React 19, Vite, React Router, Axios, CSS propio (responsive) |
| Backend | Node.js, Express 5, Mongoose 8, JSON Web Tokens, bcryptjs, zod |
| Base de datos | MongoDB 7 |
| Pruebas | Jest, Supertest |
| Seguridad | helmet, CORS, express-rate-limit |

---

## 📁 Estructura

```
reservas-bungalos/
├── backend/
│   ├── src/
│   │   ├── config/        # variables de entorno y conexión a MongoDB
│   │   ├── models/        # User, Bungalow, Booking, BookedNight
│   │   ├── middleware/    # auth JWT, roles, validación, errores
│   │   ├── services/      # lógica de reservas y pasarela de pago simulada
│   │   ├── controllers/   # auth, bungalós, reservas, admin
│   │   ├── routes/
│   │   ├── utils/         # fechas, AppError
│   │   ├── seed/seed.js   # datos de ejemplo
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/             # pruebas con Jest + Supertest
│   └── .env.example
├── frontend/
│   ├── public/bungalows/  # ilustraciones de los bungalós
│   ├── src/
│   │   ├── api/           # cliente Axios con el token
│   │   ├── context/       # sesión (AuthContext)
│   │   ├── components/    # Navbar, calendario, tarjetas, rutas protegidas…
│   │   ├── pages/         # inicio, detalle, pago, mis reservas, login, registro
│   │   │   └── admin/     # resumen, reservas, bungalós
│   │   └── utils/         # formato de soles y fechas
│   └── .env.example
├── docs/capturas/
└── docker-compose.yml     # MongoDB local con Docker
```

---

## 🗃️ Modelo de datos

| Colección | Campos principales |
| --- | --- |
| **users** | `name`, `email` (único), `phone`, `password` (hash), `role` (`cliente` \| `admin`) |
| **bungalows** | `name` (único), `description`, `capacity`, `bedrooms`, `bathrooms`, `pricePerNight` (S/), `amenities[]`, `images[]`, `isActive` |
| **bookings** | `code`, `user`, `bungalow`, `checkIn`, `checkOut`, `nights`, `guests`, `pricePerNight`, `totalPrice`, `status`, `holdExpiresAt`, `payment { status, brand, last4, transactionId, paidAt, refundedAt }` |
| **bookednights** | `bungalow`, `date`, `booking` · índice único `(bungalow, date)` |

**Estados de una reserva:** `pendiente` (esperando pago) → `confirmada` (pagada) · o `cancelada` · o `expirada` (no se pagó a tiempo).

**Reglas:** la salida es al menos un día después de la llegada · máximo 30 noches · hasta un año por adelantado · no más huéspedes que la capacidad · el cliente cancela hasta 2 días antes; el admin, siempre que la estadía no haya terminado · un huésped puede llegar el mismo día en que sale el anterior.

---

## 🚀 Cómo ejecutarlo

### Requisitos
- Node.js 18 o superior
- MongoDB 6+ (local, con Docker o una base gratis en MongoDB Atlas)

### 1. MongoDB
Con Docker, desde la carpeta del proyecto:
```bash
docker compose up -d
```
Si usas MongoDB Atlas, copia tu cadena de conexión en `MONGO_URI` (paso 2).

### 2. Backend (API)
```bash
cd backend
cp .env.example .env        # en Windows: copy .env.example .env
npm install
npm run seed                # carga datos de ejemplo (borra los existentes)
npm run dev                 # API en http://localhost:4000/api
```

### 3. Frontend
En otra terminal:
```bash
cd frontend
cp .env.example .env
npm install
npm run dev                 # web en http://localhost:5173
```

### Cuentas de prueba (después de `npm run seed`)
| Rol | Correo | Contraseña |
| --- | --- | --- |
| Administrador | admin@bungalows.pe | Admin12345 |
| Cliente | cliente@demo.pe | Cliente12345 |

### Tarjetas de prueba (pago simulado, no se cobra nada)
| Número | Resultado |
| --- | --- |
| 4242 4242 4242 4242 | Aprobada |
| 4000 0000 0000 0002 | Rechazada por el banco |
| 4000 0000 0000 9995 | Fondos insuficientes |

Cualquier vencimiento futuro (por ejemplo `12/30`) y cualquier CVV de 3 dígitos.

### Pruebas automáticas
Con MongoDB encendido:
```bash
cd backend
npm test
```
Usan la base `MONGO_URI_TEST`, que se borra en cada corrida.

---

## ⚙️ Variables de entorno

**backend/.env**

| Variable | Descripción | Ejemplo |
| --- | --- | --- |
| `PORT` | Puerto de la API | `4000` |
| `MONGO_URI` | Conexión a MongoDB | `mongodb://127.0.0.1:27017/reservas_bungalos` |
| `MONGO_URI_TEST` | Base para las pruebas | `mongodb://127.0.0.1:27017/reservas_bungalos_test` |
| `JWT_SECRET` | Secreto para firmar tokens (usa uno largo y aleatorio) | — |
| `JWT_EXPIRES_IN` | Duración de la sesión | `7d` |
| `CLIENT_URL` | Origen del frontend permitido por CORS (varios separados por coma) | `http://localhost:5173` |
| `ZONA_HORARIA` | Zona horaria del negocio | `America/Lima` |
| `MINUTOS_PARA_PAGAR` | Tiempo que se apartan las fechas | `15` |
| `DIAS_MINIMOS_PARA_CANCELAR` | Anticipación para que el cliente cancele | `2` |
| `MAX_NOCHES_POR_RESERVA` | Noches máximas por reserva | `30` |

**frontend/.env**

| Variable | Descripción | Ejemplo |
| --- | --- | --- |
| `VITE_API_URL` | URL base de la API | `/api` (desarrollo) o `https://tu-api.onrender.com/api` |
| `VITE_PROXY_TARGET` | A dónde redirige el proxy de Vite en desarrollo | `http://localhost:4000` |

---

## 🔌 API

Las rutas marcadas con 🔒 requieren el encabezado `Authorization: Bearer <token>`.

| Método | Ruta | Descripción |
| --- | --- | --- |
| POST | `/api/auth/register` | Crear cuenta de cliente |
| POST | `/api/auth/login` | Iniciar sesión, devuelve `{ token, user }` |
| GET | `/api/auth/me` 🔒 | Datos del usuario actual |
| GET | `/api/bungalows?checkIn=&checkOut=&guests=` | Listar bungalós (con filtros opcionales de disponibilidad) |
| GET | `/api/bungalows/:id` | Detalle de un bungaló |
| GET | `/api/bungalows/:id/availability?from=&to=` | Noches ocupadas en un rango |
| POST | `/api/bungalows` 🔒 admin | Crear bungaló |
| PUT | `/api/bungalows/:id` 🔒 admin | Editar bungaló |
| DELETE | `/api/bungalows/:id` 🔒 admin | Eliminar o desactivar bungaló |
| POST | `/api/bookings` 🔒 | Crear reserva (queda `pendiente`) |
| GET | `/api/bookings/mine` 🔒 | Mis reservas |
| GET | `/api/bookings/:id` 🔒 | Detalle (dueño o admin) |
| POST | `/api/bookings/:id/pay` 🔒 | Pagar con tarjeta simulada |
| PATCH | `/api/bookings/:id/cancel` 🔒 | Cancelar (dueño o admin) |
| GET | `/api/admin/stats` 🔒 admin | Indicadores del negocio |
| GET | `/api/admin/bookings` 🔒 admin | Reservas con filtros y paginación |
| GET | `/api/admin/users` 🔒 admin | Usuarios registrados |

Ejemplo:
```bash
curl -X POST http://localhost:4000/api/bookings \
  -H "Authorization: Bearer <token>" -H "Content-Type: application/json" \
  -d '{"bungalowId":"<id>","checkIn":"2027-01-10","checkOut":"2027-01-13","guests":2}'
```

Los errores siempre responden con `{ "message": "...", "details": [...] }` y el código HTTP adecuado (`400`, `401`, `403`, `404`, `409`, `402` para pago rechazado, `410` si se acabó el tiempo para pagar).

---

## 📸 Capturas

| Inicio | Pago simulado |
| --- | --- |
| ![Inicio](docs/capturas/01-inicio.png) | ![Pago](docs/capturas/03-pago-simulado.png) |
| **Reserva confirmada** | **Mis reservas** |
| ![Confirmada](docs/capturas/04-reserva-confirmada.png) | ![Mis reservas](docs/capturas/05-mis-reservas.png) |
| **Admin: resumen** | **Admin: reservas** |
| ![Resumen](docs/capturas/06-admin-resumen.png) | ![Reservas](docs/capturas/07-admin-reservas.png) |
| **Admin: bungalós** | **Vista en celular** |
| ![Bungalós](docs/capturas/08-admin-bungalos.png) | ![Celular](docs/capturas/09-celular.png) |

---

## ☁️ Despliegue sugerido (gratis)

1. **Base de datos:** crea un clúster gratuito en MongoDB Atlas y copia la cadena de conexión.
2. **API:** súbela a Render como *Web Service* con raíz `backend`, comando `npm start` y las variables de entorno de arriba (`CLIENT_URL` = URL del frontend).
3. **Frontend:** súbelo a Vercel o Netlify con raíz `frontend`, comando `npm run build`, carpeta `dist` y `VITE_API_URL` apuntando a la API. El archivo `frontend/vercel.json` ya redirige las rutas de React.
4. Ejecuta `npm run seed` una vez contra la base de Atlas para tener datos de demo.

---

## 🛣️ Ideas para seguir mejorando
- Pasarela real (Culqi, Mercado Pago o Stripe) con webhooks.
- Correos de confirmación y recordatorio.
- Subida de fotos a Cloudinary.
- Precios por temporada y descuentos por estadías largas.
- Reseñas de huéspedes.
- Migrar a TypeScript y agregar pruebas del frontend con Vitest y Testing Library.

> ⚠️ Proyecto de portafolio: el pago es una simulación y no procesa dinero real. No ingreses datos de tarjetas reales.
