const express = require('express')
const app = express()
require('dotenv').config();
const uri = process.env.MONGODB_URI;
const SECRET = process.env.JWT_SECRET;
const mongoose = require('mongoose')
mongoose.connect(uri)
.then(()=>{console.log('mongodb is ok')})
app.use(express.json())
const User = require('./models/User')
const bcrypt = require('bcrypt')
const jwt = require('jsonwebtoken')
const PORT = process.env.PORT || 5000;
const authMiddleware =require('./middleware/auth')

const messageSchema = new mongoose.Schema({
    username:{type:String,required:true},
    text:{type:String,required:true},
    createdAt:{type:Date,default:Date.now}

})
const Message = mongoose.model('Message', messageSchema)
const cors = require('cors')
app.use(cors())
app.post('/register',async(req,res)=>{
    try {
        const {username,password}=req.body
        const hashedPassword = await bcrypt.hash(password,10)
        const newUser = new User({username,password:hashedPassword})
        await newUser.save()
        res.status(200).json({message:'user created'})
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
})
app.post('/login',async(req,res)=>{
    try {
        const {username,password} = req.body
        const user = await User.findOne({username})
          if (!user) {
      return res.status(400).json({ message: 'User not found' })
    }
    const isMatch = await bcrypt.compare(password,user.password)
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid password' })
    }
    const token = jwt.sign({
        id: user.id,username:user.username

    },
    SECRET,

)
    res.status(200).json({message:'login succesful',token,username:user.username})
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
})
app.get('/profile',authMiddleware,(req,res)=>{
    res.json({message:`welcome ${req.user.username}!`,user:req.user})
})
app.post('/chat',authMiddleware,async(req,res)=>{
    try {
        const {text}= req.body
        if(!text){
            res.status(404).json({message:"text is required"})
        }
        const newMessage = new Message({
            username: req.user.username,
            text
        })
        await newMessage.save()
        res.status(200).json({ message: 'Message sent!' })
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
})
app.post('/chatrandom',async(req,res)=>{
    try {
        const {username,text}= req.body
        if(!text){
            res.status(404).json({message:"text is required"})
        }
        const newMessage = new Message({
            username,
            text
        })
        await newMessage.save()
        res.status(200).json({ message: 'Message sent!' })
    } catch (error) {
       res.status(500).json({ error: error.message });
    }
})
app.get('/chat',async(req,res)=>{
    try {
        const messages = await Message.find().sort({createdAt:1})
        res.status(200).json({messages})

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
})
app.delete('/chat/all', async(req, res) => {
    try {
        const result = await Message.deleteMany({})
        res.status(200).json({
            message: 'All messages deleted successfully',
            deletedCount: result.deletedCount
        })
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
})
app.listen(PORT,()=>{
    console.log(`Server running on port ${PORT}`);
})