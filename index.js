import { GoogleGenAI } from "@google/genai";
import express from "express";
import dotenv from "dotenv";
import { GoogleAuth } from 'google-auth-library';
import cors from "cors"; 

const app = express();
app.use(express.json());
dotenv.config();
const port = process.env.PORT || 3000;

const apiKey = process.env.GEMINI_API_KEY;
const geminiAI = new GoogleGenAI({apiKey});
const systemInstruction = "You are an expert news reporter who curates content and provides a brief to the point response in Pakistani Korangi slang Roman Urdu. You do not give long paragraphs but just some bullet points with the summary."

app.use(cors());

app.listen(port, async () => {
	console.log(`Server is running on port ${port}`);
});

app.get("/", (req, res) => {
	res.send("Hello World");
});

app.get("/news", async (req, res) => {
  const prompt = "latest tech news in last 24 hours"
  // Initialize the chat with the model and tools
  const chat = await geminiAI.chats.create({
    model: "gemini-2.5-flash",
    config: {
      tools: [
        {
          googleSearch: {}
        }
      ],
      systemInstruction
    }
  })
  // Send the prompt and wait for the result
  const result = await chat.sendMessage({"message": prompt})
  res.send(result.text);
})

app.get('/email', async (req, res) => {
    try {

        const toEmail = req.query.to;

        if (!toEmail) {
          return res.status(400).send("Missing 'to' query parameter");
        }

        // 1. Setup Auth (Uses Cloud Run's built-in identity)
        const auth = new GoogleAuth();
        const client = await auth.getClient();

        // 2. Define your Integration URL
        // REPLACE THESE VARIABLES WITH YOUR ACTUAL VALUES
        const projectId = 'abc-xyz-e6838';
        const location = 'us-central1'; // or your region
        const integrationName = 'tldr';
        
        const url = `https://integrations.googleapis.com/v1/projects/${projectId}/locations/${location}/integrations/${integrationName}:execute`;

        // 3. Call the Integration securely
        const response = await client.request({
            url: url,
            method: 'POST',
            data: { 
                trigger_id: "api_trigger/tldr_API_1", // Check your console for the ID
                inputParameters: {
                  to_email: {
                  stringValue: toEmail
                  }
                }
            }
        });

        console.log('Integration triggered successfully');
        res.status(200).send(response.data + 'Email sent probably!');

    } catch (error) {
        console.error('Error triggering integration:', error);
        res.status(500).send('Email not sent' + error);
    }
});