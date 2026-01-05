import React from 'react';
import { Message, PersonaId } from '../types';
import { PERSONAS } from '../constants';

interface MessageBubbleProps {
  message: Message;
  onRegenerate?: (messageId: string) => void;
}

const MessageBubble: React.FC<MessageBubbleProps> = ({ message, onRegenerate }) => {
  const isUser = message.role === 'user';
  const persona = message.senderId ? PERSONAS[message.senderId] : null;

  return (
    <div className={`flex w-full mb-6 ${isUser ? 'justify-end' : 'justify-start'}`}>
      {!isUser && persona && (
        <div className="mr-3 flex flex-col items-center">
            <img 
                src={persona.avatar} 
                alt={persona.name} 
                className="w-8 h-8 rounded-full object-cover mb-1 border border-gray-200 dark:border-gray-700" 
            />
            <span className="text-[10px] text-gray-400 font-mono tracking-tighter">
                {persona.role.split(' ')[0]}
            </span>
        </div>
      )}
      
      <div className={`max-w-[85%] md:max-w-[70%] lg:max-w-[60%] flex flex-col ${isUser ? 'items-end' : 'items-start'}`}>
        <div className="flex items-center space-x-2 mb-1">
            <span className="text-xs font-semibold text-gray-600 dark:text-gray-300">
                {isUser ? '나' : persona?.name}
            </span>
            <span className="text-[10px] text-gray-400">
                {new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </span>
        </div>

        <div 
          className={`
            relative px-5 py-4 rounded-2xl text-sm leading-relaxed shadow-sm
            ${isUser 
              ? 'bg-blue-600 text-white rounded-br-none' 
              : `bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100 rounded-bl-none border border-gray-100 dark:border-gray-700 ${persona ? `border-l-4 ${persona.borderColor.replace('border', 'border-l')}` : ''}`
            }
          `}
        >
          {message.isThinking ? (
            <div className="flex space-x-1 items-center h-5">
              <div className="w-2 h-2 bg-current rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
              <div className="w-2 h-2 bg-current rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
              <div className="w-2 h-2 bg-current rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
            </div>
          ) : (
            <div className="whitespace-pre-wrap">{message.content}</div>
          )}
        </div>

        {!isUser && !message.isThinking && onRegenerate && (
            <div className="mt-1 flex space-x-2 opacity-0 hover:opacity-100 transition-opacity">
                <button 
                    onClick={() => onRegenerate(message.id)}
                    className="text-xs text-gray-400 hover:text-blue-500 underline"
                >
                    다시 생성
                </button>
            </div>
        )}
      </div>
    </div>
  );
};

export default MessageBubble;
