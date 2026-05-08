# Guía Rápida: Integración Firebase para TechStore

## ⚠️ PASOS OBLIGATORIOS

### 1. **Crear proyecto en Firebase**
   - Ve a: https://firebase.google.com
   - Click en "Consola" o "Get Started"
   - Crea un nuevo proyecto (nombre: "techstore" o el que prefieras)

### 2. **Habilitar Realtime Database**
   - En la consola de Firebase → "Realtime Database"
   - Click en "Create Database"
   - Selecciona región: **South America (São Paulo)** o cercana
   - Modo de seguridad: **Modo de prueba** (por ahora)
   - Click en "Enable"

### 3. **Obtener credenciales**
   - En Firebase Console → Engranaje (⚙️) → Configuración del Proyecto
   - Copia esto:

```json
{
  "apiKey": "TU_API_KEY",
  "authDomain": "techstore-xxxxx.firebaseapp.com",
  "databaseURL": "https://techstore-xxxxx-default-rtdb.firebaseio.com",
  "projectId": "techstore-xxxxx",
  "storageBucket": "techstore-xxxxx.appspot.com",
  "messagingSenderId": "123456789",
  "appId": "1:123456789:web:abcdefghijk"
}
```

### 4. **Actualizar `js/firebase-config.js`**
   - Reemplaza `TU_API_KEY_AQUI` y otros valores con tus credenciales reales

### 5. **Configurar seguridad (Importante)**
En Firebase Console → Realtime Database → Rules:

```json
{
  "rules": {
    ".read": true,
    ".write": true
  }
}
```

Publica estas reglas.

---

## ✅ Ventajas de esta solución

✓ **Tiempo real** - Todos ven cambios instantáneamente  
✓ **Sincronizado** - Los datos se guardan permanentemente  
✓ **Accesible desde cualquier lugar** - Funciona con URLs públicas  
✓ **Sin servidor** - Firebase maneja todo  
✓ **Gratuito** - Plan Spark es gratis  

---

## 🚀 ¿Cómo funciona ahora?

1. Cuando agregas un producto en Admin → Se guarda en Firebase
2. Otros usuarios que abren la página → Ven el nuevo producto
3. Cambios de stock → Se actualizan para todos automáticamente
4. Cambios de precio/promociones → Sincronizados en tiempo real

---

## ⚙️ Archivos modificados

- `index.html` - Agregados scripts de Firebase
- `js/firebase-config.js` - Nuevo (con tus credenciales)
- `js/main.js` - Reemplazado con versión Firebase

**Backup del main.js original**: `js/main.js.backup`
