import { askChat } from './askChat.js'
import { getMessages, saveMessage } from './chatsDb.js'

export async function replyInChat(chatId, message) {
  const userMessage = await saveMessage(chatId, 'user', message)
  const history = await getMessages(chatId)
  const reply = await askChat(history)
  const chatMessage = await saveMessage(chatId, 'chat', reply)
  return { userMessage, chatMessage, messages: await getMessages(chatId) }
}
