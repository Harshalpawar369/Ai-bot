import React, { useCallback, useEffect, useState } from 'react'
import ChatContext from './ChatContext'
import ChatsApi from '../api/ChatsApi'
import UserApi from "../api/UserApi"

function ChatProvideContext({children}) {
  const [chat, setChat] = useState(null)
  const [chats, setChats] = useState([])
  const [messages, setMessages] = useState([])
  const [loggedIn,setLoggedIn] = useState(false)
  const [loading,setLoading] = useState(true)
  const [loadingHistory, setLoadingHistory] = useState(false)
  const [user, setUser] = useState(null)
  const [creatingChat, setCreatingChat] = useState(false)
  const [sendingMessage, setSendingMessage] = useState(false)
  const [chatError, setChatError] = useState('')

  const selectChat = useCallback(async (selectedChat) => {
    setChat(selectedChat)
    setMessages([])
    setChatError('')
    setLoadingHistory(true)

    try {
      const response = await ChatsApi.get(`/${selectedChat._id}/messages`, { withCredentials: true })
      setMessages(Array.isArray(response?.data?.messages) ? response.data.messages : [])
    } catch (error) {
      const message = error?.response?.data?.message || 'Unable to load chat history'
      setChatError(message)
      if (error?.response?.status === 401) {
        setLoggedIn(false)
        setUser(null)
      }
    } finally {
      setLoadingHistory(false)
    }
  }, [])

  const chatCheck = useCallback(async () => {
    setLoading(true)
    setChatError('')

    try {
      const response = await UserApi.get('/loggedin', { withCredentials: true })
      const authenticatedUser = response?.data?.user

      if (!authenticatedUser) {
        setLoggedIn(false)
        setUser(null)
        setChat(null)
        setChats([])
        setMessages([])
        return
      }

      setLoggedIn(true)
      setUser(authenticatedUser)

      try {
        const chatResponse = await ChatsApi.get('/', { withCredentials: true })
        const loadedChats = Array.isArray(chatResponse?.data?.chats) ? chatResponse.data.chats : []
        setChats(loadedChats)

        if (loadedChats.length > 0) {
          await selectChat(loadedChats[0])
        } else {
          setChat(null)
          setMessages([])
        }
      } catch (error) {
        const message = error?.response?.data?.message || 'Unable to load previous chats'
        setChatError(message)
        if (error?.response?.status === 401) {
          setLoggedIn(false)
          setUser(null)
        }
      }
    } catch {
      setLoggedIn(false)
      setUser(null)
      setChat(null)
      setChats([])
      setMessages([])
    } finally {
      setLoading(false)
    }
  }, [selectChat])

  const createChat = async(title) => {
    const normalizedTitle = title?.trim()

    if (!normalizedTitle) {
      setChatError('Chat title is required')
      return null
    }

    try {
      setCreatingChat(true)
      setChatError('')

      const response = await ChatsApi.post('/', { title: normalizedTitle }, { withCredentials: true })
      const createdChat = response?.data?.chat || null

      if (createdChat) {
        setChat(createdChat)
        setMessages([])
        setChats((prevChats) => [createdChat, ...prevChats.filter((item) => item?._id !== createdChat?._id)])
      }

      return createdChat
    } catch (error) {
      const statusCode = error?.response?.status
      const message = error?.response?.data?.message || 'Unable to create chat'

      if (statusCode === 401) {
        setLoggedIn(false)
        setUser(null)
      }

      setChatError(message)
      return null
    } finally {
      setCreatingChat(false)
    }
  }

  const startNewChat = () => {
    setChat(null)
    setMessages([])
    setChatError('')
  }

  const sendMessage = async (message) => {
    const normalizedMessage = message?.trim()

    if (!normalizedMessage) {
      return null
    }

    try {
      setSendingMessage(true)
      setChatError('')

      let activeChat = chat
      if (!activeChat) {
        activeChat = await createChat(normalizedMessage)
        if (!activeChat) {
          return null
        }
      }

      const response = await ChatsApi.post(
        `/${activeChat._id}/messages`,
        { message: normalizedMessage },
        { withCredentials: true }
      )
      const { userMessage, assistantMessage } = response.data
      setMessages((previousMessages) => [...previousMessages, userMessage, assistantMessage])
      if (response.data.memoryIndexed === false) {
        setChatError(response.data.warning || 'Messages were saved, but chat memory could not be indexed')
      }
      return response.data
    } catch (error) {
      const statusCode = error?.response?.status
      const message = error?.response?.data?.message || 'Unable to send message'

      if (statusCode === 401) {
        setLoggedIn(false)
        setUser(null)
      }

      setChatError(message)
      return null
    } finally {
      setSendingMessage(false)
    }
  }

  useEffect(()=>{
    chatCheck();
  }, [chatCheck])


  return (
  <ChatContext.Provider value= {{loading,setLoading,loadingHistory,chat,setChat,chatCheck,selectChat,loggedIn,setLoggedIn,user,setUser,chats,setChats,messages,setMessages,createChat,startNewChat,sendMessage,creatingChat,sendingMessage,chatError,setChatError}}>
    {children}
  </ChatContext.Provider>
  )
}

export default ChatProvideContext
