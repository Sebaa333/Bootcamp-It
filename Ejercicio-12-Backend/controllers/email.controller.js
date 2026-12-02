import nodemailer from 'nodemailer'

const transporter = nodemailer.createTransport({
  host: process.env.MAIL_HOST,
  port: process.env.MAIL_PORT,
  auth: {
    user: process.env.MAIL_USER,
    pass: process.env.MAIL_PASS,
  }
})

const sendEmail = async (req, res) => {
  const { to, subject, body } = req.body ?? {}

  const faltantes = ['to', 'subject', 'body'].filter(campo => !req.body?.[campo])
  if (faltantes.length > 0) {
    return res.status(400).json({
      error: `Faltan campos obligatorios: ${faltantes.join(', ')}`
    })
  }

  try {
    const info = await transporter.sendMail({
      from: process.env.MAIL_FROM,
      to,
      subject,
      text: body,
    })

    res.status(200).json({
      mensaje: 'Email enviado correctamente',
      messageId: info.messageId,
    })
  } catch (error) {
    console.error('Error al enviar el email:', error)
    res.status(500).json({ error: 'No se pudo enviar el email' })
  }
}

export default { sendEmail }
