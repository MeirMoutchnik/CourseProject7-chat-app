import { useEffect, useRef, useState } from 'react'

const API = 'http://localhost:4000'

type ChatSummary = {
  id: number
  title: string
}

type ChatMessage = {
  id: number
  sender: 'user' | 'chat'
  message: string
}

export default function Home() {
  const [text, setText] = useState('')
  const [chatId, setChatId] = useState<number | null>(null)
  const [chats, setChats] = useState<ChatSummary[]>([])
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [pending, setPending] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const requestId = useRef(0)

  async function loadChats() {
    const response = await fetch(`${API}/chats`)
    const data = await response.json()
    if (!response.ok) {
      throw new Error(data.error || 'Could not load chats')
    }
    setChats([...data].reverse())
  }

  useEffect(() => {
    loadChats().catch((err) => {
      setError(err instanceof Error ? err.message : 'Could not load chats')
    })
  }, [])

  async function openChat(id: number) {
    requestId.current += 1
    const currentRequest = requestId.current
    setLoading(true)
    setError(null)
    setPending(null)
    setText('')

    try {
      const response = await fetch(`${API}/chats/${id}`)
      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.error || 'Could not open the chat')
      }
      if (currentRequest !== requestId.current) {
        return
      }
      setChatId(data.id)
      setMessages(data.messages)
    } catch (err) {
      if (currentRequest !== requestId.current) {
        return
      }
      setError(err instanceof Error ? err.message : 'Could not open the chat')
    } finally {
      if (currentRequest === requestId.current) {
        setLoading(false)
      }
    }
  }

  async function sendMessage() {
    const message = text.trim()
    if (!message || loading) {
      return
    }

    const currentRequest = requestId.current
    setLoading(true)
    setError(null)
    setPending(message)
    setText('')

    try {
      const url = chatId ? `${API}/chats/${chatId}/messages` : `${API}/chats`
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message })
      })
      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.error || 'Could not send the message')
      }
      if (currentRequest !== requestId.current) {
        return
      }
      setChatId(data.id)
      setMessages(data.messages)
      setPending(null)
      await loadChats()
    } catch (err) {
      if (currentRequest !== requestId.current) {
        return
      }
      setPending(null)
      setText(message)
      setError(err instanceof Error ? err.message : 'Could not send the message')
    } finally {
      if (currentRequest === requestId.current) {
        setLoading(false)
      }
    }
  }

  function startNewChat() {
    requestId.current += 1
    setChatId(null)
    setMessages([])
    setPending(null)
    setText('')
    setError(null)
    setLoading(false)
  }

  return (
    <main className="page home">
      <h1>What's on the agenda today?</h1>
      <div className="home-layout">
        <aside className="chat-menu">
          <h2>Chats</h2>
          {chats.length === 0 && <p className="chat-menu-empty">No chats yet.</p>}
          {chats.map((chat) => (
            <button
              key={chat.id}
              type="button"
              className={chat.id === chatId ? 'active' : undefined}
              onClick={() => openChat(chat.id)}
            >
              {chat.title}
            </button>
          ))}
        </aside>
        <section className="chat-panel">
          <div className="chat-thread">
            {messages.map((item) => (
              <p key={item.id} className={item.sender === 'user' ? 'message user' : 'message chat'}>
                {item.message}
              </p>
            ))}
            {pending && <p className="message user">{pending}</p>}
            {loading && <p className="message chat">...</p>}
            {error && <p className="chat-error">{error}</p>}
          </div>
          <div className="chat-compose">
            <textarea
              value={text}
              onChange={(event) => setText(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.shiftKey) {
                  event.preventDefault()
                  sendMessage()
                }
              }}
              placeholder="Ask anything"
              rows={1}
            />
            <div className="chat-actions">
              <button type="button" onClick={sendMessage} disabled={loading || !text.trim()}>
                Send
              </button>
              <button type="button" onClick={startNewChat}>
                New chat
              </button>
            </div>
          </div>
        </section>
      </div>
    </main>
  )
}
