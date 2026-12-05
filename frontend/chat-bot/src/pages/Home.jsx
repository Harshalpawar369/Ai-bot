import React, { useContext } from 'react'
import ChatSection from './Components/ChatSection'
import '../styles/style.css'
import ChatContext from "../context/ChatContext"
import { useNavigate } from 'react-router-dom'


function Home() {
  const { loading, loggedIn, user } = useContext(ChatContext)
  const navigate = useNavigate()

  if (loading) {
    return <div className='Home-page welcome'>Loading your conversations...</div>
  }

  return (
    <div className='Home-page'>
      {loggedIn && user ?  <ChatSection /> : <div className='welcome'>Welcome to the AI Chat Bot! Please log in to start chatting. <button onClick={()=>{navigate('/login')}}>Login</button></div>}
     
    </div>
  )
}

export default Home
