import dotenv from 'dotenv'
import express from 'express'
import apiRoutes from './src/routes/apiRoutes.js'
import cors from 'cors'

const app=express();

app.use(express.json())

app.use(cors())
const PORT=process.env.PORT;

// Load environment variables
dotenv.config()

//Api routes
app.use('/',apiRoutes)

app.listen(PORT,()=>{
    console.log(`Server is running on port ${PORT}` )
})