import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import UserApi from "../../api/UserApi.jsx"
import "../../styles/form.css"

function Register() {
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    confirmPassword: ''
  })
  const [statusMessage, setStatusMessage] = useState('')
  const navigate = useNavigate()

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setStatusMessage('')

    if (formData.password !== formData.confirmPassword) {
      const message = 'Passwords do not match!'
      setStatusMessage(message)
      window.alert(message)
      return
    }

    const payload = {
      email: formData.email,
      password: formData.password,
      fullName: {
        firstName: formData.firstName,
        lastName: formData.lastName
      }
    }

    try {
      await UserApi.post('/registerUser', payload, {
        withCredentials: true
      })
      setStatusMessage('Registration successful. Please login.')
      navigate('/login')
      console.log('Register:', payload)
    } catch (error) {
      const message = error?.response?.data?.message || 'Registration failed'
      setStatusMessage(message)
      window.alert(message)
      console.error('Register Error:', error)
    }
  }

  return (
    <div className='form-page'>
      <div className='form-container'>
        <div className='form-box'>
          <h1 className='form-title'>Register</h1>
          <p className='form-subtitle'>Create a new account to get started.</p>
          {statusMessage && <p className='form-subtitle' role='alert'>{statusMessage}</p>}
          
          <form onSubmit={handleSubmit} className='form'>
            <div className='form-group'>
              <label htmlFor="firstName">First Name</label>
              <input 
                type="text" 
                id="firstName"
                name="firstName"
                className='form-input' 
                placeholder='Enter your first name'
                value={formData.firstName}
                onChange={handleChange}
                required
              />
            </div>

            <div className='form-group'>
              <label htmlFor="lastName">Last Name</label>
              <input 
                type="text" 
                id="lastName"
                name="lastName"
                className='form-input' 
                placeholder='Enter your last name'
                value={formData.lastName}
                onChange={handleChange}
                required
              />
            </div>
            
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
            
            <div className='form-group'>
              <label htmlFor="confirmPassword">Confirm Password</label>
              <input 
                type='password' 
                id="confirmPassword"
                name="confirmPassword"
                className='form-input' 
                placeholder='Confirm your password'
                value={formData.confirmPassword}
                onChange={handleChange}
                required
              />
            </div>
            
            <button type="submit" className='form-button'>Register</button>
          </form>
          
          <p className='form-footer'>
            Already have an account? <Link to="/login" className='form-link'>Login</Link>
          </p>
        </div>
      </div>
    </div>
  )
}

export default Register
