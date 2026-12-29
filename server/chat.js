import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import { GoogleGenAI } from '@google/genai'
import { tools, runTool } from './mcp.js'

const MODEL = 'gemini-3.5-flash-lite'
const RULES = `You help the user manage saved chats.
Answer in English, short and clear, without asterisks.
Information about chats and their messages: only from the tools. Do not invent chats or messages.
Use list_chats to show saved chats, and get_chat to read one chat.
To start a new chat, use create_chat with the user's first message.
To continue an old chat, use continue_chat with the chat id and the new message.
Before deleting a chat, say which chat you will delete and wait for approval.`

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY })

function askAI(input, lastId) {
  return ai.interactions.create({
    model: MODEL,
    system_instruction: RULES,
    tools,
    input,
    previous_interaction_id: lastId
  })
}

async function runCalls(calls, used) {
  const results = []
  for (const call of calls) {
    const text = await runTool(call.name, call.arguments)
    console.log(call.name, call.arguments)
    used.push(call.name)
    results.push({
      type: 'function_result',
      name: call.name,
      call_id: call.id,
      result: [{ type: 'text', text }]
    })
  }
  return results
}

const app = express()
app.use(cors({ origin: 'http://localhost:5173' }))
app.use(express.json())

app.post('/chat', async (req, res) => {
  const { question, lastId } = req.body
  if (!question) return res.status(400).json({ error: 'Missing message' })

  const used = []
  let reply = await askAI(question, lastId || undefined)

  for (let i = 0; i < 5; i++) {
    const calls = reply.steps.filter(s => s.type === 'function_call')
    if (calls.length === 0) break
    const results = await runCalls(calls, used)
    reply = await askAI(results, reply.id)
  }

  const answer = reply.output_text || 'I could not reply. Try sending the message again.'
  res.json({ answer, used, lastId: reply.id })
})

app.use((err, req, res, next) => {
  console.error(err.message)
  if (err.status === 429) {
    return res.status(429).json({ error: 'Too many messages. Wait a minute' })
  }
  res.status(500).json({ error: 'Something went wrong. Check the chat terminal' })
})

app.listen(3000, () => console.log('Chat is running: http://localhost:3000'))