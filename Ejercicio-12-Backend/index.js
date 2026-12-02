import 'dotenv/config'
import express       from 'express'
import cors          from 'cors'
import rateLimit     from 'express-rate-limit'
import emailRoutes   from './routes/email.routes.js'
import reportsRoutes from './routes/reports.routes.js'

const app  = express()
const PORT = process.env.PORT || 3000

// Limitador general: aplica a todas las rutas
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // ventana de 15 minutos
  limit: 100,               // máximo 100 peticiones por IP en esa ventana
  message: {
    error: 'Demasiadas peticiones. Intentá de nuevo en 15 minutos.'
  }
})

// Limitador estricto: endpoints de generación de reportes (operaciones costosas)
const reportsLimiter = rateLimit({
  windowMs: 60 * 1000, // ventana de 1 minuto
  limit: 10,           // máximo 10 generaciones por IP por minuto
  message: {
    error: 'Límite de generación de reportes alcanzado. Intentá de nuevo en un minuto.'
  }
})

app.use(express.json())
app.use(cors())
app.use(globalLimiter)

app.use('/email',   emailRoutes)
app.use('/reports', reportsLimiter, reportsRoutes)

app.listen(PORT, () => console.log(`Servidor corriendo en http://localhost:${PORT}`))
