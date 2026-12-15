import express from 'express'
import dotenv from 'dotenv'
import cors from 'cors'
import { connectDB } from './config/db.js';
import chatRoutes from './routes/chatRoute.js'
import dns from 'node:dns'
dns.setServers(["8.8.8.8", "1.1.1.1"]);
const app=express();// initilized express 

app.use(cors({
    origin:"http://localhost:5173"
}));

app.use(express.json({
    limit:"20kb"
}))

app.use("/api",chatRoutes)
dotenv.config() // configured dotenv

const PORT =process.env.PORT;

connectDB()

app.listen(PORT,()=>{
    console.log(`Server is running on port ${PORT}`)
})