# GreenWear — Sitio web

Sitio estático (HTML + CSS + JavaScript, sin frameworks). Funciona abriendo `index.html`.

## Páginas
- `index.html` — Inicio
- `explorar.html` — Catálogo de prendas
- `vender.html` — Publicar producto (requiere plan)
- `impulsar.html` — Planes de impulso
- `premium.html` — Planes Premium
- `greenrider.html` — Entregas ecológicas
- `contacto.html` — Contacto
- `login.html` — Ingresar / Registrarse
- `perfil.html` — Mi perfil
- `ventas.html` — Panel de ventas (solo administradoras)

Carpetas: `css/` (estilos), `js/` (lógica y datos), `assets/` (imágenes, logos, QR).

---

## Cómo subirlo a GitHub Pages (gratis)

### Opción A — Desde la web de GitHub (sin instalar nada)

1. Entra a https://github.com y crea una cuenta (si no tienes).
2. Arriba a la derecha, botón **+** → **New repository**.
3. Ponle un nombre, por ejemplo `greenwear`. Déjalo **Public**. Click en **Create repository**.
4. En la página del repo nuevo, click en **uploading an existing file** (enlace azul) o en **Add file → Upload files**.
5. Arrastra **TODO el contenido de esta carpeta** (los archivos `.html`, y las carpetas `css`, `js`, `assets`, además del archivo `.nojekyll`).
   - Importante: sube el **contenido**, de modo que `index.html` quede en la raíz del repositorio, no dentro de otra carpeta.
6. Abajo, click en **Commit changes**.
7. Ve a la pestaña **Settings** del repositorio → en el menú izquierdo, **Pages**.
8. En **Source**, elige **Deploy from a branch**. En **Branch** elige `main` y carpeta `/ (root)`. Click **Save**.
9. Espera 1–2 minutos. Recarga esa página de **Pages**: aparecerá tu enlace, algo como:
   `https://TU-USUARIO.github.io/greenwear/`
10. ¡Listo! Ese es el enlace público de tu sitio.

### Opción B — Con GitHub Desktop (si prefieres app de escritorio)

1. Instala **GitHub Desktop** (https://desktop.github.com).
2. Inicia sesión, **File → New repository**, ponle nombre `greenwear`.
3. Copia dentro de esa carpeta todo el contenido de este sitio.
4. En GitHub Desktop, escribe un resumen y **Commit to main** → **Publish repository** (déjalo público).
5. En github.com, abre tu repo → **Settings → Pages** → Source: `main` / root → **Save**.
6. Espera 1–2 min y tu enlace estará en esa misma página.

---

## Notas
- El `.nojekyll` evita que GitHub procese los archivos; déjalo tal cual.
- Los datos (cuentas, productos publicados, ventas) se guardan en el navegador de cada visitante (localStorage). Para datos compartidos entre dispositivos/personas se necesita una base de datos (ej. Supabase). Ver más abajo.
- Para acceder al panel **Ventas**, inicia sesión con un correo de administradora.

## Siguiente paso (opcional): datos compartidos
Hoy cada navegador guarda su propia copia. Para que todos los usuarios vean los mismos productos y cuentas desde cualquier dispositivo, hay que conectar el sitio a una base de datos en la nube (recomendado: **Supabase**, plan gratuito). El código está organizado para facilitar ese cambio cuando se decida darlo.
