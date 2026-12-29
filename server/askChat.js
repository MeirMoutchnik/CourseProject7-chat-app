import 'dotenv/config'

export async function askChat(history) {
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
