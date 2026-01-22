# Proyector Familia: Centro Multimedia Inteligente 🦄

Este proyecto transforma un PC en un potente servidor multimedia y de control remoto, diseñado para ser utilizado por toda la familia de forma segura y lúdica.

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

## 🛡️ Configuración de Seguridad

El sistema detecta automáticamente nuevas conexiones. El administrador puede asignar roles desde la pestaña de **Seguridad**:
- **Admin**: Acceso total al hardware y configuración.
- **Mamá/Papá**: Acceso completo a multimedia y herramientas.
- **Niños**: Acceso restringido exclusivamente a la **Zona Kids**.

## 🎮 Zona Kids
Incluye juegos interactivos de memoria desarrollados en JS nativo y acceso integrado a herramientas educativas como "Quick, Draw!" de Google.

---
Proyecto desarrollado con un enfoque en la simplicidad, seguridad y el entretenimiento familiar.
