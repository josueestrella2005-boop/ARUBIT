# Arubit · Sitio web y panel de software

Página de **Arubit** (desarrollo de software) con un catálogo que se edita desde
un panel administrativo propio. Lo que publicas en el panel aparece al instante
en la sección «Nuestro software» de la web.

HTML5 + CSS3 + JavaScript puro, sin frameworks ni dependencias. El servidor es
Node.js (versión **24.7 o superior**, por las contraseñas Argon2id de `node:crypto`).
Basado en el mismo esquema seguro del panel de Arulink.

## Cómo usarlo en tu PC

```bash
npm run admin:create   # una sola vez: crea tu usuario administrador
npm run admin          # panel en http://127.0.0.1:8001/admin/
npm start              # página pública en http://localhost:8000/
```

En el panel:

- **Software**: crea, edita, ordena (↑ ↓), oculta o elimina cada programa.
  Cada uno tiene nombre, categoría, estado (*Disponible*, *Prototipo* o
  *En desarrollo*), resumen, descripción, funciones, imagen principal, hasta
  12 capturas del prototipo, enlace a demo, enlace a video, precio y ficha PDF.
- **Datos de la web**: titular de la portada, WhatsApp, correo y ciudad.
- **Contraseña** y **Salir**.

Si olvidas la contraseña: `npm run admin:reset` (solo en la máquina del panel).

## Estructura

```
index.html            Página pública (portada, software, servicios, proceso, contacto)
css/styles.css        Estilos de la página pública
js/main.js            Carga el catálogo y los datos desde content/*.json
content/software.json Catálogo de software (lo escribe el panel)
content/empresa.json  Textos y contacto (lo escribe el panel)
assets/img/           Imágenes incluidas en el repositorio
assets/uploads/       Imágenes subidas desde el panel
assets/documentos/    PDFs subidos desde el panel
admin/                Panel: login + editor de software
server/admin-server.js   Panel y API de escritura (solo 127.0.0.1:8001)
server/public-server.js  Página pública de solo lectura (0.0.0.0:8000)
server/auth/          Contraseñas Argon2id, sesiones, límites de intentos y auditoría
```

## Seguridad

- Usuarios, sesiones, auditoría y respaldos se guardan fuera del proyecto, en
  `~/.arubit` (cámbialo con `ARUBIT_DATA_DIR`). Nunca se suben a GitHub.
- Cada guardado deja un respaldo del JSON anterior en `~/.arubit`.
- Toda la API del panel exige sesión y token CSRF; las subidas solo aceptan
  PNG, JPG, WebP (8 MB) y PDF (20 MB), comprobando el contenido real del archivo.
- El panel escucha solo en `127.0.0.1`. Para publicarlo en un servidor hace
  falta HTTPS delante (nginx o Cloudflare Tunnel) y las variables
  `ADMIN_ORIGIN`, `ARUBIT_ALLOWED_HOSTS` y `ARUBIT_TRUST_PROXY=1`, igual que en Arulink.

## Pendiente de confirmar

- WhatsApp propio de Arubit (ahora usa el de Arulink) y correo de contacto.
- Capturas definitivas: las de Arubit Facturación son del sistema actual.
- Logo definitivo (el actual es `[ ■ ] arubit` hecho en código).
