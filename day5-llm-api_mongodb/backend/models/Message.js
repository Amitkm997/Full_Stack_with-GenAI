import mongoose from 'mongoose'

const messageSchema=new mongoose.Schema({
    conversationId:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"Conversation",
        required:true,
        index:true
    },
    role:{
        type:String,
        enum:["user","assistant"],
        required:true
    },
    content:{
        type:String,
        required:true
    }
},{timestamps:true})


messageSchema.index({
  conversationId: 1,
  createdAt: 1,
  _id: 1
});

export default mongoose.model("Message",messageSchema);