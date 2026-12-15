import { GoogleGenAI } from "@google/genai";

const ai=new GoogleGenAI({
    apiKey:process.env.GEMINI_API_KEY
});

export const getGeminiResponse=async(question)=>{
    const response=await ai.models.generateContent({
        // model:process.env.GEMINI_MODEL,
        model:"gemini-3.5-flash",

        contents:question,
        config:{
            systemInstruction:
            "You are an experience javascript trainer. "+
            "Use beginner-friendly examples. Give output in HTML Format,don't give result with ```, give code directly to render response",
        }
    });
    return response.text;
}