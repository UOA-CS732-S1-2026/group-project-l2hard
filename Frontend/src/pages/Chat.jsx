import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { 
  Home, MessageSquare, History, Mic, Send, Smile, 
  Image as ImageIcon, LogOut, Plus 
} from 'lucide-react';

// 🟢 辅助函数：生成包含日期的格式化时间 (例如: "Mar 29, 11:42 AM")
const formatDateTime = () => {
  return new Date().toLocaleString('en-US', { 
    month: 'short', 
    day: 'numeric', 
    hour: '2-digit', 
    minute: '2-digit' 
  });
};

const ChatInterface = () => {
  const location = useLocation();
  const searchContext = location.state || null; 

  const [inputValue, setInputValue] = useState("");
  
  // 初始化或从 localStorage 读取会话数据
  const [sessions, setSessions] = useState(() => {
    const savedSessions = localStorage.getItem('ai_chat_sessions');
    
    let initialSessions = [];

    if (savedSessions) {
      initialSessions = JSON.parse(savedSessions);
    } else {
      // 第一次使用的默认假数据
      initialSessions = [
        {
          id: 101,
          title: "Healthy Salad under $15",
          date: "Yesterday",
          messages: [
            { id: 1, type: 'user', text: "I need a salad under $15.", time: "Mar 28, 11:42 AM" },
            { 
              id: 2, 
              type: 'ai', 
              text: "Sure! Green Bowl is just 5 mins away and costs $12. Here is a preview:", 
              time: "Mar 28, 11:43 AM",
              // 🟢 历史记录里自带的图片卡片
              image: "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=400",
              recommendation: { name: "Green Bowl Salad", rating: "4.9 ★", desc: "150m away • Mixed greens & avocado" }
            }
          ]
        }
      ];
    }

    // 如果从主页带了参数过来，生成新对话
    if (searchContext) {
      initialSessions.unshift({
        id: Date.now(),
        title: `${searchContext.cuisine} under $${searchContext.budget}`,
        date: "Just now",
        messages: [
          { id: 1, type: 'user', text: `I have $${searchContext.budget} and I'm craving some ${searchContext.cuisine} within a ${searchContext.distance} min walk. What do you recommend?`, time: formatDateTime() },
          { id: 2, type: 'ai', text: `Got it! Let me check the best ${searchContext.cuisine} options under $${searchContext.budget} near you...`, time: formatDateTime() },
        ]
      });
    }
    
    return initialSessions;
  });

  const [activeSessionId, setActiveSessionId] = useState(() => {
    return searchContext ? sessions[0].id : null; 
  });
  
  const scrollRef = useRef(null);

  const activeSession = sessions.find(s => s.id === activeSessionId);
  const currentMessages = activeSession ? activeSession.messages : [];

  // 保存到 localStorage
  useEffect(() => {
    localStorage.setItem('ai_chat_sessions', JSON.stringify(sessions));
  }, [sessions]);

  // 自动滚动到最新消息
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [currentMessages]);

  const handleSendMessage = () => {
    if (!inputValue.trim()) return;

    const userMsg = { 
      id: Date.now(), 
      type: 'user', 
      text: inputValue, 
      time: formatDateTime() // 🟢 使用包含日期的时间戳
    };

    let targetSessionId = activeSessionId;

    // 如果是新建对话状态，先创建一个新的 Session
    if (!activeSessionId) {
      const newTitle = inputValue.length > 30 ? inputValue.substring(0, 30) + "..." : inputValue;
      const newSession = {
        id: Date.now(),
        title: newTitle,
        date: "Just now",
        messages: [userMsg]
      };
      
      setSessions(prev => [newSession, ...prev]);
      targetSessionId = newSession.id;
      setActiveSessionId(newSession.id);
    } else {
      // 追加到已有对话
      setSessions(prev => prev.map(s => {
        if (s.id === activeSessionId) {
          return { ...s, messages: [...s.messages, userMsg] };
        }
        return s;
      }));
    }

    setInputValue("");

    // 🟢 模拟 AI 回复（带上写死的推荐图片模板）
    setTimeout(() => {
      setSessions(prev => prev.map(s => {
        if (s.id === targetSessionId) {
          return { 
            ...s, 
            messages: [
              ...s.messages, 
              { 
                id: Date.now(), 
                type: 'ai', 
                text: "I found a great spot that perfectly matches your taste! Check this out:", 
                time: formatDateTime(),
                // 🟢 默认输出的推荐图片和详情 (未来替换为后端返回的数据即可)
                image: "https://images.unsplash.com/photo-1513104890138-7c749659a591?w=400",
                recommendation: {
                  name: "Mamma Mia's Pizzeria",
                  rating: "4.8 ★",
                  desc: "300m away • Signature Pizza & Drinks"
                }
              }
            ] 
          };
        }
        return s;
      }));
    }, 1000);
  };

  return (
    <div className="flex h-screen w-full bg-[#fdf5e6] p-6 font-sans text-[#5d4037] overflow-hidden">
      
      {/* 1. 左侧导航栏 */}
      <aside className="flex flex-col w-64 bg-white/40 backdrop-blur-md rounded-3xl p-4 mr-6 border border-white/50 shadow-sm transition-all">
        
        <div className="flex items-center gap-3 mb-6 px-2 cursor-default shrink-0">
          <div className="w-10 h-10 bg-[#8d6e63] rounded-full flex items-center justify-center text-white text-xl shadow-md">🍜</div>
          <span className="text-2xl font-bold tracking-tight text-[#4e342e]">LOG</span>
        </div>

        <button 
          onClick={() => setActiveSessionId(null)}
          className="flex items-center gap-3 px-4 py-3 bg-[#e64a19] text-white rounded-2xl font-semibold hover:bg-[#d84315] hover:shadow-lg hover:-translate-y-0.5 transition-all shadow-md shrink-0 mb-6"
        >
          <MessageSquare size={18} />
          <span>New Chat</span>
          <Plus size={18} className="ml-auto" />
        </button>

        {/* 历史记录列表 */}
        <div className="flex-1 overflow-y-auto custom-scrollbar -mx-2 px-2">
          <div className="flex items-center gap-2 px-2 mb-3 text-stone-500 text-xs font-bold uppercase tracking-wider">
            <History size={14} />
            <span>Recent Chats</span>
          </div>
          <ul className="space-y-1">
            {sessions.map((session) => (
              <li 
                key={session.id}
                onClick={() => setActiveSessionId(session.id)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-2xl text-sm cursor-pointer transition-all duration-200 group ${
                  activeSessionId === session.id 
                  ? 'bg-white/80 text-[#4e342e] font-semibold shadow-sm' 
                  : 'text-stone-500 hover:bg-white/50 hover:text-[#4e342e]'
                }`}
                title={session.title}
              >
                <MessageSquare size={14} className={`${activeSessionId === session.id ? 'text-[#e64a19]' : 'opacity-40 group-hover:opacity-100'} shrink-0`} />
                <span className="truncate flex-1">{session.title}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* 底部功能区 */}
        <div className="mt-4 pt-4 border-t border-white/40 space-y-2 shrink-0">
          <Link 
            to="/" 
            className="flex items-center gap-3 px-3 py-2.5 rounded-2xl text-stone-600 hover:bg-white/50 hover:text-[#4e342e] transition-colors cursor-pointer group"
          >
            <Home size={18} className="text-stone-400 group-hover:text-[#e64a19] transition-colors" />
            <span className="text-sm font-semibold">Back to Home</span>
          </Link>
          
          <div className="flex items-center gap-3 p-2 bg-white/30 rounded-2xl hover:bg-white/50 transition-colors cursor-pointer group">
            <img src="https://api.dicebear.com/7.x/avataaars/svg?seed=Alex" alt="Avatar" className="w-10 h-10 rounded-full bg-amber-100 border-2 border-white" />
            <span className="font-semibold flex-1 text-sm text-[#4e342e]">Alex</span>
            <LogOut size={18} className="text-gray-400 group-hover:text-red-500 transition-colors" />
          </div>
        </div>
      </aside>

      {/* 2. 主聊天区域 */}
      <main className="flex-1 flex flex-col bg-white/20 backdrop-blur-sm rounded-3xl border border-white/30 relative shadow-inner overflow-hidden">
        <div className="absolute top-10 right-10 opacity-10 pointer-events-none select-none text-6xl flex flex-col gap-4">
          <span>🥟</span><span>🥗</span><span>🍕</span>
        </div>

        <header className="p-8 pb-4 z-10 shrink-0">
          <h1 className="text-3xl font-semibold text-gray-800/80 tracking-tight">AI Culinary Assistant</h1>
        </header>

        <div ref={scrollRef} className="flex-1 overflow-y-auto p-8 space-y-6 scroll-smooth custom-scrollbar">
          
          {currentMessages.length === 0 ? (
             <div className="h-full flex flex-col items-center justify-center text-center opacity-80 animate-in fade-in duration-500">
               <div className="w-20 h-20 bg-white/50 rounded-full flex items-center justify-center text-4xl shadow-sm border border-white/60 mb-6 text-orange-500">
                 ✨
               </div>
               <h2 className="text-3xl font-bold text-[#4e342e] mb-3">How can I help you today?</h2>
               <p className="text-stone-500 max-w-md text-sm leading-relaxed">
                 Type a prompt below to discover new culinary options, check budgets, or ask about nearby restaurants.
               </p>
             </div>
          ) : (
            currentMessages.map((msg) => (
              <div key={msg.id} className={`flex ${msg.type === 'user' ? 'justify-end' : 'justify-start'} gap-4 animate-in fade-in slide-in-from-bottom-2 duration-300`}>
                
                {/* AI 头像 */}
                {msg.type === 'ai' && (
                  <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center shadow-sm border border-orange-100 text-lg shrink-0 mt-4">🍜</div>
                )}
                
                <div className={`max-w-[70%] space-y-1 ${msg.type === 'user' ? 'text-right' : ''}`}>
                  {/* 🟢 时间戳现在自带了日期：Mar 29, 11:42 AM */}
                  <p className="text-[10px] text-gray-500 px-2">{msg.time}</p>
                  
                  <div className={`p-4 rounded-2xl shadow-sm text-sm leading-relaxed ${
                    msg.type === 'user' 
                    ? 'bg-[#ffccbc] rounded-tr-none text-[#4e342e]' 
                    : 'bg-white/80 backdrop-blur-sm rounded-tl-none border border-white/60 text-gray-700'
                  }`}>
                    {/* 消息文字 */}
                    <p>{msg.text}</p>

                    {/* 🟢 核心：如果有附带的推荐图片，渲染出卡片 */}
                    {msg.image && (
                      <div className="mt-4 rounded-xl overflow-hidden shadow-md border border-white/60 cursor-pointer transform hover:scale-[1.02] transition-all bg-white group">
                        <img 
                          src={msg.image} 
                          alt="Recommendation" 
                          className="w-full h-40 object-cover opacity-90 group-hover:opacity-100 transition-opacity" 
                        />
                        {msg.recommendation && (
                          <div className="p-4 bg-[#fcf9f2]">
                            <div className="flex justify-between items-center mb-1">
                              <h4 className="font-bold text-gray-900 font-serif text-base">{msg.recommendation.name}</h4>
                              <span className="text-[10px] bg-orange-500 text-white px-2 py-0.5 rounded-full font-bold">
                                {msg.recommendation.rating}
                              </span>
                            </div>
                            <p className="text-[11px] text-stone-500 font-medium">{msg.recommendation.desc}</p>
                          </div>
                        )}
                      </div>
                    )}

                  </div>
                </div>

                {/* 用户头像 */}
                {msg.type === 'user' && (
                  <img src="https://api.dicebear.com/7.x/avataaars/svg?seed=Alex" className="w-10 h-10 rounded-full border-2 border-white shadow-sm shrink-0 mt-4" alt="Me" />
                )}
              </div>
            ))
          )}

        </div>

        {/* 3. 底部输入框 */}
        <div className="p-8 pt-2 z-10 shrink-0">
          <div className="bg-[#a0522d] rounded-full px-6 py-3 flex items-center gap-4 shadow-xl border border-white/10 focus-within:ring-2 ring-orange-300 transition-all">
            <Mic size={20} className="text-white/60 cursor-pointer hover:text-white transition-colors" />
            <input 
              type="text" 
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
              placeholder={activeSessionId ? "Type your reply..." : "Ask me about any food or restaurants..."} 
              className="flex-1 bg-transparent border-none outline-none text-white placeholder-white/50 text-sm"
            />
            <div className="flex gap-4 text-white/60 items-center">
              <Smile size={20} className="cursor-pointer hover:text-white" />
              <ImageIcon size={20} className="cursor-pointer hover:text-white" />
              <button 
                onClick={handleSendMessage}
                className="bg-white/20 p-2 rounded-full hover:bg-white/40 transition-colors text-white"
              >
                <Send size={18} />
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default ChatInterface;