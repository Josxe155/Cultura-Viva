# Cultura Viva

Proyecto académico.

Sitio educativo conectado a Firebase Authentication (Google), Cloud Firestore, Realtime Database y Firebase Hosting. La dirección principal de Hosting es https://cultura-viva-ec.web.app.

## Plan gratuito Spark

El despliegue usa Hosting, Firestore y Realtime Database. No despliega Cloud Functions ni Firebase Storage. El editor usa GrapesJS 0.22.13, software libre con licencia MIT, cargado desde jsDelivr. Las imágenes y la marca se referencian mediante URL HTTPS; Spark no sube archivos a Storage.

El asistente flotante busca coincidencias en las páginas HTML públicas del sitio. No consulta Firestore ni servicios administrativos. No se debe poner una clave de OpenRouter en JavaScript público: su uso seguro requiere un proxy backend y no forma parte del plan Spark actual.

## Administradores

La autorización usa un documento de Firestore para no incluir las cuentas personales en el repositorio:

- Colección: `adminConfig`
- Documento: `admins`
- Campo: `emails`, tipo array, exactamente dos correos Google verificados

Crea ese documento desde Firebase Console con las dos cuentas autorizadas que proporcionó el owner. Los usuarios autenticados pueden leer la lista para validación; ningún cliente puede modificarla. Para cambiar cuentas en el futuro, actualiza el array desde Firebase Console; el cliente vuelve a leerlo al recargar.

## Edición

1. Activa Google en Firebase Authentication y añade `cultura-viva-ec.web.app` como dominio autorizado.
2. Crea `adminConfig/admins` antes de desplegar la nueva autenticación, con el campo `emails` como array de exactamente dos correos verificados.
3. Inicia sesión con una de las dos cuentas administradoras.
4. Arrastra el botón de lápiz a una posición cómoda y ábrelo para editar la página con bloques GrapesJS, controles de estilo y vista de escritorio/tablet/móvil. Guarda el diseño en Firestore.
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
