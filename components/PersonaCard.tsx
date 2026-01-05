import React from 'react';
import { Persona } from '../types';

interface PersonaCardProps {
  persona: Persona;
  isSelected: boolean;
  onToggle: () => void;
}

const PersonaCard: React.FC<PersonaCardProps> = ({ persona, isSelected, onToggle }) => {
  return (
    <div 
      onClick={onToggle}
      className={`
        relative overflow-hidden cursor-pointer transition-all duration-300 transform rounded-xl border-2 p-4
        ${isSelected 
          ? `${persona.borderColor} ${persona.bgColor} shadow-md scale-102` 
          : 'border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 hover:border-gray-300 dark:hover:border-gray-700 opacity-70 grayscale'}
      `}
    >
      <div className="flex items-center space-x-3">
        <div className="relative">
          <img 
            src={persona.avatar} 
            alt={persona.name} 
            className={`w-12 h-12 rounded-full object-cover border-2 ${isSelected ? 'border-current' : 'border-transparent'} ${persona.color}`}
          />
          {isSelected && (
            <div className="absolute -bottom-1 -right-1 bg-green-500 w-3 h-3 rounded-full border-2 border-white dark:border-gray-900"></div>
          )}
        </div>
        <div className="flex-1 min-w-0">
          <h3 className={`font-bold text-sm truncate ${isSelected ? persona.color : 'text-gray-900 dark:text-gray-100'}`}>
            {persona.name}
          </h3>
          <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{persona.role}</p>
        </div>
      </div>
      {isSelected && (
        <p className="mt-2 text-xs text-gray-600 dark:text-gray-300 line-clamp-2">
          {persona.description}
        </p>
      )}
    </div>
  );
};

export default PersonaCard;
