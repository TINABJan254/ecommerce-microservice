import React, { useState, useRef, useEffect } from 'react';
import { MessageCircle, X, Send, Bot, User, Sparkles } from 'lucide-react';
import { useApp } from '../context/AppContext';

const ChatBot = () => {
  const { token } = useApp();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      id: 1,
      type: 'bot',
      text: 'Xin chào! 👋 Tôi là trợ lý mua sắm của **T-Ecommerce**. Tôi có thể giúp bạn tìm kiếm sản phẩm, tư vấn mua hàng, và giải đáp thắc mắc. Hãy hỏi tôi bất cứ điều gì!',
      time: new Date(),
    },
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [bubblePulse, setBubblePulse] = useState(true);
  const [conversationId, setConversationId] = useState(null);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  // Auto-scroll to newest message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  // Focus input when chat opens
  useEffect(() => {
    if (isOpen) {
      setBubblePulse(false);
      setTimeout(() => inputRef.current?.focus(), 300);
    }
  }, [isOpen]);

  const formatTime = (date) => {
    return date.toLocaleTimeString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  // Simple markdown-like bold rendering
  const renderText = (text) => {
    const parts = text.split(/(\*\*[^*]+\*\*)/g);
    return parts.map((part, i) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return <strong key={i}>{part.slice(2, -2)}</strong>;
      }
      return <span key={i}>{part}</span>;
    });
  };

  const handleSend = async () => {
    const trimmed = input.trim();
    if (!trimmed) return;

    const userMsg = {
      id: Date.now(),
      type: 'user',
      text: trimmed,
      time: new Date(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);

    try {
      // Check if user is logged in
      if (!token) {
        const botMsg = {
          id: Date.now() + 1,
          type: 'bot',
          text: 'Vui lòng **đăng nhập** để sử dụng trợ lý mua sắm AI. Tôi cần biết bạn là ai để có thể tư vấn sản phẩm phù hợp nhất! 🔐',
          time: new Date(),
        };
        setMessages((prev) => [...prev, botMsg]);
        setIsTyping(false);
        return;
      }

      // Call AI service API
      const response = await fetch('/api/ai/chat/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          message: trimmed,
          ...(conversationId && { conversation_id: conversationId }),
        }),
      });

      if (!response.ok) {
        throw new Error(`API error: ${response.status}`);
      }

      const data = await response.json();

      // Save conversation ID for follow-up messages
      if (data.conversation_id) {
        setConversationId(data.conversation_id);
      }

      const botMsg = {
        id: Date.now() + 1,
        type: 'bot',
        text: data.response || 'Xin lỗi, tôi không thể trả lời lúc này.',
        time: new Date(),
      };
      setMessages((prev) => [...prev, botMsg]);

    } catch (error) {
      console.error('ChatBot API error:', error);
      const errorMsg = {
        id: Date.now() + 1,
        type: 'bot',
        text: 'Xin lỗi, hệ thống AI đang bảo trì. Vui lòng thử lại sau ít phút. 🔧',
        time: new Date(),
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <>
      {/* Chat Window */}
      <div className={`chatbot-window ${isOpen ? 'chatbot-window--open' : ''}`}>
        {/* Header */}
        <div className="chatbot-header">
          <div className="chatbot-header__info">
            <div className="chatbot-header__avatar">
              <Bot size={20} />
            </div>
            <div>
              <h4 className="chatbot-header__title">T-Ecommerce Assistant</h4>
              <span className="chatbot-header__status">
                <span className="chatbot-header__dot" />
                Đang hoạt động
              </span>
            </div>
          </div>
          <button
            className="chatbot-header__close"
            onClick={() => setIsOpen(false)}
            aria-label="Đóng chat"
          >
            <X size={18} />
          </button>
        </div>

        {/* Messages */}
        <div className="chatbot-messages">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`chatbot-msg ${msg.type === 'user' ? 'chatbot-msg--user' : 'chatbot-msg--bot'}`}
            >
              {msg.type === 'bot' && (
                <div className="chatbot-msg__avatar">
                  <Sparkles size={14} />
                </div>
              )}
              <div className="chatbot-msg__bubble">
                <div className="chatbot-msg__text">
                  {msg.text.split('\n').map((line, i) => (
                    <React.Fragment key={i}>
                      {renderText(line)}
                      {i < msg.text.split('\n').length - 1 && <br />}
                    </React.Fragment>
                  ))}
                </div>
                <span className="chatbot-msg__time">{formatTime(msg.time)}</span>
              </div>
              {msg.type === 'user' && (
                <div className="chatbot-msg__avatar chatbot-msg__avatar--user">
                  <User size={14} />
                </div>
              )}
            </div>
          ))}

          {/* Typing indicator */}
          {isTyping && (
            <div className="chatbot-msg chatbot-msg--bot">
              <div className="chatbot-msg__avatar">
                <Sparkles size={14} />
              </div>
              <div className="chatbot-msg__bubble chatbot-typing">
                <span className="chatbot-typing__dot" />
                <span className="chatbot-typing__dot" />
                <span className="chatbot-typing__dot" />
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <div className="chatbot-input">
          <div className="chatbot-input__wrapper">
            <input
              ref={inputRef}
              type="text"
              className="chatbot-input__field"
              placeholder="Nhập tin nhắn..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={isTyping}
            />
            <button
              className={`chatbot-input__send ${input.trim() ? 'chatbot-input__send--active' : ''}`}
              onClick={handleSend}
              disabled={!input.trim() || isTyping}
              aria-label="Gửi tin nhắn"
            >
              <Send size={16} />
            </button>
          </div>
          <span className="chatbot-input__hint">
            Nhấn Enter để gửi • Powered by T-Ecommerce AI
          </span>
        </div>
      </div>

      {/* Floating Bubble Button */}
      <button
        className={`chatbot-bubble ${bubblePulse ? 'chatbot-bubble--pulse' : ''} ${isOpen ? 'chatbot-bubble--hidden' : ''}`}
        onClick={() => setIsOpen(true)}
        aria-label="Mở chat hỗ trợ"
        id="chatbot-bubble"
      >
        <MessageCircle size={24} />
        <span className="chatbot-bubble__badge">1</span>
      </button>
    </>
  );
};

export default ChatBot;
