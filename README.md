# Cultura Viva

Proyecto académico.

Sitio educativo conectado a Firebase Authentication (Google), Cloud Firestore y Firebase Hosting. La dirección principal de Hosting es https://cultura-viva-ec.web.app.

## Plan gratuito Spark

Hosting sirve GrapesJS 0.22.13 y DOMPurify 3.5.1 desde public/vendor. El sitio no necesita Blaze, Storage, Cloud Functions ni Cloudflare. Las carpetas worker/ y functions/ son código histórico y no se despliegan.

### Imágenes

En Administración o GrapesJS, elige un archivo público JPG, PNG o WebP de hasta 8 MiB. El navegador lo convierte en WebP con un máximo de 1600 píxeles por lado. Firestore guarda un documento de la colección imagenes por archivo con fecha, formato, dimensiones y hasta siete bloques de 128 KiB de texto Base64. Cada lectura recupera la imagen completa. Si no cabe tras comprimirla hay que reducir la resolución.

Solo una cuenta administradora puede crear y eliminar imágenes. La lectura individual es pública desde la subida, incluso antes de guardar la página. Al sustituir una imagen se mantiene el documento anterior porque otras páginas pueden referenciarlo. Vigila las cuotas gratuitas de Firestore y elimina únicamente documentos sin referencias.

### Asistente

La guía local usa doce resúmenes generados con OpenRouter y busca coincidencias en páginas públicas. Desde el chat se puede activar la IA en vivo con una clave personal de OpenRouter que solo permanece en memoria en esa página. El navegador envía la pregunta y los resúmenes directamente a openrouter/free. Si se agota la cuota o falla el proveedor, vuelve a la guía local. No publicar claves en GitHub, HTML, JavaScript ni Firestore.

## Arquitectura y pruebas

- Hosting publica public/ con URL limpias. Las páginas comparten css/styles.css y js/site.js. El panel carga js/admin.js y ambos módulos usan js/firebase-client.js.
- Las entradas de paginas se muestran mediante /pagina?slug=... . El HTML y CSS en ediciones tienen prioridad sobre los bloques originales. Una edición visual es una copia del contenido, por lo que un cambio posterior en los bloques puede quedar oculto.
- Los documentos de ediciones son públicos según las reglas actuales. No introducir información privada en el editor visual, incluso en borradores. Solo las dos cuentas de administración verificadas con Google pueden leer el documento de permisos.
- Las reglas de Realtime Database y el código de functions/ están en el repositorio. El sitio actual no los invoca directamente.
- Para probar, ejecuta npm ci, npx playwright install chromium y npm test. Las pruebas usan Chromium real y simulan Firebase sin escribir datos del proyecto.

## Acceso y diseño

En el primer acceso de cada cuenta sin perfil, js/profile.js pide elegir Docente o Estudiante. La elección es definitiva. Los docentes pueden enviar una fuente institucional verificable desde Recursos. Un administrador verifica la credencial y revisa cada aporte antes de publicarlo. Solo la persona titular puede consultar su documento perfiles/{uid} en Firestore, que guarda únicamente el campo rol. La foto, el nombre, el correo y las fechas se leen de Firebase Authentication. La elección educativa no concede permisos de edición.

El menú y el panel comparten js/session.js. Firebase mantiene la sesión de Google en la pestaña y comprueba la identidad antes de habilitar el cierre de sesión. Las páginas públicas muestran el lápiz únicamente después de verificar el rol. La página de compromiso limita la edición al encabezado para conservar el formulario. El panel administrativo usa sus propios formularios.

La portada filtra temas en el navegador. Los botones de filtrado y las tarjetas ocultas temporalmente se normalizan antes de editar. En la pestaña Marca del editor se puede restablecer la posición del lápiz. El botón Guardar y Ctrl/Cmd + S guardan el contenido. Cerrar el editor conserva el trabajo en la página actual hasta recargar o salir.

El tema compartido está en public/css/theme.css. Nunito y Fraunces se sirven con sus licencias desde public/fonts. La ilustración original de la portada está en public/assets/comunidad.webp.

## Aula de práctica

El catálogo de asignaturas, los ejercicios y los títulos están en public/js/aula-catalogo.mjs. Tras añadir ejercicios, ejecuta `node scripts/aula-rules.mjs` para actualizar la validación de aciertos en Firestore. Conserva los IDs y las respuestas de ejercicios ya publicados. El progreso es privado por cuenta y cada acierto se acredita una vez. Las respuestas están incluidas en el catálogo público para dar retroalimentación inmediata durante la práctica.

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
4. Usa «Temas → Editar esta página» o arrastra el botón de lápiz a una posición cómoda y ábrelo para editar la página con bloques GrapesJS, controles de estilo y vista de escritorio/tablet/móvil. Guarda el diseño en Firestore.
5. En “Páginas” crea vistas, añade bloques de texto e imagen, cambia el orden y publica u oculta cada vista.

Las páginas se guardan en la colección `paginas` y usan la plantilla `public/pagina.html`. Los proyectos GrapesJS se guardan en `ediciones`; las URLs globales de logo y favicon en `siteConfig/global`. Las visitas cuentan cuentas que iniciaron sesión con Google, no visitantes anónimos ni cada recarga.

## Despliegue

```bash
npm install
firebase login
firebase use cultura-viva-2026
npm run deploy
```

El despliegue publica el site ID `cultura-viva-ec`, Hosting y reglas de Firestore/Realtime Database. La configuración Firebase web es pública por diseño; las reglas protegen el acceso a los datos.

## Repositorio y licencia

Este proyecto se sincroniza con `Josxe155/Cultura-Viva`. Los correos de administración se mantienen solo en Firebase Console, no en el código. El repositorio actualmente es público: cualquier persona puede descargar su contenido; consulta `LICENSE` para las condiciones de uso y cambia la visibilidad a privado en GitHub si necesitas limitar el acceso al código fuente.
