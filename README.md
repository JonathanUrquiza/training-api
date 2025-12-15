# 🏋️ Training Tracker API

Backend API para la aplicación Training Tracker, construido con Node.js, Express y PostgreSQL.

## 🏗️ Arquitectura y Patrones de Diseño

### Patrones Implementados

| Patrón | Ubicación | Propósito |
|--------|-----------|-----------|
| **Repository Pattern** | `src/repositories/` | Abstrae el acceso a datos |
| **Bridge Pattern** | `src/bridges/` | Desacopla la abstracción de la implementación de BD |
| **Builder Pattern** | `src/builders/` | Construye objetos complejos (workouts, rutinas) |
| **Factory Pattern** | `src/bridges/DataBridgeFactory.js` | Crea instancias de bridges |
| **Singleton Pattern** | `src/config/database.js` | Una sola instancia de conexión a BD |
| **Service Layer** | `src/services/` | Lógica de negocio centralizada |

### Estructura del Proyecto

```
backend/
├── src/
│   ├── config/           # Configuración (BD, environment)
│   ├── entities/         # Entidades de dominio
│   ├── repositories/     # Repository Pattern
│   │   └── interfaces/   # Interfaces de repositorios
│   ├── bridges/          # Bridge Pattern
│   │   └── interfaces/   # Interfaces de bridges
│   ├── builders/         # Builder Pattern
│   ├── services/         # Lógica de negocio
│   ├── controllers/      # Controladores HTTP
│   ├── middlewares/      # Middlewares (auth, error, validation)
│   ├── routes/           # Definición de rutas
│   ├── database/         # Migraciones y seeds
│   └── server.js         # Entry point
├── Procfile              # Heroku deployment
└── package.json
```

## 🚀 Instalación

### Requisitos
- Node.js 18+
- PostgreSQL 14+

### Setup Local

```bash
# Clonar repositorio
cd backend

# Instalar dependencias
npm install

# Configurar variables de entorno
cp .env.example .env
# Editar .env con tus valores

# Ejecutar migraciones
npm run migrate

# (Opcional) Cargar datos de prueba
npm run seed

# Iniciar servidor de desarrollo
npm run dev
```

### Variables de Entorno

```env
DATABASE_URL=postgresql://user:password@localhost:5432/training_tracker
PORT=3001
NODE_ENV=development
JWT_SECRET=your-super-secret-key
JWT_EXPIRES_IN=7d
FRONTEND_URL=http://localhost:3000
```

## 📡 API Endpoints

### Autenticación

| Método | Endpoint | Descripción |
|--------|----------|-------------|
| POST | `/api/auth/register` | Registrar usuario |
| POST | `/api/auth/login` | Iniciar sesión |
| GET | `/api/auth/me` | Obtener usuario actual |
| POST | `/api/auth/refresh` | Refrescar token |
| PUT | `/api/auth/profile` | Actualizar perfil |
| PUT | `/api/auth/password` | Cambiar contraseña |

### Entrenamientos

| Método | Endpoint | Descripción |
|--------|----------|-------------|
| POST | `/api/workouts/generate` | Generar rutina |
| GET | `/api/workouts/preview` | Preview de rutina |
| GET | `/api/workouts` | Listar entrenamientos |
| GET | `/api/workouts/:id` | Obtener entrenamiento |
| POST | `/api/workouts/:id/complete` | Completar entrenamiento |
| PUT | `/api/workouts/:id` | Actualizar notas |
| DELETE | `/api/workouts/:id` | Eliminar entrenamiento |
| GET | `/api/workouts/calendar` | Datos de calendario |
| GET | `/api/workouts/stats` | Estadísticas |

### Metas

| Método | Endpoint | Descripción |
|--------|----------|-------------|
| POST | `/api/goals` | Crear meta |
| GET | `/api/goals` | Listar metas |
| GET | `/api/goals/:id` | Obtener meta |
| PUT | `/api/goals/:id` | Actualizar meta |
| PUT | `/api/goals/:id/progress` | Actualizar progreso |
| POST | `/api/goals/:id/complete` | Marcar completada |
| DELETE | `/api/goals/:id` | Eliminar meta |
| GET | `/api/goals/stats` | Estadísticas |

### Marcas Personales (PRs)

| Método | Endpoint | Descripción |
|--------|----------|-------------|
| POST | `/api/records` | Crear marca |
| POST | `/api/records/quick` | Agregar rápido |
| GET | `/api/records` | Listar marcas |
| GET | `/api/records/prs` | Listar PRs |
| GET | `/api/records/:id` | Obtener marca |
| PUT | `/api/records/:id` | Actualizar marca |
| DELETE | `/api/records/:id` | Eliminar marca |
| GET | `/api/records/exercise/:exercise` | Historial de ejercicio |
| GET | `/api/records/exercises` | Lista de ejercicios |
| GET | `/api/records/recent-prs` | PRs recientes |
| GET | `/api/records/stats` | Estadísticas |

## 🚢 Deploy en Heroku

### Configuración

```bash
# Crear app en Heroku
heroku create training-tracker-api

# Agregar PostgreSQL
heroku addons:create heroku-postgresql:mini

# Configurar variables de entorno
heroku config:set JWT_SECRET=your-production-secret
heroku config:set FRONTEND_URL=https://your-frontend.vercel.app
heroku config:set NODE_ENV=production

# Deploy
git push heroku main

# Ejecutar migraciones (se ejecuta automáticamente via Procfile)
heroku run npm run migrate

# (Opcional) Cargar datos de prueba
heroku run npm run seed
```

### Procfile
```
web: node src/server.js
release: node src/database/migrate.js
```

## 🔒 Autenticación

La API usa JWT (JSON Web Tokens) para autenticación.

### Headers requeridos
```
Authorization: Bearer <token>
```

### Flujo de autenticación
1. Registrar usuario (`POST /api/auth/register`)
2. Login (`POST /api/auth/login`) → recibe token
3. Incluir token en headers para endpoints protegidos
4. Refrescar token antes de expiración (`POST /api/auth/refresh`)

## 🧪 Testing

```bash
# Ejecutar tests
npm test

# Con coverage
npm run test:coverage
```

## 📝 Ejemplos de Uso

### Registro
```bash
curl -X POST http://localhost:3001/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"123456","name":"John Doe"}'
```

### Login
```bash
curl -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"123456"}'
```

### Generar Entrenamiento
```bash
curl -X POST http://localhost:3001/api/workouts/generate \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"duration":60}'
```

### Agregar Marca Personal
```bash
curl -X POST http://localhost:3001/api/records \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"exercise":"Press Banca","type":"weight","value":100,"notes":"Nuevo PR!"}'
```

## 📄 Licencia

MIT

