# Guía de imagen y diseño – APP Clínica Bojanini

Documento para el diseñador de la APP. Reúne el manual de identidad corporativa (`recursos/identidad.pdf`) y los estilos reales del frontend web SGA Bojanini (`src/styles.scss` y componentes), para que la APP se vea y se sienta como la misma marca.

Fecha: 2026-11-24

---

## 1. Principios y personalidad de marca

La marca es el **Centro Dermatológico Bojanini** ("Hair and Skin Experts"). Su lenguaje visual es sencillo, elegante y clínico: mucho blanco, un azul-pizarra profundo para estructura, y el amarillo corporativo como único protagonista.

1. **Amarillo = acción y marca.** Solo para lo importante: botón principal, elemento activo, logo. Nunca como fondo de grandes bloques de texto.
2. **Sobrio y limpio.** Fondos claros, tarjetas blancas, bordes finos y sombras suaves; sin texturas ni fotos bajo el logo.
3. **Una acción principal por pantalla.** El resto va en versión secundaria (contorno) o terciaria (texto).
4. **Confianza clínica.** Tono profesional y cercano, en español, tratando al paciente de "usted".
5. **Consistencia ante todo.** Una misma cosa se ve igual en toda la APP: mismos radios, colores de estado e iconos.

La web usa Angular Material con tema propio; la APP debe parecer parte de la misma familia aunque use componentes nativos.

---

## 2. Paleta de colores

Los colores oficiales son amarillo, negro y rosa (manual, sección 04). La web añade un azul-pizarra para estructura, una escala de grises y colores de estado; la APP debe usar exactamente los mismos valores.

### 2.1 Colores de marca

| Token | Nombre | HEX | RGB | CMYK | Uso |
| --- | --- | --- | --- | --- | --- |
| primary | Amarillo Bojanini | #FFCF01 | 255, 207, 1 | 1, 17, 99, 0 | Botón principal, ítem activo, logo, indicadores clave |
| accent | Rosa Bojanini | #C02F86 | 192, 47, 134 | 24, 95, 10, 0 | Acentos, destacados, notificaciones, promociones |
| black | Negro | #000000 | 0, 0, 0 | 0, 0, 0, 100 | Logo en versión positiva y textos de máximo contraste |
| dark | Azul pizarra | #1E2A3B | 30, 42, 59 | — | Barra lateral, pantalla de carga, fondos oscuros, texto sobre amarillo |
| dark-2 | Azul pizarra claro | #2D3E54 | 45, 62, 84 | — | Segundo punto del degradado de fondos oscuros |

El manual fija amarillo y rosa con Pantone (amarillo Pantone P 7-8 U, rosa Pantone P 80-15 U) y no define el azul-pizarra; este último es una adopción del frontend web y se mantiene por continuidad.

### 2.2 Tonos de marca (100 / 80 / 60 / 40 / 20 %)

El manual pide variantes por porcentaje de tinta. Valores calculados sobre blanco:

| Tono | Amarillo | Rosa |
| --- | --- | --- |
| 100 % | #FFCF01 | #C02F86 |
| 80 % | #FFD934 | #CD599E |
| 60 % | #FFE267 | #D982B6 |
| 40 % | #FFEC99 | #E6ACCF |
| 20 % | #FFF5CC | #F2D5E7 |

Use el 20 % del amarillo para fondos suaves de resaltado y el 20 % del rosa para fondos de avisos de marca.

### 2.3 Neutros

| Token | HEX | Uso |
| --- | --- | --- |
| text-strong | #1A202C | Títulos y texto principal |
| text | #2D3748 | Texto de cuerpo |
| text-secondary | #4A5568 | Etiquetas, iconos, cabeceras de tabla |
| text-muted | #718096 | Ayudas, metadatos, subtítulos (no para texto esencial) |
| text-disabled | #A0AEC0 | Placeholders, estados vacíos, deshabilitado |
| border-strong | #CBD5E0 | Bordes de campos, scrollbar |
| border | #E2E8F0 | Divisores y bordes de tarjetas |
| surface-alt | #EDF2F7 | Fondos de filas, chips neutros |
| background | #F7FAFC | Fondo general de pantalla |
| surface | #FFFFFF | Tarjetas, diálogos, barra superior |

