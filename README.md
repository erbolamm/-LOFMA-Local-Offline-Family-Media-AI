# LOFMA: Local Offline Family Media AI 🦄

This project transforms a PC into a powerful multimedia and remote control server, designed for the whole family as a secure, local-first experience.

Este proyecto transforma un PC en un potente servidor multimedia y de control remoto, diseñado para toda la familia como una experiencia segura y local.

## 🚀 Características Principales

- **Gestión de Roles**: Sistema de 3 tipos de usuarios (Admin, Mamá/Papá, Niños).
- **Universo Kids**: Interfaz dedicada para niños con navegación segura, películas, series y mini-juegos integrados.
- **Control Remoto Pro**: Visor de escritorio en tiempo real optimizado para tablets.
- **Inteligencia Artificial Local**: Procesamiento de lenguaje natural mediante Ollama (Docker).
- **Gestor de Archivos**: Sincronización y streaming de video con soporte para HTTP Range (streaming fluido).
- **Seguridad Automática**: Autorización de dispositivos basada en IP con gestión simplificada para el administrador.

## 🛠️ Tecnologías

- **Backend**: FastAPI (Python 3.10+), Uvicorn.
- **Frontend**: Vanilla JS, Lucide Icons, CSS Moderno (Glassmorphism).
- **Multimedia**: Soporte robusto para streaming de video.
- **Seguridad**: Sistema de cookies y validación de IP local.

## 📦 Instalación

1. Clona el repositorio.
2. Crea un entorno virtual: `python -m venv venv`.
3. Activa el entorno e instala dependencias: `pip install -r requirements.txt`.
4. Ejecuta el servidor: `python -m app.main`.

## 🛡️ Configuración de Seguridad y Acceso Automático

El sistema utiliza un modelo de **confianza por dispositivo (ID-IP)**:

1.  **Identificación Silenciosa**: Al conectar un dispositivo, el servidor identifica su origen. Si ya ha sido autorizado, el sistema realiza un **inicio de sesión automático**.
2.  **Gestión de Roles desde Admin**:
    -   **Admin**: Puede ver la pestaña de "Seguridad" y cambiar los roles de cualquier dispositivo conectado en tiempo real.
    -   **Mamá/Papá**: Acceso completo similar al admin, pero sin gestión de red.
    -   **Niños**: Al detectar este rol, el frontend bloquea todos los accesos estándar y redirige forzosamente a la **Zona Kids**.
3.  **Persistencia**: Los cambios de rol se aplican instantáneamente en todos los dispositivos conectados gracias al bucle de sincronización automática.

## 🧠 Inteligencia Artificial (Local & Segura)

El sistema **LOFMA** integra una IA impulsada por **Ollama**:
- **Privacidad**: Todo el procesamiento de lenguaje natural ocurre dentro de tu propia red local.
- **Docker**: El servicio corre en un contenedor aislado, garantizando que el sistema principal se mantenga limpio y rápido.
- **Interacción**: Disponible a través del módulo "IA Chat" en el menú principal.

## 📺 Universo Kids
Diseñado para ser un entono seguro y estimulante:
- **Filtrado**: Solo muestra contenido de la biblioteca compartida específicamente para ellos.
- **Juegos Propios**: Mini-juegos desarrollados en JavaScript puro para garantizar máxima velocidad y cero publicidad.
- **Integración Segura**: Acceso a aplicaciones externas (como Quick, Draw!) dentro de un entorno controlado.

---
Proyecto desarrollado con un enfoque en la simplicidad, seguridad y el entretenimiento familiar.
