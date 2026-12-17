import { useState, useRef, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../utils/api';
import { formatPrice } from '../utils/helpers';
import { CHATBOT_CONFIG } from '../data/chatbotData';
import { getPopularCarSuggestions, processUserMessage } from '../utils/chatbotEngine';
import './CarOilChatbot.css';

const createInitialMessages = () => [
  {
    id: 'welcome',
    sender: 'bot',
    text: CHATBOT_CONFIG.welcomeMessage,
    quickReplies: getPopularCarSuggestions(6),
  },
];

const renderFormattedText = (text) => {
  const parts = text.split(/(\*\*.*?\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={idx}>{part.slice(2, -2)}</strong>;
    }
    return <span key={idx}>{part}</span>;
  });
};

const CarOilChatbot = () => {
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState(createInitialMessages);
  const [inputValue, setInputValue] = useState('');
  const [chatState, setChatState] = useState({ step: 'ask_model', selectedCar: '' });
  const [isCheckingInventory, setIsCheckingInventory] = useState(false);
  const inventoryRef = useRef({ items: [], loaded: false, fetchedAt: 0 });
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  const fetchInventory = useCallback(async (force = false) => {
    const now = Date.now();
    // Refresh inventory cache every 60 seconds so stock counts stay current
    if (!force && inventoryRef.current.loaded && now - inventoryRef.current.fetchedAt < 60000) {
      return inventoryRef.current;
    }

    try {
      const { data } = await api.get('/products', { params: { limit: 200 } });
      const items = Array.isArray(data?.products) ? data.products : [];
      inventoryRef.current = { items, loaded: true, fetchedAt: Date.now() };
    } catch {
      // Keep any previously loaded inventory if refresh fails
      if (!inventoryRef.current.loaded) {
        inventoryRef.current = { items: [], loaded: false, fetchedAt: 0 };
      }
    }
    return inventoryRef.current;
  }, []);

  useEffect(() => {
    if (isOpen) {
      fetchInventory();
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      inputRef.current?.focus();
    }
  }, [isOpen, fetchInventory]);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  const handleSend = async (overrideText) => {
    const text = (typeof overrideText === 'string' ? overrideText : inputValue).trim();
    if (!text || isCheckingInventory) return;

    const userMsg = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputValue('');

    let inv = inventoryRef.current;
    if (!inv.loaded || Date.now() - inv.fetchedAt >= 60000) {
      setIsCheckingInventory(true);
      inv = await fetchInventory();
      setIsCheckingInventory(false);
    }

    const { nextStep, nextCar, botMessage } = processUserMessage(
      text,
      chatState,
      inv.items,
      inv.loaded
    );

    setMessages((prev) => [
      ...prev,
      {
        ...botMessage,
        id: `bot-${Date.now() + 1}`,
      },
    ]);
    setChatState({ step: nextStep, selectedCar: nextCar });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    handleSend();
  };

  const handleReset = () => {
    setMessages(createInitialMessages());
    setChatState({ step: 'ask_model', selectedCar: '' });
    setInputValue('');
    inputRef.current?.focus();
  };

  const handleBrowseRecommendation = (rec) => {
    const params = new URLSearchParams();
    if (rec.productCategory) {
      params.set('category', rec.productCategory);
    }
    if (rec.searchTerm) {
      params.set('search', rec.searchTerm);
    }
    navigate(`/products?${params.toString()}`);
    setIsOpen(false);
  };

  const handleOpenProduct = (productId) => {
    navigate(`/product/${productId}`);
    setIsOpen(false);
  };

  return (
    <div className="car-chatbot-root">
      {isOpen && (
        <section
          className="car-chatbot-window"
          aria-label="Car Oil Advisor Chatbot"
          role="dialog"
        >
          <header className="car-chatbot-header">
            <div className="car-chatbot-header-info">
              <div className="car-chatbot-avatar" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />
                </svg>
              </div>
              <div>
                <h3 className="car-chatbot-title">{CHATBOT_CONFIG.botName}</h3>
                <p className="car-chatbot-subtitle">{CHATBOT_CONFIG.subtitle}</p>
              </div>
            </div>
            <div className="car-chatbot-header-actions">
              <button
                type="button"
                className="car-chatbot-icon-btn"
                onClick={handleReset}
                title="Start over"
                aria-label="Reset conversation"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
                  <path d="M3 3v5h5" />
                </svg>
              </button>
              <button
                type="button"
                className="car-chatbot-icon-btn"
                onClick={() => setIsOpen(false)}
                title="Close chat"
                aria-label="Close chat"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>
          </header>

          <div className="car-chatbot-messages">
            {messages.map((msg, index) => {
              const isLatestBot = msg.sender === 'bot' && index === messages.length - 1;
              return (
                <div
                  key={msg.id}
                  className={`car-chatbot-msg-group ${
                    msg.sender === 'user' ? 'is-user' : 'is-bot'
                  }`}
                >
                  <div className={`car-chatbot-bubble ${msg.sender}`}>
                    {renderFormattedText(msg.text)}
                  </div>

                  {msg.recommendation && (
                    <div className="car-chatbot-rec-card">
                      <div className="car-chatbot-rec-header">
                        <span className="car-chatbot-rec-badge">Best Match</span>
                        <h4>{msg.recommendation.vehicle}</h4>
                      </div>

                      <div className="car-chatbot-rec-product">
                        {msg.recommendation.recommendedOil}
                      </div>

                      <dl className="car-chatbot-rec-specs">
                        <div>
                          <dt>Viscosity / Grade</dt>
                          <dd>{msg.recommendation.viscosity}</dd>
                        </div>
                        {msg.recommendation.oilCapacity && (
                          <div>
                            <dt>Capacity</dt>
                            <dd>{msg.recommendation.oilCapacity}</dd>
                          </div>
                        )}
                        {msg.recommendation.changeInterval && (
                          <div>
                            <dt>Details</dt>
                            <dd>{msg.recommendation.changeInterval}</dd>
                          </div>
                        )}
                      </dl>

                      {msg.recommendation.details && (
                        <p className="car-chatbot-rec-details">{msg.recommendation.details}</p>
                      )}

                      {msg.recommendation.otherRecommendations &&
                        msg.recommendation.otherRecommendations.length > 0 && (
                          <div className="car-chatbot-rec-extras">
                            <span className="car-chatbot-rec-extras-label">
                              Also note:
                            </span>
                            <ul>
                              {msg.recommendation.otherRecommendations.map((item, idx) => (
                                <li key={idx}>{item}</li>
                              ))}
                            </ul>
                          </div>
                        )}

                      <button
                        type="button"
                        className="car-chatbot-shop-btn"
                        onClick={() => handleBrowseRecommendation(msg.recommendation)}
                      >
                        Browse Matching Products
                      </button>
                    </div>
                  )}

                  {msg.inventoryProducts && msg.inventoryProducts.length > 0 && (
                    <div className="car-chatbot-inv-list">
                      {msg.inventoryProducts.map((product) => {
                        const inStock = (product.countInStock || 0) > 0;
                        return (
                          <div key={product._id} className="car-chatbot-inv-card">
                            <div className="car-chatbot-inv-top">
                              {product.image && (
                                <img
                                  src={product.image}
                                  alt={product.name}
                                  className="car-chatbot-inv-thumb"
                                />
                              )}
                              <div className="car-chatbot-inv-meta">
                                <span
                                  className={`car-chatbot-stock-pill ${
                                    inStock ? 'in-stock' : 'out-of-stock'
                                  }`}
                                >
                                  {inStock
                                    ? `In Stock (${product.countInStock})`
                                    : 'Out of Stock'}
                                </span>
                                <h4 className="car-chatbot-inv-name">{product.name}</h4>
                                <span className="car-chatbot-inv-cat">{product.category}</span>
                                <span className="car-chatbot-inv-price">
                                  {formatPrice(product.price)}
                                </span>
                              </div>
                            </div>
                            <button
                              type="button"
                              className="car-chatbot-shop-btn"
                              onClick={() => handleOpenProduct(product._id)}
                            >
                              View Product
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {isLatestBot && msg.quickReplies && msg.quickReplies.length > 0 && (
                    <div className="car-chatbot-quick-replies">
                      {msg.quickReplies.map((reply) => (
                        <button
                          key={reply}
                          type="button"
                          className="car-chatbot-chip"
                          onClick={() => handleSend(reply)}
                        >
                          {reply}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
            {isCheckingInventory && (
              <div className="car-chatbot-msg-group is-bot">
                <div className="car-chatbot-bubble bot">Checking store inventory...</div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <form className="car-chatbot-input-bar" onSubmit={handleSubmit}>
            <input
              ref={inputRef}
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder={
                chatState.step === 'ask_year'
                  ? `Enter year for ${chatState.selectedCar} (e.g. 2022)...`
                  : 'Ask for a product or car model & year...'
              }
              aria-label="Ask for a product or car model and year"
            />
            <button
              type="submit"
              className="car-chatbot-send-btn"
              disabled={!inputValue.trim() || isCheckingInventory}
              aria-label="Send message"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="22" y1="2" x2="11" y2="13" />
                <polygon points="22 2 15 22 11 13 2 9 22 2" />
              </svg>
            </button>
          </form>
        </section>
      )}

      <button
        type="button"
        className={`car-chatbot-launcher ${isOpen ? 'is-open' : ''}`}
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label={isOpen ? 'Close Oil Advisor chat' : 'Open Oil Advisor chat'}
        aria-expanded={isOpen}
      >
        {isOpen ? (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        ) : (
          <>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
            </svg>
            <span className="car-chatbot-launcher-label">Oil Advisor</span>
          </>
        )}
      </button>
    </div>
  );
};

export default CarOilChatbot;
