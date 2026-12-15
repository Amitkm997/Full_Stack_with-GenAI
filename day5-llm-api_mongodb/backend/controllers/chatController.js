import Message from '../models/Message.js'
import mongoose from 'mongoose';
import Conversation from '../models/Conversation.js'
import {
  generateAIResponse,
  generateAIStream
} from "../services/geminiService.js";

const DEMO_USER_ID = "demo-user-1"

// Create a new conversation
export const createConversation = async (req, res) => {
  try {
    const conversation = await Conversation.create({
      title: "New Conversation",
      userId: DEMO_USER_ID
    })

    res.status(201).json(
      conversation
    );
  } catch (error) {
    res.status(500).json({
      error: "Failed to create conversation"
    })
  }
}

//Retrive all conversations
export const getConversations = async (req, res) => {
  try {
    const conversations = await Conversation.find({
      userId: DEMO_USER_ID
    }).sort({ updatedAt: -1 })

    res.status(200).json(conversations)
  } catch (error) {
    res.status(500).json({
      error: "Falied to retrieve conversations"
    })
  }
}

//Retrive messages from one conversation
export const getMessage = async (req, res) => {
  try {

    const { conversationId } = req.params;

    if (!mongoose.isValidObjectId(conversationId)) {
      return res.status(400).json({
        error: "Invalid Conversation ID"
      });
    }

    const conversation = await Conversation.findOne({
      _id: conversationId,
      userId: DEMO_USER_ID
    });

    if (!conversation) {
      return res.status(404).json({
        error: "Conversation not found"
      });
    }

    const messages = await Message.find({
      conversationId
    }).sort({ createdAt: 1, _id: 1 });

    return res.json(messages);

  } catch (error) {

    return res.status(500).json({
      error: "Failed to retrieve messages"
    });

  }
};

//Send a message and continue the conversation
export const sendMessage=async(req,res)=>{
  try{
    const{conversationId,question}=req.body;

    if(!mongoose.isValidObjectId(conversationId)||typeof question !== 'string' || !question.trim() || question.length>400){
      return res.status(400).json({
        error:"Invalid conversation ID or question"
      })
    }

    const conversation=await Conversation.findOne({
      _id:conversationId,
      userId:DEMO_USER_ID
    })

    // console.log(conversation)

    if(!conversation){
      return res.status(404).json({
        error:"Converesation not found"
      })
    }

    //save the user's question first
    const userMessage=await Message.create({
      conversationId,
      role:'user',
      content:question.trim()
    })
    
    //Fetch recent message in reverse chronological order
    const recentMessage=await Message.find({
      conversationId
    }).sort({createdAt:-1,_id:-1}).limit(10).lean();

    

    //Restore chronological order for the model
    const history = recentMessage.reverse();
    console.log("Reached till here")
    //Generate response using previous context
    const answer=await generateAIResponse(history);
    
    console.log(answer)
    
    //save the assistant response
    const assistantMessage=await Message.create({
      conversationId,
      role:"assistant",
      content:answer
    })

    //Set title based on the first question
    if(conversation.title==="New Conversation"){
      conversation.title=question.trim().slice(0,50);
    }

    //Refresh Conversation's updatedAt timesStamps
    conversation.updatedAt=new Date();
    await conversation.save();

    return res.status(201).json({
      answer,
      userMessage,
      assistantMessage,
      conversationId
    })
  }catch(error){
    res.status(500).json({
      message:"Failer to gengerate AI response",
      error:error.message
    })
  }
}



export const streamMessage = async (req, res) => {

  try {

    const { question } = req.body ?? {};

    if (
      typeof question !== "string" ||
      !question.trim()
    ) {
      return res.status(400).json({
        error: "Question is required"
      });
    }

    const history = [
      {
        role: "user",
        content: question.trim()
      }
    ];

    res.setHeader(
      "Content-Type",
      "text/event-stream; charset=utf-8"
    );

    res.setHeader(
      "Cache-Control",
      "no-cache, no-transform"
    );

    res.setHeader(
      "X-Accel-Buffering",
      "no"
    );

    res.flushHeaders();

    for await (const chunk of generateAIStream(history)) {

      if (res.destroyed) {
        return;
      }

      console.log(chunk);

      res.write(
        `data: ${JSON.stringify({
          type: "delta",
          text: chunk
        })}\n\n`
      );

    }

    if (!res.destroyed) {

      res.write(
        `data: ${JSON.stringify({
          type: "done"
        })}\n\n`
      );

      res.end();

    }

  } catch (error) {

    console.error(error);

    if (res.destroyed) return;

    if (!res.headersSent) {

      return res.status(500).json({
        error: "Failed to generate response"
      });

    }

    res.write(
      `data: ${JSON.stringify({
        type: "error",
        message: "Failed to generate response"
      })}\n\n`
    );

    res.end();

  }

};