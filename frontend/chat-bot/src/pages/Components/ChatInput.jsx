import React, { useContext, useState } from 'react'
import ChatContext from '../../context/ChatContext'

function ChatInput() {
  const [message, setMessage] = useState('')
  const { sendMessage, sendingMessage, chatError } = useContext(ChatContext)

  const handleSubmit = async (event) => {
    event.preventDefault()

    if (sendingMessage || !message.trim()) {
      return
    }

    const sentMessage = await sendMessage(message)
    if (sentMessage) {
      setMessage('')
    }
  }

  return (
    <div className='chat-input'>
      {chatError && <p className='chat-input__error'>{chatError}</p>}
      <form className='chat-input__form' onSubmit={handleSubmit}>
        <button type='button' className='chat-input__icon'>
          +
        </button>
        <input
          type='text'
          name='chat'
          className='chat-input__field'
          placeholder='Type your message here'
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          disabled={sendingMessage}
        />
        <button type='submit' className='chat-input__submit' disabled={sendingMessage || !message.trim()}>
          {sendingMessage ? 'Sending...' : 'Send'}
        </button>
      </form>
    </div>
  )
}

export default ChatInput
