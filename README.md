<div align="center">
  <img src="public/assets/logo.svg" width="100" alt="Logotipo de Cultura Viva">
  <h1>Cultura Viva</h1>
  <strong>Educación en valores y convivencia</strong>
  <p>Explora temas de la vida escolar, practica a tu ritmo y comparte acciones para cuidar tu comunidad.</p>
  <p>
    <a href="https://cultura-viva-ec.web.app/">🌱 Visitar el sitio</a> ·
    <a href="https://cultura-viva-ec.web.app/aula">📚 Abrir el Aula</a> ·
    <a href="https://cultura-viva-ec.web.app/compromiso">🤝 Crear un compromiso</a>
  </p>
  <img src="public/assets/comunidad.webp" width="510" alt="Ilustración de la comunidad de Cultura Viva">
</div>

## 🧭 Explora Cultura Viva

| Sección | Qué puedes hacer |
| --- | --- |
| 🌎 [Temas](https://cultura-viva-ec.web.app/#temas) | Filtra contenidos sobre escuela, cultura, ambiente y prevención. Cada tema incluye un video y su transcripción. |
| 🎯 [Aula de práctica](https://cultura-viva-ec.web.app/aula) | Resuelve ejercicios por asignatura y dificultad, gana créditos y desbloquea títulos. |
| 💬 [Compromisos](https://cultura-viva-ec.web.app/compromiso) | Publica una acción durante siete días. Puedes firmarla con tu nombre y tu foto de Google si está disponible. |
| 🧑‍🏫 [Aportes de docentes](public/aportes.html) | Comparte imágenes, textos, videos por enlace y otros recursos. Cada aporte pasa por revisión antes de publicarse con su autor. |
| 🛠️ [Administración](https://cultura-viva-ec.web.app/admin) | Consulta las cuentas registradas, busca por correo, filtra solicitudes y revisa los aportes pendientes. |

## 🎓 Perfil y trayectoria escolar

Al entrar como visitante, elige **Estudiante** o **Docente**. La ficha temporal se conserva en la pestaña. Al crear una cuenta con Google, el rol elegido queda vinculado al perfil. Los docentes indican su nombre y función para que el equipo administrador revise la solicitud.

Los estudiantes confirman su edad y curso una sola vez desde el perfil. Cultura Viva calcula el avance a partir del curso declarado y los ciclos transcurridos en el régimen Costa–Galápagos.

| Edad de referencia | Curso |
| --- | --- |
| Menos de 13 años | Perfil de estudiante sin curso del Aula |
| 13, 14 y 15 años | Octavo, noveno y décimo, respectivamente |
| **16 años** | **Primero de bachillerato y elección de carrera** |
| 17 y 18 años | Segundo y tercero de bachillerato |

Al pasar de décimo a primero, el perfil pide elegir la carrera si todavía falta. Las opciones incluyen Informática, Mecánica, Química, Agropecuaria y Contabilidad. El curso y la carrera aparecen juntos en el perfil.

El [calendario escolar](public/js/cursos-escolares.mjs) usa la hora de Ecuador continental. Para los ciclos sin fecha confirmada se estima el primer lunes de mayo. Al publicarse un calendario distinto, actualiza también la función `schoolYear` en [las reglas de Firestore](firestore.rules).

### 🏅 Progreso en el Aula

Cada acierto se acredita una vez por cuenta. Los errores consumen vidas y, al perder la tercera, comienza una pausa de 12 horas que Firestore comprueba con la hora del servidor. El navegador recuerda los ejercicios mostrados y el catálogo incluye respuestas para ofrecer retroalimentación inmediata.

## 🔐 Administración y privacidad

El panel cuenta **una ficha por cuenta registrada** en `registroEscolar/{uid}` mediante consultas de agregación. Las recargas y visitas repetidas no suman cuentas. El resumen se actualiza al abrir el panel, al pulsar **Actualizar** y al revisar solicitudes.

Configura el acceso administrativo en Firebase Console con estos pasos.

1. Activa Google en Authentication y autoriza el dominio `cultura-viva-ec.web.app`.
2. Crea el documento `adminConfig/admins` en Firestore. En el campo `emails`, guarda una lista de dos correos de Google distintos y verificados.
3. Entra con una cuenta autorizada y abre **Menú → Administración escolar**.

Firestore comprueba la identidad y los permisos. Solo el titular puede consultar su rol en `perfiles/{uid}`. El titular y las cuentas administradoras pueden leer la ficha escolar. Para cambiar el equipo administrador, actualiza el documento en Firebase Console y recarga el sitio.

<details>
<summary><strong>🎨 Editar páginas e imágenes</strong></summary>

Desde **Menú → Editar esta página** o [Edición del sitio](https://cultura-viva-ec.web.app/edicion), organiza bloques con GrapesJS, ajusta estilos y revisa las vistas de escritorio, tableta y móvil. Guarda con el botón **Guardar** o con Ctrl/Cmd + S. En Compromisos solo se edita la cabecera para conservar el formulario.

- Las páginas se almacenan en `paginas` y se muestran en `/pagina?slug=...`. El HTML y CSS guardados en `ediciones` tienen prioridad sobre los bloques. El logo y el favicon se configuran en `siteConfig/global`.
- Los diseños y borradores de `ediciones` tienen lectura pública. Utiliza únicamente contenido público.
- El editor admite JPG, PNG y WebP de hasta 8 MiB. El navegador convierte cada imagen a WebP con un máximo de 1600 píxeles por lado. Firestore guarda hasta siete bloques de 128 KiB de texto Base64 en `imagenes`.
- Solo las cuentas administradoras pueden crear y eliminar imágenes del editor. Cada imagen queda disponible desde la subida. Antes de eliminar una imagen sustituida, comprueba si otras páginas la utilizan.

</details>

## 🧰 Desarrollo local

El sitio usa Firebase Authentication, Cloud Firestore y Firebase Hosting con el plan Spark. Hosting sirve los archivos de [public](public/), incluidas las fuentes Nunito y Fraunces, GrapesJS y DOMPurify. La carpeta histórica `functions/` queda fuera del despliegue.

Con Node.js 22 y npm, instala las dependencias y ejecuta las pruebas desde la raíz del repositorio.

```bash
npm ci
npx playwright install chromium
npm test
```

Las pruebas comprueban las reglas generadas del Aula y recorren la interfaz de móvil y escritorio con Chromium y Firebase simulado.

| Para modificar | Archivos principales |
| --- | --- |
| 🎨 Diseño y navegación | [Tema](public/css/theme.css) · [Sitio](public/js/site.js) |
| 👤 Perfiles y registro | [Perfil](public/js/profile.js) · [Registro](public/js/registro.js) · [Sesión](public/js/session.js) |
| 📖 Ejercicios y títulos | [Catálogo](public/js/aula-catalogo.mjs) · [Retos](public/js/aula-retos.mjs) · [Cursos](public/js/aula-cursos.mjs) · [Retos por curso](public/js/aula-curso-retos.mjs) |
| 🗂️ Panel y publicaciones | [Administración](public/js/admin.js) · [Aportes](public/js/aportes.js) · [Compromisos](public/js/compromisos.js) |
| 🔒 Datos y permisos | [Reglas](firestore.rules) · [Índices](firestore.indexes.json) · [Configuración](firebase.json) |

Al añadir ejercicios, conserva los identificadores y las respuestas ya publicados. Ejecuta `node scripts/aula-rules.mjs` para regenerar las validaciones y vuelve a ejecutar `npm test`.

## 🚀 Publicación

El flujo [Publicar Cultura Viva](https://github.com/Josxe155/Cultura-Viva/actions/workflows/publicar.yml) se activa al subir a `main` cambios del sitio, Firebase, dependencias o del propio flujo. También admite ejecución manual. Primero ejecuta las pruebas y después solicita autorización a Google Cloud para publicar Hosting, reglas e índices de Firestore. Los cambios exclusivos del README quedan fuera del despliegue.

La identidad de GitHub Actions debe estar autorizada para el repositorio, la rama y el flujo de publicación en Google Cloud. La cuenta de despliegue es `cv-publicar`. Para configurarla por primera vez, revisa el [script de autorización](scripts/autorizar-publicacion.sh) y sigue la [guía en Cloud Shell](https://console.cloud.google.com/cloudshell/open?project=cultura-viva-2026&cloudshell_git_repo=https%3A%2F%2Fgithub.com%2FJosxe155%2FCultura-Viva.git&cloudshell_tutorial=scripts%2Fpublicacion.md).

Usa estos comandos para publicar manualmente desde una sesión autorizada.

```bash
npx firebase login
npx firebase deploy --project cultura-viva-2026 --only firestore:indexes,firestore:rules,hosting
```

El destino es [cultura-viva-ec.web.app](https://cultura-viva-ec.web.app/). El comando `npm run deploy` también incluye las reglas de Realtime Database. La [limpieza de compromisos](.github/workflows/compromisos.yml) se ejecuta por separado cada hora.

## 📄 Licencia

Proyecto académico de Cultura Viva. Consulta la [licencia educativa](LICENSE) para conocer las condiciones de uso del código y los materiales originales. Las fuentes y los recursos de terceros conservan sus propias licencias.
