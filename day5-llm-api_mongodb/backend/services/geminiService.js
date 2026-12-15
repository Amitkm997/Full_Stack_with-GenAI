import {GoogleGenAI} from '@google/genai'
import "dotenv/config";

if (!process.env.GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY is missing in .env");
}

const ai=new GoogleGenAI({
    apiKey:process.env.GEMINI_API_KEY
})

export const generateAIResponse=async(history)=>{
    try{
       const contents=history.map((message)=>
    (
        {
            role:message.role==="assistant"?"model":"user",
            parts:[
                {
                    text:message.content
                }
            ]
        }
    ));

    const response=await ai.models.generateContent({
        model:process.env.GEMINI_MODEL,
        contents,

        config:{
            systemInstruction:"You are a helpful programming tutor"+
            "Explain concepts clearly with practical example. Send the response in HTML format so that i can use the response to the reactjs to build the better ui"
        }

    });

    if(!response.text){
        
        throw new Error("The AI returned an empty response.")
    }

    return response.text;
    }catch(error){
        console.log(error)
    }
   
}


export async function* generateAIStream(history) {

  const contents = history.map((message) => ({
    role: message.role === "assistant"
      ? "model"
      : "user",

    parts: [
      {
        text: message.content
      }
    ]
  }));

  const response = await ai.models.generateContentStream({

    model: process.env.GEMINI_MODEL,

    contents: contents

  });

  for await (const chunk of response) {

    if (chunk.text) {

      yield chunk.text;

    }

  }

}