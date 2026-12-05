import React, { useContext, useState } from 'react'
import ChatContext from '../../context/ChatContext'

function ChatSidebar() {
	const [title, setTitle] = useState('')
	const { chat, chats, createChat, selectChat, startNewChat, creatingChat, chatError } = useContext(ChatContext)

	const handleCreateChat = async(event) => {
		event.preventDefault()

		if (!title.trim()) {
			startNewChat()
			return
		}

		const createdChat = await createChat(title)

		if (createdChat) {
			setTitle('')
		}
	}

	return (
		<aside className='chat-sidebar'>
			<div className='chat-sidebar__header'>
				<p className='chat-sidebar__eyebrow'>Workspace</p>
				<h2>Chats</h2>
				<form className='chat-sidebar__create' onSubmit={handleCreateChat}>
					<input
						type='text'
						value={title}
						onChange={(event) => setTitle(event.target.value)}
						placeholder='Enter chat title'
						className='chat-sidebar__create-input'
					/>
					<button type='submit' className='chat-sidebar__action' disabled={creatingChat}>
						{creatingChat ? 'Creating...' : 'New Chat'}
					</button>
				</form>
				{chatError && <p className='chat-sidebar__error'>{chatError}</p>}
			</div>

			<div className='chat-sidebar__search'>
				<input type='text' placeholder='Search conversations' />
			</div>

			<nav className='chat-sidebar__list'>
				{chats.length === 0 ? (
					<p className='chat-sidebar__empty'>No chats yet. Create one to get started.</p>
				) : (
					chats.map((item, index) => (
						<button
							key={item._id || `${item.title}-${index}`}
							type='button'
							className={`chat-sidebar__item ${chat?._id === item._id ? 'chat-sidebar__item--active' : ''}`}
							onClick={() => selectChat(item)}
						>
							<span className='chat-sidebar__item-title'>{item.title}</span>
							<span className='chat-sidebar__item-time'>Just now</span>
						</button>
					))
				)}
			</nav>
		</aside>
	)
}

export default ChatSidebar
