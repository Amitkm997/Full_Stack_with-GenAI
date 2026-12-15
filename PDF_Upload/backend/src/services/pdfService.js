import {PDFParse} from "pdf-parse";

function createError(message,status){
    const error =new Error(message);
    error.status=status;
    return error;
}

export  const extractPDFText=async(buffer)=>{
    const signature=buffer.subarray(0,5).toString('ascii');

    if(signature!="%PDF-"){
        throw createError("Invalid PDF file",415)
    }

    const parser=new PDFParse({
        data:buffer
    });

    try{
        const info=await parser.getInfo();

        if(info.total>10){
            throw createError("Resume cannot exceed 10 pages",415);
        }

        const result=await parser.getText();

        return result.text;

    }catch(error){
        if(error.status){
            throw error;
        }

        throw createError(
            "Unable to read this PDF. It amy be damaged or encrypted.",422
        )
    }finally{
        await parser.destroy();
    }
}