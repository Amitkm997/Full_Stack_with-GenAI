import express from 'express'
import { getOpenAIResponse } from '../services/openaiService.js';
import { getGeminiResponse } from '../services/geminiService.js';

const router=express.Router();

// AI chat bot
router.post('/chat',async(req,res)=>{
    try{
        const{question,provider="gemini"}=req.body ?? {};
        
        // checking for question ask validation
        if(typeof question !="string" || !question.trim()){
            return res.status(400).json({
                success:false,
                message:"Please provided valid Question/prompt"
            })
        }

        // checking for provider validitation
        if(!["gemini","openai"].includes(provider)){
            return res.status(400).json({
                success:false,
                message:"Invalid Provider"
            })
        }


        const answer=

        provider=="gemini"
        ?await getGeminiResponse(question):
        await getOpenAIResponse(question)
        
        
        return res.status(200).json({
            success:true,
            provider:provider,
            question:question,
            answer:answer
        })

    }catch(err){
        console.log(err)
    }
})

// AI concept Explainer
router.post('/explain',async(req,res)=>{
    try{
        const {topic}=req.body || {};
        

        //checking for topic provided valid or not
        if(typeof topic!=="string" || !topic.trim()){
            return res.status(400).json({
                success:false,
                message:"Please provide valid topic"
            })
        }

        const prompt=`
           Explain ${topic} to biginners.

           Includes:
           Realife Examples,
           ES6 javascript code,
           Definations,
           Line by line explanation,
           3 Assignemnts to practice

        `

        const answer=await getGeminiResponse(prompt)


    }catch(error){
        console.log(error)
    }
})

// MCQ Generator 
router.post('/mcq_generator',async(req,res)=>{
    try{
        const {topic}=req.body || {};

        if(typeof topic!=="string" ||!topic.trim()){
            return res.status(400).json({
                success:true,
                message:"Topic provided is not appropriate"
            })
        }

        const prompt=`
          Generate Five MCQs on the topic ${topic} for biginners.
          it should have live experince like user can anwser and at the end it should examine show the result at the last 
          Question
          four MCQ for choosing correct answer
          give the checkbox for each question
          and explanation
        `

        const answer=await getGeminiResponse(prompt)
        
        return res.status(200).json({
            success:true,
            answer:answer
            // answer:"Check_Dummy"
        })
        
    }catch(error){
        console.log(error)
    }
})

export default router;
