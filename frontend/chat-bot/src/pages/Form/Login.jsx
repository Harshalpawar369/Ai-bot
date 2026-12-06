import React, { useContext, useState } from 'react'
import { Link,useNavigate } from 'react-router-dom'
import UserApi from "../../api/UserApi.jsx"
import ChatContext from '../../context/ChatContext'
import "../../styles/form.css"

function Login() {
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  })
  const [errorMessage, setErrorMessage] = useState('')
  const navigate = useNavigate()
  const { chatCheck } = useContext(ChatContext)
  const handleChange = (e) => {
    setErrorMessage('')
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    })
  }

  const handleSubmit = async  (e) => {
    e.preventDefault()
    setErrorMessage('')
    try{
       await UserApi.post("/login", formData, {
        withCredentials: true,
       })

       await chatCheck()
       navigate('/')
    }
    catch(error){
      const message = error?.response?.data?.message || 'Login failed. Please try again.'
      setErrorMessage(message)
      window.alert(message)
      console.error("Login Error:", error)
    }
  }

  return (
    <div className='form-page'>
      <div className='form-container'>
        <div className='form-box'>
          <h1 className='form-title'>Login</h1>
          <p className='form-subtitle'>Welcome back! Please login to your account.</p>
          {errorMessage && <p className='form-error' role='alert'>{errorMessage}</p>}
          
          <form onSubmit={handleSubmit} className='form'>
            <div className='form-group'>
              <label htmlFor="email">Email</label>
              <input 
                type="email" 
                id="email"
                name="email"
                className='form-input' 
                placeholder='Enter your email'
                value={formData.email}
                onChange={handleChange}
                required
              />
            </div>
            
            <div className='form-group'>
              <label htmlFor="password">Password</label>
              <input 
                type='password' 
                id="password"
                name="password"
                className='form-input' 
                placeholder='Enter your password'
                value={formData.password}
                onChange={handleChange}
                required
              />
            </div>
            
            <button type="submit" className='form-button'>Login</button>
          </form>
          
          <p className='form-footer'>
            Don't have an account? <Link to="/register" className='form-link'>Register</Link>
          </p>
        </div>
      </div>
    </div>
  )
}

export default Login
