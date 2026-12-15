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

El panel tiene un menú lateral, igual que el de Arulink:

- **Dashboard**: números del contenido publicado y accesos rápidos.
- **Software**: crea, edita, ordena (↑ ↓), oculta o elimina cada programa:
  estado (*Disponible*, *Prototipo* o *En desarrollo*), resumen, descripción,
  para quién es, funciones, beneficios, preguntas, plataformas, etiquetas,
  imagen principal, hasta 12 capturas, demo, video, precio, lanzamiento y
  ficha PDF.
- **Promociones**: ofertas con vigencia automática, en la barra superior, en
  la sección «Ofertas» o en la página de un software.
- **Servicios**: lo que ofrece Arubit además de sus productos.
- **Textos de la página**: titulares, etiquetas, razones, pasos, sectores y
  preguntas frecuentes de toda la web.
- **Imágenes**: logo, ícono de la pestaña e imagen de la portada.
- **Documentos**: PDF públicos para la sección «Descargas».
- **Contacto y redes**: WhatsApp, teléfono, correo, dirección, horario,
  redes sociales y enlace de acceso a clientes.
- **Configuración**: cuenta, cambio de contraseña y cierre de sesión.

Si olvidas la contraseña: `npm run admin:reset` (solo en la máquina del panel).

## Estructura

```
index.html            Página pública (portada, software, servicios, proceso, contacto)
css/styles.css        Estilos de la página pública
js/main.js            Carga el catálogo y los datos desde content/*.json
content/*.json        Software, promociones, servicios, textos, imágenes,
                      documentos y contacto (los escribe el panel)
assets/img/           Imágenes incluidas en el repositorio
assets/uploads/       Imágenes subidas desde el panel
assets/documentos/    PDFs subidos desde el panel
admin/                Panel: login + módulos de contenido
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
