# danIA Game Studio

danIA Game Studio está evolucionando hacia un estudio de videojuegos 3D para navegador. No requiere instalar Unity ni exportar APK para crear y jugar proyectos.

## Funciones de esta versión
- Estudio 3D: describe un juego y Gemini genera un documento HTML con Three.js para ejecutarlo en el navegador.
- Vista previa dentro de la aplicación, con iframe aislado.
- Guardado local de proyectos 3D en el dispositivo/navegador.
- Galería pública para descubrir, abrir y jugar proyectos que se publiquen.
- Enlaces compartibles para que otras personas abran directamente un juego.
- Los proyectos 3D usan HTML + Three.js. El chat y la generación requieren un despliegue con Cloudflare Pages Functions y la variable secreta GEMINI_API_KEY.

## Archivos importantes
- `index.html`, `styles.css`, `app.js`: interfaz y proyectos/editor web.
- `studio.js`: estudio 3D, guardado local, vista previa y galería.
- `functions/api/chat.js`: conversación con Gemini y creación de proyectos desde el chat.
- `functions/api/generate-game.js`: generación de juegos HTML 3D con Gemini.
- `functions/api/games.js`: API para publicar, listar y abrir juegos públicos.
- `schema.sql`: estructura de la base de datos D1.
- `sw.js`: actualización/caché de la PWA.

## Configuración del servidor (necesaria para IA y galería)
GitHub Pages solo sirve archivos estáticos; no ejecuta las funciones de servidor. Para activar todas las funciones, despliega el repositorio con **Cloudflare Pages** conectado a GitHub.

### 1. Configurar Gemini
En Cloudflare Pages, abre Settings → Variables and Secrets y añade:
- Tipo: Secret
- Nombre: `GEMINI_API_KEY`
- Valor: tu clave privada de Gemini

Opcional: configura `GEMINI_MODEL`. Si no existe, se usa `gemini-3.8-flash`.

Nunca escribas la clave en los archivos del sitio ni la compartas en el chat.

### 2. Conectar la galería pública con D1
La galería requiere una base de datos Cloudflare D1:
1. En Cloudflare, crea una base de datos D1 (por ejemplo, `dania-games`).
2. Abre su consola SQL y ejecuta el contenido completo de `schema.sql`.
3. En el proyecto Pages, ve a Settings → Functions → D1 database bindings.
4. Añade un binding con variable/nombre `DB` y selecciona la base de datos creada.
5. Guarda y vuelve a desplegar el proyecto.

Si no configuras D1, el estudio y el guardado local siguen disponibles, pero publicar y consultar la galería mostrará un aviso de configuración.

## Cómo se guardan y comparten los juegos
- **Guardar proyecto** lo conserva en el almacenamiento local del navegador de ese dispositivo. No aparece automáticamente en otros dispositivos.
- **Publicar para todos** guarda una copia en D1 y genera un enlace público. Cualquier persona con el enlace puede abrirlo desde danIA y jugarlo.
- La galería pública no tiene cuentas ni perfiles todavía. Los juegos publicados son visibles para cualquiera y no hay controles de autoría/eliminación en esta primera versión.
- El código de cada juego se ejecuta en un iframe con sandbox. Aun así, publica únicamente proyectos que quieras hacer públicos.

## Limitaciones actuales
- Esta versión genera juegos web 3D con Three.js; no es Unity ni reemplaza todas las funciones de un motor profesional.
- La calidad y complejidad dependen de la descripción, el modelo de IA y el rendimiento del dispositivo.
- No hay exportación APK, cuentas, edición colaborativa ni multijugador en esta fase.
- La generación con Gemini puede tener límites o costes según tu cuenta y las condiciones de Google.
- La publicación y la galería necesitan Cloudflare Pages + D1; no funcionarán en un alojamiento estático como GitHub Pages.

## Desarrollo local
Puedes abrir la interfaz estática para probar el diseño y el guardado local. Para generar juegos y usar la galería necesitas ejecutar las Pages Functions con sus variables y binding configurados.
