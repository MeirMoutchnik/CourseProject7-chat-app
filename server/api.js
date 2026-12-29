import express from 'express'
import cors from 'cors'
import { createTables, createChat, deleteChat, getChat, getMessages, listChats } from './chatsDb.js'
import { replyInChat } from './chatService.js'

const app = express()
app.use(cors({ origin: 'http://localhost:5173' }))
app.use(express.json())

app.get('/chats', async (req, res) => {
  res.json(await listChats())
})

app.get('/chats/:id', async (req, res) => {
  const chat = await getChat(req.params.id)
  if (!chat) {
    return res.status(404).json({ error: 'Chat not found' })
  }
  res.json({ ...chat, messages: await getMessages(req.params.id) })
})

app.post('/chats', async (req, res) => {
  const message = String(req.body.message ?? '').trim()
  if (!message) {
    return res.status(400).json({ error: 'Message is required' })
  }
  const title = message.length > 60 ? message.slice(0, 60) : message
  const chat = await createChat(title)
  const result = await replyInChat(chat.id, message)
  res.status(201).json({ ...chat, ...result })
})

app.post('/chats/:id/messages', async (req, res) => {
  const message = String(req.body.message ?? '').trim()
  if (!message) {
    return res.status(400).json({ error: 'Message is required' })
  }
  const chat = await getChat(req.params.id)
  if (!chat) {
    return res.status(404).json({ error: 'Chat not found' })
  }
  const result = await replyInChat(chat.id, message)
  res.json({ ...chat, ...result })
})

app.delete('/chats/:id', async (req, res) => {
  const chat = await deleteChat(req.params.id)
  if (!chat) {
    return res.status(404).json({ error: 'Chat not found' })
  }
  res.json(chat)
})

app.use((err, req, res, next) => {
  console.error(err.message)
  res.status(500).json({ error: err.message })
})

await createTables()

const PORT = process.env.PORT || 4000
app.listen(PORT, () => {
  console.log('Server is running on port ' + PORT)
})
