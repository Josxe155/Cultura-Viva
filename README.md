# Cultura Viva

Proyecto académico.

Sitio educativo conectado a Firebase Authentication (Google), Cloud Firestore, Realtime Database y Firebase Hosting. La dirección principal de Hosting es https://cultura-viva-ec.web.app.

## Plan gratuito Spark

El despliegue usa Hosting, Firestore y Realtime Database. No despliega Cloud Functions ni Firebase Storage. Las imágenes se referencian mediante URL HTTPS. El chat flotante queda como interfaz informativa porque su respuesta automática requería una Cloud Function.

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
4. Usa el botón de lápiz para cambiar textos, colores, fondos, tamaños y URL HTTPS de imágenes en el contenido, header o footer.
5. En “Páginas” crea vistas, añade bloques de texto e imagen, cambia el orden y publica u oculta cada vista.

Las páginas se guardan en la colección `paginas` y usan la plantilla `public/pagina.html`. Los cambios visuales se guardan en `ediciones` y `siteConfig/global`. Las visitas cuentan cuentas que iniciaron sesión con Google, no visitantes anónimos ni cada recarga.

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
