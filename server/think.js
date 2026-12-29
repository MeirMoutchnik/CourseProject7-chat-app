import 'dotenv/config'
import { GoogleGenAI } from '@google/genai'
import { tools } from './mcp.js'

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY })

const reply = await ai.interactions.create({
  model: 'gemini-3.5-flash-lite',
  input: 'Who invented the internet?',
  tools
})

for (const step of reply.steps) {
  if (step.type === 'function_call') {
    console.log('The AI is requesting: ' + step.name)
    console.log(step.arguments)
  }
}
process.exit()