### 2.4 Colores de estado

Cada estado se usa en tres niveles: fondo suave, borde/icono y texto.

| Estado | Fondo suave | Borde | Icono / acento | Texto |
| --- | --- | --- | --- | --- |
| Éxito | #F0FFF4 (chip #C6F6D5) | #9AE6B4 | #38A169 | #276749 |
| Error | #FFF5F5 (chip #FED7D7) | #FEB2B2 | #E53E3E | #C53030 |
| Advertencia | #FFFAF0 (chip #FEEBC8) | #FBD38D | #DD6B20 | #C05621 / #7B341E |
| Información | #EBF8FF (chip #BEE3F8) | #90CDF4 | #3182CE | #2B6CB0 / #2C5282 |
| Especial (códigos, kits, firmas) | #FAF5FF (chip #E9D8FD) | #D6BCFA | #6B46C1 | #553C9A |
| Atención / kit | #FEF3C7 | #FBD38D | — | #92400E |

El rosa de marca (#C02F86) **no** es color de estado: no se usa para error ni advertencia, para que "rosa" siga significando marca.

### 2.5 Reglas de uso y contraste

- **Sobre amarillo, siempre texto oscuro** (#1E2A3B o negro): contraste cercano a 10:1. Blanco sobre amarillo da solo 1,5:1 y está prohibido.
- **Sobre fondo oscuro (#1E2A3B):** amarillo para lo activo, blanco para títulos, #CBD5E0 para texto normal y blanco al 40-60 % de opacidad para texto secundario.
- **Rosa #C02F86 sobre blanco** da unos 5,3:1: válido para texto y enlaces destacados; sobre fondos oscuros use sus tonos de 60 % o menos.
- Proporción orientativa por pantalla: 70 % blancos y grises, 20 % azul-pizarra, 8 % amarillo, 2 % rosa.
- Degradados permitidos: el de fondo oscuro (135°, #1E2A3B → #2D3E54 → #1E2A3B) y uno amarillo sutil (135°, #FFCF01 → #FFD633) en iconos o avatares.

### 2.6 Modo oscuro (opcional)

La web lo contempla pero no lo tiene terminado. Si la APP lo ofrece, parta de: fondo #1A202C, superficie #2D3748, bordes #4A5568, texto #F7FAFC, y mantenga amarillo y rosa sin cambios.

> **Aviso para el equipo:** los archivos `src/styles/_variables.scss` y `_themes.scss` del frontend tienen un error de generación (dark, gray, light-gray, success e info aparecen como #FFCF01 y warning como #C02F86). No son fuente válida; la fuente real es `src/styles.scss`, los componentes y esta guía.

---

## 3. Tipografía

**Familia corporativa: Gotham**, limitada por el manual a 4 pesos: Thin, Light, Medium y Bold (en el PDF también aparece Book como peso de texto).

- La web declara Gotham pero **no la carga**: hoy se ve con la fuente del sistema (`-apple-system, Segoe UI, Roboto, Helvetica, Arial`). La APP debe incluir Gotham con licencia embebida; la fuente del sistema solo es respaldo.
- **Monoespaciada** (`Consolas, Monaco, monospace`) solo para códigos, SKU y referencias de producto.

### 3.1 Escala sugerida

| Rol | Tamaño | Peso | Notas |
| --- | --- | --- | --- |
| Título de pantalla | 24 px (1,5 rem) | Bold 700 | Una por pantalla |
| Título de sección / tarjeta | 18-20 px | Bold / Medium 600 | |
| Subtítulo de marca | 12-13 px | Medium | MAYÚSCULAS, tracking +0,08 em, gris #718096 |
| Cuerpo | 16 px (1 rem), interlineado 1,5 | Book 400 | Mínimo 14 px en móvil |
| Cuerpo denso (tablas, listas) | 13-14 px | 400 / 500 | |
| Etiqueta, ayuda, metadato | 12 px | 400 / 500 | Nunca menos de 11 px |
| Chips y badges | 11-12 px | Bold 700 | MAYÚSCULAS, tracking +0,03 em |
| Botones | 14 px | Medium 600 | Sin mayúsculas forzadas |

Escala base del frontend: 12 / 14 / 16 / 18 / 20 / 24 / 30 / 36 px. Los pesos más usados en la web son 600 y 700.

---

## 4. Espaciado, forma y profundidad

### 4.1 Espaciado (base 8 px)

| Token | Valor | Uso |
| --- | --- | --- |
| xs | 4 px | Separación entre icono y texto pequeño |
| sm | 8 px | Entre elementos relacionados |
| md | 16 px | Padding estándar de tarjeta y pantalla |
| lg | 24 px | Entre secciones |
| xl | 32 px | Márgenes amplios |
| 2xl / 3xl | 48 / 64 px | Cabeceras y pantallas vacías |

### 4.2 Bordes y radios

| Elemento | Radio |
| --- | --- |
| Códigos, checkboxes, scrollbar | 4 px |
| Botones, ítems de menú, campos, tarjetas | 8 px |
| Diálogos y hojas modales | 12 px |
| Tarjeta de login / hojas grandes | 16 px |
| Chips, badges de estado, contadores | Pill (9999 px) |
| Logo circular, avatares | 50 % |

Borde estándar: 1 px #E2E8F0. Borde de énfasis: 2 px.

### 4.3 Sombras

| Nivel | Valor | Uso |
| --- | --- | --- |
| xs | 0 1px 2px rgba(0,0,0,.05) | Campos |
| sm | 0 1px 3px rgba(0,0,0,.1) | Barra superior, tarjetas |
| md | 0 4px 6px -1px rgba(0,0,0,.1) | Elementos elevados |
| lg | 0 10px 15px -3px rgba(0,0,0,.1) | Menús desplegables |
| xl | 0 20px 25px -5px rgba(0,0,0,.1) | Diálogos |
| Marca | 0 4px 15px rgba(255,207,1,.4) | Resplandor bajo el logo amarillo |

### 4.4 Rejilla y adaptabilidad

- Breakpoints de la web: 480 / 768 / 1024 / 1440 / 1920 px. En móvil, diseñar a 360-390 px de ancho.
- Estructura web: barra lateral de 240 px (64 px colapsada), barra superior de 64 px. En la APP se traduce a barra superior + navegación inferior.
- Formularios en dos columnas en escritorio; **una sola columna en móvil**.

### 4.5 Movimiento

- Transiciones: 150 ms (hover/pulsación), 200 ms (estándar), 300 ms (paneles). Curva ease-in-out.
- La pantalla de carga usa un pulso suave (escala 1 → 1,05, 1,5 s). No usar animaciones largas ni llamativas.
- Respetar "reducir movimiento" del sistema.

### 4.6 Iconografía

- **Material Icons** (familia redondeada o rellena, trazo uniforme), 24 px por defecto; 18 px en acciones compactas.
- Color: #4A5568 en reposo; sobre amarillo, #1E2A3B; en estados, el color de icono de la tabla 2.4.
- Un icono nunca va solo si su significado no es obvio: acompañar con texto o etiqueta accesible.

---

## 5. Logotipo (reglas del manual)

El logo combina un recuadro geométrico y el slogan; **su relación es fija**.

- Versiones: A, B, C y D, con medidas mínimas de 4 × 1,22 cm, 3 × 0,85 cm, 3 × 0,85 cm y 1 × 1 cm. En pantalla, no bajar de 120 px de ancho para la versión completa y 32 px para el isotipo.
- Hay versiones positiva y en negativo (sobre fondo oscuro o amarillo).
- Respetar siempre el **área de seguridad** alrededor del logo.
- **Prohibido:** estirarlo o comprimirlo, rehacerlo con otra tipografía, cambiar su color, alterar grosores o espacios, usarlo dentro de un texto, usarlo sin el slogan, aplicarle efectos, colocarlo sobre fotografía o textura.
- La web usa hoy un círculo amarillo con "SGA" solo como marcador provisional (pantalla de carga y login). **La APP debe usar el logo oficial**, no ese círculo.
- Icono de la APP y splash: fondo #FFCF01 con isotipo oscuro, o fondo #1E2A3B con isotipo amarillo.

---

## 6. Componentes

Basados en Angular Material con los colores de marca (primario ámbar #FFCF01, acento rosa, aviso rojo).

### 6.1 Botones

| Tipo | Estilo | Uso |
| --- | --- | --- |
| Principal | Fondo #FFCF01, texto #1E2A3B, radio 8 px, peso 600 | Una por pantalla (Guardar, Agendar, Confirmar) |
| Secundario | Contorno 1 px #CBD5E0 o #1E2A3B, texto #1E2A3B | Acciones alternativas |
| Terciario | Solo texto, #4A5568 | Cancelar, Ver más |
| Destructivo | Texto o contorno #C53030; relleno #C53030 con texto blanco solo en confirmación | Eliminar, cancelar cita |
| Icono | 32-40 px, icono 18-24 px | Acciones en filas |

Altura táctil mínima 44-48 px. Estados: hover (fondo +12 % amarillo), pulsado (tono 80 %), deshabilitado (#EDF2F7 con texto #A0AEC0), cargando (spinner dentro del botón, sin cambiar su ancho).

### 6.2 Formularios

- Campos con borde 1 px #CBD5E0, radio 8 px, etiqueta flotante, altura 48-56 px.
- Foco: borde 2 px en #1E2A3B con anillo amarillo (#FFCF01 al 40 %).
- Error: borde #C53030 y mensaje de 12 px en #C53030 bajo el campo, con icono.
- Ayuda: 12 px #718096. Campo obligatorio marcado con asterisco y explicado.
- Selectores de fecha, listas y buscadores con panel de opciones; en opciones largas, el texto se parte en varias líneas (no se recorta).
- Firma digital: lienzo con borde punteado, botones Borrar / Guardar.

### 6.3 Tarjetas y listas

- Fondo blanco, borde 1 px #E2E8F0, radio 8-12 px, sombra sm, padding 16 px.
- Título 16-18 px bold, metadatos 12-13 px #718096.
- En móvil, las tablas de la web pasan a **lista de tarjetas** con 2-3 datos clave y chip de estado.

### 6.4 Tablas (web) y listados

- Cabecera #F7FAFC, texto #4A5568 700 12 px, filas 48 px, divisor #E2E8F0.
- Columna de acciones compacta con iconos de 18 px.

### 6.5 Chips y badges de estado

Pill, 11-12 px, peso 700, fondo suave y texto oscuro del mismo estado (ver tabla 2.4). Ejemplos: Confirmada (éxito), Pendiente (advertencia), Cancelada (error), En proceso (información). El estado nunca depende solo del color: incluir texto o icono.

### 6.6 Navegación

- **Web:** barra lateral #1E2A3B; ítem activo con fondo #FFCF01 y texto #1E2A3B (peso 600); hover amarillo al 12 %; texto de ítems #CBD5E0.
- **APP (recomendado):** barra inferior blanca con 4-5 destinos; activo en #1E2A3B con indicador amarillo; barra superior blanca de 56-64 px con borde inferior #E2E8F0.

### 6.7 Diálogos y hojas modales

- Radio 12 px, fondo blanco, título 18 px, botones al pie alineados a la derecha (en móvil, a todo el ancho y apilados, principal arriba).
- Fondo atenuado rgba(0,0,0,.4). Confirmaciones destructivas piden confirmación explícita.

### 6.8 Mensajes y notificaciones

- **Snackbar / toast:** fondo #1E2A3B con texto blanco (éxito), #DD6B20 (advertencia), #C53030 (error). Duración 4 s; los errores permanecen hasta cerrarse.
- **Alerta en línea:** fondo suave + borde + icono del estado, radio 8 px (ejemplo: error de login #FFF5F5, borde #FED7D7, texto #C53030).
- **Contador de notificaciones:** círculo o pill, fondo #FC8181 (web) o rosa #C02F86 (recomendado en la APP), texto blanco 11 px bold.

### 6.9 Pantallas clave

- **Carga (splash):** fondo #1E2A3B, logo amarillo con pulso suave, texto blanco al 60 %.
- **Login:** fondo degradado oscuro, tarjeta blanca de 420 px máx., radio 16 px, logo centrado, un solo botón principal.
- **Estados vacíos:** icono grande (48 px) #A0AEC0, mensaje breve y una acción.
- **Cargando:** esqueletos grises (#EDF2F7) en vez de pantallas en blanco; spinner solo para acciones puntuales.

---

## 7. Accesibilidad y contenido

- Contraste mínimo WCAG AA: 4,5:1 en texto normal, 3:1 en texto grande (≥ 18 px o 14 px bold) e iconos.
- Áreas táctiles mínimas de 44 × 44 pt, con 8 px entre ellas.
- Soporte de tamaño de texto del sistema hasta 200 % sin romper la maquetación.
- Todos los iconos y botones solo-icono llevan etiqueta accesible; las imágenes, texto alternativo.
- Foco visible y orden lógico para lector de pantalla y teclado.
- No transmitir información solo con color.

### 7.1 Tono y redacción

- Español neutro, trato de "usted", frases cortas y verbos de acción ("Agendar cita", "Ver resultados").
- Fechas DD/MM/AAAA y hora de 12 h con a. m./p. m.; moneda COP con separador de miles ($1.250.000).
- Mensajes de error que expliquen qué pasó y cómo seguir; nunca mostrar códigos técnicos al paciente.
- Datos de salud: mostrar solo lo necesario en pantalla, ocultar contenido sensible en notificaciones y en vista previa de apps recientes.

---

## 8. Recomendaciones específicas para la APP

1. **Prioridad móvil:** diseñar primero a 360-390 px; probar en iOS y Android con las convenciones de cada plataforma (gestos de retroceso, barras del sistema) sin alterar colores ni tipografía de marca.
2. **Entregables del diseñador:** sistema de diseño en Figma con tokens (color, tipografía, espaciado, radios, sombras), librería de componentes con todos sus estados, flujos principales y prototipo navegable.
3. **Tokens como fuente única:** exportar los tokens de este documento a JSON/Style Dictionary para que desarrollo y diseño usen los mismos valores (y corregir los archivos `_variables.scss` y `_themes.scss` de la web).
4. **Activos:** logo en SVG (positivo y negativo), icono de la APP (1024 × 1024, sin transparencia), splash, tipografía Gotham con licencia de uso en apps y favicon.
5. **Material de la clínica:** el manual incluye papelería (tarjetas, hoja membretada, formatos de valoración y presupuesto, bolsa de producto) y rotulación; la APP debe verse coherente con ellos, especialmente en formularios de valoración y documentos descargables o enviados por correo.
6. **Contenido pendiente de definir con la clínica:** ilustraciones o fotografía (estilo, tratamiento de imágenes de pacientes con consentimiento), tono de las notificaciones push y si habrá modo oscuro.
