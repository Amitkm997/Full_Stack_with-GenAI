import { extractPDFText } from "../services/pdfService.js";

import { analyzeResume } from "../services/geminiService.js";

import {cleanText,redactContactInformation} from '../utils/textUtils.js'


export async function analyzeResumeController(req,res,next) {
    try{
        if(!req.file){
            return res.status(400).json({
                success:false,
                message:"Please upload a PDF resume"
            })
        }

        const extractedText=await extractPDFText(req.file.buffer);

        let text = cleanText(extractedText)

        if(text.length<30){
            return res.status(422).json({
                success:false,
                message:"Insufficient readable text. Sccanned PDFs may require OCR."
            });
        }

        if(text.length>30000){
            return res.status(413).json({
                success:false,
                message:"Resume text is too long"
            });
        }

        text=redactContactInformation(text);
        const analysis=await analyzeResume(text);  //analyze by gemini

        res.status(200).json({
            success:true,
            data:analysis
        });
    }catch (error) {
    console.error("Resume Analysis Error:", error);

    return res.status(500).json({
        success: false,
        message: "Unable to analyze resume",
        error: error.message
    });
}finally{
        if(req.file?.buffer){
            req.file.buffer=null
        }
    }
}