import multer from 'multer'

const upload=multer({
    storage:multer.memoryStorage(),
    limits:{
        fileSize:5*1024*1024,
        files:1,
        fields:0,
        parts:1
    },

    fileFilter:(req,file,cb)=>{
        const isPDF=file.mimetype==="application/pdf"&&file.originalname.toLowerCase().endsWith(".pdf");

        if(!isPDF){
            const error=new Error("Only PDF files are allowed")
            error.status=415;
            return cb(error);
        }
        cb(null,true);
    }
})

export default upload;

