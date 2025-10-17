import React, { useState, useRef, useCallback } from 'react';
import type { CanvasRef } from './components/Canvas';
import Canvas from './components/Canvas';
import { generateImage } from './services/geminiService';

// --- Icon Components ---
const TrashIcon = ({ className }: { className?: string }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/></svg>
);
const SendIcon = ({ className }: { className?: string }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/></svg>
);
const UploadIcon = ({ className }: { className?: string }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M9 16h6v-6h4l-7-7-7 7h4v6zm-4 2h14v2H5v-2z"/></svg>
);
const ThumbsUpIcon = ({ className }: { className?: string }) => (
    <svg className={className} xmlns="http://www.w3.org/2000/svg" height="24px" viewBox="0 0 24 24" width="24px" fill="currentColor"><path d="M0 0h24v24H0V0z" fill="none"/><path d="M1 21h4V9H1v12zm22-11c0-1.1-.9-2-2-2h-6.31l.95-4.57.03-.32c0-.41-.17-.79-.44-1.06L14.17 1 7.59 7.59C7.22 7.95 7 8.45 7 9v10c0 1.1.9 2 2 2h9c.83 0 1.54-.5 1.84-1.22l3.02-7.05c.09-.23.14-.47.14-.73v-2z"/></svg>
);
const ThumbsDownIcon = ({ className }: { className?: string }) => (
    <svg className={className} xmlns="http://www.w3.org/2000/svg" height="24px" viewBox="0 0 24 24" width="24px" fill="currentColor"><path d="M0 0h24v24H0V0z" fill="none"/><path d="M15 3H6c-.83 0-1.54.5-1.84 1.22l-3.02 7.05c-.09.23-.14.47-.14.73v2c0 1.1.9 2 2 2h6.31l-.95 4.57-.03.32c0 .41.17.79.44 1.06L9.83 23l6.59-6.59c.36-.36.58-.86.58-1.41V5c0-1.1-.9-2-2-2zm4 0v12h4V3h-4z"/></svg>
);

const CANVAS_WIDTH = 768;
const CANVAS_HEIGHT = 512;
const CANVAS_BG_COLOR = '#FFFFFF';

interface ChatMessage {
    id: number;
    role: 'user' | 'model';
    text?: string;
    image?: string; // base64 data url
}

