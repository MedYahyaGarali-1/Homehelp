const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const logger = require('../utils/logger');

let io;

const initializeSocket = (server) => {
  io = new Server(server, {
    cors: {
      origin: process.env.CLIENT_URL || 'http://localhost:3000',
      methods: ['GET', 'POST'],
    },
  });

  // Authentication middleware for socket
  io.use((socket, next) => {
    const token = socket.handshake.auth.token;
    if (!token) {
      return next(new Error('Authentication required'));
    }
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.userId = decoded.id;
      socket.userRole = decoded.role;
      next();
    } catch (err) {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    logger.info(`User connected: ${socket.userId}`);

    // Join personal room for notifications
    socket.join(`user:${socket.userId}`);

    // Chat: join a conversation room
    socket.on('join_chat', (conversationId) => {
      socket.join(`chat:${conversationId}`);
      logger.info(`User ${socket.userId} joined chat: ${conversationId}`);
    });

    // Chat: send message
    socket.on('send_message', (data) => {
      io.to(`chat:${data.conversationId}`).emit('new_message', {
        ...data,
        senderId: socket.userId,
        timestamp: new Date(),
      });
    });

    // Chat: typing indicator
    socket.on('typing', (data) => {
      socket.to(`chat:${data.conversationId}`).emit('user_typing', {
        userId: socket.userId,
        isTyping: data.isTyping,
      });
    });

    socket.on('disconnect', () => {
      logger.info(`User disconnected: ${socket.userId}`);
    });
  });

  return io;
};

const getIO = () => {
  if (!io) {
    throw new Error('Socket.io not initialized');
  }
  return io;
};

// Send notification to a specific user
const sendNotification = (userId, notification) => {
  if (io) {
    io.to(`user:${userId}`).emit('notification', notification);
  }
};

module.exports = { initializeSocket, getIO, sendNotification };
