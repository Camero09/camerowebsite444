# CAMERO — Red Social Visual con React, TypeScript, Vite y Supabase

CAMERO es una aplicación web social para compartir fotografías, explorar publicaciones de la comunidad, interactuar con likes y comentarios, buscar usuarios y gestionar perfiles personales sobre **Supabase** (Auth, PostgreSQL Database y Storage).

---

## Requisitos previos

- **Node.js** 18 o superior (`npm` incluido)
- Una cuenta y proyecto en **[Supabase](https://supabase.com/)**

---

## 1. Configuración en Supabase

1. Crea un nuevo proyecto en tu panel de **Supabase**.
2. Ve a **SQL Editor** en el menú lateral de Supabase y ejecuta el contenido completo del archivo:
   ```
   supabase/schema.sql
   ```
   Este script crea:
   - Tablas: `profiles`, `posts`, `post_likes`, `comments`, `bookmarks`, `follows`
   - Índices de rendimiento y triggers automáticos (`handle_new_user` y `set_updated_at`)
   - Políticas **Row Level Security (RLS)** en todas las tablas
   - Buckets públicos de Storage (`post-images` y `avatars`) con políticas RLS para que cada usuario solo pueda subir o eliminar archivos dentro de su carpeta (`auth.uid()`)
3. En **Authentication → Providers → Email**, verifica que el proveedor de correo electrónico esté habilitado.
   - *(Opcional para pruebas locales rápidas)*: Si deseas iniciar sesión inmediatamente tras registrarte sin confirmar correo, desactiva temporalmente **Confirm email** en **Authentication → Providers → Email**.

---

## 2. Instalación y ejecución local

1. Instala las dependencias:
   ```bash
   npm install
   ```

2. Crea tu archivo `.env` a partir de `.env.example`:
   ```bash
   cp .env.example .env
   ```

3. Abre `.env` y coloca tus credenciales públicas de Supabase (**Project Settings → API**):
   ```env
   VITE_SUPABASE_URL="https://TU-PROYECTO.supabase.co"
   VITE_SUPABASE_ANON_KEY="TU_SUPABASE_ANON_KEY"
   ```
   > **Seguridad:** Nunca uses la clave `service_role` en el frontend ni la agregues en variables `VITE_*`.

4. Inicia el servidor de desarrollo:
   ```bash
   npm run dev
   ```

5. Para generar la compilación de producción:
   ```bash
   npm run build
   ```
