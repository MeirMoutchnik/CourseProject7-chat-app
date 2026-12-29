import { sql } from './db.js'

export async function createTables() {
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

export async function listChats() {
  return sql`SELECT * FROM chats ORDER BY id`
}

export async function getChat(id) {
  const chats = await sql`SELECT * FROM chats WHERE id = ${id}`
  return chats[0]
}

export async function createChat(title) {
  const chats = await sql`INSERT INTO chats (title) VALUES (${title}) RETURNING *`
  return chats[0]
}

export async function deleteChat(id) {
  const rows = await sql`DELETE FROM chats WHERE id = ${id} RETURNING *`
  return rows[0]
}

export async function saveMessage(chatId, sender, message) {
  const rows = await sql`
    INSERT INTO messages (chat_id, sender, message)
    VALUES (${chatId}, ${sender}, ${message})
    RETURNING *
  `
  return rows[0]
}

export async function getMessages(chatId) {
  return sql`
    SELECT * FROM messages
    WHERE chat_id = ${chatId}
    ORDER BY id
  `
}
