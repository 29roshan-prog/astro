import express from "express";
import OpenAI from "openai";
import cors from "cors";
import dotenv from "dotenv";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json({ limit: "10mb" }));

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

app.get("/", (req, res) => {
  res.send("DestinyAI Backend Running 🚀");
});

app.post("/analyze-palm", async (req, res) => {
  try {
    const { imageBase64, name, language } = req.body;

    if (!imageBase64) {
      return res.status(400).json({ error: "No image provided" });
    }

    // -----------------------------
    // STEP 1: Extract structured palm features
    // -----------------------------
    const visionResponse = await openai.chat.completions.create({
      model: "gpt-4o",
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content:
            "Analyze palm image visually and return structured JSON only with keys: life_line, head_line, heart_line, fate_line."
        },
        {
          role: "user",
          content: [
            { type: "text", text: "Describe visible palm lines." },
            {
              type: "image_url",
              image_url: {
                url: imageBase64
              }
            }
          ]
        }
      ],
      max_tokens: 500
    });

    const traits = JSON.parse(
      visionResponse.choices[0].message.content
    );

    // -----------------------------
    // STEP 2: Language Enforcement
    // -----------------------------
    const selectedLanguage = language || "English";

    const interpretation = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: `
You are a premium modern AI palmistry advisor.

STRICT RULE:
You MUST write the entire response ONLY in ${selectedLanguage}.
DO NOT use English unless ${selectedLanguage} is English.
DO NOT mix languages.
Headings must also be translated into ${selectedLanguage}.

Translate these headings properly:
Personality
Career
Love
Money

Write in warm, confident tone.
Use short readable paragraphs.
No disclaimers.
No mention of traits or analysis.
Make it feel personal and powerful.
`
        },
        {
          role: "user",
          content: `
User name: ${name || "User"}.
Palm traits: ${JSON.stringify(traits)}.
Generate a personalized palm reading.
`
        }
      ],
      max_tokens: 1000
    });

    res.json({
      reading: interpretation.choices[0].message.content
    });

  } catch (error) {
    console.error("🔥 ERROR:", error);
    res.status(500).json({ error: error.message });
  }
});

app.listen(5000, () => {
  console.log("Server running at http://localhost:5000 🚀");
});