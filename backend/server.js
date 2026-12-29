require('dotenv').config();
const express = require('express');
const http = require('http');
const jwt = require('jsonwebtoken');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server);
io.use((socket, next) => {
  try { jwt.verify(socket.handshake.auth.token, process.env.JWT_SECRET); next(); }
  catch { next(new Error('unauthorized')); }
});
app.set('io', io);
app.use(require('cors')());
app.use(express.json());
app.use('/api', require('./routes/api'));

require('./config/db')()
  .then(() => server.listen(process.env.PORT || 5000, () => console.log('HMS API running')))
  .catch((e) => { console.error('MongoDB connection failed:', e.message); process.exit(1); });
