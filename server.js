// ================== IMPORTS ==================
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import axios from "axios";

// ================== CONFIG ==================
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

if (!process.env.DEEPSEEK_API_KEY) {
  console.error("❌ DEEPSEEK_API_KEY missing in .env");
  process.exit(1);
}

if (!process.env.UNSPLASH_ACCESS_KEY) {
  console.error("❌ UNSPLASH_ACCESS_KEY missing in .env");
  process.exit(1);
}

// ================== MIDDLEWARE ==================
app.use(cors());
app.use(express.json({ limit: "10mb" }));

// ================== DEEPSEEK HELPER ==================
async function askDeepSeek(messages, temperature = 0.6) {
  const response = await axios.post(
    `${process.env.DEEPSEEK_BASE_URL}/v1/chat/completions`,
    {
      model: process.env.DEEPSEEK_MODEL || "deepseek-chat",
      messages,
      temperature
    },
    {
      headers: {
        Authorization: `Bearer ${process.env.DEEPSEEK_API_KEY}`,
        "Content-Type": "application/json"
      }
    }
  );

  return response.data.choices[0].message.content;
}

// ================== TEMP DATABASE ==================
let teachers = [
  {
    id: "TCH101",
    name: "Rajesh Sharma",
    password: "123456",
    collegeCode: "SUT2026",
    role: "teacher"
  }
];

let students = [
  {
    id: "STD231045",
    name: "Aarav Sharma",
    password: "123456",
    className: "SY Computer Science",
    collegeCode: "SUT2026",
    role: "student",
    attendance: 92,
    assignmentsDone: 8,
    testScore: 28,
    overall: 88,
    createdAt: "2023-08-01"
  }
];

let assignments = [];
let tests = [];
let notices = [];
let attendanceRecords = [];

// ================== LOGIN API ==================
app.post("/api/login", (req, res) => {
  const { userId, password, role } = req.body;

  let user =
    role === "teacher"
      ? teachers.find(t => t.id === userId)
      : students.find(s => s.id === userId);

  if (!user || user.password !== password) {
    return res.status(401).json({ success: false });
  }

  res.json({
    success: true,
    role: user.role,
    id: user.id,
    name: user.name,
    className: user.className || null
  });
});

// ================== TEST ROUTE ==================
app.get("/", (req, res) => {
  res.json({
    status: "OK",
    service: "Study-Buddy AI (DeepSeek)"
  });
});

// ================== IMAGE HELPERS ==================
function getImageQuery(question) {
  const q = question.toLowerCase();
  if (q.startsWith("what is") || q.startsWith("define")) return null;

  const map = {
    java: "java programming code",
    python: "python programming code",
    cpu: "cpu block diagram",
    os: "operating system diagram",
    dbms: "database management system diagram"
  };

  for (const k in map) if (q.includes(k)) return map[k];
  return null;
}

async function fetchImages(query) {
  try {
    const res = await axios.get(
      "https://api.unsplash.com/search/photos",
      {
        headers: {
          Authorization: `Client-ID ${process.env.UNSPLASH_ACCESS_KEY}`
        },
        params: { query, per_page: 3 }
      }
    );

    return res.data.results.map(img => ({
      url: img.urls.small
    }));
  } catch {
    return [];
  }
}

// ================== AI CHAT ==================
app.post("/api/ask-ai", async (req, res) => {
  try {
    const { question } = req.body;

    const answer = await askDeepSeek(
      [
        { role: "system", content: "You are Study-Buddy, a friendly AI tutor." },
        { role: "user", content: question }
      ],
      0.6
    );

    const imageQuery = getImageQuery(question);
    const images = imageQuery ? await fetchImages(imageQuery) : [];

    res.json({ answer, images });
  } catch (err) {
    res.status(500).json({ error: "AI failed" });
  }
});

// ================== EXAM GENERATOR ==================
app.post("/api/generate-exam", async (req, res) => {
  try {
    const { text, questionCount, difficulty, questionType } = req.body;

    const prompt = `
Create ${questionCount} exam questions.
Return ONLY JSON.

FORMAT:
{
 "questions":[
  {
   "question":"",
   "options":["A","B","C","D"],
   "correctAnswer":"A",
   "explanation":"",
   "type":"${questionType}",
   "difficulty":"${difficulty}"
  }
 ]
}

CONTENT:
${text}
`;

    const raw = await askDeepSeek(
      [
        { role: "system", content: "You are an expert exam creator." },
        { role: "user", content: prompt }
      ],
      0.4
    );

    const parsed = JSON.parse(raw);
    res.json({ success: true, questions: parsed.questions });
  } catch {
    res.status(500).json({ error: "Exam generation failed" });
  }
});

// ================== WAR MODE ==================
app.post("/api/war/generate", async (req, res) => {
  try {
    const { text, questionCount = 10, difficulty = "medium" } = req.body;

    const prompt = `
Generate ${questionCount} MCQs.
Return ONLY JSON.

FORMAT:
{
 "questions":[
  {
   "question":"",
   "options":["A","B","C","D"],
   "correctAnswer":"A",
   "explanation":""
  }
 ]
}

CONTENT:
${text}
`;

    const raw = await askDeepSeek(
      [
        { role: "system", content: "You are Study-Buddy WAR MODE AI." },
        { role: "user", content: prompt }
      ],
      0.6
    );

    const parsed = JSON.parse(raw);
    res.json({ success: true, questions: parsed.questions });
  } catch {
    res.status(500).json({ error: "War mode failed" });
  }
});

// ================== NOTE ANALYZER ==================
app.post("/api/analyze-notes", async (req, res) => {
  try {
    const { text } = req.body;

    const prompt = `
Convert notes into bullet points.
No headings. Short points.

NOTES:
${text}
`;

    const raw = await askDeepSeek(
      [
        { role: "system", content: "You summarize notes for exams." },
        { role: "user", content: prompt }
      ],
      0.3
    );

    const points = raw
      .split("\n")
      .map(p => p.replace(/^[-•\d.]+/, "").trim())
      .filter(Boolean);

    res.json({ success: true, points });
  } catch {
    res.status(500).json({ error: "Note analysis failed" });
  }
});
app.post("/api/ask-ai", async (req, res) => {
  console.log("QUESTION RECEIVED:", req.body.question);
  
});
app.get("/api/ask-ai", (req, res) => {
  res.send("AI route working");
});
// ================== START SERVER ==================
app.listen(PORT, () => {
  console.log(`
=========================================
🚀 Study-Buddy AI Server (DeepSeek)
=========================================
URL: http://localhost:${PORT}
AI: DeepSeek Chat
=========================================
`);
});
