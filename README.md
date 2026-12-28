# Sangar AI & Creative Components Studio

> Suite creativa de recursos de Inteligencia Artificial, generadores de prompts para Motion Graphics, Hero Frames, expresiones de After Effects y **Galería de Referencias UI & Prompts de Agentes**, enriquecida con los recursos profesionales de **Creadores Digitales IA** y construida sobre el sistema de diseño **Sangar Studio OS**.

---

## Suites integradas

| Suite | Archivo | Descripción |
| :--- | :--- | :--- |
| **Sangar AI Studio** | [`index.html`](./index.html) | Generador de prompts para Runway Gen-3 Alpha, Kling AI 1.5, Luma Dream Machine, OpenAI Sora / MiniMax Hailuo, Midjourney v6.1 / Flux, Higgsfield AI, Remotion 3D, Claude Artifacts (Canvas 30fps), expresiones de After Effects, 5 storyboards técnicos, **Generador de Prompts UX/UI (Framework de 8 Capas)**, glosario ampliado y biblioteca con 32 prompts curados. |
| **Galería de Referencias UI** | [`components.html`](./components.html) | Galería dual con selector de suites: **Sangar Studio Core** (15 componentes interactivos en vivo con código en HTML/CSS y React + prompts de agente) y **Sangar Motion Vault** (880 animaciones interactivas descargadas en local con preview en vídeo al pasar el cursor y prompts para agentes de código). |
| **Cosmos 3D** | [`cosmos.html`](./cosmos.html) | Toda la biblioteca como un archipiélago flotante: una isla por colección, un barco por categoría y una lámina por recurso. Incluye **Mis ideas**, para guardar ideas propias y agruparlas. |

---

## Recursos integrados de Creadores Digitales IA

