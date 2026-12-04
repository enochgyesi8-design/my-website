const express = require('express');
const http = require('http');
const path = require('path');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server);
const PORT = process.env.PORT || 3000;

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const applications = [];

// Route to serve the main dashboard / application page
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// API Endpoint to retrieve all applications
app.get('/api/applications', (req, res) => {
  res.json({ success: true, applications });
});

// API Endpoint to handle new applications
app.post('/api/applications', (req, res) => {
  const {
    firstName,
    lastName,
    dateOfBirth,
    gender,
    gradeLevel,
    academicYear,
    term,
    guardianName,
    guardianRelationship,
    guardianPhone,
    guardianEmail,
    address,
    emergencyName,
    emergencyPhone,
    consent
  } = req.body;

  if (!firstName || !lastName || !dateOfBirth || !gender || !gradeLevel || !academicYear || !term || !guardianName || !guardianRelationship || !guardianPhone || !guardianEmail || !address || !emergencyName || !emergencyPhone || consent !== 'yes') {
    return res.status(400).json({ success: false, message: 'Please complete all required fields and give consent.' });
  }

  const application = {
    id: `ADM-${new Date().getFullYear()}-${String(applications.length + 1).padStart(4, '0')}`,
    ...Object.fromEntries(Object.entries(req.body).map(([key, value]) => [key, typeof value === 'string' ? value.trim() : value])),
    status: 'Pending Review',
    submittedAt: new Date().toISOString()
  };

  applications.unshift(application);
  io.emit('applicationReceived', application);

  res.status(201).json({
    success: true,
    message: 'Application submitted successfully.',
    application
  });
});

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
  io.emit('applicationUpdated', application);
  res.json({ success: true, application });
});

// Start the server
server.listen(PORT, () => {
  console.log(`School Admission App is running at http://localhost:${PORT}`);
});
