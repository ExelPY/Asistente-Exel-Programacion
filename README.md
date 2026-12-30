# Exel — Tutor de Programación en Python y C

**Exel** es una aplicación web interactiva diseñada para ayudar a estudiantes hispanohablantes a aprender y practicar programación en **Python** y **C**. Incluye un chat tutor impulsado por IA (Groq API), un analizador de código básico + revisión con IA, ejercicios interactivos, machetes de referencia, estadísticas de uso y una mascota animada (un capibara).

La aplicación está estructurada como un monorepo con un **frontend estático** y un **Cloudflare Worker** que actúa como proxy seguro para proteger la clave de la API de Groq (`GROQ_API_KEY`).

---

## 📁 Estructura del proyecto

```text
Exel/
├── frontend/
│   ├── index.html      # Interfaz principal de Exel
│   ├── styles.css      # Estilos y temas (claro / oscuro)
│   └── app.js          # Lógica del chat, analizador, ejercicios y mascota
├── worker/
│   ├── worker.js       # Proxy seguro hacia la API de Groq (CORS + fallback)
│   └── wrangler.toml   # Configuración de despliegue de Cloudflare Workers
├── .gitignore
└── README.md
```

---

## ⚙️ Arquitectura y seguridad

* **Sin credenciales en el cliente:** `frontend/app.js` no contiene ninguna API key ni envía encabezados `Authorization`.
* **Proxy en Cloudflare Workers:** las peticiones del navegador se envían a `https://<tu-worker>.workers.dev/api/chat`, donde el Worker inyecta el secreto cifrado **`GROQ_API_KEY`**.
* **Fallback automático de modelos:** si un modelo alcanza el límite de peticiones (`429`) o no está disponible (`503`/`404`), el Worker intenta automáticamente con el siguiente modelo permitido.
* **Control de CORS:** el Worker solo acepta peticiones desde los orígenes declarados en `ALLOWED_ORIGINS`.

---

## 🚀 Puesta en marcha

### 1. Clonar el repositorio

```bash
git clone https://github.com/TU_USUARIO/Exel-Web-Worker.git
cd Exel-Web-Worker
```

### 2. Desplegar el Cloudflare Worker

1. Entra a la carpeta del Worker:
   ```bash
   cd worker
   ```
2. Inicia sesión en Cloudflare:
   ```bash
   npx wrangler login
   ```
3. Carga tu clave de Groq como secreto cifrado (reemplaza la clave si alguna vez estuvo expuesta):
   ```bash
   npx wrangler secret put GROQ_API_KEY
   ```
   *(También puedes cargarlo desde el panel web en **Workers & Pages → tu Worker → Settings → Variables and Secrets → Add → Secret**).*
4. Despliega el Worker:
   ```bash
   npx wrangler deploy
   ```
5. Copia la URL que te devuelva Cloudflare (por ejemplo, `https://exel-groq-worker.<subdominio>.workers.dev`).

### 3. Configurar el Frontend

1. Abre `frontend/app.js` y actualiza `GROQ.url` con la URL real de tu Worker:
   ```js
   const GROQ = {
     url: 'https://exel-groq-worker.<subdominio>.workers.dev/api/chat',
     models: ['openai/gpt-oss-20b', 'openai/gpt-oss-120b', 'qwen/qwen3.8-27b']
   };
   ```
2. Publica la carpeta `frontend/` en **Cloudflare Pages** (conectado a GitHub con *Build output directory* = `frontend`), **GitHub Pages**, o subiendo los archivos estáticos.

### 4. Autorizar el dominio en CORS

1. Abre `worker/worker.js` y agrega la URL exacta donde quedó alojado tu frontend (sin barra `/` al final) dentro de `ALLOWED_ORIGINS`:
   ```js
   const ALLOWED_ORIGINS = [
     'https://tu-proyecto.pages.dev',
     'http://localhost:5500',
     'http://127.0.0.1:5500'
   ];
   ```
2. Vuelve a desplegar el Worker (`npx wrangler deploy`) para aplicar el cambio.

---

## 🧪 Pruebas locales

Para probar el Worker en tu computadora sin exponer tu clave:

1. Crea un archivo `.dev.vars` dentro de `worker/` (ya está incluido en `.gitignore`):
   ```env
   GROQ_API_KEY=gsk_tu_clave_aqui
   ```
2. Levanta el Worker localmente con `npx wrangler dev`.
3. Abre `frontend/index.html` con un servidor local (por ejemplo, Live Server en `http://localhost:5500`).

---

## ✨ Funcionalidades principales

* **Chat tutor con IA:** respuestas en español rioplatense breve con formato Markdown seguro y bloques de código copiables.
* **Análisis de código (Python y C):** detección estática básica de errores comunes + revisión profunda con Groq.
* **Ejercicios interactivos:** módulos por lenguaje con seguimiento de progreso y desafíos para practicar en el analizador.
* **Machetes de referencia:** fragmentos listos para copiar o probar directamente.
* **Estadísticas e historial:** actividad diaria, contadores de uso y exportación de conversaciones a `.txt`.
* **Personalización:** tema claro/oscuro, animaciones pausables y mascota capibara interactiva.