import { Worker } from "bullmq";
import {connection} from "./queue";

const email_worker = new Worker(
    "email-queue",
    async (job)=>{
        const { id, name ,email, message} = job.data;
        console.log(`Processing email for ${id} | ${name} | ${email}: ${message}`);
        await new Promise((resolve) => setTimeout(resolve, 2000));
        return { success: true, jobID: id };
    },
    {connection}
);

email_worker.on("error", (err) => {
    console.log(`Error: ${err}`);
});

email_worker.on("failed", (job) => {
    console.log(`Job ${job.id} failed`);
});

email_worker.on("completed", (job) => {
    console.log(`Job ${job.id} completed`);
})
