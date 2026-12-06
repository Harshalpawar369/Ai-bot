import React, { useContext, useEffect, useRef } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import ChatContext from '../../context/ChatContext'

function Chats() {
  const { messages, loadingHistory, sendingMessage } = useContext(ChatContext)
  const chatsRef = useRef(null)

  useEffect(() => {
    const chatsElement = chatsRef.current
    if (chatsElement) {
      chatsElement.scrollTo({ top: chatsElement.scrollHeight, behavior: 'smooth' })
    }
  }, [messages, loadingHistory, sendingMessage])

  return (
    <div className='chats' ref={chatsRef} aria-live='polite'>
      {loadingHistory ? (
        <p className='chat-history__status'>Loading conversation...</p>
      ) : (
        <>
          {messages.length === 0 && !sendingMessage ? (
            <p className='chat-history__status'>Send a message to start this conversation.</p>
          ) : (
            messages.map((message) => (
              <div
                key={message._id}
                className={`chat-message ${message.role === 'user' ? 'chat-message--user' : 'chat-message--bot'}`}
              >
                <span className='chat-message__label'>{message.role === 'user' ? 'You' : 'Assistant'}</span>
                <div className='chat-message__content'>
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>{message.content || ''}</ReactMarkdown>
                </div>
              </div>
            ))
          )}
          {sendingMessage && (
            <div className='chat-message chat-message--bot chat-message--typing' role='status'>
              <span className='chat-message__label'>Assistant</span>
              <span>Generating a response</span>
              <span className='chat-typing__dots' aria-hidden='true'>
                <span />
                <span />
                <span />
              </span>
            </div>
          )}
        </>
      )}
    </div>
  )
}

export default Chats
