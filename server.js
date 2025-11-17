const express = require('express');
const cors = require('cors');
const fs = require('fs');
const { nanoid } = require('nanoid');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json());

const DATA_FILE = path.join(__dirname, 'mockData.json');

function readData(){
  try { return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8')); }
  catch(e){ return { sessions: [], history: {} }; }
}
function writeData(data){ fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2)); }

// Helper to create dummy tabular answer
function createDummyAnswer(question){
  // For assignment, fixed table structure with few rows
  return {
    answerText: `This is a mocked answer for: "${question}"`,
    table: {
      headers: ["Metric", "Value", "Notes"],
      rows: [
        ["Confidence", "0.87", "Mock confidence score"],
        ["Items", "3", "Number of returned items"],
        ["TimeTaken", "0.02s", "Processing time"]
      ]
    },
    description: "This result is mocked data returned by the backend. Replace with real model later."
  };
}

// Start new chat -> create session
app.post('/api/new-session', (req, res) => {
  const data = readData();
  const id = nanoid(8);
  const title = req.body.title || `Session-${id}`;
  const newSession = { id, title, createdAt: new Date().toISOString() };
  data.sessions.unshift(newSession); // newest first
  data.history[id] = [];
  writeData(data);
  res.json(newSession);
});

// Ask question in session -> returns dummy table + information
app.post('/api/:sessionId/ask', (req, res) => {
  const { sessionId } = req.params;
  const { question } = req.body;
  const data = readData();
  if(!data.history[sessionId]) return res.status(404).json({ error: 'Session not found' });

  const answer = createDummyAnswer(question || '');
  const message = {
    id: nanoid(10),
    role: 'assistant',
    question: question,
    answer,
    feedback: null,
    createdAt: new Date().toISOString()
  };

  data.history[sessionId].push({ role: 'user', text: question, createdAt: new Date().toISOString() });
  data.history[sessionId].push(message);
  writeData(data);
  res.json(message);
});

// Fetch sessions
app.get('/api/sessions', (req,res) => {
  const data = readData();
  res.json(data.sessions);
});

// Fetch session history
app.get('/api/:sessionId/history', (req,res) => {
  const { sessionId } = req.params;
  const data = readData();
  const history = data.history[sessionId] || [];
  res.json(history);
});

// Feedback endpoint (like/dislike)
app.post('/api/:sessionId/feedback', (req,res) => {
  const { sessionId } = req.params;
  const { messageId, feedback } = req.body; // feedback: 'like'|'dislike'
  const data = readData();
  const hist = data.history[sessionId] || [];
  const msg = hist.find(m => m.id === messageId);
  if(!msg) return res.status(404).json({ error: 'Message not found' });
  msg.feedback = feedback;
  writeData(data);
  res.json({ ok: true, message: msg });
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, ()=>console.log(`Mock API server running on http://localhost:${PORT}`));
