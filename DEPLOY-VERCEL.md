# ATLAS · Despliegue en Vercel

## Qué se ha corregido

El error de la captura era `relation "users" does not exist`: Neon estaba conectada, pero su esquema no se había creado. El aviso de `sslmode` era independiente de ese fallo.

La aplicación ahora incorpora el SQL generado por Drizzle y prepara las tablas en la primera petición a `/api/health`, `/admin`, al iniciar sesión o al registrarse. La operación está protegida por un bloqueo transaccional de PostgreSQL, es idempotente y no borra datos existentes. No necesita leer archivos SQL del disco en Vercel ni ejecutar Drizzle Kit durante el arranque.

La demo se crea si no existe, con sus rutinas, comidas, historial y publicaciones. Una demo existente se conserva. La demo tiene acceso VIP de ejemplo, pero **no es administradora**. Puedes desactivar la creación de datos demo con `ATLAS_SEED_DEMO=false`.

## 1. Publicar esta versión

Despliega el proyecto actualizado en Vercel. En **Settings → Environment Variables**, comprueba que `DATABASE_URL`, para **Production**, sea la URL completa de tu base Neon, incluyendo usuario, contraseña, host, base y `?sslmode=verify-full`.

No uses `localhost` ni `127.0.0.1` en Vercel. No compartas esa URL ni la pegues en capturas. Si cambiaste su valor, pulsa **Redeploy** para que las funciones lo reciban. Si también pruebas Preview, configura la variable para ese entorno.

Las contraseñas y claves solo se leen en el servidor. No llevan el prefijo `NEXT_PUBLIC_`.

TLS conserva la verificación de certificado y hostname. Para una autoridad certificadora privada puedes configurar `DATABASE_SSL_CA` con el PEM de la CA. No se desactiva la verificación para ocultar errores.

## 2. Comprobar la base de datos

Abre:

`https://entrenamiento-atlas.vercel.app/api/health`

La primera petición puede tardar unos segundos. Debe devolver:

`{"ok":true,"database":"conectada","schema":"preparado"}`

Después prueba **Entrar con la demo** en `/login`. La cuenta de ejemplo es `demo@atlas.fit` / `demo1234`. Crear una cuenta nueva también inicializa el esquema si hiciera falta.

Si health devuelve `ok:false`, sigue el mensaje mostrado. Si indica autenticación, revisa `DATABASE_URL`; si indicacertificado/CA, revisa la URL TLS y la CA de tu proveedor. Los detalles técnicos quedan en los registros del servidor, no en la pantalla del usuario.

## 3. Activar el administrador inicial

La ruta correcta ahora es:

`https://entrenamiento-atlas.vercel.app/admin`

`/app/admin` redirige automáticamente a `/admin`.

Si todavía no hay ninguna cuenta administradora, `/admin` muestra el formulario de configuración inicial:

1. En Vercel, añade `ADMIN_SETUP_KEY` para Production con un secreto aleatorio largo (mínimo 16 caracteres; se recomienda 32 o más).
2. Vuelve a desplegar.
3. Abre `/admin`, introduce tu nombre, correo, contraseña y esa clave.
4. Si el correo ya existe, usa su contraseña actual: se conserva la cuenta y se le concede el rol administrador. Si no existe, se crea una cuenta nueva. No se restablecen contraseñas automáticamente.
5. El formulario inicia la sesión y abre el panel. El alta inicial queda cerrada permanentemente mientras exista un administrador.

No se crea ningún administrador con una contraseña pública fijada en el código. Después de configurar el primer administrador puedes eliminar `ADMIN_SETUP_KEY` de Vercel y volver a desplegar. Los administradores existentes pueden seguir entrando normalmente.

En el panel podrás crear/editar/eliminar publicaciones de texto, imagen, GIF, YouTube, audio y cronómetro; añadir nombre y enlace de fuente; elegir pública o VIP; gestionar cuentas; conceder VIP y administrar roles. Las comprobaciones de permisos también se aplican en las API, no solo en la navegación.

## 4. Mantenimiento del esquema

La configuración de Drizzle ahora usa `DATABASE_URL`, no una URL local fija. Para cambios futuros, genera una migración con `npx drizzle-kit generate` y actualiza el SQL de inicialización, o aplica `npx drizzle-kit push` a la base deseada **con esa variable apuntando explícitamente al entorno correcto**. No ejecutes push contra producción sin revisar los cambios.

El SQL actual está versionado en `drizzle/0000_atlas_initial.sql` e incrustado en `src/db/schema-sql.ts` para evitar problemas de file tracing en funciones serverless.

## Límites de esta reparación

El código y la inicialización se prueban en PostgreSQL local, incluida una base vacía. No se tiene acceso a la cuenta de Vercel ni a la base Neon del despliegue desde este entorno; por tanto, hay que publicar esta versión y comprobar `/api/health` en el dominio real. No se ha afirmado que el despliegue remoto ya esté reparado.