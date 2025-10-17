import React, { useRef, useEffect, useImperativeHandle, forwardRef, useCallback } from 'react';

interface CanvasProps {
  width: number;
  height: number;
  color: string;
  lineWidth: number;
  backgroundColor: string;
}

export interface CanvasRef {
  clear: () => void;
  toDataURL: () => string | null;
  loadImage: (dataUrl: string) => void;
}

const Canvas = forwardRef<CanvasRef, CanvasProps>(
  ({ width, height, color, lineWidth, backgroundColor }, ref) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const contextRef = useRef<CanvasRenderingContext2D | null>(null);
    const isDrawing = useRef(false);

    const setCanvasBackground = useCallback(() => {
      const context = contextRef.current;
      const canvas = canvasRef.current;
      if (context && canvas) {
        context.fillStyle = backgroundColor;
        context.fillRect(0, 0, canvas.width, canvas.height);
      }
    }, [backgroundColor]);
    
    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      const context = canvas.getContext('2d');
      if (!context) return;
      
      context.lineCap = 'round';
      context.lineJoin = 'round';
      contextRef.current = context;

      setCanvasBackground();
    }, [setCanvasBackground]);

    useEffect(() => {
      if (contextRef.current) {
        contextRef.current.strokeStyle = color;
        contextRef.current.lineWidth = lineWidth;
      }
    }, [color, lineWidth]);

    const getCoords = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) return { offsetX: 0, offsetY: 0 };
      const rect = canvas.getBoundingClientRect();

      if (e.nativeEvent instanceof TouchEvent) {
        return {
          offsetX: e.nativeEvent.touches[0].clientX - rect.left,
          offsetY: e.nativeEvent.touches[0].clientY - rect.top,
        };
      }
      if (e.nativeEvent instanceof MouseEvent) {
        return { 
          offsetX: e.nativeEvent.offsetX,
          offsetY: e.nativeEvent.offsetY,
        };
      }
      return { offsetX: 0, offsetY: 0 };
    };
    
    const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
      e.preventDefault();
      const { offsetX, offsetY } = getCoords(e);
      if (!contextRef.current) return;
      contextRef.current.beginPath();
      contextRef.current.moveTo(offsetX, offsetY);
      isDrawing.current = true;
    };
    
    const finishDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
      e.preventDefault();
      if (!contextRef.current) return;
      contextRef.current.closePath();
      isDrawing.current = false;
    };
    
    const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
      if (!isDrawing.current || !contextRef.current) return;
      e.preventDefault();
      const { offsetX, offsetY } = getCoords(e);
      contextRef.current.lineTo(offsetX, offsetY);
      contextRef.current.stroke();
    };
    
    useImperativeHandle(ref, () => ({
      clear() {
        setCanvasBackground();
      },
      toDataURL() {
        return canvasRef.current ? canvasRef.current.toDataURL('image/png') : null;
      },
      loadImage(dataUrl: string) {
        const canvas = canvasRef.current;
        const context = contextRef.current;
        if (canvas && context) {
          const image = new Image();
          image.onload = () => {
            setCanvasBackground(); // Set background color first
            context.drawImage(image, 0, 0, canvas.width, canvas.height);
          };
          image.src = dataUrl;
        }
      }
    }));
    
    return (
      <canvas
        ref={canvasRef}
        width={width}
        height={height}
        onMouseDown={startDrawing}
        onMouseUp={finishDrawing}
        onMouseMove={draw}
        onMouseLeave={finishDrawing}
        onTouchStart={startDrawing}
        onTouchEnd={finishDrawing}
        onTouchMove={draw}
        className="w-full h-full cursor-crosshair"
      />
    );
  }
);

Canvas.displayName = 'Canvas';

export default Canvas;