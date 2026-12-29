import { Client } from '@modelcontextprotocol/client'
import { StdioClientTransport } from '@modelcontextprotocol/client/stdio'

const client = new Client({ name: 'my-chat', version: '1.0.0' })
const transport = new StdioClientTransport({
  command: 'node',
  args: ['index.js']
})
await client.connect(transport)

const list = await client.listTools()
export const tools = list.tools.map(tool => ({
  type: 'function',
  name: tool.name,
  description: tool.description,
  parameters: tool.inputSchema
}))

export async function runTool(name, args) {
  const result = await client.callTool({ name, arguments: args })
  return result.content[0].text
}