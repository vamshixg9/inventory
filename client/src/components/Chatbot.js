import React, { useState, useEffect, useRef, useCallback } from 'react';
import { MessageCircle, X, Send, Mic, MicOff, Loader2, Bot, User, Volume2, VolumeX } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { GoogleGenAI, Chat, GenerateContentResponse, Type } from '@google/genai';

// Helper component for rendering individual asset cards
const AssetCard = ({ asset }) => (
    <div className="bg-white rounded-lg p-3 border border-gray-200 text-sm shadow-sm hover:shadow-md transition-shadow">
        <div className="flex items-start justify-between mb-2">
            <div className="flex-1 min-w-0">
                <p className="font-semibold text-gray-900 truncate">{asset.name}</p>
                <p className="text-xs text-gray-500 font-mono">ID: {asset.id}</p>
            </div>
            <span className={`inline-block ml-2 px-2 py-1 rounded-full text-xs font-medium flex-shrink-0 ${
                asset.status?.toLowerCase() === 'operational'
                    ? 'bg-green-100 text-green-700'
                    : asset.status?.toLowerCase().includes('maintenance')
                        ? 'bg-yellow-100 text-yellow-700'
                        : 'bg-blue-100 text-blue-700'
            }`}>
                {asset.status}
            </span>
        </div>
        <div className="space-y-1 mb-2">
            <p className="text-xs text-gray-600">
                <span className="font-medium">🏢 Building:</span> {asset.building}
            </p>
            <p className="text-xs text-gray-600">
                <span className="font-medium">📍 Floor:</span> {asset.floor}
                <span className="mx-1">•</span>
                <span className="font-medium">🚪 Room:</span> {asset.room}
            </p>
        </div>
        {asset.type && <p className="text-xs text-gray-600 mb-1"><span className="font-medium">Type:</span> {asset.type}</p>}
        {asset.condition && <p className="text-xs text-gray-600 mb-1"><span className="font-medium">Condition:</span> {asset.condition}</p>}
        {asset.description && <p className="text-xs text-gray-600 mt-2 pt-2 border-t border-gray-200 italic">"{asset.description.substring(0, 100)}{asset.description.length > 100 ? '...' : ''}"</p>}
        {asset.notes && <p className="text-xs text-blue-600 mt-1 bg-blue-50 p-2 rounded">📝 {asset.notes}</p>}
    </div>
);

