const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const cors = require('cors');
const fs = require('fs');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*', methods: ['GET', 'POST', 'PATCH', 'DELETE'] }
});

const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'applications.json');

// Load saved applications if file exists, so Render restart no go clear am
let applications = [];
try {
  if (fs.existsSync(DATA_FILE)) {
    applications = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  }
} catch (e) { applications = []; }

function saveToFile() {
  try { fs.writeFileSync(DATA_FILE, JSON.stringify(applications, null, 2)); } catch (e) {}
}

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// GET all
app.get('/api/applications', (req, res) => {
  res.json({ success: true, applications });
});

// CREATE
app.post('/api/applications', (req, res) => {
  const { studentName, dateOfBirth, gender, guardianName, guardianPhone, guardianEmail, previousSchool, gradeApplying, address, notes } = req.body;
  if (!studentName || !dateOfBirth || !gender || !guardianName || !guardianPhone || !gradeApplying) {
    return res.status(400).json({ success: false, message: 'Please fill in all required fields.' });
  }
  const application = {
    id: Date.now().toString(),
    applicationNumber: `ADM-${new Date().getFullYear()}-${String(applications.length + 1).padStart(4, '0')}`,
    studentName, dateOfBirth, gender, guardianName, guardianPhone, guardianEmail, previousSchool, gradeApplying, address, notes,
    status: 'Pending Review',
    submittedAt: new Date().toISOString()
  };
  applications.unshift(application);
  saveToFile();
  io.emit('newApplication', application);
  res.status(201).json({ success: true, message: 'Application submitted successfully!', application });
});

// UPDATE STATUS - Admit / Reject
app.patch('/api/applications/:id/status', (req, res) => {
  const application = applications.find((item) => item.id === req.params.id);
  if (!application) {
    return res.status(404).json({ success: false, message: 'Application not found.' });
  }
  const allowedStatuses = ['Pending Review', 'Under Review', 'Accepted', 'Rejected'];
  if (!allowedStatuses.includes(req.body.status)) {
    return res.status(400).json({ success: false, message: 'Invalid application status.' });
  }
  application.status = req.body.status;
  saveToFile();
  io.emit('applicationUpdated', application);
  res.json({ success: true, application });
});

// DELETE - Remove applicant - NEW!
app.delete('/api/applications/:id', (req, res) => {
  const index = applications.findIndex((item) => item.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({ success: false, message: 'Application not found.' });
  }
  const removed = applications.splice(index, 1)[0];
  saveToFile();
  io.emit('applicationDeleted', removed);
  res.json({ success: true, message: 'Application removed.' });
});

io.on('connection', (socket) => {
  console.log('A user connected');
  socket.on('disconnect', () => console.log('User disconnected'));
});

server.listen(PORT, () => {
  console.log(`School Admission App is running at http://localhost:${PORT}`);
});
