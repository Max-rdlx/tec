# Ecommerce Premium - Guía de Despliegue a Producción

## 1. Resumen de la aplicación

Este proyecto es un sitio estático que usa HTML/CSS/JS y Firebase Realtime Database para sincronizar productos en tiempo real.

## 2. Pasos obligatorios antes del despliegue

### A. Crear un proyecto en Firebase
1. Abre https://firebase.google.com
2. Entra a la consola y crea un nuevo proyecto.
3. Activa `Realtime Database`.
4. Selecciona modo de prueba mientras desarrollas.

### B. Configurar credenciales de Firebase
1. En la consola de Firebase, ve a `Configuración del proyecto` > `Tus apps`.
2. Agrega una nueva app web si no existe.
3. Copia las credenciales y reemplaza los valores en `js/firebase-config.js`.

### C. Ajustar reglas de base de datos
Para producción inicial, puedes usar reglas de prueba mientras verificas:

```json
{
  "rules": {
    ".read": true,
    ".write": true
  }
}
```

**Advertencia:** estas reglas permiten que cualquiera lea/escriba la base de datos. Para producción real, cambia a reglas más seguras.

### D. Configurar hosting
Usa Firebase Hosting o cualquier hosting estático compatible.

#### Opción recomendada: Firebase Hosting
1. Instala Firebase CLI: `npm install -g firebase-tools`
2. Autentícate: `firebase login`
3. Inicializa: `firebase init`
   - Elige `Hosting`.
   - Usa `public` o `.` según tu preferencia.
4. Despliega: `firebase deploy`

## 3. Archivos clave

- `index.html`: código HTML y script principal.
- `js/firebase-config.js`: credenciales de Firebase.
- `server.ps1`: servidor local Windows para pruebas.
- `DEV_CHANGES.md`: resumen de cambios aplicados.

## 4. Recomendaciones de producción

- Reemplaza la contraseña `123` del admin con algo más seguro o usa Firebase Auth.
- En producción, protege la base de datos con reglas basadas en autenticación.
- Verifica el sitemap y el uso de imágenes para evitar rutas rotas.
- Usa HTTPS en el sitio final.

## 5. Prueba local

Puedes usar el servidor local en PowerShell con:

```powershell
cd "c:\Users\maxbo\OneDrive\programacion\ecommerce-premium"
.\server.ps1
```

Luego abre: `http://localhost:8000`

## 6. Notas finales

- La app está lista para un despliegue estático.
- Aun así, si quieres escalar correctamente para muchos usuarios, agrega autenticación y control de acceso a Firebase.
