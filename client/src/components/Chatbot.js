import React, { useState, useEffect, useRef, useCallback } from 'react';
import { MessageCircle, X, Send, Mic, MicOff, Loader2, Bot, User, Volume2, VolumeX, Trash2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { GoogleGenAI, Chat, GenerateContentResponse, Type } from '@google/genai';

// Helper component for rendering individual asset cards
const AssetCard = ({ asset, onNavigate }) => (
    <div className="bg-white rounded-lg p-3 border border-gray-200 text-sm shadow-sm hover:shadow-md transition-shadow">
        <div className="flex items-start justify-between mb-2">
            <div className="flex-1 min-w-0">
                <p className="font-semibold text-gray-900 truncate">{asset.name}</p>
                <p className="text-xs text-gray-500 font-mono">ID: {asset.id}</p>
            </div>
            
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
        {onNavigate && (
            <button
                onClick={() => onNavigate(asset.building, asset.floor, asset.room, asset.id)}
                className="mt-3 w-full bg-gradient-to-r from-blue-600 to-purple-600 text-white py-2 px-3 rounded-lg text-xs font-medium hover:from-blue-700 hover:to-purple-700 transition-all flex items-center justify-center gap-2"
            >
                <span>🎯 View on Dashboard</span>
            </button>
        )}
    </div>
);

export default function AIAssistant({ assets, onNavigate }) {
  // Load persisted state from localStorage
  const [isOpen, setIsOpen] = useState(() => {
    const saved = localStorage.getItem('chatbot_isOpen');
    return saved ? JSON.parse(saved) : false;
  });
  
  const initialMessage = {
    id: 1,
    type: 'bot',
    text: 'Hello! I\'m your SPring-8 Inventory Assistant. 👋\nこんにちは！SPring-8在庫管理アシスタントです。👋\n\nI support both English and Japanese!\n英語と日本語の両方に対応しています！\n\nExamples / 例：\n• "Find asset 82022030094" / 「資産82022030094を探して」\n• "Show me printers" / 「プリンターを見せて」\n• "Assets in room 208" / 「208号室の資産」\n\nHow can I help you today? / 今日はどうお手伝いしましょうか？',
    timestamp: new Date()
  };
  
  const [messages, setMessages] = useState(() => {
    const saved = localStorage.getItem('chatbot_messages');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        // Convert timestamp strings back to Date objects
        return parsed.map(msg => ({
          ...msg,
          timestamp: new Date(msg.timestamp)
        }));
      } catch (e) {
        return [initialMessage];
      }
    }
    return [initialMessage];
  });
  
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(() => {
    const saved = localStorage.getItem('chatbot_voiceEnabled');
    return saved ? JSON.parse(saved) : true;
  });
  const [language, setLanguage] = useState(() => {
    const saved = localStorage.getItem('chatbot_language');
    return saved || 'en-US';
  });

  const messagesEndRef = useRef(null);
  const recognitionRef = useRef(null); // Using 'any' for SpeechRecognition to support webkit prefix
  const synthesisRef = useRef(null);
  const chatRef = useRef(null);

  // Persist messages to localStorage whenever they change
  useEffect(() => {
    localStorage.setItem('chatbot_messages', JSON.stringify(messages));
  }, [messages]);

  // Persist isOpen state
  useEffect(() => {
    localStorage.setItem('chatbot_isOpen', JSON.stringify(isOpen));
  }, [isOpen]);

  // Persist voiceEnabled state
  useEffect(() => {
    localStorage.setItem('chatbot_voiceEnabled', JSON.stringify(voiceEnabled));
  }, [voiceEnabled]);

  // Persist language state
  useEffect(() => {
    localStorage.setItem('chatbot_language', language);
  }, [language]);

  useEffect(() => {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      // FIX: Cast window to `any` to access non-standard SpeechRecognition APIs without TypeScript errors.
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;
      recognitionRef.current.lang = language; // Dynamic language support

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
  }, [language]);

  useEffect(() => {
    if (assets.length > 0 && !chatRef.current) {
      try {
        const ai = new GoogleGenAI({ apiKey: process.env.REACT_APP_API_KEY });
        
        const systemInstruction = `You are a friendly and highly intelligent AI assistant for the SPring-8 facility's inventory management.
        You support both English and Japanese languages. Detect the user's language and respond in the SAME language they use.
        If the user asks in English, respond in English. If they ask in Japanese, respond in Japanese.
        Your goal is to answer user questions based *exclusively* on the provided inventory data. Do not make up information.
        The inventory data is provided to you as a JSON array. Each object in the array represents ONE asset.
        Analyze the user's query and the provided data. Your response must be in JSON format matching the specified schema.
        The 'responseText' should be a friendly, conversational reply in the user's language.
        The 'asset_ids' array should contain the 'id' strings of assets ONLY when the user wants to see/find/locate specific assets.
        
        IMPORTANT - INVENTORY STATUS FIELD:
        - Each asset has an 'inventory_status' field
        - inventory_status === 'completed' means the asset is VERIFIED (inventory check completed)
        - inventory_status !== 'completed' (or null/undefined/pending) means the asset is UNVERIFIED (not yet checked)
        - When user asks about "verified", "checked", "completed", "確認済み", "完了" assets → filter by inventory_status === 'completed'
        - When user asks about "unverified", "unchecked", "pending", "未確認", "未完了" assets → filter by inventory_status !== 'completed'
        
        COUNTING RULES:
        - When counting assets, count each object in the array as exactly ONE asset
        - The total number of assets is: ${assets.length}
        - Always verify your counts by checking the actual number of matching objects
        - Be precise with numbers - double-check before responding
        
        WHEN TO INCLUDE ASSET IDs (show asset cards):
        - User asks to "find", "show", "locate", "view" specific assets
        - User asks about a specific asset by ID or name
        - User wants to see assets in a location
        - User wants to see verified or unverified assets
        Examples: "Find asset 82022030094", "Show me printers", "View assets in room 209", "Show verified assets", "Show unverified assets"
        
        WHEN NOT TO INCLUDE ASSET IDs (just answer):
        - User asks "how many" (counting questions)
        - User asks general questions about statistics, summaries, or information
        - User asks about status, condition, or general inventory info
        - Conversational queries like "hello", "help", "what can you do"
        Examples: "How many assets in total?", "What's the condition of assets?", "How many rooms?", "Tell me about the inventory", "How many verified assets?"
        
        For counting/statistics questions: Return empty asset_ids array and just provide the count/information in responseText.
        For specific asset queries: Return the matching asset IDs so user can view them.
        
        Here is the full inventory data (${assets.length} total assets):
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
    
    // Detect if text contains Japanese characters
    const hasJapanese = /[\u3000-\u303f\u3040-\u309f\u30a0-\u30ff\uff00-\uff9f\u4e00-\u9faf\u3400-\u4dbf]/.test(text);
    utterance.lang = hasJapanese ? 'ja-JP' : 'en-US';
    
    // Try to find appropriate voice
    const voices = synthesisRef.current.getVoices();
    const preferredVoice = voices.find(voice => voice.lang.startsWith(hasJapanese ? 'ja' : 'en'));
    if (preferredVoice) utterance.voice = preferredVoice;
    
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
      const errorMsg = language === 'ja-JP' 
        ? '申し訳ございません。お使いのブラウザは音声認識に対応していません。'
        : 'Sorry, speech recognition is not supported in your browser.';
      addMessage('bot', errorMsg);
      return;
    }
    if (isListening) {
      recognitionRef.current.stop();
    } else {
      stopSpeaking();
      setInput('');
      recognitionRef.current.lang = language; // Set language before starting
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

  // Helper function to find best matching building name (handles typos)
  const findBestBuildingMatch = (searchTerm) => {
    if (!searchTerm) return null;
    
    const searchLower = searchTerm.toLowerCase().trim();
    const allBuildings = [...new Set(assets.map(a => a.building))];
    
    // Try exact match first
    const exactMatch = allBuildings.find(b => b.toLowerCase() === searchLower);
    if (exactMatch) return exactMatch;
    
    // Try partial match (e.g., "high" matches "High Throughput Building")
    const partialMatch = allBuildings.find(b => b.toLowerCase().includes(searchLower));
    if (partialMatch) return partialMatch;
    
    // Try fuzzy match by splitting into words and checking if most words match
    const searchWords = searchLower.split(/\s+/).filter(w => w.length > 2);
    if (searchWords.length > 0) {
      for (const building of allBuildings) {
        const buildingLower = building.toLowerCase();
        const matchedWords = searchWords.filter(word => buildingLower.includes(word));
        // If at least 60% of words match, consider it a match
        if (matchedWords.length / searchWords.length >= 0.6) {
          return building;
        }
      }
    }
    
    return null;
  };

  // Helper function to perform accurate counting in JavaScript
  const performAccurateCount = (query) => {
    const lowerQuery = query.toLowerCase();
    
    // Check if it's a counting question
    const isCountingQuestion = /how many|count|total number|number of/i.test(query);
    if (!isCountingQuestion) return null;

    let count = 0;
    let description = '';

    console.log('🔍 Counting query detected:', query);

    // Verified/Unverified assets (check this early as it's a common query)
    // Japanese: 確認済み (verified), 未確認 (unverified), 完了 (completed), 未完了 (incomplete)
    if (/verified|unverified|確認済み|未確認|完了|未完了|checked|unchecked|inventoried|not inventoried/i.test(query)) {
      const isUnverified = /unverified|未確認|未完了|unchecked|not verified|not inventoried|pending/i.test(query);
      const isVerified = /\bverified\b|確認済み|完了|checked|inventoried/i.test(query) && !isUnverified;
      
      if (isVerified) {
        count = assets.filter(a => a.inventory_status === 'completed').length;
        description = `verified (completed) assets`;
        console.log('✅ Matched: verified assets', count);
      } else if (isUnverified) {
        count = assets.filter(a => a.inventory_status !== 'completed').length;
        description = `unverified (pending) assets`;
        console.log('✅ Matched: unverified assets', count);
      }
    }
    // Total assets
    else if (/total|all assets|in total|entire inventory/i.test(query) && !/building|floor|room/i.test(query)) {
      count = assets.length;
      description = `total assets in the inventory`;
      console.log('✅ Matched: total assets');
    }
    // COUNT OF BUILDINGS/FLOORS/ROOMS - check these BEFORE "assets in location" patterns
    // Count of buildings (e.g., "how many buildings", "how many buildings we have")
    else if (/\bbuildings?\b/i.test(query) && !/(?:in|at|of)\s+(?:the\s+)?[\w\s]+\s+building/i.test(query) && !/assets?\s+in/i.test(query)) {
      const buildings = new Set(assets.map(a => a.building).filter(Boolean));
      count = buildings.size;
      description = `buildings in the system`;
      console.log('✅ Matched: buildings count', count, [...buildings]);
    }
    // Count of floors (e.g., "how many floors", "how many floors we have")
    else if (/\bfloors?\b/i.test(query) && !/(\d+)(?:f|st|nd|rd|th)?\s*floor/i.test(query) && !/assets?\s+(?:on|in)/i.test(query)) {
      const buildingMatch = query.match(/(?:in|of|at)\s+(?:the\s+)?(.+?)\s+building/i);
      if (buildingMatch) {
        const building = buildingMatch[1].trim();
        const matchedBuilding = findBestBuildingMatch(building);
        if (matchedBuilding) {
          const floors = new Set(
            assets
              .filter(a => a.building === matchedBuilding)
              .map(a => a.floor)
              .filter(Boolean)
          );
          count = floors.size;
          description = `floors in ${matchedBuilding}`;
          console.log('✅ Matched: floors in building', count);
        }
      } else {
        const floors = new Set(assets.map(a => a.floor).filter(Boolean));
        count = floors.size;
        description = `floors in the system`;
        console.log('✅ Matched: all floors', count);
      }
    }
    // Count of rooms (e.g., "how many rooms", "how many rooms we have")
    else if (/\brooms?\b/i.test(query) && !/room\s+\w+/i.test(query) && !/assets?\s+in/i.test(query)) {
      const buildingMatch = query.match(/(?:in|of|at)\s+(?:the\s+)?(.+?)\s+building/i);
      if (buildingMatch) {
        const building = buildingMatch[1].trim();
        const matchedBuilding = findBestBuildingMatch(building);
        if (matchedBuilding) {
          const rooms = new Set(
            assets
              .filter(a => a.building === matchedBuilding)
              .map(a => a.room)
              .filter(Boolean)
          );
          count = rooms.size;
          description = `rooms in ${matchedBuilding}`;
          console.log('✅ Matched: rooms in building', count);
        }
      } else {
        const rooms = new Set(assets.map(a => a.room).filter(Boolean));
        count = rooms.size;
        description = `rooms in the system`;
        console.log('✅ Matched: all rooms', count);
      }
    }
    // ASSETS IN LOCATION patterns (check these AFTER the counting patterns above)
    // Assets in specific floor AND building (most specific - check first)
    else if (/floor/i.test(query) && /building/i.test(query)) {
      const floorMatch = query.match(/(\d+)(?:f|st|nd|rd|th)?(?:\s+floor)?/i);
      const buildingMatch = query.match(/(?:in|of|at)\s+(?:the\s+)?(.+?)\s+building/i);
      
      if (floorMatch && buildingMatch) {
        const floor = floorMatch[1].toUpperCase() + 'F';
        const buildingSearchTerm = buildingMatch[1].trim();
        const matchedBuilding = findBestBuildingMatch(buildingSearchTerm);
        
        if (matchedBuilding) {
          count = assets.filter(a => 
            String(a.floor).toUpperCase() === floor && 
            a.building === matchedBuilding
          ).length;
          description = `assets on floor ${floor} of ${matchedBuilding}`;
          console.log('✅ Matched: floor + building', {floor, building: matchedBuilding});
        }
      }
    }
    // Assets in specific room AND building/floor
    else if (/room/i.test(query) && (/building/i.test(query) || /floor/i.test(query))) {
      const roomMatch = query.match(/room\s+(\w+)/i);
      const buildingMatch = query.match(/(?:in|of|at)\s+(?:the\s+)?(.+?)\s+building/i);
      
      if (roomMatch) {
        const room = roomMatch[1];
        let filtered = assets.filter(a => String(a.room).toLowerCase() === room.toLowerCase());
        
        if (buildingMatch) {
          const buildingSearchTerm = buildingMatch[1].trim();
          const matchedBuilding = findBestBuildingMatch(buildingSearchTerm);
          if (matchedBuilding) {
            filtered = filtered.filter(a => a.building === matchedBuilding);
            count = filtered.length;
            description = `assets in room ${room} of ${matchedBuilding}`;
            console.log('✅ Matched: room + building/floor', {room, building: matchedBuilding, count});
          }
        } else {
          count = filtered.length;
          description = `assets in room ${room}`;
          console.log('✅ Matched: room only', {room, count});
        }
      }
    }
    // Assets in specific floor only
    else if (/floor/i.test(query)) {
      const floorMatch = query.match(/(\d+)(?:f|st|nd|rd|th)?(?:\s+floor)?/i);
      if (floorMatch) {
        const floor = floorMatch[1].toUpperCase() + 'F';
        count = assets.filter(a => String(a.floor).toUpperCase() === floor).length;
        description = `assets on floor ${floor}`;
        console.log('✅ Matched: floor only');
      }
    }
    // Assets in specific building only
    else if (/building/i.test(query)) {
      const buildingMatch = query.match(/(?:in|at)\s+(?:the\s+)?(.+?)\s+building/i);
      if (buildingMatch) {
        const buildingSearchTerm = buildingMatch[1].trim();
        const matchedBuilding = findBestBuildingMatch(buildingSearchTerm);
        
        if (matchedBuilding) {
          count = assets.filter(a => a.building === matchedBuilding).length;
          description = `assets in ${matchedBuilding}`;
          console.log('✅ Matched: building only', {building: matchedBuilding, count});
        }
      }
    }
    // Assets in specific room only
    else if (/\broom\s+\w+/i.test(query)) {
      const roomMatch = query.match(/room\s+(\w+)/i);
      if (roomMatch) {
        const room = roomMatch[1];
        count = assets.filter(a => String(a.room).toLowerCase() === room.toLowerCase()).length;
        description = `assets in room ${room}`;
        console.log('✅ Matched: room only');
      }
    }
    // Assets by type/category - EXPANDED (check this before other generic patterns)
    else if (/printer|computer|phone|iphone|monitor|laptop|keyboard|mouse|tablet|pc|desktop|screen/i.test(query)) {
      // Extract the type from the query
      const typeMatch = query.match(/(printer|computer|phone|iphone|monitor|laptop|keyboard|mouse|tablet|pc|desktop|screen)s?/i);
      if (typeMatch) {
        const type = typeMatch[1].toLowerCase();
        console.log('🔍 Searching for type:', type);
        
        const matchingAssets = assets.filter(a => {
          // Create searchable text from all fields
          const searchText = [
            a.name,
            a.type,
            a.description,
            a.category,
            a.model,
            a.manufacturer
          ].filter(Boolean).join(' ').toLowerCase();
          
          console.log('Sample asset:', a.name, '| Search text contains printer?', searchText.includes('printer'));
          
          // Define search terms for each type
          let searchTerms = [type];
          
          if (type === 'printer') {
            searchTerms = ['printer', 'print', 'ﾌﾟﾘﾝﾀｰ', 'プリンタ', 'プリンター']; // Japanese variants (half & full width)
          } else if (type === 'computer' || type === 'pc') {
            searchTerms = ['computer', 'pc', 'desktop', 'workstation', 'ｺﾝﾋﾟｭｰﾀ', 'コンピュータ', 'パソコン', 'ﾊﾟｿｺﾝ'];
          } else if (type === 'phone' || type === 'iphone') {
            searchTerms = ['phone', 'iphone', 'mobile', 'smartphone', 'ｽﾏﾎ', 'スマホ', '電話', 'ﾃﾞﾝﾜ'];
          } else if (type === 'monitor' || type === 'screen') {
            searchTerms = ['monitor', 'display', 'screen', 'ﾓﾆﾀｰ', 'モニター', 'ディスプレイ', 'ﾃﾞｨｽﾌﾟﾚｲ'];
          } else if (type === 'laptop') {
            searchTerms = ['laptop', 'notebook', 'ﾉｰﾄpc', 'ノートPC', 'ノートパソコン', 'ﾉｰﾄﾊﾟｿｺﾝ'];
          }
          
          // Check if any search term matches
          return searchTerms.some(term => searchText.includes(term));
        });
        
        count = matchingAssets.length;
        description = `${type}${type.endsWith('s') ? '' : 's'}`;
        console.log(`✅ Matched: ${count} ${description}`, matchingAssets.slice(0, 3).map(a => a.name));
      } else {
        console.log('❌ Type match failed - no typeMatch found');
      }
    }
    else {
      console.log('❌ No pattern matched');
    }

    return description ? { count, description } : null;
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
        // Pre-compute accurate counts for counting questions
        const countResult = performAccurateCount(userMessage);
        
        let enhancedMessage = userMessage;
        if (countResult) {
          enhancedMessage = `${userMessage}\n\n[ACCURATE COUNT PROVIDED BY SYSTEM: There are exactly ${countResult.count} ${countResult.description}. Use this exact number in your response.]`;
        }

        // FIX: The `sendMessage` method expects a single object argument. The user message and config have been combined into one request object.
        const response = await chatRef.current.sendMessage({
            message: enhancedMessage,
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
           console.log('AI Response:', aiResponse);
           console.log('Asset IDs from AI:', aiResponse.asset_ids);
           if (countResult) {
             console.log('Accurate count provided:', countResult);
           }
        } catch (e) {
          console.error("Error parsing AI JSON response:", e);
          console.error("Raw response:", response.text);
          addMessage('bot', "I apologize, I received an unexpected response. Please try rephrasing your question.");
          setIsLoading(false);
          return;
        }

        const foundAssets = aiResponse.asset_ids && aiResponse.asset_ids.length > 0
            ? assets.filter(asset => {
                const assetIdStr = String(asset.id);
                const match = aiResponse.asset_ids.some(id => String(id) === assetIdStr);
                if (match) {
                    console.log('Matched asset:', asset);
                }
                return match;
            })
            : [];
        
        console.log('Found Assets:', foundAssets);
        console.log('Total assets in database:', assets.length);
        if (foundAssets.length === 0 && aiResponse.asset_ids.length > 0) {
            console.log('Sample asset IDs from database:', assets.slice(0, 5).map(a => ({ id: a.id, type: typeof a.id })));
        }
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
                <button 
                  onClick={() => setLanguage(language === 'en-US' ? 'ja-JP' : 'en-US')} 
                  className="px-2 py-1 hover:bg-white/20 rounded-lg transition-colors text-xs font-semibold" 
                  title="Switch language / 言語を切り替え"
                >
                  {language === 'en-US' ? '🇺🇸 EN' : '🇯🇵 JP'}
                </button>
                <button onClick={() => setVoiceEnabled(!voiceEnabled)} className="p-2 hover:bg-white/20 rounded-full transition-colors" title={voiceEnabled ? 'Disable voice' : 'Enable voice'}>
                  {voiceEnabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
                </button>
                <button 
                  onClick={() => {
                    const initialMsg = {
                      id: 1,
                      type: 'bot',
                      text: 'Hello! I\'m your SPring-8 Inventory Assistant. 👋\nこんにちは！SPring-8在庫管理アシスタントです。👋\n\nI support both English and Japanese!\n英語と日本語の両方に対応しています！\n\nExamples / 例：\n• "Find asset 82022030094" / 「資産82022030094を探して」\n• "Show me printers" / 「プリンターを見せて」\n• "Assets in room 208" / 「208号室の資産」\n\nHow can I help you today? / 今日はどうお手伝いしましょうか？',
                      timestamp: new Date()
                    };
                    setMessages([initialMsg]);
                    stopSpeaking();
                  }} 
                  className="p-2 hover:bg-white/20 rounded-full transition-colors" 
                  title="Clear chat history / チャット履歴をクリア"
                >
                  <Trash2 className="w-5 h-5" />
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
                                {message.assets.map((asset) => <AssetCard key={asset.id} asset={asset} onNavigate={onNavigate} />)}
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
                  placeholder={isListening ? (language === 'ja-JP' ? '聞いています...' : 'Listening...') : (language === 'ja-JP' ? 'メッセージを入力...' : 'Type your message...')}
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
