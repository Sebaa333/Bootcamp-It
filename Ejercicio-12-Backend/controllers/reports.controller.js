import fs              from 'fs'
import path            from 'path'
import { fileURLToPath } from 'url'
import { dirname }     from 'path'
import PDFDocument     from 'pdfkit'
import { productos }   from '../data/productos.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname  = dirname(__filename)

// controllers/ -> raíz del proyecto -> generated/
const GENERATED_DIR = path.join(__dirname, '..', 'generated')

const rutaCSV = (id) => path.join(GENERATED_DIR, `productos-${id}.csv`)

const enviarCSV = (res, contenido) => {
  res.setHeader('Content-Type', 'text/csv')
  res.setHeader('Content-Disposition', 'attachment; filename="productos.csv"')
  res.status(200).send(contenido)
}

const generateCSV = (req, res) => {
  try {
    const encabezado = Object.keys(productos[0]).join(',')
    const filas      = productos.map(p => Object.values(p).join(','))
    const contenidoCSV = [encabezado, ...filas].join('\n')

    const id = Math.random().toString(36).slice(2, 9)

    fs.mkdirSync(GENERATED_DIR, { recursive: true })
    fs.writeFileSync(rutaCSV(id), contenidoCSV)

    res.setHeader('X-Report-Id', id)
    enviarCSV(res, contenidoCSV)
  } catch (error) {
    console.error('Error al generar el CSV:', error)
    res.status(500).json({ error: 'No se pudo generar el CSV' })
  }
}

const getCSV = (req, res) => {
  const { id } = req.params

  // Solo IDs alfanuméricos: evita que alguien lea otros archivos con "../"
  if (!/^[a-z0-9]+$/i.test(id)) {
    return res.status(400).json({ error: 'El id del reporte no es válido' })
  }

  const ruta = rutaCSV(id)

  if (!fs.existsSync(ruta)) {
    return res.status(404).json({ error: `No existe un reporte CSV con id "${id}"` })
  }

  try {
    const contenido = fs.readFileSync(ruta, 'utf-8')
    enviarCSV(res, contenido)
  } catch (error) {
    console.error('Error al leer el CSV:', error)
    res.status(500).json({ error: 'No se pudo leer el reporte' })
  }
}

const generatePDF = (req, res) => {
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
}

export default { generateCSV, getCSV, generatePDF }
