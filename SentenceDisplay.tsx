import React, { useRef, useEffect } from 'react';
import { Token } from '../types';

interface Props {
  tokens: Token[];
  textSize?: 'sm' | 'base' | 'lg';
  isActive?: boolean;
  onTokenClick?: (token: Token) => void;
  showFurigana: boolean;
  onTextSelected?: (selection: string) => void;
}

const SentenceDisplay: React.FC<Props> = ({ 
  tokens, 
  textSize = 'base', 
  isActive, 
  onTokenClick, 
  showFurigana,
  onTextSelected 
}) => {
  const sizeClasses = {
    sm: 'text-base',
    base: 'text-xl',
    lg: 'text-2xl',
  };
  
  const containerRef = useRef<HTMLDivElement>(null);

  // Handle text selection
  useEffect(() => {
    const handleSelection = () => {
      const selection = window.getSelection();
      if (selection && !selection.isCollapsed && onTextSelected) {
        const text = selection.toString().trim();
        if (text.length > 0) {
          // Check if selection is within this specific component instance
          if (containerRef.current && containerRef.current.contains(selection.anchorNode)) {
             onTextSelected(text);
          }
        }
      }
    };

    const el = containerRef.current;
    if (el) {
       el.addEventListener('mouseup', handleSelection);
       el.addEventListener('touchend', handleSelection); // Support mobile
    }
    
    return () => {
       if (el) {
         el.removeEventListener('mouseup', handleSelection);
         el.removeEventListener('touchend', handleSelection);
       }
    };
  }, [onTextSelected]);

  return (
    <div 
      ref={containerRef}
      className={`jp-text font-medium leading-loose tracking-wide ${sizeClasses[textSize]} ${isActive ? 'text-forest-900' : 'text-stone-700'}`}
    >
      {tokens.map((token, index) => {
        const hasReading = token.reading && token.reading !== '';
        
        // If we need to hide furigana, but the token has a reading,
        // we usually just render the surface. 
        // However, standard <ruby> behavior without <rt> renders just the base text.
        
        if (!hasReading) {
          return (
             <span 
              key={index} 
              className="cursor-pointer hover:text-forest-600 transition-colors rounded hover:bg-forest-50"
              onClick={() => onTokenClick && onTokenClick(token)}
             >
               {token.surface}
             </span>
          );
        }
        
        return (
          <ruby 
            key={index} 
            className="mx-[1px] cursor-pointer hover:text-forest-600 transition-colors group rounded hover:bg-forest-50"
            onClick={() => onTokenClick && onTokenClick(token)}
          >
            {token.surface}
            {showFurigana && (
              <rt className="text-[0.55em] text-forest-600 font-normal select-none group-hover:text-forest-700">
                {token.reading}
              </rt>
            )}
          </ruby>
        );
      })}
    </div>
  );
};

export default SentenceDisplay;