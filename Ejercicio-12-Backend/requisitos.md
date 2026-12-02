# Ejercicio 12 — Express con Librerías y Arquitectura

En el ejercicio anterior toda la lógica vivía junta en `index.js`. Eso funciona para proyectos pequeños, pero a medida que la app crece se vuelve difícil de leer, mantener y escalar. En este ejercicio vas a separar las responsabilidades en capas e integrar librerías externas para resolver casos de uso reales: envío de emails, generación de archivos CSV y generación de PDFs.

---

## CommonJS vs ES Modules

Hasta ahora usaste CommonJS — el sistema de módulos original de Node.js. En este ejercicio vas a usar **ES Modules**, el estándar moderno de JavaScript que ya conocés del browser y de React.

|  | CommonJS | ES Modules |
| :---- | :---- | :---- |
| **Importar** | `const x = require('./x')` | `import x from './x'` |
| **Exportar** | `module.exports = { x }` | `export default x` / `export { x }` |
| **Activación** | Por defecto en Node | Requiere `"type": "module"` en `package.json` |
| **Ejecución** | Síncrona | Asíncrona (los módulos se resuelven antes de ejecutar) |
| **`__dirname`** | Disponible automáticamente | No existe — hay que reemplazarlo |

Para activar ES Modules en Node, agregá esta línea en tu `package.json`:

```json
"type": "module"
```

### El reemplazo de `__dirname`

En ES Modules `__dirname` y `__filename` no están disponibles. Para reemplazarlos:

```js
import { fileURLToPath } from 'url'
import { dirname }       from 'path'

const __filename = fileURLToPath(import.meta.url)
const __dirname  = dirname(__filename)
```

> 💡 `import.meta.url` es una variable especial disponible en ES Modules que contiene la URL del archivo actual. `fileURLToPath` la convierte a una ruta del sistema de archivos, y `dirname` extrae el directorio. El resultado es exactamente lo mismo que el `__dirname` de CommonJS.

---

## Arquitectura: routes y controllers

Antes de escribir código, entendé por qué separamos en capas:

**Sin separación** — todo en `index.js`:

```
Petición → index.js (define la ruta Y ejecuta toda la lógica)
```

**Con separación**:

```
Petición → Route (recibe y delega) → Controller (ejecuta la lógica)
```

La **ruta** solo sabe que existe un endpoint y a qué controller derivarlo. No sabe nada de la lógica de negocio.

El **controller** contiene toda la lógica: valida los datos, llama a los servicios necesarios y arma la respuesta. No sabe nada de las rutas.

La ventaja concreta: si mañana necesitás cambiar cómo se genera el PDF, tocás solo el controller. Si necesitás cambiar la URL de la ruta, tocás solo el archivo de rutas. Cada parte tiene una única responsabilidad.

---

## Configuración del proyecto

### 1\. Crear el proyecto

```sh
mkdir express-librerias
cd express-librerias
npm init -y
```

### 2\. Activar ES Modules

En `package.json`, agregá `"type": "module"` junto a los scripts:

```json
{
  "type": "module",
  "scripts": {
    "start": "node index.js",
    "dev":   "nodemon index.js"
  }
}
```

### 3\. Instalar dependencias

```sh
npm install express cors dotenv nodemailer pdfkit express-rate-limit
npm install -D nodemon
```

&nbsp;

| Paquete | Para qué sirve |
| :---- | :---- |
| `nodemailer` | Envío de emails desde Node |
| `pdfkit` | Generación de archivos PDF |
| `cors` | Permite peticiones desde otros orígenes |
| `dotenv` | Variables de entorno |
| `express-rate-limit` | Limitar la cantidad de peticiones por IP |
| `nodemon` | Reinicio automático en desarrollo |

> 💡 Para el CSV no necesitamos ninguna librería extra — lo vamos a generar con strings y el módulo nativo `fs`. Vas a ver que no es magia: un CSV es simplemente texto con un formato específico.

### 4\. Crear el `.env`

```
PORT=3000

# Nodemailer — completá con tus credenciales de Mailtrap
MAIL_HOST=sandbox.smtp.mailtrap.io
MAIL_PORT=2525
MAIL_USER=tu_usuario_de_mailtrap
MAIL_PASS=tu_password_de_mailtrap
MAIL_FROM=noreply@miapp.com
```

### 5\. Crear el `.gitignore`