La biblioteca ha sido alimentada con el contenido curado y recursos técnicos de la biblioteca gratuita de [Creadores Digitales IA](https://creadoresdigitalesia.com/gratis) de Daniel Brown:

1. **10 Estilos de Animación con Claude (Canvas HTML5 & Three.js):**
   - **Pixel Art:** Lienzo interno 135×240 escalado ×8 sin suavizado, paleta de 24 colores y ciclo de caminata en 120 fotogramas.
   - **Pizarra con Tiza:** Fondo verde pizarra con textura granulada y trazos con efecto hervido (*boiling*) cada 3 fotogramas.
   - **Boceto Luminoso (Neón):** Fondo azul noche con emisión de luz en doble trazo (halo difuso exterior + filamento blanco central).
   - **PlayStation 2 (Retro 3D):** Render Three.js *low-poly* con `flatShading`, resolución nativa 270×480 y niebla cálida de distancia.
   - **Cómic / Novela Gráfica:** Tinta gruesa, tramas de puntos de semitono (*Ben-Day dots*) y líneas cinéticas de acción.
   - **Vector Plano Minimalista:** Formas geométricas limpias sin contornos negros, sombras oblicuas a 45° y conos de luz translúcidos.
   - **Línea Minimalista Monocroma:** Fondo blanco marfil `#F8F7F4`, trazo negro uniforme de 2px y acento focal en coral `#FF7E67`.
   - **CGI Hiperrealista Three.js:** `MeshPhysicalMaterial`, mapas de sombras suaves, luces cenitales y *tone mapping* ACES Filmic.
   - **LEGO Stop-Motion:** Minifigura clásica con manos en C, base con tachuelas (*studs*) y animación *a treses* (10 fps reales).
   - **3D Explicativo Isométrico:** Cámara ortográfica a 45°, geometrías redondeadas (`RoundedBoxGeometry`) y paleta pastel luminosa.
   - **Skill Maestra de Animación (`animacion-estilos`):** Reglas matemáticas de sincronía de zancada (velocidad del fondo = zancada ÷ duración del paso), tiempo determinista dependiente de `f` y botón integrado de exportación de vídeo con `canvas.captureStream(30)` y `MediaRecorder`.

2. **Generación de Vídeo con IA en Claude con Higgsfield:**
   - Conector e integración oficial de **Higgsfield AI** con asistentes conversacionales mediante MCP.
   - Prompts de producción testeados: *Anuncio de perfume con oro líquido en cámara lenta (9:16 vertical)*, *Vídeo UGC en gimnasio grabado con smartphone* y *Secuencia cinemática de persecución de auto clásico en el desierto al atardecer*.

3. **Vídeos 3D con Claude y Remotion (Sin After Effects ni Blender):**
   - Pipeline de 5 pasos para crear animaciones tridimensionales programadas en React con `@remotion/three`.
   - Renderizado acelerado por GPU en macOS Apple Silicon y Windows mediante `npx remotion render --gl=angle`.

4. **Diseños Web Profesionales con Claude Code (Anti-Genéricos):**
   - Integración de **Taste Skill** (`Leonxlnx/taste-skill`), **Impeccable UI** (`pbakaus/impeccable`) y las skills de **Emil Kowalski**.
   - Conexión de servidores MCP para **Figma** y **Playwright** con testing visual autónomo en escritorio y móvil.

5. **3 Sistemas SaaS / Apps Virales con Claude Code:**
   - *Comparador de Precios y Gift Cards:* Arquitectura en Next.js con monitor periódico de precios y programa de afiliados.
   - *Trend Radar para Creadores de Contenido:* Next.js + Supabase + YouTube Data API + Google Trends + titulación viral con LLM.
   - *Generador de Retratos / Avatares Estilo Portada:* Carga móvil con API de inferencia de imagen (*Flux LoRA* / *Fal.ai*) y retención segura de 24 horas.

6. **Desarrollo de Videojuegos 3D en 5 Rondas:**
   - Metodología iterativa para construir un videojuego en Three.js y Vite desde el bucle de mecánicas básicas hasta el planeador y los créditos.
   - Conexión de Claude Code con **Unreal Engine 5** a través de `Unreal-MCP`.

---

## Características de la plataforma

### 1. Generador de Prompts para Motion Graphics (`index.html`)
- **10 Motores Soportados:** Runway Gen-3 Alpha, Kling AI 1.5, Luma Dream Machine, OpenAI Sora / MiniMax Hailuo, Midjourney v6.1, ChatGPT / Claude Director, Higgsfield AI, Remotion + Three.js, Claude Canvas y Unreal Engine 5.
- **12 Presets Rápidos:** Cyberpunk Logo Reveal, Tipografía Cinética TikTok, Showcase Lujo 3D, Bucle Mercurio Líquido, Interfaz Holográfica UI, Stop-Motion Pastel, Anuncio Perfume Oro Líquido Higgsfield, Ciclo Caminata Pixel Art 120f, Composición 3D Remotion, Boceto Luminoso Neón, Retro 3D PS2 Flat y LEGO Stop-Motion.
- **17 Estilos Visuales:** Desde liquid chrome y estética suiza hasta pixel art 8-bit, pizarra con tiza, neón, cómic pop-art, LEGO y 3D isométrico pastel.
- **Hero Frames (Midjourney v6.1 & Flux):** Generador de fotogramas maestros en alta resolución (`--style raw`, `--stylize`, lentes, materiales e iluminación de estudio).
- **Expresiones After Effects:** Scripts matemáticos listos para copiar (*Inertia Bounce*, *Wiggle*, *LoopOut Ping-Pong/Cycle*, *Auto Fade*, *Count-Up Numbers*, *Follow Leader Delay*, *Neon Flicker*).
- **5 Storyboards Técnicos:** Plantillas plano a plano para *Reel Viral de 15s*, *Spot Comercial de 30s*, *Spot de Lujo 10s (Higgsfield)*, *UGC Fitness 10s* y *Pipeline de Videojuego 3D en 5 Rondas*.
- **Biblioteca de 32 Prompts Curados:** Filtro por categorías (*Todos*, *UX/UI & Producto (8 Capas)*, *Estilos Animación*, *Video IA & Social*, *Claude Code & SaaS*, *Logo Reveal*, *Tipografía Cinética*, *Bucles & VJ*, *UI & Spatial*, *Productos 3D*), búsqueda instantánea y guardado de favoritos en `localStorage`.

### 2. Generador de Prompts UX/UI & Product Design — Framework de 8 Capas (`index.html#uxui`)
Generador paramétrico profesional de prompts de diseño de interfaces y producto digital basado en una arquitectura estructurada de 8 capas de ingeniería de prompts:
- **Arquitectura de 8 Capas Estrictas:**
  1. `# ROLE`: Diseñador de producto senior metódico fundamentado en ergonomía cognitiva, sistemas de diseño y psicología del usuario.
  2. `# GOAL`: Entregable concreto sin dispersión (7 modalidades: *Pantalla individual*, *Flujo completo de 3 a 5 pantallas*, *Mapa IA / Flujo global*, *Handoff técnico para ingeniería*, *Auditoría heurística con matriz de severidad*, *Prompt para herramienta generativa de código*, *Microcopy & Contenido de interfaz*).
  3. `# CONTEXT`: Brief acotado entre delimitadores `[START OF BRIEF]` y `[END OF BRIEF]`, plataforma destino (Web, iOS, Android, Responsive), perfil de usuario, tipo de flujo (Onboarding, Checkout, Dashboard, Soporte, etc.) y dirección visual.
  4. `# SOURCE MATERIAL`: Material de trabajo de referencia (wireframe, captura de pantalla, sistema de diseño existente o datos de investigación cualitativa).
  5. `# CONSTRAINTS`: Restricciones de diseño no negociables:
     - **Regla de oro anti-alucinación:** Prohibición absoluta de inventar datos externos; cualquier detalle asumido se etiqueta obligatoriamente como `[to validate]` o `[assumption]`.
     - **1 Acción Primaria Destacada:** Exactamente un CTA primario por pantalla visualmente dominante.
     - **Contenido Realista:** Eliminación total de *lorem ipsum*.
     - **WCAG 2.2 Nivel AA:** Ratio de contraste de texto normal >= 4.5:1 (3:1 texto grande) y áreas táctiles mínimas de 24x24px (44x44px en entornos móviles).
     - **Respeto a Propiedad Intelectual:** Sin logotipos ni marcas de terceros no autorizadas.
  6. `# HOW TO WORK`: Metodología paso a paso: resumen motivacional de 3 líneas del usuario, desglose por pantalla y bloques, especificación exhaustiva de estados (*default, hover, active, loading, empty, error*) y simulación del recorrido desde la perspectiva de un usuario novato.
  7. `# OUTPUT FORMAT`: Estructura rigurosa en tablas de componentes y wireframes markdown jerárquicos, cerrando con un máximo de 5 supuestos explícitos que requieren validación con el cliente o equipo de producto.
  8. `# BEFORE YOU ANSWER, CHECK`: Checklist de autoverificación previa de 4 puntos críticos (1 CTA primario, cumplimiento de Nielsen y WCAG, marcado de supuestos y ausencia de lorem ipsum).
- **6 Presets Listos para Producción:**
  - *Onboarding SaaS B2B:* Flujo de 4 pantallas orientado a reducir el *time-to-value*.
  - *Checkout Móvil de Alta Conversión:* Pantalla de pago optimizada para el pulgar con wallets express y garantía de devolución.
  - *Dashboard Analítico B2B:* Panel logístico de alta densidad con 4 KPIs, gráficos interactivos y tabla con acciones en lote.
  - *Soporte & Chat con IA:* Flujo resolutivo con estados de espera, citas de fuentes y escalado a agente humano.
  - *Configuración de Equipo / Admin:* Matriz de roles y permisos RBAC con invitaciones granulares.
  - *App Móvil B2C:* Experiencia nativa optimizada para una sola mano y feedback háptico.
- **Herramientas de Destino Soportadas:** ChatGPT / Claude, v0 by Vercel, Figma Make, Lovable, Google Stitch y Uizard.
- **Salida Bilingüe (Español / Inglés):** Conmutador instantáneo de idioma para prompts en inglés o español técnico.
- **Toggle de Preguntas Previas de Descubrimiento:** Obliga al modelo a formular 3 preguntas clave antes de responder para resolver ambigüedades de producto.
- **Sugerencias de Seguimiento Post-Respuesta:** Recomendaciones automáticas para iterar el resultado (*"Pásame la tabla a código Tailwind"*, *"Detalla los casos de borde y mensajes de error"*, *"Genera los criterios BDD Given/When/Then"*).

### 3. Galería de Referencias UI & Prompts de Agentes (`components.html`)
- **Spotlight Border Card:** Halo radial reactivo al puntero.
- **Border Beam Glow:** Haz de luz continuo recorriendo el perímetro mediante `conic-gradient`.
- **Kinetic Text Decryptor / Scramble:** Descifrado tipográfico dinámico al pasar el cursor.
- **Magnetic Dynamic Button:** Botón con atracción elástica magnética.
- **macOS Magnified Floating Dock:** Barra flotante con magnificación suave parabólica.
- **3D Perspective Tilt Glass Card:** Tarjeta translúcida con inclinación tridimensional en los ejes X/Y.
- **Morphing Dynamic Island Widget:** Cápsula interactiva con expansión suave inspirada en iOS.
- **Shimmer Sweep Button:** Barrido especular continuo sobre el botón.
- **Canvas Loop 30fps & Video Recorder:** Lienzo interactivo en bucle matemático de 120 fotogramas con botón de grabación y exportación de vídeo WebM con `MediaRecorder`.
- **Taste Skill Design Quality Badge:** Insignia interactiva con pulso lumínico y métrica anti-genérica.
- **Aurora Mesh Gradient Background:** Fondo atmosférico con gradientes fluidos orgánicos y desenfoque gausiano profundo.
- **Interactive Bento Showcase Grid:** Cuadrícula bento asimétrica con tarjetas modulares, micro-glows y estadísticas.
- **WebGL Interactive Shader Canvas:** Fondo procedural en tiempo real con shaders GLSL de ondas cálidas.
- **Scroll Expansion Hero Banner:** Contenedor interactivo que se expande con físicas de transición fluida.
- **Pulse Glowing Status Badge:** Insignia con micro-indicador pulsante y halo reactivo perimetral.
- **Pestañas de Código & Prompts:** Alternancia instantánea entre **Vista Previa**, **Prompt Agente** (para Claude Code, Cursor y v0), **HTML / CSS** y **React + Tailwind CSS**.

### 3. Sangar Motion Vault (`components.html#vault`)
- **880 Animaciones Privadas en Local:** Bóveda privada completa de 880 microinteracciones y transiciones descargadas íntegramente en local (posters, vídeos MP4 y archivos fuente de código).
- **24 Categorías Especializadas:** Formularios (119), Sistemas (99), Gráficos (63), Listas (59), Texto cinético (55), Navegación (51), Secciones (45), Avisos (40), Precios (39), Generativo (38), Tarjetas (32), Media (31), Cargas/Spinners (27), Diagramas (27), Botones (24), Galerías (22), Iconos animados (21), Interruptores (19), Transiciones (14), 3D (14), Scroll (11), Portadas (11), Fondos (10) y Punteros/Cursor (9).
- **Zero-Dependency First:** 864 componentes sin dependencias externas (HTML, CSS y JavaScript nativo), más componentes especializados en WebGL2, WebGL y Matter.js.
- **Reproducción de Vídeo en Hover (100% Local):** Tarjetas optimizadas con carga perezosa (`preload="none"` y `data-src`) que reproducen el bucle MP4 local solo al situar el ratón encima, manteniendo el rendimiento del navegador al 100%.
- **Buscador & Filtros Dinámicos:** Búsqueda en tiempo real por nombre, concepto, descripción, dependencia o categoría, con paginación progresiva (+24 componentes por tanda).
- **Modal de Detalle & Prompts para Agentes:** Diálogo nativo `<dialog>` con reproductor de vídeo ampliado, lista de archivos fuente locales (`index.html`, `{slug}.css`, `{slug}.js` en `data/vault/components/{id}/`) y botón para **Copiar Prompt de Agente** en 1 clic optimizado para Claude Code, Cursor, v0 o ChatGPT.

### 4. Sangar Motion Vault (`components.html#vault`)
- **880 Animaciones Privadas en Local:** Bóveda privada completa de 880 microinteracciones y transiciones descargadas íntegramente en local (posters, vídeos MP4 y archivos fuente de código).
- **24 Categorías Especializadas:** Formularios (119), Sistemas (99), Gráficos (63), Listas (59), Texto cinético (55), Navegación (51), Secciones (45), Avisos (40), Precios (39), Generativo (38), Tarjetas (32), Media (31), Cargas/Spinners (27), Diagramas (27), Botones (24), Galerías (22), Iconos animados (21), Interruptores (19), Transiciones (14), 3D (14), Scroll (11), Portadas (11), Fondos (10) y Punteros/Cursor (9).
- **Zero-Dependency First:** 864 componentes sin dependencias externas (HTML, CSS y JavaScript nativo), más componentes especializados en WebGL2, WebGL y Matter.js.
- **Reproducción de Vídeo en Hover (100% Local):** Tarjetas optimizadas con carga perezosa (`preload="none"` y `data-src`) que reproducen el bucle MP4 local solo al situar el ratón encima, manteniendo el rendimiento del navegador al 100%.
- **Buscador & Filtros Dinámicos:** Búsqueda en tiempo real por nombre, concepto, descripción, dependencia o categoría, con paginación progresiva (+24 componentes por tanda).
- **Modal de Detalle & Prompts para Agentes:** Diálogo nativo `<dialog>` con reproductor de vídeo ampliado, lista de archivos fuente locales (`index.html`, `{slug}.css`, `{slug}.js` en `data/vault/components/{id}/`) y botón para **Copiar Prompt de Agente** en 1 clic optimizado para Claude Code, Cursor, v0 o ChatGPT.

### 5. Sistema de Diseño *Warm Studio OS* ([`design.md`](./design.md))
- **Estética:** Superficies cálidas (`#FCFAFB` en modo claro / `#131211` en modo oscuro), carbón `#191716` / `#F0ECE8` y acento coral `#FF7E67` / `#FF8E7A` mediante tokens CSS `--sg-*` definidos en [`public/assets/app.css`](./public/assets/app.css).
- **Tipografía corporativa local:** `Stinger Fit Light` para titulares y métricas y `Raleway` (`400`, `600`, `700`) para interfaz, cargadas desde `public/assets/fonts/`.
- **App Shell unificado (`shell.js`):**
  - Sidebar oscuro fijo (`#191716`) colapsable (`240px` / `76px`) y *drawer* responsivo en móvil (`<= 992px`).
  - Topbar translúcida con saludo contextual, buscador global y **Paleta de Comandos** (`⌘K` / `Ctrl+K`) con `<dialog>` nativo.
  - Selector de tema claro/oscuro/sistema (`localStorage` `sg-theme`), popover de novedades y notificaciones toast accesibles (`aria-live="polite"`).
  - Iconografía **Lucide** (`lucide@0.460.0`) con respaldo SVG inline para funcionamiento sin conexión.

---

## Cómo ejecutar el proyecto

### Con servidor local (recomendado)
```bash
python3 server.py
```
O mediante los scripts de `package.json`:
```bash
npm start
# o con npx serve:
npm run serve
```
- **Sangar AI Library:** [http://localhost:3000/index.html](http://localhost:3000/index.html)
- **Sangar Cosmos:** [http://localhost:3000/cosmos.html](http://localhost:3000/cosmos.html) (necesita el servidor; no funciona abriendo el archivo directamente)
- **Sangar UI Components:** [http://localhost:3000/components.html](http://localhost:3000/components.html)

### Cosmos 3D: ideas y láminas
- En local, las ideas se guardan **solo en el navegador donde las escribes**. En la isla *Mis ideas*, usa *Descargar copia* y *Cargar copia* para pasarlas a otro equipo.
- Con cuentas activas (abajo), cada persona tiene su propia isla y sus recursos se guardan en la base de datos del hosting.
- En la página publicada en Claude se sincronizan con una base de Notion a través del conector de quien la abre (`cosmos/notion.js`). La base se indica con `<meta name="cosmos:notion" content="collection://…">`; las columnas que espera están al principio de ese archivo.
- Si cambian los componentes del Vault o sus carátulas, regenera las láminas: `python3 scripts/build_cosmos_atlas.py` (necesita Pillow).

### Cosmos 3D: cuentas e islas propias (hosting con PHP y MySQL)
Necesita PHP 7.4 o superior con PDO MySQL y, a ser posible, GD. Sin esto el Cosmos funciona igual, pero sin botón *Entrar*.

1. En phpMyAdmin, importa `api/schema.sql`. Todas las tablas empiezan por `cosmos_`, así que pueden ir en una base que ya uses.
2. Copia `api/config.example.php` como `api/config.php` y rellena la base de datos, la dirección pública (`url`, con `https://`), el correo que firma y el código de invitación. `config.php` no se sube a GitHub.
3. Sube la web al hosting, incluidas `api/`, `cosmos/`, `data/`, `docs/` y `public/`.
4. Abre `cosmos.html`, pulsa *Entrar* → *Crear mi isla* y confirma el correo.

- **Panel de administración:** pon tu correo en `admins` (`api/config.php`), entra con tu cuenta y abre `admin.html`, o *Mi isla* → *Administrar*. Tiene resumen con avisos de configuración, usuarios, contenido público, registro y actividad. De lo privado solo enseña cuánto hay, no qué es.
- Desde el panel se puede suspender, reactivar o borrar cuentas, cerrar una isla a las visitas, retirar un recurso y cambiar quién puede registrarse. Lo que se cambia ahí manda sobre `config.php`.
- `registro` decide quién puede darse de alta: `abierto` (por defecto), `invitacion` (pide el código) o `cerrado`. Para abrirlo, el panel pide `titular` y `contacto`, que salen en la política de privacidad.
- Si ya habías importado `schema.sql` antes de las islas públicas, importa también `api/schema-2.sql`, una sola vez. Si la tenías de antes del panel de administración, importa además `api/schema-3.sql`, y si es de antes de las denuncias, `api/schema-4.sql`. Siempre en ese orden y antes de subir los archivos nuevos.
- Cada isla nace privada. En *Mi isla* → *Compartir* se hace pública con su propia dirección, `cosmos.html?isla=tu-direccion`: la ve cualquiera que la tenga, sin cuenta y sin poder tocar nada. Los recursos marcados «Solo para mí» no se envían a las visitas.
- **Denuncias:** quien visita una isla pública puede denunciarla entera o un recurso suelto, sin cuenta. Llegan a *Denuncias* en el panel, con un aviso por correo a `admins` (uno por hora como mucho). Se resuelven retirando el recurso, cerrando la isla o descartando, y quien dejó su correo recibe la decisión.
- **Privacidad:** `privacidad.php` describe lo que hace este código y toma de `config.php` el titular, el contacto y el hosting. Es un borrador, sin revisar por un abogado. Si cambias qué se guarda o cuánto tiempo, cambia también esa página.
- Cada isla admite 500 recursos y 100 MB de fotos. De las contraseñas y las sesiones solo se guarda el hash.
- Para probar en local: `php -S localhost:3000` en vez de `server.py`, con `url` en `http://localhost:3000` y `correo_archivo` apuntando a un archivo fuera de la web para leer ahí los correos.

### Cosmos 3D como servicio (subdominio)
`python3 scripts/build_servicio.py --url https://cosmos.sangar.studio` deja en `dist/` una carpeta y un zip listos para subir. Lleva solo la página de las islas (como portada), el panel y la API; la biblioteca se queda fuera.

Con `--biblioteca` salen las ocho islas y se añaden las páginas de la biblioteca (`biblioteca.html`, `components.html` y las guías) en `dist/cosmos-biblioteca`. Las carpetas `data`, `public/assets/vault` y `public/assets/cosmos` se suben aparte.

- Cada persona empieza únicamente con su isla: sin mapa y sin las otras siete. Lo decide `data-solo` en la etiqueta `<html>`.
- Sin cuenta se puede probar: lo guardado vive en el navegador y, al crear la cuenta, se ofrece llevarlo a la isla.
- Los pasos de instalación van en `LEEME.txt`, dentro del paquete. Para actualizar, vuelve a generarlo y sube los archivos encima sin borrar `api/config.php`.

### Directamente en el navegador
También puedes abrir `index.html` o `components.html` directamente desde el explorador de archivos: `app.js`, `components.js` y `shell.js` incluyen datos e iconos de respaldo para funcionar de forma autónoma sin servidor ni conexión a internet.

---

## Estructura del proyecto

```text
Sangar-library-IA/
├── biblioteca.css               # Aspecto Cosmos de index.html y components.html; se carga la última
├── index.html                   # Suite de IA: Generador Vídeo, Hero Frames, Prompts UX/UI, Expresiones, Storyboards y Biblioteca
├── components.html              # Galería de Referencias UI y Prompts para Agentes de Código
├── cosmos.html / cosmos.css     # Cosmos 3D: página e interfaz
├── admin.html / admin.css       # Panel de administración
├── api/                         # Cuentas e islas: PHP + MySQL (schema.sql, config.example.php)
├── cosmos/                      # Código del mundo 3D (módulos ES, sin compilación)
│   ├── data.js                  # Lee data/*.json y guarda las ideas (localStorage: sangar_cosmos_ideas)
│   ├── cuenta.js                # Habla con api/: sesión y recursos de cada cuenta
│   ├── taller.js                # Entrar, crear cuenta y dar forma a la isla
│   ├── admin.js                 # Panel de administración
│   ├── dom.js                   # Ayudas mínimas de interfaz
│   ├── notion.js                # Sincroniza las ideas con Notion (solo en la página publicada en Claude)
│   ├── islands.js               # Las ocho islas: posición, cielo, colores y arquitectura
│   ├── kit.js                   # Material de tres tonos y piezas (arcos, escaleras, barcos…)
│   ├── sheets.js                # Láminas de los recursos
│   ├── world.js                 # Escena, cámara y punteros
│   └── main.js                  # Rutas, paneles, búsqueda e ideas
├── shell.js                     # Controlador compartido del App Shell (cabecera de cada sección, buscador, toasts, iconos)
├── app.js                       # Lógica del generador de prompts (vídeo, hero frames y UX/UI), módulos de estudio y favoritos
├── components.js                # Motor interactivo de demos UI (spotlight, tilt, scramble, magnetic, island, canvas)
├── styles.css                   # Estilos de la plataforma sobre los tokens --sg-* de public/assets/app.css
├── components.css               # Estilos de tarjetas showcase y demos interactivos
├── design.md                    # Sistema de diseño de referencia (Sangar Studio OS)
├── server.py                    # Servidor HTTP local en Python (puerto 3000)
├── package.json                 # Metadatos y scripts de arranque
├── README.md                    # Documentación principal en Markdown
├── readme.txt                   # Documentación en texto plano
├── public/                      # Activos de marca, fuentes y CSS base del sistema
│   └── assets/
│       ├── app.css              # Tokens --sg-*, tipografías @font-face y componentes base Sangar Studio OS
│       ├── membrete.css         # Estilos del visor de membretes/facturas
│       ├── membrete.js          # Lógica del visor de membretes
│       ├── fonts/               # StingerFit-Light.ttf y Raleway (Regular, SemiBold, Bold)
│       ├── logos/               # sangar-s-negro.svg, sangar-s-blanco.svg, sangar-lockup-negro.svg
│       └── vault/               # Bóveda local de activos descargados
│           ├── posters/         # 880 carátulas JPG en local
│           └── videos/          # 880 animaciones MP4 en local
├── data/                        # Conjuntos de datos JSON modulares
│   ├── after-effects-tools.json # Expresiones matemáticas de After Effects (7 scripts)
│   ├── ai-tools.json            # Directorio comparativo de herramientas IA (10 herramientas)
│   ├── animation-glossary.json  # Principios y glosario de Motion Graphics, Nielsen y WCAG (19 términos)
│   ├── hero-frames-generator.json # Presets y parámetros Midjourney/Flux (5 configuraciones)
│   ├── motion-generator.json    # Presets, estilos, dinámicas y motores (12 presets, 17 estilos, 9 motores)
│   ├── prompts-library.json     # Biblioteca de prompts curados listos para copiar (32 prompts)
│   ├── storyboard-templates.json# Plantillas de storyboards técnicos (5 estructuras)
│   ├── ui-components.json       # Galería de Referencias UI con código y prompts de agente (15 componentes)
│   ├── ux-ui-prompt-rules.json  # Framework de 8 capas, presets, heurísticas de Nielsen y WCAG 2.2 AA
│   ├── vault-components.json    # Bóveda Sangar Motion Vault (880 animaciones con rutas locales y prompts)
│   └── vault/                   # Archivos fuente de componentes
│       └── components/          # 880 carpetas con index.html, CSS y JS por componente
└── docs/                        # Guías técnicas de referencia
```
