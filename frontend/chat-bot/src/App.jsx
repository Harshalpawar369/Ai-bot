import { useState } from 'react'
import './App.css'
import AppRoutes from "./AppRoutes.jsx"
import ChatProvideContext from './context/ChatProvideContext.jsx'

function App() {


  return (
    <>
    <ChatProvideContext>
     <AppRoutes/>
     </ChatProvideContext>
    </>
  )
}

export default App