```
node_modules/
.env
```

---

## Configurar Mailtrap

Mailtrap es un servidor SMTP de prueba — los emails que enviés no llegan a ningún destinatario real, pero podés verlos en su bandeja de entrada virtual. Es ideal para desarrollo.

1. Creá una cuenta gratuita en [https\://mailtrap.io](https://mailtrap.io)  
2. Entrá a **Email Testing → Inboxes → Mi Inbox → SMTP Settings**  
3. Seleccioná **Nodemailer** en el dropdown de integrations  
4. Copiá las credenciales (`host`, `port`, `user`, `pass`) y pegálas en tu `.env`

---

## Estructura de archivos

```
├── index.js
├── .env
├── .gitignore
├── data/
│   └── productos.js
├── generated/          ← los reportes guardados van acá (agregalo al .gitignore)
├── routes/
│   ├── email.routes.js
│   └── reports.routes.js
└── controllers/
    ├── email.controller.js
    └── reports.controller.js
```

Agregá `generated/` al `.gitignore` — esa carpeta es un artefacto del servidor, no código fuente:

```
node_modules/
.env
generated/
```

---

## Datos

Creá un archivo `data/productos.js` y exportá el array desde ahí para importarlo donde lo necesites:

```js
export const productos = [
  { id: 1, nombre: "Teclado mecánico",  categoria: "Periféricos", precio: 85000,  stock: 12 },
  { id: 2, nombre: "Monitor 27\"",       categoria: "Pantallas",   precio: 320000, stock: 5  },
  { id: 3, nombre: "Mouse inalámbrico", categoria: "Periféricos", precio: 45000,  stock: 30 },
  { id: 4, nombre: "Webcam HD",         categoria: "Accesorios",  precio: 62000,  stock: 8  },
  { id: 5, nombre: "Auriculares",       categoria: "Audio",       precio: 95000,  stock: 15 },
]
```

---

## Códigos de estado HTTP

Los mismos del ejercicio anterior. Elegí el correcto para cada situación:

| Código | Nombre | Cuándo usarlo |
| :---- | :---- | :---- |
| `200` | OK | Operación exitosa |
| `201` | Created | Recurso creado exitosamente |
| `400` | Bad Request | Datos faltantes o mal formados |
| `404` | Not Found | El recurso solicitado no existe |
| `500` | Internal Server Error | Error inesperado del servidor |

---

## Tareas

### Tarea 1 — Armar la estructura base

Creá las carpetas `routes/`, `controllers/` y `data/` con sus archivos según la estructura definida arriba.

En `index.js` configurá el servidor, cargá los middlewares y montá las rutas usando ES Modules:

```js
import 'dotenv/config'
import express    from 'express'
import cors       from 'cors'
import emailRoutes   from './routes/email.routes.js'
import reportsRoutes from './routes/reports.routes.js'

const app  = express()
const PORT = process.env.PORT || 3000

app.use(express.json())
app.use(cors())

app.use('/email',   emailRoutes)
app.use('/reports', reportsRoutes)

app.listen(PORT, () => console.log(`Servidor corriendo en http://localhost:${PORT}`))
```

> 💡 Con ES Modules, `dotenv` se carga con `import 'dotenv/config'` en lugar de `require('dotenv').config()`. El efecto es el mismo — las variables del `.env` quedan disponibles en `process.env` antes de que se ejecute el resto del código.

> 💡 Al importar archivos propios con ES Modules **siempre tenés que incluir la extensión** `.js`. En CommonJS podías omitirla — en ES Modules es obligatoria. `import x from './routes/email.routes'` va a fallar; `import x from './routes/email.routes.js'` funciona.

Al montar una ruta con `app.use('/email', emailRoutes)`, todos los endpoints definidos dentro de `email.routes.js` van a tener el prefijo `/email`. Si dentro del archivo de rutas definís `router.post('/send', ...)`, la URL completa queda `/email/send`.

---

### Tarea 2 — Envío de emails con Nodemailer

#### `routes/email.routes.js`

```js
import express         from 'express'
import emailController from '../controllers/email.controller.js'

const router = express.Router()

router.post('/send', emailController.sendEmail)

export default router
```

#### `controllers/email.controller.js`

Creá la función `sendEmail` que:

1. Reciba del body: `to`, `subject` y `body`  
2. Valide que los tres campos estén presentes — si falta alguno respondé con el código correcto y un mensaje descriptivo  
3. Cree un **transporter** de Nodemailer con las credenciales del `.env`:

```js
import nodemailer from 'nodemailer'

const transporter = nodemailer.createTransport({
  host: process.env.MAIL_HOST,
  port: process.env.MAIL_PORT,
  auth: {
    user: process.env.MAIL_USER,
    pass: process.env.MAIL_PASS,
  }
})
```

4. Enviá el email con `transporter.sendMail()` usando los datos del body  
5. Si se envió correctamente, respondé con el código adecuado y un mensaje de confirmación  
6. Si hubo un error, capturalo y respondé con el código de error correspondiente

Al final exportá el controller:

```js
export default { sendEmail }
```

> 💡 `transporter.sendMail()` es asíncrono — usá `async/await` y un bloque `try/catch` para manejar el éxito y el error. El `catch` recibe el error como parámetro y podés loguearlo en consola para depurar.

**Probalo en Postman:**

```json
POST http://localhost:3000/email/send

{
  "to": "destinatario@ejemplo.com",
  "subject": "Prueba desde Node",
  "body": "Este email fue enviado desde mi primera API con Nodemailer"
}
```

Verificá en tu bandeja de Mailtrap que el email llegó.

> #### ¿Cómo sería en producción?

> Mailtrap es solo para desarrollo — los emails nunca salen al mundo real. En un sistema productivo simplemente cambiás las credenciales del transporter en el `.env` por las de un servicio real. La lógica del controller no cambia en absoluto.

| Servicio | Cuándo usarlo |
| :---- | :---- |
| **Gmail** | Proyectos personales o internos. Necesitás generar una "contraseña de aplicación" en la configuración de seguridad de Google. Tiene límite de envíos diarios. |
| **SendGrid** | El más usado en producción. Tiene plan gratuito generoso, métricas de apertura y rebote, y buena reputación de entrega. |
| **Resend** | Moderno, muy fácil de configurar, orientado a developers. Buena opción para proyectos nuevos. |
| **Amazon SES** | El más barato a escala. Requiere más configuración inicial pero es el estándar en sistemas de alto volumen. |

> En todos los casos el cambio es solo en el `.env` — el host, port, user y pass cambian según el servicio. El resto del código queda igual.

---

### Tarea 3 — Generación de CSV

Un archivo CSV (*Comma Separated Values*) es texto plano donde cada línea es un registro y cada columna está separada por comas. La primera línea suele ser el encabezado:

```
id,nombre,categoria,precio,stock
1,Teclado mecánico,Periféricos,85000,12
2,Monitor 27",Pantallas,320000,5
```

#### `routes/reports.routes.js`

```js
import express           from 'express'
import reportsController from '../controllers/reports.controller.js'

const router = express.Router()

router.get('/csv',     reportsController.generateCSV)
router.get('/csv/:id', reportsController.getCSV)
router.get('/pdf',     reportsController.generatePDF)

export default router
```

#### `controllers/reports.controller.js` — función `generateCSV`

Importá el array de productos y creá la función que genere el CSV y lo devuelva como archivo descargable:

```js
import { productos } from '../data/productos.js'
```

Para construir el CSV:

- La primera línea son los encabezados — las claves del objeto (`id`, `nombre`, `categoria`, `precio`, `stock`)  
- Las líneas siguientes son los valores de cada producto, separados por comas  
- Pensá en qué métodos de array podés usar para construir cada línea a partir de un objeto

Una vez generado el contenido, **guardalo en disco** antes de enviarlo. El objetivo es poder volver a descargarlo más tarde sin regenerarlo:

- Generá un ID único para el archivo. `Math.random().toString(36).slice(2, 9)` produce algo como `"a3k9f2z"` — corto y suficiente para este ejercicio  
- Calculá la ruta completa a la carpeta `generated/` usando el reemplazo de `__dirname` que viste al principio  
- Asegurate de que la carpeta exista antes de escribir — `fs.mkdirSync(ruta, { recursive: true })` la crea solo si no existe, sin error si ya existe  
- Guardá el archivo con `fs.writeFileSync(rutaCompleta, contenidoCSV)`  
- Para que el cliente sepa el ID del reporte que se generó, incluilo como header en la respuesta: `res.setHeader('X-Report-Id', id)`

Para que Postman o el browser reciban el archivo como descarga, configurá estos headers antes de enviar:

```js
res.setHeader('Content-Type', 'text/csv')
res.setHeader('Content-Disposition', 'attachment; filename="productos.csv"')
```

Luego enviá el contenido con `res.send(contenidoCSV)`.

> 💡 `Object.keys(obj)` devuelve un array con las claves del objeto. `Object.values(obj)` devuelve un array con los valores. Combinados con `.join(',')` y `.join('\n')` tenés todo lo que necesitás para armar el CSV sin ninguna librería.

> 💡 Los headers propios de la aplicación se nombran con el prefijo `X-` por convención. `X-Report-Id` es un header custom — no está definido en ningún estándar, pero es una práctica común para pasar metadatos que no encajan en el body de la respuesta.

**Probalo en Postman:**

```
GET http://localhost:3000/reports/csv
```

Postman debería mostrarte el texto del CSV y en la sección **Headers** de la respuesta vas a ver `X-Report-Id` con el ID generado. Copiá ese ID — lo vas a usar en la siguiente ruta.

#### Función `getCSV` — recuperar un reporte ya generado

Creá la función `getCSV` que reciba el `id` desde los parámetros de la URL y devuelva el archivo CSV correspondiente:

1. Calculá la ruta completa al archivo en `generated/` usando el `id` recibido  
2. Verificá si el archivo existe — `fs.existsSync(ruta)` devuelve `true` o `false` sin lanzar excepciones  
3. Si no existe, respondé con el código de "no encontrado" y un mensaje descriptivo  
4. Si existe, leé el contenido con `fs.readFileSync(ruta, 'utf-8')`, configurá los headers de descarga y enviá el archivo

> 💡 El nombre del archivo en `generated/` lo armaste así: `productos-${id}.csv`. Para reconstruir la ruta desde el `id` que llega por parámetro, usás exactamente la misma lógica. La consistencia en los nombres es lo que hace posible recuperar el archivo.

**Probalo en Postman:**

```
GET http://localhost:3000/reports/csv/a3k9f2z
```

Reemplazá `a3k9f2z` por el ID que te devolvió la ruta anterior. Deberías recibir el mismo CSV. Probá también con un ID inventado y verificá que la respuesta sea un error descriptivo.

---

### Tarea 4 — Generación de PDF con PDFKit

PDFKit te permite crear documentos PDF programáticamente — definís el contenido, los estilos y la posición de cada elemento, y la librería genera el binario.

#### `controllers/reports.controller.js` — función `generatePDF`

Importá PDFKit y el array de productos:

```js
import PDFDocument from 'pdfkit'
import { productos } from '../data/productos.js'
```

Creá la función que genere el PDF. Para enviar el PDF como respuesta sin guardarlo en disco, "pipeealo" directamente a `res`:

```js
const doc = new PDFDocument()

res.setHeader('Content-Type', 'application/pdf')
res.setHeader('Content-Disposition', 'attachment; filename="productos.pdf"')

doc.pipe(res)

doc.fontSize(20).text('Lista de Productos', { align: 'center' })
doc.moveDown()

productos.forEach(p => {
  doc.fontSize(12).text(`${p.nombre} — $${p.precio} — Stock: ${p.stock}`)
})

doc.end()
```

> 💡 `doc.pipe(res)` conecta el stream del PDF directamente con la respuesta HTTP. El PDF se va escribiendo y enviando al mismo tiempo, sin necesidad de guardarlo en un archivo temporal. `doc.end()` le indica a PDFKit que terminó de escribir — recién ahí se cierra el stream y el cliente recibe el archivo completo.

**Probalo en Postman:**

```
GET http://localhost:3000/reports/pdf
```

Hacé clic en **Save Response → Save to a file**, guardalo como `productos.pdf` y abrilo para verificar el resultado.

---

### ¿Cómo recibirías el PDF desde un frontend?

Cuando el backend responde con un archivo binario como un PDF, no podés manejarlo como un JSON normal. En el frontend necesitás decirle a `fetch` que espere un **Blob** — un objeto que representa datos binarios crudos — y luego crear una URL temporal para descargarlo o mostrarlo.

```js
const response = await fetch('http://localhost:3000/reports/pdf')

// Convertí la respuesta a Blob (datos binarios)
const blob = await response.blob()

// Creá una URL temporal que apunte a ese Blob en memoria
const url = URL.createObjectURL(blob)

// Opción A: abrir el PDF en una nueva pestaña
window.open(url)

// Opción B: forzar la descarga
const link = document.createElement('a')
link.href     = url
link.download = 'productos.pdf'
link.click()

// Liberar la URL temporal cuando ya no la necesitás
URL.revokeObjectURL(url)
```

> 💡 `URL.createObjectURL(blob)` crea una URL del tipo `blob:http://localhost:3000/abc123` que vive en la memoria del browser. Es temporal — deja de ser válida cuando cerrás la pestaña o cuando llamás a `URL.revokeObjectURL()`. Siempre liberala después de usarla para no generar pérdidas de memoria.

> 💡 Lo mismo aplica para el CSV — el proceso es idéntico, solo cambia el nombre del archivo en `link.download`. Esta es la forma estándar de manejar cualquier descarga de archivo binario desde un frontend.

---

### Tarea 5 — Rate limiting

Hasta ahora el servidor responde a cualquier cantidad de peticiones sin ningún límite. Eso puede ser un problema serio en producción.

Imaginá estos escenarios:

- Un usuario con un script hace 10.000 peticiones por minuto al endpoint de generación de PDF, consumiendo toda la CPU del servidor y dejándolo sin responder para el resto  
- Un atacante prueba combinaciones de contraseñas contra tu endpoint de login de forma automática (*brute force*)  
- Un error en el frontend de un cliente genera un loop infinito de peticiones a tu API

En todos los casos el resultado es el mismo: el servidor se degrada o cae. El **rate limiting** es la práctica de limitar cuántas peticiones puede hacer una misma IP en un período de tiempo. Es una de las primeras líneas de defensa de cualquier API pública.

Cuando una IP supera el límite, el servidor responde con el código `429 Too Many Requests` — el cliente sabe que fue limitado y cuándo puede volver a intentarlo.

#### Agregá `429` a tu tabla de códigos HTTP

| Código | Nombre | Cuándo usarlo |
| :---- | :---- | :---- |
| `429` | Too Many Requests | La IP superó el límite de peticiones permitidas |

#### Configuración del rate limiter

En `index.js`, importá `express-rate-limit` y configurá dos limitadores:

**Limitador general** — aplica a todas las rutas del servidor:

```js
import rateLimit from 'express-rate-limit'

const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // ventana de 15 minutos
  limit: 100,                // máximo 100 peticiones por IP en esa ventana
  message: {
    error: 'Demasiadas peticiones. Intentá de nuevo en 15 minutos.'
  }
})

app.use(globalLimiter)
```

**Limitador estricto** — para los endpoints de generación de reportes, que son operaciones costosas:

```js
const reportsLimiter = rateLimit({
  windowMs: 60 * 1000, // ventana de 1 minuto
  limit: 10,           // máximo 10 generaciones por IP por minuto
  message: {
    error: 'Límite de generación de reportes alcanzado. Intentá de nuevo en un minuto.'
  }
})

app.use('/reports', reportsLimiter)
```

> 💡 `express-rate-limit` es un middleware — funciona exactamente igual que `cors()` o `express.json()`. El orden importa: `app.use(globalLimiter)` tiene que estar **antes** de montar las rutas para que intercepte todas las peticiones. El limitador específico de `/reports` se aplica además del global — las dos reglas conviven.

> 💡 `windowMs` define la "ventana de tiempo": el período en el que se cuentan las peticiones. Cuando la ventana se cierra, el contador se resetea. Es la configuración más importante del rate limiter junto con `limit`.

**Probalo en Postman:**

Podés probar el límite rápidamente bajando los valores durante el desarrollo — por ejemplo `limit: 3` y `windowMs: 30 * 1000`. Hacé 4 peticiones seguidas al mismo endpoint y verificá que la cuarta responda con `429` y el mensaje de error configurado. Después volvé a los valores originales.

#### ¿Por qué dos limitadores y no uno solo?

Porque no todas las rutas tienen el mismo costo. Responder con un JSON de 5 productos cuesta microsegundos. Generar un PDF cuesta mucho más: CPU, memoria, I/O a disco. Usar el mismo límite para ambos sería o demasiado restrictivo para rutas baratas o demasiado permisivo para rutas costosas. Granularidad es la clave.

---

## Librerías comunes en aplicaciones Node.js reales

En este ejercicio usaste un subconjunto pequeño del ecosistema. A continuación hay una referencia de librerías que vas a encontrar en proyectos reales, organizadas por problema que resuelven. No las instales ni las uses ahora — el objetivo es que las conozcas para que cuando te enfrentes a uno de estos problemas, sepas por dónde empezar.

### Archivos y documentos

| Librería | Qué resuelve |
| :---- | :---- |
| **`exceljs`** | Crear y leer archivos `.xlsx` reales — con múltiples hojas, estilos, fórmulas y gráficos. Más potente que generar CSV cuando el cliente necesita un Excel "de verdad". |
| **`multer`** | Recibir archivos subidos por el usuario (imágenes, PDFs, CSVs) en un endpoint. Sin `multer`, Express no puede procesar `multipart/form-data`. |
| **`sharp`** | Procesar imágenes en el servidor: redimensionar, recortar, convertir formatos, comprimir. Imprescindible en cualquier app que maneje fotos de usuarios o productos. |
| **`archiver`** | Crear archivos `.zip` o `.tar.gz` programáticamente. Útil cuando necesitás empaquetar múltiples archivos para descargar en un solo request. |

### Seguridad y autenticación

| Librería | Qué resuelve |
| :---- | :---- |
| **`jsonwebtoken`** | Generar y verificar tokens JWT para autenticación stateless. Es el estándar para proteger endpoints en APIs REST. |
| **`bcrypt`** | Hashear contraseñas antes de guardarlas en la base de datos. Nunca se guardan contraseñas en texto plano — siempre hasheadas con un algoritmo como bcrypt. |
| **`helmet`** | Configura headers HTTP de seguridad en Express con una sola línea. Protege contra ataques comunes como clickjacking, XSS y sniffing de contenido. |
| **`joi`** / **`zod`** | Validar y tipar los datos que llegan en el body o en los parámetros. Más robusto que validar manualmente campo por campo. |

### Base de datos

| Librería | Qué resuelve |
| :---- | :---- |
| **`mongoose`** | ODM para MongoDB — definís esquemas, modelos y queries con una API de alto nivel en lugar de usar el driver nativo directamente. |
| **`prisma`** | ORM moderno para bases de datos relacionales (PostgreSQL, MySQL, SQLite). Genera un cliente tipado a partir de tu esquema y abstrae completamente el SQL. |
| **`sequelize`** | ORM más tradicional para bases relacionales. Más verboso que Prisma pero muy establecido en proyectos legacy. |

### Tareas en segundo plano

| Librería | Qué resuelve |
| :---- | :---- |
| **`bull`** / **`bullmq`** | Colas de trabajo asíncronas con Redis. Cuando una tarea tarda mucho (enviar miles de emails, generar reportes pesados), no bloqueás el request — la ponés en cola y la procesás en background. |
| **`node-cron`** | Ejecutar tareas programadas con sintaxis cron (`0 8 * * 1` \= "todos los lunes a las 8 AM"). Para backups, reportes automáticos, limpieza de archivos temporales. |

### Utilidades generales

| Librería | Qué resuelve |
| :---- | :---- |
| **`axios`** | Hacer peticiones HTTP desde Node hacia otras APIs externas. Más cómodo que el `fetch` nativo para casos con interceptores, timeouts o manejo de errores global. |
| **`dayjs`** / **`date-fns`** | Manipular fechas sin el dolor de la API nativa de `Date`. Formatear, comparar, sumar días, convertir zonas horarias. |
| **`uuid`** | Generar IDs únicos universales (UUIDs v4). Más robusto que `Math.random()` para identificadores que necesitan ser únicos a escala. |
| **`winston`** / **`pino`** | Logging estructurado — registrar eventos del servidor con niveles (info, warn, error) y guardarlos en archivos o servicios externos. `console.log` no escala en producción. |

### ¿Cómo elegir entre alternativas?

Cuando hay varias librerías para el mismo problema, mirá esto en orden:

1. **Descargas semanales en npm** — popularidad real del ecosistema  
2. **Última versión y actividad en GitHub** — si no tuvo commits en 2 años, es un riesgo  
3. **Issues abiertos** — muchos issues sin respuesta es mala señal  
4. **Documentación** — si no podés entender cómo usarla en 10 minutos, buscá otra

La mayoría de estas librerías las vas a encontrar en proyectos reales desde el primer día. No necesitás aprenderlas todas ahora — con saber que existen y qué problema resuelven, ya estás un paso adelante.