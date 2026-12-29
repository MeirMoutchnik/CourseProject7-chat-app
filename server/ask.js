import 'dotenv/config'
import { GoogleGenAI } from '@google/genai'

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY })

const reply = await ai.interactions.create({
  model: 'gemini-3.5-flash-lite',
  input: 'What is a database? Answer in one sentence'
})

console.log(reply.output_text)