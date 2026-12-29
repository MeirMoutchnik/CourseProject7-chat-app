import { McpServer } from '@modelcontextprotocol/server'
import { serveStdio } from '@modelcontextprotocol/server/stdio'
import { z } from 'zod'

const API = 'http://localhost:4000'

function answer(text) {
  return { content: [{ type: 'text', text: text }] }
}

function fail(text) {
  return { isError: true, content: [{ type: 'text', text: text }] }
}

function send(method, path, data) {
  return fetch(API + path, {
    method: method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  })
}

function createServer() {
  const server = new McpServer({ name: 'chat', version: '1.0.0' })

  server.registerTool(
    'list_chats',
    { description: 'Returns the list of all chats' },
    async () => {
      const res = await fetch(API + '/chats')
      const chats = await res.json()
      return answer(JSON.stringify(chats))
    }
  )

  server.registerTool(
    'get_chat',
    {
      description: 'Returns one chat and all of its messages',
      inputSchema: z.object({ id: z.number() })
    },
    async ({ id }) => {
      const res = await fetch(API + '/chats/' + id)
      if (!res.ok) return fail('no chat with id ' + id)
      const chat = await res.json()
      return answer(JSON.stringify(chat))
    }
  )

  server.registerTool(
    'create_chat',
    {
      description: 'Creates a new chat and sends the first user message. The chat replies and both messages are saved',
      inputSchema: z.object({ message: z.string().min(1) })
    },
    async ({ message }) => {
      const res = await send('POST', '/chats', { message })
      const chat = await res.json()
      if (!res.ok) return fail(chat.error || 'chat not created')
      return answer(JSON.stringify(chat))
    }
  )

  server.registerTool(
    'continue_chat',
    {
      description: 'Continues an old chat and sends a new user message. The chat replies and both messages are saved',
      inputSchema: z.object({
        id: z.number(),
        message: z.string().min(1)
      })
    },
    async ({ id, message }) => {
      const res = await send('POST', '/chats/' + id + '/messages', { message })
      const chat = await res.json()
      if (!res.ok) return fail(chat.error || 'message not sent')
      return answer(JSON.stringify(chat))
    }
  )

  server.registerTool(
    'delete_chat',
    {
      description: 'Deletes a chat and all of its messages. Ask the user to confirm first',
      inputSchema: z.object({ id: z.number() }),
      annotations: { destructiveHint: true }
    },
    async ({ id }) => {
      const res = await send('DELETE', '/chats/' + id)
      if (!res.ok) return fail('no chat with id ' + id)
      const chat = await res.json()
      return answer('chat deleted: ' + chat.id)
    }
  )

  return server
}

serveStdio(createServer)
console.error('server is running...')