export default function App() {
  const [prompt, setPrompt] = useState<string>('');
  const [brushColor, setBrushColor] = useState<string>('#000000');
  const [brushSize, setBrushSize] = useState<number>(5);
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);

  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  
  const canvasRef = useRef<CanvasRef>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleClearCanvas = () => {
    canvasRef.current?.clear();
    setChatHistory([]);
  };

  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const dataUrl = e.target?.result as string;
        if (dataUrl) {
          canvasRef.current?.loadImage(dataUrl);
        }
      };
      reader.readAsDataURL(file);
    }
    // Reset file input to allow uploading the same file again
    event.target.value = '';
  };
  
  const handleGenerate = useCallback(async () => {
    const currentCanvasData = canvasRef.current?.toDataURL();
    if (!prompt.trim() && !currentCanvasData) {
        setError('Please draw something or add a change description.');
        return;
    }
    
    if (!currentCanvasData) {
      setError('Could not get image data from the canvas.');
      return;
    }

    setIsLoading(true);
    setError(null);
    
    setChatHistory(prev => [
        ...prev, 
        { id: Date.now(), role: 'user', text: prompt, image: currentCanvasData }
    ]);

    try {
      const base64Image = currentCanvasData.split(',')[1];
      const resultBase64 = await generateImage(prompt || " ", base64Image);
      const resultDataUrl = `data:image/png;base64,${resultBase64}`;
      canvasRef.current?.loadImage(resultDataUrl);
      setChatHistory(prev => [
          ...prev,
          { id: Date.now() + 1, role: 'model', image: resultDataUrl }
      ]);
      setPrompt('');
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : 'An unknown error occurred.');
    } finally {
      setIsLoading(false);
    }
  }, [prompt]);

  return (
    <div className="min-h-screen flex flex-col items-center p-4 sm:p-6 lg:p-8 font-sans">
      <div className="w-full max-w-3xl">
        <header className="text-left mb-4">
          <h1 className="text-3xl font-bold text-gray-900">SketchPrompt</h1>
          <p className="text-gray-500 text-sm mt-1">
            Built with Gemini native image generation by @Harrsha
          </p>
        </header>

        <main className="relative bg-yellow-50/50 p-2 rounded-lg shadow-lg border-2 border-black">
          <div className="absolute top-4 right-4 z-10">
            <div className="flex items-center space-x-2 bg-white/80 backdrop-blur-sm border border-gray-200 rounded-full shadow-md p-1">
                <div className="flex items-center space-x-1 px-3 py-1 text-xs sm:text-sm font-medium text-gray-700 bg-gray-100 rounded-full cursor-default">
                    <span>2.5 Flash</span>
                    <svg className="w-4 h-4 text-gray-500" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" /></svg>
                </div>
                <div className="relative w-8 h-8 flex items-center justify-center">
                    <input 
                        type="color" 
                        value={brushColor}
                        onChange={(e) => setBrushColor(e.target.value)}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                        aria-label="Brush color"
                    />
                    <div className="w-6 h-6 rounded-full border border-gray-300 pointer-events-none" style={{ backgroundColor: brushColor }}></div>
                </div>
                <input type="file" ref={fileInputRef} onChange={handleImageUpload} accept="image/*" className="hidden" />
                <button 
                    onClick={() => fileInputRef.current?.click()}
                    className="p-2 text-gray-700 hover:text-black rounded-full hover:bg-gray-100 transition-colors"
                    aria-label="Upload image"
                    title="Upload image"
                >
                    <UploadIcon className="w-5 h-5" />
                </button>
                <button 
                    onClick={handleClearCanvas} 
                    className="p-2 text-gray-700 hover:text-black rounded-full hover:bg-gray-100 transition-colors"
                    aria-label="Clear canvas and chat"
                    title="Clear canvas and chat"
                >
                    <TrashIcon className="w-5 h-5" />
                </button>
            </div>
          </div>
          
          <div className="w-full aspect-[3/2] bg-white overflow-hidden rounded-md border border-gray-300">
             <Canvas 
                ref={canvasRef} 
                width={CANVAS_WIDTH} 
                height={CANVAS_HEIGHT} 
                color={brushColor} 
                lineWidth={brushSize} 
                backgroundColor={CANVAS_BG_COLOR} 
             />
          </div>
          
          {isLoading && (
            <div className="absolute inset-0 bg-white/80 backdrop-blur-sm flex flex-col items-center justify-center rounded-lg">
              <div className="animate-spin rounded-full h-12 w-12 border-b-4 border-black"></div>
              <p className="mt-4 text-gray-600 font-medium">Generating your vision...</p>
            </div>
          )}
        </main>
        
        <section className="mt-4 bg-white rounded-lg shadow-md border-2 border-black">
            <div className="p-4 h-64 overflow-y-auto flex flex-col space-y-4">
                {chatHistory.length === 0 && <p className="text-center text-gray-400">Your creative journey starts here...</p>}
                {chatHistory.map((msg) => (
                    <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                       {msg.role === 'model' && (
                           <div className="bg-yellow-100 p-2 rounded-lg max-w-xs lg:max-w-md">
                               <img src={msg.image} alt="Generated Art" className="rounded-md" />
                               <div className="flex items-center justify-end space-x-2 mt-2">
                                    <button className="p-1 text-gray-500 hover:text-green-600 transition-colors"><ThumbsUpIcon className="w-5 h-5" /></button>
                                    <button className="p-1 text-gray-500 hover:text-red-600 transition-colors"><ThumbsDownIcon className="w-5 h-5" /></button>
                               </div>
                           </div>
                       )}
                       {msg.role === 'user' && (
                           <div className="bg-gray-200 text-gray-800 p-3 rounded-lg max-w-xs lg:max-w-md">
                               <p>{msg.text}</p>
                           </div>
                       )}
                    </div>
                ))}
            </div>
            <div className="border-t-2 border-black p-2">
                <div className="flex items-center bg-yellow-50 rounded-full">
                    <input
                      type="text"
                      value={prompt}
                      onChange={(e) => setPrompt(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !isLoading) {
                          handleGenerate();
                        }
                      }}
                      placeholder="Describe your change..."
                      disabled={isLoading}
                      className="w-full p-3 text-base bg-transparent focus:outline-none transition disabled:bg-gray-100 rounded-full"
                      aria-label="Image generation prompt"
                    />
                    <button
                      onClick={handleGenerate}
                      disabled={isLoading}
                      className="p-3 bg-black text-white rounded-full m-1 hover:bg-gray-800 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors flex-shrink-0"
                      aria-label="Submit prompt"
                    >
                      <SendIcon className="w-5 h-5" />
                    </button>
                </div>
            </div>
            {error && <p className="text-red-500 text-sm mt-2 text-center">{error}</p>}
        </section>
      </div>
    </div>
  );
}