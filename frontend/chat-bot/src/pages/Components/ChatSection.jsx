import React from 'react'
import '../../styles/chats.css'
import ChatInput from './ChatInput'
import Chats from './Chats'
import ChatSidebar from './ChatSidebar'

function ChatSection() {
  return (
    <section className='chat-layout'>
      <ChatSidebar />

      <main className='chat-panel'>
        <header className='chat-panel__header'>
          <div>
            <p className='chat-panel__eyebrow'>Dark Mode</p>
            <h1>Simple Chat UI</h1>
          </div>
          <span className='chat-panel__status'>Online</span>
        </header>

        <div className='chat-panel__body'>
          <Chats />
          <ChatInput />
        </div>
      </main>
    </section>
  )
}

export default ChatSection
