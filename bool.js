import express from "express";
import { emailQueue } from "./src/queue";


const app = express()
app.use(express.json())


app.post("/welcome-email", async (req, res) => {

    const { id, name, email, message } = req.body;
    await emailQueue.add("send-welcome-email", { id, name, email, message }, {
        attempts: 5, backoff: {
            type: "exponential",
            delay: 3000
        }
    })
    res.status(200).json({ message: "Email sent successfully" })
})

app.listen(3000, () => {
    console.log("Server is running on port 3000")
})