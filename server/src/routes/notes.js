import { Router } from 'express'
import Note from '../models/Note.js'

const router = Router()

router.get('/', async (req, res) => {
  res.json(await Note.find().sort({ createdAt: -1 }))
})

router.post('/', async (req, res) => {
  if (!req.body?.text) return res.status(400).json({ message: 'text is required' })
  res.status(201).json(await Note.create({ text: req.body.text }))
})

export default router
