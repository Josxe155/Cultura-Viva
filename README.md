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
| 🌎 [Temas](https://cultura-viva-ec.web.app/#temas) | Explora 13 temas con guías prácticas y una biblioteca docente independiente. Filtra contenidos sobre escuela, cultura, ambiente y prevención. Hay videos de YouTube y los temas se marcan al abrirlos con una cuenta. |
| 🎯 [Aula de práctica](https://cultura-viva-ec.web.app/aula) | De octavo a décimo practica siete asignaturas. En bachillerato accede a las 16 con cualquier carrera. Gana Puntos Viva y desbloquea títulos. |
| 💬 [Compromisos](https://cultura-viva-ec.web.app/compromiso) | Publica una acción durante siete días. Revisa el texto, tu nombre y tu foto de perfil antes de publicar. Las entradas privadas antiguas no se convierten en publicaciones. |
| 🧑‍🏫 [Aportes de docentes](public/aportes.html) | Comparte imágenes, textos, videos por enlace y otros recursos. Cada aporte pasa por revisión antes de publicarse con su autor. |
| 🛠️ [Administración](https://cultura-viva-ec.web.app/admin) | Consulta las cuentas registradas, busca por correo, filtra solicitudes y revisa los aportes pendientes. |

## ⚙️ Configuración para todos

Abre **☰ → Configuración** incluso sin iniciar sesión. En **Apariencia** puedes seguir el tema del dispositivo, reducir animaciones y subrayar enlaces. **Lectura** permite comparar tres tamaños de letra y ajustar el espaciado, los títulos y el ancho de los párrafos. **Sonido** incluye una prueba de volumen y controles independientes para Vivi y el jardín. En **Navegación** puedes activar el progreso de lectura, la flecha para volver arriba, la portada compacta y el foco de teclado destacado.

Con una cuenta, el modo claro u oscuro se sincroniza. La opción Sistema y los demás ajustes se conservan en el navegador. **Restablecer ajustes** pide confirmación y conserva tu progreso, jardín y conversaciones.

## 🎓 Perfil y trayectoria escolar

Los estudiantes pueden entrar y resolver ejercicios sin cuenta. Seleccionan curso y paralelo A, B o C, y en bachillerato también su especialidad. El registro temporal dura lo que dure la pestaña y los aciertos de práctica se recuerdan en el navegador. El menú permite cambiar el curso del visitante. Se necesita una cuenta para acreditar puntos, sincronizar el progreso y publicar.

Los docentes indican su nombre y asignatura o función. Al pulsar **Registrarse**, verifican su cuenta con Google y la solicitud pasa a revisión. La sesión se conserva en el navegador cuando el almacenamiento está disponible. En equipos compartidos conviene cerrar sesión al terminar. El acceso administrativo se valida por separado. Una cuenta autorizada puede entrar directamente sin crear un perfil escolar y conserva cualquier ficha anterior.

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

Cada acierto se acredita una vez por cuenta. Tras 12 horas desde el último error recuperas las tres vidas, incluso si aún te quedaban una o dos. Solo se pausa la práctica al llegar a cero. Firestore comprueba el plazo con la hora del servidor. El navegador recuerda los ejercicios mostrados y el catálogo incluye respuestas para ofrecer retroalimentación inmediata.

### 🌳 Jardín, rachas y ranking

Ganas cinco Puntos Viva al resolver un ejercicio nuevo. El primer acierto de cada día, incluso en un repaso, mantiene la racha en horario de Ecuador continental. Si faltaste ayer y practicaste anteayer, puedes usar una de tus tres recuperaciones en el perfil. Los retos cambian cada lunes y el cálculo de las rachas usa los últimos 400 registros de actividad.

- **Jardín Virtual** · Cultiva tu terreno con Multiuso. Abre la mochila para cambiar de semilla o el taller para seguir una de seis recetas. Deja los ingredientes maduros en la tierra y elabora el producto para venderlo con una bonificación. Los pedidos, el álbum, la tienda y la ayuda se abren sobre la partida. Puedes cerrarlos con el botón de cierre o con Escape.
- **Multiuso** · Toca una parcela para avanzar un paso. Elige una semilla y vuelve a Multiuso para cultivar esa variedad. Desbloquea zanahorias, uvas y sandías a las 24, 36 y 48 cosechas. El compost cuesta 18 fichas y las semillas reciben el primer riego al plantarse. El riego solar cuesta 26 fichas y riega al pasar a un día sin lluvia.
- [Jardín Virtual](https://cultura-viva-ec.web.app/aula) · Compra el terreno por 15 puntos y la azada por 5. Prepara una parcela, planta una semilla y riégala dos veces. Cosecha las plantas con estrella. A las dos cosechas aparecen mariposas, a las cinco puedes regar todo y a las diez llegan las luciérnagas. Las compras son permanentes. Firestore valida las compras con Puntos Viva. Realtime Database guarda el terreno y la cesta por cuenta. Toca la fuente para regar todo. Mientras juegas con la fuente instalada, los brotes reciben un riego automático por minuto. Avanza el día para cambiar el clima. La lluvia fuerte encharca los brotes húmedos. Drena con la azada o prevén daños con la cubierta permanente de 24 fichas. Cada cosecha se vende por dos fichas del jardín. Puedes pasar de 12 a 48 parcelas en nueve ampliaciones de 4. Cuestan 6, 12, 16, 20, 24, 30, 34, 38 y 42 fichas. Entrega pedidos desde las parcelas maduras para recibir 6 fichas extra. La tienda ofrece herramientas, cultivos y adornos reutilizables. Desbloqueas fresas, calabazas y lavanda a las 3, 8 y 15 cosechas. Puedes cosechar en grupo a las 12, sembrar en grupo a las 20 y preparar toda la tierra vacía a las 30. Las fichas no afectan al ranking.
- **Ranking voluntario** · Al participar compartes tu nombre, foto, fondo, título, puntos, racha e insignias con otras cuentas verificadas. Toca una foto para abrir el perfil. Puedes dar una sola reacción por perfil ajeno y cambiarla por la otra. Desde Mi perfil → Fondo puedes añadir una imagen, ajustar su encuadre, verla, cambiarla o eliminarla. Se guarda una copia comprimida del recorte en Firestore. Solo se muestran los totales y tu propia elección. El ranking muestra hasta 30 participantes por puntos ganados. La semana comienza el lunes y las compras no reducen la clasificación.
- **Perfil** · El progreso combina ejercicios del curso (60 %), temas visitados (35 %) y la publicación de un compromiso (5 %). El [buzón de sugerencias](https://cultura-viva-ec.web.app/buzon) permite guardar una sugerencia por cuenta y actualizarla.
- **Docentes** · Elige Docente durante el registro y completa tu nombre y función. Cuando se apruebe tu ficha, usa **Agregar aporte** en la biblioteca. En Administración escolar se verifican las cuentas y se revisan los materiales antes de publicarlos.
- **Paralelos** · Octavo, Noveno y Décimo permiten elegir A, B o C. Cada curso mantiene su selección independiente y se puede actualizar en el perfil.
- **Contacto** · En Administración escolar abre **Contacto y redes sociales**. Cada canal admite una dirección, un nombre, una descripción y una foto. En los enlaces compatibles puedes consultar datos públicos de TikTok, Bluesky y videos de YouTube desde el navegador. Si el correo coincide con tu sesión, puedes elegir tu foto de Google. Revisa la vista previa y pulsa **Guardar cambios** para publicar en [Contacto](https://cultura-viva-ec.web.app/contacto). Para quitar una ficha, selecciona **Retirar canal** y guarda.

### 💚 Vivi y bienestar

Abre el [chat de Vivi](https://cultura-viva-ec.web.app/vivi) desde el menú principal. Los recursos de apoyo humano están en [Bienestar y autoestima](https://cultura-viva-ec.web.app/bienestar#ayuda). En Configuración puedes silenciar Vivi o el jardín, reducir las animaciones y aumentar el texto en el dispositivo.

**Lectura en voz alta** · El altavoz a la izquierda de la papelera lee la última respuesta de Vivi y las siguientes. Vuelve a pulsarlo para detener la voz. La preferencia se conserva en el navegador y se sincroniza con la cuenta. Algunos navegadores esperan una interacción antes de reproducir audio. Se sintetiza en el dispositivo mediante [SVOX Pico](public/vendor/pico/NOTICE.txt) y una voz en español con el ritmo Ágil y variaciones de entonación según la emoción. El motor y los datos de voz se cargan desde el sitio al activar el altavoz, sin enviar el texto a un servicio de voz.

Vivi conversa directamente desde el navegador sin un proceso propio. El navegador envía la pregunta y hasta 16 mensajes anteriores a Groq. Si falla, intenta la misma consulta con OpenRouter. Conserva hasta 40 mensajes por cuenta en el almacenamiento local. Usa la papelera al terminar si compartes el dispositivo, ya que cerrar sesión no borra el texto guardado. Los servicios externos pueden conservar las consultas según sus políticas.

**Límite de seguridad**. Las cuentas verificadas pueden leer y copiar las dos claves compartidas de Realtime Database y agotar su cuota. Usa solo cuentas gratuitas sin facturación, controla el consumo y rota las claves si hay abuso. Quedan fuera del repositorio y del sitio estático. El cliente registra el bono educativo del día y las reglas limitan la escritura a la cuenta propia, sin poder verificar el contenido de la conversación.

Ejecuta `node tests/vivi.cjs` para probar el cambio de proveedor sin consumir cuotas.

### 🔄 Sincronización y consumo

Realtime Database guarda la activación del altavoz, el modo oscuro y una referencia privada de participación en el ranking en `viva/{uid}/preferencias`. Si la cuenta no participa, los aciertos siguientes omiten la consulta del ranking. Si falta la referencia, el Aula comprueba el registro en Firestore. Solo una inscripción existente permite actualizar la puntuación pública. Los saldos y las compras siguen protegidos por las transacciones de Firestore.

La pestaña reutiliza durante cinco minutos el menú y los diseños públicos. Las cuentas administradoras consultan la versión actual. Los datos privados quedan fuera de esta caché.

Para probar las reglas de preferencias en local después de instalar las dependencias de `functions`, ejecuta `npx firebase emulators:exec --config firebase.test.json --only database --project demo-cultura-viva "node tests/realtime.cjs"`.

## 🔐 Administración y privacidad

El panel cuenta **una ficha por cuenta registrada** en `registroEscolar/{uid}` mediante consultas de agregación. Las recargas y visitas repetidas no suman cuentas. El resumen se actualiza al abrir el panel, al pulsar **Actualizar** y al revisar solicitudes.

**Visitantes únicos** cuenta navegadores desde la puesta en marcha del contador. Firestore acepta una marca fija por clave aleatoria y solo el equipo administrador puede consultar la colección. El navegador conserva la confirmación local. Borrar datos, cambiar de dispositivo o navegar en modo privado puede alterar el total. Es una estimación y no protege de visitas automatizadas.

**Medición de secciones** usa la misma propiedad GA4 en un documento separado. Se envía una vista por navegación, se omiten recargas y cada sección genera un evento por documento, por ejemplo `abrir_jardin` y `abrir_perfil`. Solo se admiten nombres predefinidos. La medición excluye referencias, parámetros, contenido y datos de la cuenta. El almacenamiento analítico y la publicidad están desactivados. Google puede procesar datos técnicos de conexión. Las señales de privacidad GPC y DNT desactivan la etiqueta. Los informes de Analytics pueden diferir del contador local.

### Distintivos del perfil

Los distintivos **Administrador** (escudo naranja) y **Creador** (corona roja) se reservan para dos cuentas verificadas. Se guardan en Firestore por UID, sin exponer direcciones de correo en el código. Cada titular puede leer su propio distintivo. Las reglas impiden crear, modificar o eliminar distintivos desde la web, incluso desde el panel administrativo. Los permisos se comprueban por separado.

Configura el acceso administrativo en Firebase Console con estos pasos.

1. Activa Google en Authentication y autoriza el dominio `cultura-viva-ec.web.app`.
2. Crea el documento `adminConfig/admins` en Firestore. En el campo `emails`, guarda una lista de dos correos de Google distintos y verificados.
3. Entra con una cuenta autorizada y abre **Menú → Administración escolar**.

Firestore comprueba la identidad y los permisos. Solo el titular puede consultar su rol en `perfiles/{uid}`. El titular y las cuentas administradoras pueden leer la ficha escolar. Para cambiar el equipo administrador, actualiza el documento en Firebase Console y recarga el sitio.

<details>
<summary><strong>📚 Publicar contenido</strong></summary>

En [Publicar contenido](https://cultura-viva-ec.web.app/edicion), elige una categoría para añadir una publicación al final o crea una nueva. Las nuevas categorías aparecen en el menú y en el buscador de temas. Los datos públicos se guardan en caché durante cinco minutos por pestaña.

- Incluye texto, una imagen con descripción, un video de YouTube o un recurso HTTPS. Las imágenes JPG, PNG y WebP de hasta 8 MiB se convierten a WebP y se guardan en Firestore al seleccionarlas. Usa solo imágenes que puedan ser públicas.
- Revisa la vista previa antes de confirmar. Las categorías en `paginas`, las publicaciones en `ampliaciones` y las imágenes en `imagenes` solo admiten creación desde las dos cuentas verificadas de `adminConfig/admins`. El sitio no concede permisos de edición ni de eliminación.
- Cada categoría nueva tiene un enlace permanente en `/pagina?slug=...`. Un distintivo o la verificación docente no otorgan acceso al formulario.

</details>

## 🧰 Desarrollo local

El sitio usa Firebase Authentication, Cloud Firestore, Realtime Database y Firebase Hosting con el plan Spark. Hosting sirve los archivos de [public](public/), incluidas las fuentes Nunito y Fraunces. La carpeta `functions/` queda fuera del despliegue.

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


### Recursos de Jardín Virtual

Los iconos del menú y las herramientas proceden de Lucide 0.468.0. Howler Core 2.2.4 reproduce los ambientes del jardín. Sus licencias están en [public/vendor/jardin](public/vendor/jardin).

Las grabaciones de lluvia se recortaron, se convirtieron a MP3 y se enlazaron los extremos para reproducirlas en bucle.

- [Lluvia suave](public/assets/lluvia/suave.mp3) · Adaptación de [Garden rainfall](https://commons.wikimedia.org/wiki/File:Garden_rainfall.ogg) de Lionel Allorge, Lune Rouge. Tanto la grabación como la adaptación se distribuyen bajo la [Licencia Arte Libre](https://artlibre.org/licence/lal/en/).
- [Lluvia fuerte](public/assets/lluvia/fuerte.mp3) · [Rain](https://commons.wikimedia.org/wiki/File:Rain.ogg) de ジダネ, dominio público.

Los ambientes de aves, fuente y noche y los efectos de tierra, siembra, riego y cosecha se generaron para el jardín y se sirven desde [public/assets/huerto-audio](public/assets/huerto-audio). La posición del sol y la luz del cielo siguen la hora de Guayaquil. El avance de día del juego controla el clima de las parcelas.
