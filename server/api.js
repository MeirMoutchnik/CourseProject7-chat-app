import express from 'express'
import cors from 'cors'
import { sql } from './db.js'

const app = express()
app.use(cors({ origin: 'http://localhost:5173' }))
app.use(express.json())

async function createTables() {
  await sql`
    CREATE TABLE IF NOT EXISTS chats (
      id SERIAL PRIMARY KEY,
      title TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `
  await sql`
    CREATE TABLE IF NOT EXISTS messages (
      id SERIAL PRIMARY KEY,
      chat_id INTEGER NOT NULL REFERENCES chats(id) ON DELETE CASCADE,
      sender TEXT NOT NULL CHECK (sender IN ('user', 'chat')),
      message TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `
}

async function askChat(history) {
  const response = await fetch(
    'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': process.env.GEMINI_API_KEY
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{
            text: 'You are the chat in this conversation. Reply to the latest user message in English, short and clear, without asterisks. Use the earlier messages in this chat. Do not invent earlier messages.'
          }]
        },
        contents: history.map((item) => ({
          role: item.sender === 'user' ? 'user' : 'model',
          parts: [{ text: item.message }]
        }))
      })
    }
  )
  const data = await response.json()
  if (!response.ok) {
    throw new Error(data.error?.message || 'Chat reply failed')
  }
  const text = data.candidates?.[0]?.content?.parts
    ?.map((part) => part.text)
    .filter(Boolean)
    .join('')
  return text || 'No reply'
}

async function saveMessage(chatId, sender, message) {
  const rows = await sql`
    INSERT INTO messages (chat_id, sender, message)
    VALUES (${chatId}, ${sender}, ${message})
    RETURNING *
  `
  return rows[0]
}

async function getMessages(chatId) {
  return sql`
    SELECT * FROM messages
    WHERE chat_id = ${chatId}
    ORDER BY id
  `
}

async function replyInChat(chatId, message) {
  const userMessage = await saveMessage(chatId, 'user', message)
  const history = await getMessages(chatId)
  const reply = await askChat(history)
  const chatMessage = await saveMessage(chatId, 'chat', reply)
  return { userMessage, chatMessage, messages: await getMessages(chatId) }
}

app.get('/chats', async (req, res) => {
  const rows = await sql`SELECT * FROM chats ORDER BY id`
  res.json(rows)
})

app.get('/chats/:id', async (req, res) => {
  const chats = await sql`SELECT * FROM chats WHERE id = ${req.params.id}`
  if (!chats.length) {
    return res.status(404).json({ error: 'Chat not found' })
  }
  res.json({ ...chats[0], messages: await getMessages(req.params.id) })
})

app.post('/chats', async (req, res) => {
  const message = String(req.body.message ?? '').trim()
  if (!message) {
    return res.status(400).json({ error: 'Message is required' })
  }
  const title = message.length > 60 ? message.slice(0, 60) : message
  const chats = await sql`INSERT INTO chats (title) VALUES (${title}) RETURNING *`
  const chat = chats[0]
  const result = await replyInChat(chat.id, message)
  res.status(201).json({ ...chat, ...result })
})

app.post('/chats/:id/messages', async (req, res) => {
  const message = String(req.body.message ?? '').trim()
  if (!message) {
    return res.status(400).json({ error: 'Message is required' })
  }
  const chats = await sql`SELECT * FROM chats WHERE id = ${req.params.id}`
  if (!chats.length) {
    return res.status(404).json({ error: 'Chat not found' })
  }
  const result = await replyInChat(chats[0].id, message)
  res.json({ ...chats[0], ...result })
})

app.delete('/chats/:id', async (req, res) => {
  const rows = await sql`DELETE FROM chats WHERE id = ${req.params.id} RETURNING *`
  if (!rows.length) {
    return res.status(404).json({ error: 'Chat not found' })
  }
  res.json(rows[0])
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
