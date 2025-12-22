# 📝 Guía para Agregar Ejercicios a la Base de Datos

Esta guía explica las diferentes formas de agregar ejercicios a la base de datos.

## 🎯 Opciones Disponibles

### Opción 1: Agregar a JSON y Reimportar (Recomendado para muchos ejercicios)

**Cuándo usar:** Cuando quieres agregar múltiples ejercicios o mantener los datos sincronizados con los archivos JSON.

**Pasos:**

1. **Edita el archivo JSON correspondiente** en `backend/datos/`:
   - `warmup.json` - Ejercicios de calentamiento
   - `calistenia.json` - Ejercicios de calistenia
   - `gimnastic.json` - Ejercicios gimnásticos
   - `oly.json` - Levantamiento olímpico
   - `musculacion.json` - Musculación
   - `cardio.json` - Cardio
   - `crossfit.json` - CrossFit

2. **Agrega el ejercicio en la subcategoría correspondiente:**

```json
{
  "ejercicios_calistenia": {
    "pecho_y_empuje": [
      {
        "id": 999,
        "nombre": "Nuevo Ejercicio",
        "grupo_muscular": "Pecho, Tríceps",
        "nivel": "Intermedio"
      }
    ]
  }
}
```

3. **Reimporta los ejercicios:**

```bash
npm run import:exercises
```

**Ventajas:**
- ✅ Mantiene los datos sincronizados con los archivos JSON
- ✅ Fácil de versionar con Git
- ✅ Ideal para agregar muchos ejercicios a la vez
- ✅ El script detecta duplicados automáticamente

**Nota:** El script solo importa ejercicios nuevos. Los existentes se saltan.

---

### Opción 2: Script Interactivo (Recomendado para ejercicios individuales)

**Cuándo usar:** Cuando quieres agregar uno o pocos ejercicios rápidamente sin editar JSON.

**Pasos:**

1. **Ejecuta el script interactivo:**

```bash
npm run add:exercise
```

2. **Sigue las instrucciones:**
   - Selecciona la categoría
   - Selecciona o crea una subcategoría
   - Ingresa los datos del ejercicio
   - Agrega metadata opcional

**Ejemplo de uso:**

```
🏋️  Add New Exercise to Database

📋 Available Categories:
   1. Calentamiento (warmup)
   2. Calistenia (calistenia)
   ...

Select category (number or code): 2

📁 Available Subcategories:
   1. Pecho Y Empuje (pecho_y_empuje)
   ...

Select subcategory: 1

Original ID (from JSON): 50
Exercise name: Flexiones con una mano
Muscle group(s): Pecho, Tríceps, Core

Level options:
   1. Principiante
   2. Intermedio
   3. Avanzado
Select level (1-3): 3

✅ Exercise added successfully!
```

**Ventajas:**
- ✅ Rápido para agregar ejercicios individuales
- ✅ Interfaz interactiva y amigable
- ✅ Puede crear subcategorías nuevas automáticamente
- ✅ Valida datos antes de insertar

---

### Opción 3: SQL Directo (Para usuarios avanzados)

**Cuándo usar:** Cuando necesitas control total o estás haciendo cambios masivos.

**Pasos:**

1. **Conecta a la base de datos MySQL**

2. **Inserta el ejercicio directamente:**

```sql
-- Primero, obtén los IDs necesarios
SELECT id FROM exercise_categories WHERE code = 'calistenia';
SELECT id FROM exercise_subcategories WHERE category_id = 2 AND code = 'pecho_y_empuje';

-- Luego inserta el ejercicio
INSERT INTO exercises 
  (category_id, subcategory_id, original_id, nombre, grupo_muscular, nivel, metadata)
VALUES 
  (2, 5, 50, 'Flexiones con una mano', 'Pecho, Tríceps, Core', 'Avanzado', NULL);
```

**Ventajas:**
- ✅ Control total sobre la inserción
- ✅ Útil para scripts personalizados
- ✅ Permite operaciones masivas

**Desventajas:**
- ❌ Requiere conocimiento de SQL
- ❌ Más propenso a errores
- ❌ No valida datos automáticamente

---

### Opción 4: API Endpoint (Futuro)

**Nota:** Esta opción aún no está implementada, pero podría agregarse como endpoint REST para que el frontend pueda agregar ejercicios.

---

## 📋 Estructura de un Ejercicio

### Campos Requeridos:
- `original_id` - ID único dentro de la subcategoría (INT)
- `nombre` - Nombre del ejercicio (VARCHAR 200)
- `grupo_muscular` - Grupos musculares (VARCHAR 255)
- `nivel` - Nivel de dificultad: `Principiante`, `Intermedio`, `Avanzado`

### Campos Opcionales:
- `metadata` - JSON con campos adicionales específicos:
  - `duracion_recomendada` - Para warmup
  - `calorias_aprox_minuto` - Para cardio
  - `tipo` - Para oly
  - Cualquier otro campo específico

### Ejemplo de Metadata:

```json
{
  "duracion_recomendada": "30-60 segundos",
  "calorias_aprox_minuto": "10-15",
  "tipo": "Movimiento olímpico completo"
}
```

---

## 🔍 Verificar Ejercicios Agregados

### Ver todos los ejercicios de una categoría:

```sql
SELECT e.id, e.nombre, e.nivel, ec.name as categoria, es.name as subcategoria
FROM exercises e
JOIN exercise_categories ec ON e.category_id = ec.id
JOIN exercise_subcategories es ON e.subcategory_id = es.id
WHERE ec.code = 'calistenia'
ORDER BY es.name, e.nombre;
```

### Contar ejercicios por categoría:

```sql
SELECT ec.name, COUNT(e.id) as total
FROM exercise_categories ec
LEFT JOIN exercises e ON e.category_id = ec.id
GROUP BY ec.id, ec.name
ORDER BY total DESC;
```

---

## ⚠️ Notas Importantes

1. **IDs Únicos:** El `original_id` debe ser único dentro de cada subcategoría, pero puede repetirse entre diferentes subcategorías.

2. **Niveles:** Solo se aceptan: `Principiante`, `Intermedio`, `Avanzado` (case-sensitive).

3. **Duplicados:** El script de importación detecta duplicados por `category_id + subcategory_id + original_id`.

4. **Metadata:** Los campos adicionales se almacenan como JSON en el campo `metadata`.

5. **Subcategorías:** Si una subcategoría no existe, el script interactivo puede crearla automáticamente.

---

## 🚀 Flujo Recomendado

1. **Para desarrollo local:** Usa el script interactivo (`npm run add:exercise`)
2. **Para producción:** Edita los JSON y reimporta (`npm run import:exercises`)
3. **Para cambios masivos:** Usa SQL directo o modifica los JSON

---

## 📞 Soporte

Si tienes problemas al agregar ejercicios:
1. Verifica que las migraciones estén ejecutadas: `npm run migrate`
2. Verifica la conexión a la base de datos: `npm run test:connection`
3. Revisa los logs de error para más detalles

