import React, { useEffect, useRef, useState } from 'react'
import { FiMenu, FiX } from 'react-icons/fi'
import '../../styles/chats.css'
import ChatInput from './ChatInput'
import Chats from './Chats'
import ChatSidebar from './ChatSidebar'

function ChatSection() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const chatLayoutRef = useRef(null)

  useEffect(() => {
    const viewport = window.visualViewport
    const updateViewportHeight = () => {
      const height = viewport?.height || window.innerHeight
      chatLayoutRef.current?.style.setProperty('--chat-viewport-height', `${height}px`)
    }

    updateViewportHeight()
    window.addEventListener('resize', updateViewportHeight)
    viewport?.addEventListener('resize', updateViewportHeight)
    viewport?.addEventListener('scroll', updateViewportHeight)

    return () => {
      window.removeEventListener('resize', updateViewportHeight)
      viewport?.removeEventListener('resize', updateViewportHeight)
      viewport?.removeEventListener('scroll', updateViewportHeight)
    }
  }, [])

  return (
    <section
      ref={chatLayoutRef}
      className={`chat-layout ${sidebarOpen ? 'chat-layout--sidebar-open' : ''}`}
    >
      <button
        type='button'
        className='chat-sidebar__backdrop'
        aria-label='Close chat sidebar'
        aria-hidden={!sidebarOpen}
        tabIndex={sidebarOpen ? 0 : -1}
        onClick={() => setSidebarOpen(false)}
      />
      <div id='chat-sidebar' inert={!sidebarOpen} aria-hidden={!sidebarOpen}>
        <ChatSidebar />
      </div>

      <main className='chat-panel'>
        <header className='chat-panel__header'>
          <div className='chat-panel__heading'>
            <button
              type='button'
              className='chat-panel__menu'
              aria-label={sidebarOpen ? 'Close chat sidebar' : 'Open chat sidebar'}
              aria-expanded={sidebarOpen}
              aria-controls='chat-sidebar'
              onClick={() => setSidebarOpen((open) => !open)}
            >
              {sidebarOpen ? <FiX aria-hidden='true' /> : <FiMenu aria-hidden='true' />}
            </button>
            <div>
              <p className='chat-panel__eyebrow'></p>
              <h1>Chat-Bot</h1>
            </div>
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
