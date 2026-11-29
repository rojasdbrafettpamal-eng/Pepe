# danIA Game Studio

danIA Game Studio es un estudio de videojuegos para navegador. Permite diseñar juegos, generar proyectos HTML, probarlos y guardarlos localmente.

## Funciones
- Taller conversacional para definir un videojuego antes de generar código.
- Editor y vista previa de juegos web 2D/3D.
- Guardado local de proyectos.
- Galería pública y enlaces compartibles (requiere Cloudflare Pages + D1).
- Memoria de conversación local: conserva los últimos 40 mensajes en el navegador.
- Administrador de proveedores IA con cambio automático y contexto compartido.

## Proveedores de IA
El servidor prueba los proveedores en este orden:
1. Google Gemini.
2. Grok de xAI (modelo `grok-4.7`).
3. OpenRouter (enrutador `openrouter/free`).

Si un proveedor falla, alcanza su cuota o devuelve un error temporal, se intenta el siguiente. La conversación y las instrucciones de danIA se envían con cada cambio para que el siguiente modelo continúe el mismo trabajo. Las cuotas y precios dependen de cada proveedor; el cambio automático no garantiza uso ilimitado ni gratuito.

Las claves pueden configurarse en Ajustes de danIA. En esa modalidad se guardan solo en `sessionStorage` de la pestaña y se envían por HTTPS a la función del servidor para atender la solicitud; no se escriben en los archivos del repositorio. Para una configuración más segura y permanente, se recomienda guardarlas como Secrets en Cloudflare y dejar vacíos los campos del navegador.

## Archivos importantes
- `index.html`, `styles.css`, `app.js`: interfaz, ajustes, chat, memoria y selección de proveedor.
- `studio.js`: taller 3D, guardado local, vista previa y galería.
- `functions/api/chat.js`: proxy de servidor, cambio automático entre proveedores y validación de respuestas.
- `functions/api/generate-game.js`: generación de juegos.
- `functions/api/games.js`: API de publicación y galería.
- `schema.sql`: estructura de la base de datos D1.
- `sw.js`: caché de la PWA.

## Despliegue necesario: Cloudflare Pages
GitHub Pages sirve archivos estáticos y **no ejecuta** la carpeta `functions/`. Para usar Grok y OpenRouter con el cambio automático, el repositorio debe desplegarse en Cloudflare Pages.

1. En Cloudflare, abre **Workers & Pages** y crea una aplicación Pages conectada a Git.
2. Autoriza GitHub y selecciona el repositorio `rojasdbrafettpamal-eng/Pepe`.
3. Configura:
   - Production branch: `main`
   - Build command: dejar vacío
   - Build output directory: `.`
   - Root directory: dejar vacío
4. Inicia el despliegue. Cloudflare Pages reconocerá automáticamente `functions/api/chat.js` como la ruta `/api/chat`.
5. Para que los cambios de GitHub se publiquen automáticamente, deja habilitados los despliegues de la rama `main`.

La guía oficial de integración Git está en https://developers.cloudflare.com/pages/configuration/git-integration/ y la de Pages Functions en https://developers.cloudflare.com/pages/functions/.

## Secrets de Cloudflare (recomendado)
En el proyecto Pages, abre **Settings → Variables and Secrets → Add** y añade cada clave como tipo **Secret**:
- `GEMINI_API_KEY` — clave de Google AI Studio.
- `XAI_API_KEY` — clave de la API de xAI/Grok (no es la contraseña de la aplicación Grok).
- `OPENROUTER_API_KEY` — clave de OpenRouter.

Guarda los Secrets y vuelve a desplegar para que estén disponibles en la función. No pongas valores de claves en GitHub, capturas ni mensajes de chat. Las claves de API pueden generar cargos según el proveedor, el modelo y el uso; revisa las condiciones y límites de cada cuenta con un adulto responsable antes de habilitar facturación.

## Configuración de Gemini en GitHub Pages
Si todavía se abre desde GitHub Pages, solo puede funcionar la conexión directa de Gemini. Grok y OpenRouter requieren la función del servidor en Cloudflare Pages; no se debe intentar llamar a esos proveedores desde el navegador.

## Galería pública con D1
1. Crea una base de datos Cloudflare D1 (por ejemplo, `dania-games`).
2. Ejecuta el contenido de `schema.sql` en la consola SQL.
3. En Pages, abre **Settings → Functions → D1 database bindings**.
4. Añade un binding llamado `DB` y selecciona la base de datos.
5. Vuelve a desplegar.

## Limitaciones
- La generación de juegos depende del proveedor de IA, su disponibilidad, cuotas y posibles costes.
- Guardar localmente no sincroniza automáticamente entre dispositivos.
- La galería pública requiere D1 y no tiene todavía cuentas de usuario ni moderación avanzada.
- Esta versión genera juegos web; no es Unity y no exporta APK.
