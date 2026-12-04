const express = require('express');
const path = require('path');
const app = express() ;
const PORT = 3000;

 // Serve static files(HTML,CSS,JS) from a folder named 'public'
 app.use(express.static(path.join(__dirname, 'public')));

 // In-memory "database" for demonstration purposes
 const admittedStudent = [];

 // Route to serve the main dashboard / application page
 app.get('/', (req, res) => {
    // This sends an HTML file back to the browser when someone visit http://localhost:3000
    res.sendFile(path.join(__dirname, 'public','index.html'));
 });

 app.listen(PORT,() => {
    console.log(`Server is running smoothly on http:// localhost:${PORT}`)
 });

require('./server');