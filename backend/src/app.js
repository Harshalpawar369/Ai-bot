const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser')

const authRoute = require('./routers/auth.route.js')
const chatRoute = require('./routers/chat.route.js')

const app = express();

const allowedOrigins = [
	process.env.FRONTEND_URL,
	'http://localhost:5173'
].filter(Boolean)

app.set("trust proxy", 1);

app.use(cors({
  origin: "https://chat-bot-eta-ten.vercel.app",
  credentials: true,
}));

app.use(express.json())
app.use(express.urlencoded({extended: true}))
app.use(cookieParser())

app.get('/health', (req, res) => {
	res.status(200).json({ status: 'ok', uptime: process.uptime() })
})

app.use('/api/auth/user', authRoute)

app.use('/api/chat', chatRoute)

module.exports = app;
