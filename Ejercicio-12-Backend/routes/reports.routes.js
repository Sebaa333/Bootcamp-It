import express           from 'express'
import reportsController from '../controllers/reports.controller.js'

const router = express.Router()

router.get('/csv',     reportsController.generateCSV)
router.get('/csv/:id', reportsController.getCSV)
router.get('/pdf',     reportsController.generatePDF)

export default router
