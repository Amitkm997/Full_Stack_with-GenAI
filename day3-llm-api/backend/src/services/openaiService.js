import dotenv from "dotenv";
import OpenAI from "openai";

dotenv.config({ override: true });

console.log("Environment debugging:");
console.log("API key exists:", Boolean(process.env.OPENAI_API_KEY));
console.log("API key starts with sk-:",
    process.env.OPENAI_API_KEY?.startsWith("sk-")
);
console.log("Model:", process.env.OPENAI_MODEL);
console.log("Working directory:", process.cwd());
const client=new OpenAI({
    apiKey:process.env.OPENAI_MODEL
})

console.log("API key exists:", !!process.env.OPENAI_API_KEY);

console.log(
    "API key starts with sk-:",
    process.env.OPENAI_API_KEY?.startsWith("sk-")
);

export const getOpenAIResponse=async(question)=>{
  try{
      const response = await client.responses.create({
        model:process.env.OPENAI_API_KEY,
        instructions:
           "You are an experienced JavaScript triner. "+
           "Explain programming concepts using simple examples.",
           input:question
      });

      return response.output_text;
  }catch(err){
      console.log(err)
  }
}