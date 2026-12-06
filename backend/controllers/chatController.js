const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const aiService = require('../services/aiService');

exports.sendMessage = async (req, res, next) => {
  try {
    const { conversationId, message, vehicleFilter } = req.body;
    if (!message || !message.trim()) {
      return res.status(400).json({ message: 'Message text is required.' });
    }

    const userQuestion = message.trim();
    let conversation = null;

    if (conversationId) {
      conversation = await Conversation.findOne({
        _id: conversationId,
        userId: req.user._id,
      });
      if (!conversation) {
        return res.status(404).json({ message: 'Conversation not found.' });
      }
    } else {
      const title =
        userQuestion.length > 65 ? `${userQuestion.slice(0, 62)}...` : userQuestion;
      conversation = await Conversation.create({
        userId: req.user._id,
        title,
      });
    }

    const previousMessages = await Message.find({ conversationId: conversation._id })
      .sort({ createdAt: 1 })
      .limit(12);

    const history = previousMessages.map((m) => ({
      role: m.role,
      content: m.content,
    }));

    const userMsg = await Message.create({
      conversationId: conversation._id,
      role: 'user',
      content: userQuestion,
      sources: [],
    });

    const aiResponse = await aiService.askAssistant({
      question: userQuestion,
      owner_id: req.user._id.toString(),
      vehicle_filter: vehicleFilter || null,
      conversation_history: history,
    });

    const assistantMsg = await Message.create({
      conversationId: conversation._id,
      role: 'assistant',
      content: aiResponse.answer,
      sources: aiResponse.sources || [],
    });

    conversation.updatedAt = new Date();
    await conversation.save();

    res.json({
      conversation,
      userMessage: userMsg,
      assistantMessage: assistantMsg,
    });
  } catch (err) {
    next(err);
  }
};

exports.listConversations = async (req, res, next) => {
  try {
    const conversations = await Conversation.find({ userId: req.user._id }).sort({
      updatedAt: -1,
    });
    res.json({ conversations });
  } catch (err) {
    next(err);
  }
};

exports.getConversation = async (req, res, next) => {
  try {
    const conversation = await Conversation.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });
    if (!conversation) {
      return res.status(404).json({ message: 'Conversation not found.' });
    }

    const messages = await Message.find({ conversationId: conversation._id }).sort({
      createdAt: 1,
    });
    res.json({ conversation, messages });
  } catch (err) {
    next(err);
  }
};

exports.deleteConversation = async (req, res, next) => {
  try {
    const conversation = await Conversation.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });
    if (!conversation) {
      return res.status(404).json({ message: 'Conversation not found.' });
    }

    await Message.deleteMany({ conversationId: conversation._id });
    await conversation.deleteOne();

    res.json({ message: 'Conversation deleted.', id: req.params.id });
  } catch (err) {
    next(err);
  }
};
