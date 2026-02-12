const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const mongoose = require('mongoose');
const QRCode = require('qrcode');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

// Middleware
app.use(express.json());

// MongoDB Connection
const mongoURI = 'mongodb+srv://andre_db_user:your_actual_password@cluster0.4n3jsrs.mongodb.net/?appName=Cluster0'; // Replace with your MongoDB URI
mongoose.connect(mongoURI, { useNewUrlParser: true, useUnifiedTopology: true })
  .then(() => console.log('Connected to MongoDB'))
  .catch(err => console.error('MongoDB connection error:', err));

// Session Management Endpoints
const sessions = []; // Temporary in-memory storage

app.post('/create-session', (req, res) => {
  const { question } = req.body;
  const sessionId = `session-${Date.now()}`;
  const newSession = { sessionId, question, votes: { left: 0, right: 0 } };
  sessions.push(newSession);
  res.status(201).json(newSession);
});

app.get('/session/:id', (req, res) => {
  const session = sessions.find(s => s.sessionId === req.params.id);
  if (!session) {
    return res.status(404).json({ error: 'Session not found' });
  }
  res.json(session);
});

app.post('/vote', (req, res) => {
  const { sessionId, vote } = req.body;
  const session = sessions.find(s => s.sessionId === sessionId);
  if (!session) {
    return res.status(404).json({ error: 'Session not found' });
  }
  if (vote === 'left') session.votes.left += 1;
  if (vote === 'right') session.votes.right += 1;
  io.emit('vote-update', session.votes); // Broadcast updated votes
  res.json(session);
});

// Routes
app.get('/', (req, res) => {
  res.send('Voting backend is running!');
});

// QR Code Generation Endpoint
app.get('/generate-qr', async (req, res) => {
  try {
    const url = req.query.url || 'http://example.com';
    const qrCode = await QRCode.toDataURL(url);
    res.json({ qrCode });
  } catch (err) {
    res.status(500).json({ error: 'Failed to generate QR code' });
  }
});

// WebSocket Integration
io.on('connection', (socket) => {
  console.log('A user connected');

  socket.on('vote', (data) => {
    console.log('Vote received:', data);
    io.emit('vote-update', data); // Broadcast vote updates
  });

  socket.on('disconnect', () => {
    console.log('A user disconnected');
  });
});

// Start Server
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});