import express from "express";
import Redis from "ioredis";
import mongoose from "mongoose";

const app = express()
app.use(express.json())
app.use(express.urlencoded({ extended: true }))
const redis = new Redis({
    host: 'localhost',
    port: 6379
})


app.get('/redis', async (req, res) => {
    const reply = await redis.ping()
    res.json({
        redis: reply
    })
})

app.get('/mongo', async (req, res) => {
    const url = `mongodb://localhost:27017/root-redis`
    if (mongoose.connection.readyState === 0) {
        await mongoose.connect(url)
    }

    res.json({
        mongo: "connected",
        databaseName: mongoose.connection.name,
        host: mongoose.connection.host,
        port: mongoose.connection.port
    })
})


// banner redis
const BANNER_KEY = "app:banner"

app.post('/banner', async (req, res) => {
    const text = req.body.text
    await redis.set(
        BANNER_KEY,
        text
    )

    res.json({
        success: true
    })
})

app.get('/banner', async (req, res) => {
    const message = await redis.get(BANNER_KEY)
    if (!message) {
        return res.status(404).json({
            success: false,
            message: "Banner not found"
        })
    }
    return res.status(200).json({
        success: true,
        message
    })
})

app.delete('/delete', async (req, res) => {
    await redis.del(BANNER_KEY)
    res.status(200).json({
        success: true,
        message: "Banner deleted successfully"
    })
})


app.get('/banner/exist', async (req, res) => {
    const exist = await redis.exists(BANNER_KEY)
    res.status(200).json({
        success: true,
        exist: Boolean(exist)
        // exist: exist
    })
})


// OTP system -- TTL

function otpKey(phone) {
    return `user:otp:${phone}`
}

app.post('/otp', async (req, res) => {
    const phone = req.body?.phone
    if (!phone) return res.status(400).json({
        success: false,
        message: "Phone number is required"
    })

    const otp = Math.floor(1000 + Math.random() * 8999)
    await redis.set(otpKey(phone), otp, "EX", 60) // 60 sec valid
    res.status(200).json({
        success: true,
        otp,
        message: "OTP sent successfully"
    })
})


app.post('/otp/verify', async (req, res) => {
    const { phone, otp } = req.body || {}
    if (!phone || !otp) return res.status(400).json({
        success: false,
        message: "Phone number and OTP are required"
    })

    const savedOTP = await redis.get(otpKey(phone))
    if (!savedOTP) return res.status(404).json({
        success: false,
        message: "OTP not found"
    })
    if (savedOTP !== otp) return res.status(400).json({
        success: false,
        message: "Invalid OTP"
    })

    await redis.del(otpKey(phone))
    res.status(200).json({
        success: true,
        message: "OTP verified successfully"
    })
})


app.get('/otp/:phone', async (req, res) => {
    const { phone } = req.params
    const ttl = await redis.ttl(otpKey(phone))

    if (!ttl) return res.status(404).json({
        success: false,
        message: "OTP not found"
    })
    res.status(200).json({
        success: true,
        ttl
    })
})

app.listen(3000, () => {
    console.log("server run on 3000")
    // http://localhost:3000
    // redis http://localhost:6379
    // mongodb http://localhost:27017
})