const { Message, Conversation } = require('../models/Chat');
const logger = require('../utils/logger');

/**
 * GET /api/chat/conversations
 * Get all conversations for the current user
 */
const getConversations = async (req, res, next) => {
  try {
    const conversations = await Conversation.find({
      participants: req.user._id,
      isActive: true,
    })
      .populate('participants', 'firstName lastName avatar role')
      .populate('booking', 'service status scheduledDate')
      .sort({ updatedAt: -1 });

    res.json({
      success: true,
      data: { conversations },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/chat/conversations/:conversationId/messages
 * Get messages in a conversation
 */
const getMessages = async (req, res, next) => {
  try {
    const { page = 1, limit = 50 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    // Verify user is participant
    const conversation = await Conversation.findOne({
      _id: req.params.conversationId,
      participants: req.user._id,
    });

    if (!conversation) {
      return res.status(404).json({
        success: false,
        error: 'Conversation not found.',
      });
    }

    const total = await Message.countDocuments({ conversation: conversation._id });
    const messages = await Message.find({ conversation: conversation._id })
      .populate('sender', 'firstName lastName avatar')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    // Mark messages as read
    await Message.updateMany(
      {
        conversation: conversation._id,
        sender: { $ne: req.user._id },
        isRead: false,
      },
      { isRead: true, readAt: new Date() }
    );

    res.json({
      success: true,
      data: {
        messages: messages.reverse(),
        pagination: {
          total,
          page: parseInt(page),
          limit: parseInt(limit),
          pages: Math.ceil(total / parseInt(limit)),
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/chat/conversations
 * Create or get existing conversation (usually triggered by a booking)
 */
const createConversation = async (req, res, next) => {
  try {
    const { participantId, bookingId } = req.body;

    // Check if conversation already exists between these users for this booking
    let conversation = await Conversation.findOne({
      participants: { $all: [req.user._id, participantId] },
      ...(bookingId ? { booking: bookingId } : {}),
    }).populate('participants', 'firstName lastName avatar role');

    if (conversation) {
      return res.json({
        success: true,
        data: { conversation },
      });
    }

    // Create new conversation
    conversation = await Conversation.create({
      participants: [req.user._id, participantId],
      booking: bookingId || null,
    });

    conversation = await Conversation.findById(conversation._id)
      .populate('participants', 'firstName lastName avatar role');

    res.status(201).json({
      success: true,
      data: { conversation },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/chat/conversations/:conversationId/messages
 * Send a message (REST fallback, primary is Socket.io)
 */
const sendMessage = async (req, res, next) => {
  try {
    const conversation = await Conversation.findOne({
      _id: req.params.conversationId,
      participants: req.user._id,
    });

    if (!conversation) {
      return res.status(404).json({
        success: false,
        error: 'Conversation not found.',
      });
    }

    const message = await Message.create({
      conversation: conversation._id,
      sender: req.user._id,
      content: req.body.content,
      messageType: req.body.messageType || 'text',
    });

    // Update last message
    conversation.lastMessage = {
      content: message.content,
      sender: req.user._id,
      timestamp: message.createdAt,
    };
    await conversation.save();

    const populatedMessage = await Message.findById(message._id)
      .populate('sender', 'firstName lastName avatar');

    // Emit via socket
    try {
      const { getIO } = require('../config/socket');
      const io = getIO();
      io.to(`chat:${conversation._id}`).emit('new_message', populatedMessage);
    } catch (err) {
      // Socket not initialized (in tests)
    }

    res.status(201).json({
      success: true,
      data: { message: populatedMessage },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getConversations,
  getMessages,
  createConversation,
  sendMessage,
};
