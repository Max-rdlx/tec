// ⚠️ REEMPLAZA ESTOS VALORES CON TUS CREDENCIALES DE FIREBASE
const firebaseConfig = {
    apiKey: "AIzaSyBtEYQUkkD7QJxf0gAHs9NNnj9iWSIZY3s",
    authDomain: "techstore-bc9d6.firebaseapp.com",
    databaseURL: "https://techstore-bc9d6-default-rtdb.firebaseio.com",
    projectId: "techstore-bc9d6",
    storageBucket: "techstore-bc9d6.firebasestorage.app",
    messagingSenderId: "773280047896",
    appId: "1:773280047896:web:885e95819f298b6a62b46d"
};

// Inicializar Firebase solo si las credenciales son válidas
try {
    if (typeof firebase !== 'undefined') {
        if (firebaseConfig.apiKey && !firebaseConfig.apiKey.includes('TU_')) {
            if (!firebase.apps.length) {
                firebase.initializeApp(firebaseConfig);
                console.log('✅ Firebase inicializado correctamente');
            }
        } else {
            console.warn('⚠️ Credenciales de Firebase no configuradas. Usa datos locales.');
        }
    }
} catch (error) {
    console.error('Error con Firebase:', error);
}
