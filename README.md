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
| 🌎 [Temas](https://cultura-viva-ec.web.app/#temas) | Filtra contenidos sobre escuela, cultura, ambiente y prevención. Hay videos de YouTube y reflexiones privadas. |
| 🎯 [Aula de práctica](https://cultura-viva-ec.web.app/aula) | Resuelve ejercicios por asignatura y dificultad, gana Puntos Viva y desbloquea títulos. |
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

### 🌳 Jardín, rachas y ranking

Ganas cinco Puntos Viva al resolver un ejercicio nuevo. El primer acierto de cada día, incluso en un repaso, mantiene la racha en horario de Ecuador continental. Si faltaste ayer y practicaste anteayer, puedes usar una de tus tres recuperaciones en el perfil. El historial conserva las últimas 400 entradas.

- [Jardín virtual](https://cultura-viva-ec.web.app/aula) · Compra el terreno por 15 puntos y la azada por 5. Prepara una parcela, planta una semilla y riégala dos veces. Las compras son permanentes. Firestore valida los gastos y Realtime Database guarda las nueve parcelas por cuenta.
- **Ranking voluntario** · Al participar compartes el nombre y la foto de Google con otros usuarios registrados. El ranking muestra hasta 30 participantes por puntos ganados. La semana comienza el lunes y las compras no reducen la clasificación.
- **Perfil** · El progreso combina ejercicios del curso, temas marcados, reflexiones y publicación de un compromiso. Las respuestas son privadas. El buzón de Contacto permite guardar una sugerencia por cuenta y actualizarla.
- **Docentes** · Si ya elegiste otro perfil, solicita verificación en Aportes de docentes. El equipo revisa estas solicitudes en Aportes → Revisión administrativa. Los registros docentes iniciales se aprueban desde Administración escolar.

### 💚 Vivi y bienestar

Abre el [chat de Vivi](https://cultura-viva-ec.web.app/vivi) desde el menú principal o desde [Valora tu vida](https://cultura-viva-ec.web.app/bienestar). El enlace **Ayuda** del chat te lleva a los recursos de apoyo humano. La guía local funciona sin claves. Para activar la conversación generativa, el proceso de [Vivi](functions/vivi.cjs) debe estar en ejecución en un equipo de confianza. Firebase Hosting solo distribuye la interfaz.

Usa Node.js 22 e instala las dependencias con `npm ci --prefix functions`. Configura las credenciales privadas de Firebase mediante Application Default Credentials con acceso a Realtime Database. Conserva las credenciales fuera del repositorio y de la carpeta pública. Define `GROQ_API_KEY` y `OPENROUTER_API_KEY` en el entorno privado y ejecuta `node functions/vivi.cjs`. Usa únicamente planes gratuitos. Para probar el cambio de proveedor sin consumir cuotas, ejecuta `node tests/vivi.cjs`.

La IA requiere inicio de sesión y aceptación en el chat. La cola de Realtime Database transmite temporalmente el contexto reciente y se limpia al responder, al desconectar el cliente o al vencer la solicitud procesada. Si el equipo se apaga, la guía sigue disponible. Los proveedores externos aplican sus propias políticas de datos. Evita compartir información personal.

### 🔄 Sincronización y consumo

Realtime Database guarda el modo oscuro y una referencia privada de participación en el ranking en `viva/{uid}/preferencias`. Si la cuenta no participa, los aciertos siguientes omiten la consulta del ranking. Si falta la referencia, el Aula comprueba el registro en Firestore. Solo una inscripción existente permite actualizar la puntuación pública. Los saldos y las compras siguen protegidos por las transacciones de Firestore.

La pestaña reutiliza durante cinco minutos el menú y los diseños públicos. Las cuentas administradoras consultan la versión actual. Los datos privados quedan fuera de esta caché.

Para probar las reglas de preferencias en local después de instalar las dependencias de `functions`, ejecuta `npx firebase emulators:exec --config firebase.test.json --only database --project demo-cultura-viva "node tests/realtime.cjs"`.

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

El sitio usa Firebase Authentication, Cloud Firestore, Realtime Database y Firebase Hosting con el plan Spark. Hosting sirve los archivos de [public](public/), incluidas las fuentes Nunito y Fraunces, GrapesJS y DOMPurify. La carpeta `functions/` queda fuera del despliegue.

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

Cultura Viva usa GitHub para guardar el código y Firebase CLI para publicar en [Firebase Hosting](https://cultura-viva-ec.web.app/). El repositorio no usa GitHub Actions.

Con Firebase CLI autenticada y los cambios guardados en un commit de `main`, ejecuta el siguiente comando.

```bash
npm run publicar
```

El [script de publicación](scripts/publicar.sh) comprueba que el árbol de trabajo esté limpio, ejecuta las pruebas, sube `main` a GitHub y publica la web en `cultura-viva-ec`. Si falla el despliegue después de subir el código, puedes repetir el comando.

Cuando cambien las reglas o los índices, revisa esos cambios y ejecuta también `npm run deploy:rules` para actualizar Firestore y Realtime Database. Comprueba las páginas modificadas en el sitio publicado.

## 🗓️ Compromisos vencidos

La web muestra los compromisos de los últimos siete días. El borrado en Firestore es manual. Con un token de acceso autorizado en la variable de entorno `FIRESTORE_ACCESS_TOKEN`, ejecuta `node scripts/limpiar-compromisos.mjs --dry-run` para revisar el recuento. Quita `--dry-run` solo cuando quieras borrar los registros vencidos.