export default function AIAssistant({ assets, onNavigate }) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      id: 1,
      type: 'bot',
      text: 'Hello! I\'m your SPring-8 Inventory Assistant. 👋\n\nI have access to all asset information in the database. Just ask me anything like:\n• "Find asset 82022030094"\n• "Show me printers"\n• "Assets in room 208"\n• "What\'s in High Throughput Building?"\n\nHow can I help you today?',
      timestamp: new Date()
    }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);

  const messagesEndRef = useRef(null);
  const recognitionRef = useRef(null); // Using 'any' for SpeechRecognition to support webkit prefix
  const synthesisRef = useRef(null);
  const chatRef = useRef(null);

  useEffect(() => {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      // FIX: Cast window to `any` to access non-standard SpeechRecognition APIs without TypeScript errors.
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;
      recognitionRef.current.lang = 'en-US';

      recognitionRef.current.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        setInput(transcript);
        setIsListening(false);
        // Automatically send after voice input
        setTimeout(() => handleSend(transcript), 100);
      };

      recognitionRef.current.onerror = (event) => {
        console.error('Speech recognition error:', event.error);
        setIsListening(false);
      };

      recognitionRef.current.onend = () => setIsListening(false);
    }

    synthesisRef.current = window.speechSynthesis;

    return () => {
      recognitionRef.current?.stop();
      synthesisRef.current?.cancel();
    };
  }, []);

  useEffect(() => {
    if (assets.length > 0 && !chatRef.current) {
      try {
        const ai = new GoogleGenAI({ apiKey: process.env.REACT_APP_API_KEY });
        
        const systemInstruction = `You are a friendly and highly intelligent AI assistant for the SPring-8 facility's inventory management.
        Your goal is to answer user questions based *exclusively* on the provided inventory data. Do not make up information.
        The inventory data is provided to you as a JSON array. Each object in the array represents an asset.
        Analyze the user's query and the provided data. Your response must be in JSON format matching the specified schema.
        The 'responseText' should be a friendly, conversational reply.
        The 'asset_ids' array should contain the 'id' strings of all assets that match the query.
        If the query is general (e.g., "hello", "how are you"), 'asset_ids' should be an empty array.
        If no assets match a specific query, 'asset_ids' should also be empty and you should state that you couldn't find anything.
        Here is the full inventory data:
        ${JSON.stringify(assets)}
        `;

        chatRef.current = ai.chats.create({
            model: 'gemini-2.5-flash',
            history: [
                { role: "user", parts: [{ text: systemInstruction }] },
                { role: "model", parts: [{ text: "Understood. I am ready to assist with the SPring-8 inventory. I will respond in the required JSON format." }] }
            ]
        });
      } catch (error) {
        console.error("Failed to initialize Gemini AI:", error);
        addMessage('bot', "I'm sorry, I'm having trouble connecting to my AI brain. Please check the API key and configuration.");
      }
    }
  }, [assets]);
  
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (!isOpen) {
      synthesisRef.current?.cancel();
      setIsSpeaking(false);
    }
  }, [isOpen]);

  const speak = (text) => {
    if (!voiceEnabled || !synthesisRef.current) return;
    synthesisRef.current.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    synthesisRef.current.speak(utterance);
  };

  const stopSpeaking = () => {
    synthesisRef.current?.cancel();
    setIsSpeaking(false);
  };

  const toggleListening = () => {
    if (!recognitionRef.current) {
      addMessage('bot', 'Sorry, speech recognition is not supported in your browser.');
      return;
    }
    if (isListening) {
      recognitionRef.current.stop();
    } else {
      stopSpeaking();
      setInput('');
      recognitionRef.current.start();
    }
    setIsListening(!isListening);
  };

  const addMessage = (type, text, assetsToList = []) => {
    const newMessage = { id: Date.now(), type, text, assets: assetsToList, timestamp: new Date() };
    setMessages(prev => [...prev, newMessage]);
    if (type === 'bot' && voiceEnabled) {
      speak(text);
    }
  };

  const handleSend = async (messageToSend) => {
    const userMessage = (messageToSend || input).trim();
    if (!userMessage || isLoading) return;

    setInput('');
    addMessage('user', userMessage);
    setIsLoading(true);

    if (!chatRef.current) {
        addMessage('bot', 'The AI chat is not initialized. Please wait or check the console for errors.');
        setIsLoading(false);
        return;
    }

    try {
        // FIX: The `sendMessage` method expects a single object argument. The user message and config have been combined into one request object.
        const response = await chatRef.current.sendMessage({
            message: userMessage,
            config: {
                responseMimeType: 'application/json',
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        responseText: { type: Type.STRING },
                        asset_ids: { type: Type.ARRAY, items: { type: Type.STRING } },
                    },
                },
            }
        });
        
        let aiResponse;
        try {
           aiResponse = JSON.parse(response.text);
        } catch (e) {
          console.error("Error parsing AI JSON response:", e);
          addMessage('bot', "I apologize, I received an unexpected response. Please try rephrasing your question.");
          setIsLoading(false);
          return;
        }

        const foundAssets = aiResponse.asset_ids
            ? assets.filter(asset => aiResponse.asset_ids.includes(asset.id))
            : [];
        
        addMessage('bot', aiResponse.responseText, foundAssets);

    } catch (error) {
        console.error('Error sending message to Gemini:', error);
        addMessage('bot', 'I\'m sorry, I encountered an error. Please try again.');
    } finally {
        setIsLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <>
      <AnimatePresence>
        {!isOpen && (
          <motion.button
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            onClick={() => setIsOpen(true)}
            className="fixed bottom-6 right-6 z-50 w-16 h-16 bg-gradient-to-r from-blue-600 to-purple-600 rounded-full shadow-2xl flex items-center justify-center text-white hover:shadow-blue-500/50 transition-all hover:scale-110"
            aria-label="Open AI Assistant"
          >
            <MessageCircle className="w-8 h-8" />
            <motion.div
              animate={{ scale: [1, 1.2, 1] }}
              transition={{ duration: 2, repeat: Infinity, repeatType: 'reverse' }}
              className="absolute inset-0 bg-blue-400 rounded-full opacity-30"
            />
          </motion.button>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 50, scale: 0.9 }}
            transition={{ type: 'spring', damping: 20, stiffness: 200 }}
            className="fixed bottom-6 right-6 z-50 w-[400px] h-[600px] max-w-[calc(100vw-2rem)] max-h-[calc(100vh-2rem)] bg-white rounded-2xl shadow-2xl flex flex-col overflow-hidden border border-gray-200"
          >
            <header className="bg-gradient-to-r from-blue-600 to-purple-600 p-4 flex items-center justify-between text-white flex-shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center">
                  <Bot className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-bold">AI Assistant</h3>
                  <p className="text-blue-100 text-xs">SPring-8 Inventory</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => setVoiceEnabled(!voiceEnabled)} className="p-2 hover:bg-white/20 rounded-full transition-colors" title={voiceEnabled ? 'Disable voice' : 'Enable voice'}>
                  {voiceEnabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
                </button>
                <button onClick={() => { setIsOpen(false); stopSpeaking(); }} className="p-2 hover:bg-white/20 rounded-full transition-colors" aria-label="Close chat">
                  <X className="w-5 h-5" />
                </button>
              </div>
            </header>

            <main className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50">
              {messages.map((message) => (
                <motion.div
                  key={message.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`flex gap-3 ${message.type === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                    {message.type === 'bot' && <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 bg-gradient-to-br from-purple-500 to-blue-500"><Bot className="w-5 h-5 text-white" /></div>}
                    <div className={`flex flex-col max-w-[85%] ${message.type === 'user' ? 'items-end' : 'items-start'}`}>
                        <div className={`rounded-2xl p-3 text-sm ${message.type === 'user' ? 'bg-blue-600 text-white rounded-br-none' : 'bg-white border border-gray-200 text-gray-800 rounded-bl-none'}`}>
                            <p className="whitespace-pre-wrap">{message.text}</p>
                        </div>
                        {message.assets && message.assets.length > 0 && (
                            <div className="mt-2 space-y-2 w-full">
                                {message.assets.map((asset) => <AssetCard key={asset.id} asset={asset} />)}
                            </div>
                        )}
                        <p className="text-xs text-gray-400 mt-1.5 px-1">{message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                    </div>
                    {message.type === 'user' && <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 bg-blue-600"><User className="w-5 h-5 text-white" /></div>}
                </motion.div>
              ))}
              {isLoading && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex justify-start">
                  <div className="flex gap-2 items-center">
                    <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 bg-gradient-to-br from-purple-500 to-blue-500"><Bot className="w-5 h-5 text-white" /></div>
                    <div className="flex gap-2 items-center bg-white rounded-2xl p-3 border border-gray-200">
                        <Loader2 className="w-4 h-4 text-blue-600 animate-spin" />
                        <span className="text-sm text-gray-600">Thinking...</span>
                    </div>
                  </div>
                </motion.div>
              )}
              <div ref={messagesEndRef} />
            </main>

            <footer className="p-4 border-t border-gray-200 bg-white flex-shrink-0">
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder={isListening ? 'Listening...' : 'Type your message...'}
                  disabled={isLoading || isListening}
                  className="flex-1 w-full px-4 py-2 border border-gray-300 rounded-full focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm disabled:bg-gray-100 transition-shadow"
                />
                <button
                  onClick={toggleListening}
                  disabled={isLoading}
                  className={`p-3 rounded-full transition-all flex-shrink-0 ${isListening ? 'bg-red-500 text-white animate-pulse' : 'bg-gray-100 hover:bg-gray-200 text-gray-700'} disabled:opacity-50`}
                  title={isListening ? 'Stop listening' : 'Start voice input'}
                >
                  {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                </button>
                <button
                  onClick={() => handleSend()}
                  disabled={!input.trim() || isLoading}
                  className="p-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-full hover:from-blue-700 hover:to-purple-700 disabled:opacity-50 transition-all flex-shrink-0"
                  aria-label="Send message"
                >
                  <Send className="w-5 h-5" />
                </button>
              </div>
              {isSpeaking && (
                <div className="flex items-center gap-2 mt-2 text-xs text-gray-600">
                  <Volume2 className="w-4 h-4 animate-pulse text-blue-600" />
                  <span>Speaking...</span>
                  <button onClick={stopSpeaking} className="ml-auto text-red-600 hover:text-red-700 font-medium">Stop</button>
                </div>
              )}
            </footer>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
