
import React, { useState, useRef, useEffect } from 'react';
import { AdContent, AspectRatio, DesignConfig } from '../types';

interface PreviewCanvasProps {
  content: AdContent;
  config: DesignConfig;
  aspectRatio: AspectRatio;
  id?: string;
  onItemMove?: (id: string, x: number, y: number) => void;
}

const PreviewCanvas: React.FC<PreviewCanvasProps> = ({ content, config, aspectRatio, id, onItemMove }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [activeDragId, setActiveDragId] = useState<string | null>(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });

  // Dimension logic using Tailwind-like arbitrary values for the container
  const getDimensions = () => {
    switch (aspectRatio) {
      case '1:1': return 'w-[400px] h-[400px]';
      case '9:16': return 'w-[360px] h-[640px]';
      case '16:9': return 'w-[640px] h-[360px]';
      default: return 'w-[400px] h-[400px]';
    }
  };

  const hasBackgroundImage = !!content.image;

  // Dynamic Styles
  const containerStyle: React.CSSProperties = {
    backgroundColor: config.backgroundColor,
    color: hasBackgroundImage ? '#FFFFFF' : config.textColor, 
    fontFamily: config.fontFamily,
    backgroundImage: hasBackgroundImage ? `url(${content.image})` : 'none',
    backgroundSize: 'cover',
    backgroundPosition: 'center',
    boxShadow: config.containerShadow,
    borderRadius: config.containerRadius,
  };

  const ctaStyle: React.CSSProperties = {
    backgroundColor: config.ctaColor,
    color: '#FFFFFF',
    fontFamily: config.fontFamily,
    boxShadow: config.buttonShadow,
    borderRadius: config.buttonRadius,
  };

  const titleStyle: React.CSSProperties = {
    textShadow: config.titleEffect !== 'none' ? config.titleEffect : undefined,
  };

  // Helper to determine positioning style for standard elements
  const getPositionStyle = (key: string): React.CSSProperties => {
    const pos = content.positions?.[key];
    if (pos) {
      return {
        position: 'absolute',
        left: pos.x,
        top: pos.y,
        zIndex: 25,
        maxWidth: '80%', // prevent full width blocking if absolute
        margin: 0, // reset margins from flex gap
        touchAction: 'none'
      };
    }
    return {
       position: 'relative', 
       zIndex: 10,
       touchAction: 'none' // Allow drag
    };
  };

  // Drag Handlers
  const handleMouseDown = (e: React.MouseEvent, id: string) => {
    e.preventDefault();
    e.stopPropagation();
    
    // Logic to "snap" a static element to absolute position on first drag
    const isStandardElement = ['title', 'subtitle', 'body', 'cta', 'footer'].includes(id);
    const currentPos = content.positions?.[id];
  
    if (isStandardElement && !currentPos && containerRef.current && onItemMove) {
      const target = e.currentTarget as HTMLElement;
      const rect = target.getBoundingClientRect();
      const containerRect = containerRef.current.getBoundingClientRect();
      
      const initialX = rect.left - containerRect.left;
      const initialY = rect.top - containerRect.top;
      
      // Calculate offset based on where user clicked inside the element
      setDragOffset({
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      });

      // Immediately set the position so it switches to absolute
      onItemMove(id, initialX, initialY);
      setActiveDragId(id);
      return; 
    }

    setActiveDragId(id);
    
    // Calculate offset based on the specific element being dragged
    const target = e.currentTarget as HTMLElement;
    const rect = target.getBoundingClientRect();
    
    setDragOffset({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!activeDragId || !containerRef.current || !onItemMove) return;

    const containerRect = containerRef.current.getBoundingClientRect();
    
    // Calculate new position relative to container
    const newX = e.clientX - containerRect.left - dragOffset.x;
    const newY = e.clientY - containerRect.top - dragOffset.y;

    onItemMove(activeDragId, newX, newY);
  };

  const handleMouseUp = () => {
    setActiveDragId(null);
  };

  // Global mouse up to catch dragging outside container
  useEffect(() => {
    const handleGlobalMouseUp = () => setActiveDragId(null);
    window.addEventListener('mouseup', handleGlobalMouseUp);
    return () => window.removeEventListener('mouseup', handleGlobalMouseUp);
  }, []);

  return (
    <div className="flex justify-center items-center p-8 bg-gray-100 rounded-lg border border-gray-200 overflow-auto">
      <div 
        ref={containerRef}
        id={id}
        className={`relative flex flex-col items-center text-center transition-all duration-300 overflow-hidden ${getDimensions()}`}
        style={containerStyle}
        onMouseMove={handleMouseMove}
      >
        {/* Background Overlay if image exists */}
        {hasBackgroundImage && (
          <div className="absolute inset-0 bg-black/40 z-0 pointer-events-none"></div>
        )}

        {/* Logo Placement (Draggable) */}
        {content.logo && (
          <div 
            className="absolute z-20 cursor-move hover:ring-2 ring-indigo-400 rounded p-1 transition-shadow"
            style={{ 
              top: content.logoPosition?.y ?? 24, 
              left: content.logoPosition?.x ?? 24,
              touchAction: 'none'
            }}
            onMouseDown={(e) => handleMouseDown(e, 'logo')}
          >
            <img 
              src={content.logo} 
              alt="Logo" 
              className="h-12 w-auto object-contain drop-shadow-md pointer-events-none" 
            />
          </div>
        )}

        {/* Custom Text Layers (Draggable) */}
        {content.customTexts.map((textLayer) => (
           <div
            key={textLayer.id}
            className="absolute z-30 cursor-move hover:ring-1 ring-dashed ring-white/50 rounded px-2 py-1 transition-shadow"
            style={{
              top: textLayer.y,
              left: textLayer.x,
              fontSize: `${textLayer.fontSize}px`,
              fontWeight: textLayer.fontWeight,
              color: textLayer.color || 'inherit',
              touchAction: 'none'
            }}
            onMouseDown={(e) => handleMouseDown(e, textLayer.id)}
           >
             {textLayer.text}
           </div>
        ))}

        {/* Abstract decoration (only if no image) */}
        {!hasBackgroundImage && (
          <>
            <div 
              className="absolute top-0 right-0 w-32 h-32 rounded-bl-full opacity-20 z-0 pointer-events-none"
              style={{ backgroundColor: config.ctaColor }}
            />
            <div 
              className="absolute bottom-0 left-0 w-24 h-24 rounded-tr-full opacity-20 z-0 pointer-events-none"
              style={{ backgroundColor: config.ctaColor }}
            />
          </>
        )}

        {/* Content Wrapper - Flex container for default positioning */}
        {/* Note: Standard elements can 'break out' of this flow to absolute positioning */}
        <div className={`z-10 flex flex-col items-center justify-center h-full w-full p-8 gap-4 max-w-full pointer-events-none ${hasBackgroundImage ? 'text-shadow-sm' : ''}`}>
          
          <h2 
            className="text-3xl font-bold leading-tight pointer-events-auto cursor-move hover:ring-1 ring-dashed ring-white/30 rounded" 
            style={{ ...titleStyle, ...getPositionStyle('title') }}
            onMouseDown={(e) => handleMouseDown(e, 'title')}
          >
            {content.title || "Your Headline Here"}
          </h2>
          
          {content.subtitle && (
            <h3 
              className={`text-xl font-medium pointer-events-auto cursor-move hover:ring-1 ring-dashed ring-white/30 rounded ${hasBackgroundImage ? 'opacity-100' : 'opacity-90'}`}
              style={getPositionStyle('subtitle')}
              onMouseDown={(e) => handleMouseDown(e, 'subtitle')}
            >
              {content.subtitle}
            </h3>
          )}

          <p 
            className={`mt-2 text-base leading-relaxed pointer-events-auto cursor-move hover:ring-1 ring-dashed ring-white/30 rounded ${hasBackgroundImage ? 'opacity-90' : 'opacity-80'}`}
            style={getPositionStyle('body')}
            onMouseDown={(e) => handleMouseDown(e, 'body')}
          >
            {content.body || "This is where the main body text goes. Describe your value proposition clearly."}
          </p>

          <button 
            className="mt-6 px-8 py-3 font-bold transform hover:scale-105 transition-transform pointer-events-auto cursor-move"
            style={{ ...ctaStyle, ...getPositionStyle('cta') }}
            onMouseDown={(e) => handleMouseDown(e, 'cta')}
          >
            {content.ctaText || "Learn More"}
          </button>
          
          {content.footerText && (
            <div 
              className={`mt-auto pt-8 text-sm font-semibold tracking-wider pointer-events-auto cursor-move hover:ring-1 ring-dashed ring-white/30 rounded ${hasBackgroundImage ? 'opacity-80' : 'opacity-60'}`}
              style={getPositionStyle('footer')}
              onMouseDown={(e) => handleMouseDown(e, 'footer')}
            >
              {content.footerText}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default PreviewCanvas;
