import { tools, runTool } from './mcp.js'

console.log('Found ' + tools.length + ' tools:')
for (const tool of tools) console.log('- ' + tool.name)

console.log(await runTool('get_customers', {}))
process.exit()