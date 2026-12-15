import express from 'express'

import { createConversation,getConversations, getMessage, sendMessage,streamMessage } from '../controllers/chatController.js';

const router=express.Router();

router.post("/conversation",createConversation);
router.get('/conversations',getConversations)
router.get('/conversations/:conversationId/messages',getMessage)
router.post('/chat',sendMessage)
router.post("/chat/stream", streamMessage);

export default router;

