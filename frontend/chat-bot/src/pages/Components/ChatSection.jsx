import React, { useContext, useEffect, useRef, useState } from 'react'
import { FiMenu, FiX } from 'react-icons/fi'
import { useNavigate } from 'react-router-dom'
import UserApi from '../../api/UserApi'
import ChatContext from '../../context/ChatContext'
import '../../styles/chats.css'
import ChatInput from './ChatInput'
import Chats from './Chats'
import ChatSidebar from './ChatSidebar'

function ChatSection() {
  const { setLoggedIn, setUser, setChat, setChats, setMessages } = useContext(ChatContext)
  const navigate = useNavigate()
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

  const handleLogout = async () => {
    try {
      await UserApi.post('/logout', {}, { withCredentials: true })
      setLoggedIn(false)
      setUser(null)
      setChat(null)
      setChats([])
      setMessages([])
      navigate('/login')
    } catch (error) {
      const message = error?.response?.data?.message || 'Unable to log out. Please try again.'
      window.alert(message)
      console.error('Logout Error:', error)
    }
  }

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
          <div className='chat-panel__actions'>
            <span className='chat-panel__status'>Online</span>
            <button type='button' className='chat-panel__logout' onClick={handleLogout}>
              Log out
            </button>
          </div>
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
