# Cultura Viva

Proyecto académico.

Sitio educativo conectado a Firebase Authentication (Google), Cloud Firestore y Firebase Hosting. La dirección principal de Hosting es https://cultura-viva-ec.web.app.

## Plan gratuito Spark

Hosting sirve GrapesJS 0.22.13 y DOMPurify 3.5.1 desde public/vendor. El sitio no necesita Blaze, Storage, Cloud Functions ni Cloudflare. La carpeta functions/ contiene código histórico que queda fuera del despliegue.

### Imágenes

En Edición del sitio o GrapesJS, elige un archivo público JPG, PNG o WebP de hasta 8 MiB. El navegador lo convierte en WebP con un máximo de 1600 píxeles por lado. Firestore guarda un documento de la colección imagenes por archivo con fecha, formato, dimensiones y hasta siete bloques de 128 KiB de texto Base64. Cada lectura recupera la imagen completa. Si no cabe tras comprimirla hay que reducir la resolución.

Solo una cuenta administradora puede crear y eliminar imágenes. La lectura individual es pública desde la subida, incluso antes de guardar la página. Al sustituir una imagen se mantiene el documento anterior porque otras páginas pueden referenciarlo. Vigila las cuotas gratuitas de Firestore y elimina únicamente documentos sin referencias.

## Arquitectura y pruebas

- Hosting publica public/ con URL limpias. Las páginas comparten css/styles.css y js/site.js. El panel escolar de /admin carga js/admin.js. La creación y la edición de páginas se abren en /edicion, que carga js/edicion.js.
- Las entradas de paginas se muestran mediante /pagina?slug=... . El HTML y CSS en ediciones tienen prioridad sobre los bloques originales. Una edición visual es una copia del contenido, por lo que un cambio posterior en los bloques puede quedar oculto.
- Los documentos de ediciones son públicos según las reglas actuales. No introducir información privada en el editor visual, incluso en borradores. Solo las dos cuentas de administración verificadas con Google pueden leer el documento de permisos.
- Las reglas de Realtime Database y el código de functions/ están en el repositorio. El sitio actual no los invoca directamente.
- Para probar, ejecuta npm ci, npx playwright install chromium y npm test. Las pruebas usan Chromium real y simulan Firebase sin escribir datos del proyecto.

## Acceso y diseño

Al entrar como visitante, js/profile.js pide elegir Docente o Estudiante y completar la ficha escolar. La ficha queda en la pestaña hasta iniciar sesión con Google. La elección queda vinculada de forma definitiva al perfil nuevo al iniciar sesión. El registro escolar indica curso y especialidad para estudiantes, y nombre y función para docentes. Los administradores pueden consultar el registro y verificar a los docentes antes de que envíen aportes. Solo la persona titular puede consultar su documento perfiles/{uid} en Firestore, que guarda únicamente el campo rol. La foto, el nombre, el correo y las fechas se leen de Firebase Authentication. La elección educativa no concede permisos de edición.

El menú y el panel comparten js/session.js. Firebase mantiene la sesión de Google en el navegador y comprueba la identidad antes de habilitar el cierre de sesión. Las páginas públicas ofrecen «Editar esta página» en el menú después de verificar el permiso de administración. La página de compromiso limita la edición al encabezado para conservar el formulario. El panel escolar y la página de edición comparten la comprobación de acceso con las dos cuentas administradoras autorizadas.

La portada filtra temas en el navegador. Los botones de filtrado y las tarjetas ocultas temporalmente se normalizan antes de editar. El botón Guardar y Ctrl/Cmd + S guardan el contenido. Cerrar el editor conserva el trabajo en la página actual hasta recargar o salir.

El tema compartido está en public/css/theme.css. Nunito y Fraunces se sirven con sus licencias desde public/fonts. La ilustración original de la portada está en public/assets/comunidad.webp.

## Aula de práctica

El catálogo y los títulos están en public/js/aula-catalogo.mjs, y los ejercicios adicionales en public/js/aula-retos.mjs. El aula selecciona rondas según el curso y el nivel, y recuerda en el navegador los ejercicios mostrados. Los ejemplos por curso se definen en aula-cursos.mjs y aula-curso-retos.mjs. Tras añadir ejercicios, ejecuta `node scripts/aula-rules.mjs` para actualizar la validación de aciertos en Firestore. Conserva los IDs y las respuestas de ejercicios ya publicados. El progreso es privado por cuenta y cada acierto se acredita una vez. Los errores consumen una vida. Tras el tercer error, Firestore comprueba la pausa de 12 horas usando tiempo del servidor. Las respuestas se incluyen en el catálogo público para dar retroalimentación inmediata.

## Administradores

La autorización usa un documento de Firestore para no incluir las cuentas personales en el repositorio:

- Colección: `adminConfig`
- Documento: `admins`
- Campo: `emails`, tipo array, exactamente dos correos Google verificados

Crea ese documento desde Firebase Console con las dos cuentas autorizadas que proporcionó el owner. Firestore comprueba el proveedor de Google, el correo verificado y la pertenencia a la lista antes de permitir leer el documento. Ningún cliente puede modificarlo. Para cambiar cuentas en el futuro, actualiza el array desde Firebase Console; el cliente vuelve a leerlo al recargar.

## Edición

1. Activa Google en Firebase Authentication y añade `cultura-viva-ec.web.app` como dominio autorizado.
2. Crea `adminConfig/admins` antes de desplegar la nueva autenticación, con el campo `emails` como array de exactamente dos correos verificados.
3. Inicia sesión con una de las dos cuentas administradoras.
4. Usa «Menú → Editar esta página» o abre una sección desde «Edición del sitio» para editarla con bloques GrapesJS, controles de estilo y vista de escritorio/tablet/móvil. Guarda el diseño en Firestore.
5. En “Páginas” crea vistas, añade bloques de texto e imagen, cambia el orden y publica u oculta cada vista.

Las páginas se guardan en la colección `paginas` y usan la plantilla `public/pagina.html`. Los proyectos GrapesJS se guardan en `ediciones`; las URLs globales de logo y favicon en `siteConfig/global`. El panel cuenta una ficha por UID en registroEscolar mediante consultas de agregación de Firestore. El resumen se actualiza al abrir el panel, al pulsar Actualizar y al revisar solicitudes.

## Despliegue

```bash
npm install
firebase login
firebase use cultura-viva-2026
npm run deploy
```

El despliegue publica el site ID `cultura-viva-ec`, Hosting, el índice de Aportes de docentes y las reglas de Firestore y Realtime Database. La configuración Firebase web es pública por diseño; las reglas protegen el acceso a los datos.

## Repositorio y licencia

Este proyecto se sincroniza con `Josxe155/Cultura-Viva`. Los correos de administración se mantienen solo en Firebase Console, no en el código. El repositorio actualmente es público: cualquier persona puede descargar su contenido; consulta `LICENSE` para las condiciones de uso y cambia la visibilidad a privado en GitHub si necesitas limitar el acceso al código fuente.
