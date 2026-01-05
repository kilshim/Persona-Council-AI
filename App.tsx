import React, { useState, useEffect, useRef } from 'react';
import { PERSONAS } from './constants';
import { Message, PersonaId, InsightReport } from './types';
import PersonaCard from './components/PersonaCard';
import MessageBubble from './components/MessageBubble';
import InsightModal from './components/InsightModal';
import SettingsModal from './components/SettingsModal';
import { generatePersonaResponse, generateInsightReport } from './services/geminiService';

const App: React.FC = () => {
  // --- State Management ---
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [selectedPersonas, setSelectedPersonas] = useState<PersonaId[]>([PersonaId.ANALYST, PersonaId.MARKETER]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [debateMode, setDebateMode] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [insightReport, setInsightReport] = useState<InsightReport | null>(null);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [isReportLoading, setIsReportLoading] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // --- Effects ---
  useEffect(() => {
    // Scroll to bottom
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    // Dark mode handler
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  // --- Handlers ---
  const togglePersona = (id: PersonaId) => {
    if (selectedPersonas.includes(id)) {
      setSelectedPersonas(prev => prev.filter(p => p !== id));
    } else {
      setSelectedPersonas(prev => [...prev, id]);
    }
  };

  const handleSendMessage = async () => {
    if (!input.trim() || selectedPersonas.length === 0 || isGenerating) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input,
      timestamp: Date.now(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsGenerating(true);

    try {
      // 1. Create placeholder messages for enabled personas
      const newMessages: Message[] = selectedPersonas.map(id => ({
        id: `${Date.now()}-${id}`,
        role: 'model',
        senderId: id,
        content: '',
        timestamp: Date.now(),
        isThinking: true,
      }));

      // Add thinking bubbles to UI
      setMessages(prev => [...prev, ...newMessages]);

      // 2. Fetch responses (Sequential for Debate mode to share context, Parallel for Speed)
      if (debateMode) {
        let currentHistory = [...messages, userMessage];
        
        for (const personaId of selectedPersonas) {
           const persona = PERSONAS[personaId];
           // Pass recent messages from THIS turn as context if debate mode is on
           const turnContext = currentHistory.slice(messages.length + 1).map(m => 
             `[${PERSONAS[m.senderId!]?.name}의 이전 발언]: ${m.content}`
           ).join('\n');

           const text = await generatePersonaResponse(persona, currentHistory, turnContext);
           
           setMessages(prev => prev.map(m => 
             (m.senderId === personaId && m.isThinking) 
               ? { ...m, content: text, isThinking: false } 
               : m
           ));
           
           // Update history for next agent
           currentHistory.push({
               id: 'temp',
               role: 'model',
               senderId: personaId,
               content: text,
               timestamp: Date.now()
           });
        }

      } else {
        // Parallel execution
        await Promise.all(selectedPersonas.map(async (personaId) => {
          const persona = PERSONAS[personaId];
          const text = await generatePersonaResponse(persona, [...messages, userMessage]);
          
          setMessages(prev => prev.map(m => 
            (m.senderId === personaId && m.isThinking) 
              ? { ...m, content: text, isThinking: false } 
              : m
          ));
        }));
      }

    } catch (error) {
      console.error("Orchestration error", error);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleRegenerate = async (messageId: string) => {
    if(isGenerating) return;
    const msgIndex = messages.findIndex(m => m.id === messageId);
    if(msgIndex === -1) return;
    
    const targetMsg = messages[msgIndex];
    if(!targetMsg.senderId) return;

    // Set back to thinking
    setMessages(prev => prev.map(m => m.id === messageId ? {...m, isThinking: true} : m));
    setIsGenerating(true);

    const historyBefore = messages.slice(0, msgIndex);
    const persona = PERSONAS[targetMsg.senderId];
    
    // Add instruction to change tone slightly
    const context = "사용자가 이전 답변에 대한 수정/재생성을 요청했습니다. 조금 다른 관점에서 다시 시도하세요.";

    const text = await generatePersonaResponse(persona, historyBefore, context);
    
    setMessages(prev => prev.map(m => m.id === messageId ? {...m, content: text, isThinking: false} : m));
    setIsGenerating(false);
  };

  const handleGenerateReport = async () => {
    setIsReportModalOpen(true);
    setIsReportLoading(true);
    const report = await generateInsightReport(messages);
    setInsightReport(report);
    setIsReportLoading(false);
  };

  // --- Render ---
  return (
    <div className="flex h-screen bg-gray-50 dark:bg-gray-950 text-gray-900 dark:text-gray-100 overflow-hidden font-sans">
      
      {/* Mobile Menu Overlay */}
      {isMobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 md:hidden backdrop-blur-sm transition-opacity"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar - Persona Selection (Responsive) */}
      <aside className={`
        fixed inset-y-0 left-0 z-50 w-80 bg-white dark:bg-gray-900 border-r border-gray-200 dark:border-gray-800 flex flex-col transition-transform duration-300 ease-in-out
        md:translate-x-0 md:static md:flex
        ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        <div className="p-6 border-b border-gray-200 dark:border-gray-800 flex justify-between items-start">
          <div>
            <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              페르소나 카운슬
            </h1>
            <p className="text-sm text-gray-500 mt-2">당신의 AI 전문가 팀을 구성하세요.</p>
          </div>
          <button 
            onClick={() => setIsMobileMenuOpen(false)}
            className="md:hidden text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
          </button>
        </div>
        
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {Object.values(PERSONAS).map(persona => (
            <PersonaCard 
              key={persona.id}
              persona={persona}
              isSelected={selectedPersonas.includes(persona.id)}
              onToggle={() => togglePersona(persona.id)}
            />
          ))}
        </div>

        <div className="p-4 border-t border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-950 space-y-3">
          <div className="flex items-center justify-between">
             <span className="text-sm font-medium">토론 모드</span>
             <button 
                onClick={() => setDebateMode(!debateMode)}
                className={`w-12 h-6 rounded-full transition-colors duration-200 ease-in-out flex items-center px-1 ${debateMode ? 'bg-indigo-600' : 'bg-gray-300 dark:bg-gray-700'}`}
             >
                <div className={`w-4 h-4 bg-white rounded-full shadow-md transform transition-transform ${debateMode ? 'translate-x-6' : 'translate-x-0'}`}></div>
             </button>
          </div>
          
          <button 
             onClick={() => {
                 setIsSettingsOpen(true);
                 setIsMobileMenuOpen(false);
             }}
             className="w-full py-2 px-4 rounded-lg border border-gray-300 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800 text-sm transition flex items-center justify-center gap-2"
          >
             ⚙️ 설정
          </button>

          <button 
             onClick={() => setDarkMode(!darkMode)}
             className="w-full py-2 px-4 rounded-lg border border-gray-300 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800 text-sm transition"
          >
             {darkMode ? '☀️ 라이트 모드로 전환' : '🌙 다크 모드로 전환'}
          </button>
        </div>
      </aside>

      {/* Main Chat Area */}
      <main className="flex-1 flex flex-col relative w-full">
        
        {/* Header */}
        <header className="h-16 flex items-center justify-between px-4 md:px-6 border-b border-gray-200 dark:border-gray-800 bg-white/80 dark:bg-gray-900/80 backdrop-blur-md sticky top-0 z-10">
            <div className="flex items-center gap-2">
                <button 
                  onClick={() => setIsMobileMenuOpen(true)}
                  className="md:hidden p-2 -ml-2 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors"
                  aria-label="메뉴 열기"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16"></path></svg>
                </button>
                <span className="md:hidden font-bold text-lg mr-2 truncate">Council AI</span>
                <span className="text-xs px-2 py-1 rounded-full bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-300 whitespace-nowrap">
                    {selectedPersonas.length}명
                </span>
                {debateMode && (
                    <span className="text-xs px-2 py-1 rounded-full bg-indigo-100 dark:bg-indigo-900 text-indigo-700 dark:text-indigo-300 whitespace-nowrap">
                        토론
                    </span>
                )}
            </div>
            <div className="flex items-center gap-2">
              <button 
                  onClick={handleGenerateReport}
                  disabled={messages.length === 0}
                  className="flex items-center gap-2 px-3 md:px-4 py-2 bg-gray-900 dark:bg-gray-100 text-white dark:text-gray-900 rounded-lg text-sm font-medium hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition"
              >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path></svg>
                  <span className="hidden md:inline">인사이트 리포트</span>
                  <span className="md:hidden">리포트</span>
              </button>
            </div>
        </header>

        {/* Messages Feed */}
        <div className="flex-1 overflow-y-auto p-4 md:p-8 space-y-4">
           {messages.length === 0 ? (
               <div className="h-full flex flex-col items-center justify-center text-center opacity-40 px-4">
                   <div className="w-20 h-20 md:w-24 md:h-24 bg-gray-200 dark:bg-gray-800 rounded-full mb-6 flex items-center justify-center">
                       <span className="text-3xl md:text-4xl">🤖</span>
                   </div>
                   <h2 className="text-xl md:text-2xl font-bold mb-2">팀을 소집할 준비가 되었습니다</h2>
                   <p className="max-w-md text-sm md:text-base">왼쪽 메뉴에서 위원회 멤버를 선택하고 질문하세요. 각자의 고유한 관점에서 분석해 드립니다.</p>
               </div>
           ) : (
               messages.map(msg => (
                   <MessageBubble 
                    key={msg.id} 
                    message={msg} 
                    onRegenerate={handleRegenerate}
                   />
               ))
           )}
           <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        <div className="p-4 bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-800">
          <div className="max-w-4xl mx-auto relative">
             <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        handleSendMessage();
                    }
                }}
                placeholder={selectedPersonas.length === 0 ? "최소 한 명을 선택하세요..." : "질문을 입력하세요..."}
                disabled={selectedPersonas.length === 0 || isGenerating}
                className="w-full bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-white rounded-2xl pl-4 pr-12 py-4 resize-none focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all disabled:opacity-50 text-base"
                rows={1}
                style={{ minHeight: '60px' }}
             />
             <button
                onClick={handleSendMessage}
                disabled={!input.trim() || selectedPersonas.length === 0 || isGenerating}
                className="absolute right-3 top-3 p-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition"
             >
                {isGenerating ? (
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                ) : (
                    <svg className="w-5 h-5 transform rotate-90" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"></path></svg>
                )}
             </button>
          </div>
          <div className="text-center mt-3 space-y-1">
             <p className="text-[10px] md:text-xs text-gray-400">
                AI 답변은 부정확할 수 있습니다. 비판적으로 수용하세요.
             </p>
             <a 
               href="https://xn--design-hl6wo12cquiba7767a.com/" 
               target="_blank" 
               rel="noopener noreferrer" 
               className="inline-block text-[10px] text-gray-300 dark:text-gray-600 hover:text-indigo-500 dark:hover:text-indigo-400 transition-colors"
             >
               떨림과울림Design.com
             </a>
          </div>
        </div>

        <InsightModal 
            isOpen={isReportModalOpen} 
            onClose={() => setIsReportModalOpen(false)}
            report={insightReport}
            isLoading={isReportLoading}
        />

        <SettingsModal
            isOpen={isSettingsOpen}
            onClose={() => setIsSettingsOpen(false)}
        />

      </main>
    </div>
  );
};

export default App;