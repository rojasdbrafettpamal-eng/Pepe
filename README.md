# danIA Game Studio

Esta versión corrige el diálogo de creación: no se abre automáticamente; los botones Crear, Cancelar y X tienen eventos conectados. Incluye proyectos locales, editor HTML y vista previa, además de una ruta de servidor para Gemini.

## Archivos
- `index.html`: interfaz principal.
- `styles.css`: estilos adaptables a Android.
- `app.js`: proyectos, editor, vista previa y chat.
- `unity.js`: interfaz para solicitar y descargar scripts C# de Unity.
- `functions/api/unity.js`: función segura que solicita scripts a Gemini sin exponer la clave.
- `manifest.webmanifest`: configuración PWA.
- `sw.js`: caché PWA (no intercepta `/api/`).
- `icon.svg`: icono.
- `functions/api/chat.js`: función de servidor que consulta Gemini.

## IMPORTANTE: GitHub Pages no ejecuta la función de servidor
No publiques esta versión solo con GitHub Pages esperando que el chat funcione. GitHub Pages sirve archivos estáticos; no ejecuta `functions/api/chat.js`. Para usar la función incluida, despliega el repositorio como **Cloudflare Pages** (con integración de GitHub y compatibilidad con Pages Functions).

## Dónde se coloca la API key
Después de desplegar el proyecto en Cloudflare Pages:
1. Abre el panel de Cloudflare y entra en tu proyecto Pages.
2. Ve a **Settings → Variables and Secrets** (el nombre puede variar según la interfaz).
3. Añade una variable de tipo **Secret** con nombre exacto `GEMINI_API_KEY`.
4. Pega el valor de tu clave Gemini en el campo secreto y guarda.
5. Vuelve a desplegar el proyecto para que la función reciba el secreto.

Opcional: añade `GEMINI_MODEL` como variable normal con el identificador de un modelo Gemini disponible en tu cuenta. Si no la añades, el código usa `gemini-2.5-flash`.

**Nunca pegues la clave en `index.html`, `app.js`, `README.md`, GitHub ni en una captura.** No compartas la clave en el chat.

## Desarrollo local
La interfaz puede abrirse como sitio estático para probar el editor, proyectos y modal. El chat necesita un despliegue que ejecute Pages Functions y el secreto configurado. Los datos de proyectos se guardan en el almacenamiento local del navegador del dispositivo.

## Limitaciones actuales
- La opción Unity genera scripts C# para ejecutar dentro de Unity; todavía no controla Unity Editor ni compila APK/Unity builds automáticamente. Los scripts de escena se descargan y se colocan en `Assets/Editor`.
- Los juegos 3D web necesitarán código y una biblioteca 3D como Three.js o Babylon.js.
- No incluye cuentas de usuario, sincronización en nube ni multijugador.
- El uso de Gemini puede tener cuotas, límites y costes según la cuenta y las condiciones de Google.


## Crear con Unity
La opción **Crear con Unity** necesita Cloudflare Pages Functions y el secreto `GEMINI_API_KEY`. Escribe lo que quieres construir, genera el script C# y descarga el archivo. Para crear una escena desde el editor, coloca el archivo descargado dentro de `Assets/Editor`, abre Unity y ejecuta la opción del menú `Tools/danIA` que crea el script. Esta función genera código: no instala Unity ni sustituye el editor.
