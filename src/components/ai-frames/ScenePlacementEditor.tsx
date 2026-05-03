"use client";

import React, { useState, useCallback, useRef, useEffect } from "react";

type Point = { x: number; y: number };

interface Corners {
  topLeft: Point;
  topRight: Point;
  bottomRight: Point;
  bottomLeft: Point;
}

interface ScenePlacementEditorProps {
  imageUrl: string;
  initialCorners?: Corners;
  onChange: (corners: Corners) => void;
}

export const ScenePlacementEditor: React.FC<ScenePlacementEditorProps> = ({
  imageUrl,
  initialCorners,
  onChange,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [corners, setCorners] = useState<Corners>(
    initialCorners || {
      topLeft: { x: 0.25, y: 0.25 },
      topRight: { x: 0.75, y: 0.25 },
      bottomRight: { x: 0.75, y: 0.75 },
      bottomLeft: { x: 0.25, y: 0.75 },
    }
  );

  const [activeHandle, setActiveHandle] = useState<keyof Corners | null>(null);

  const handleMouseMove = useCallback(
    (e: MouseEvent) => {
      if (!activeHandle || !containerRef.current) return;

      const rect = containerRef.current.getBoundingClientRect();
      const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const y = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));

      const newCorners = { ...corners, [activeHandle]: { x, y } };
      setCorners(newCorners);
      onChange(newCorners);
    },
    [activeHandle, corners, onChange]
  );

  const handleMouseUp = useCallback(() => {
    setActiveHandle(null);
  }, []);

  useEffect(() => {
    if (activeHandle) {
      window.addEventListener("mousemove", handleMouseMove);
      window.addEventListener("mouseup", handleMouseUp);
    } else {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    }
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [activeHandle, handleMouseMove, handleMouseUp]);

  const renderHandle = (key: keyof Corners) => {
    const point = corners[key];
    return (
      <div
        key={key}
        className={`absolute w-6 h-6 -ml-3 -mt-3 rounded-full border-2 border-white shadow-lg cursor-move z-30 transition-transform hover:scale-125 ${
          activeHandle === key ? "bg-premium scale-110" : "bg-premium/60"
        }`}
        style={{ left: `${point.x * 100}%`, top: `${point.y * 100}%` }}
        onMouseDown={(e) => {
          e.preventDefault();
          setActiveHandle(key);
        }}
      >
        <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-1.5 h-1.5 bg-white rounded-full" />
        </div>
      </div>
    );
  };

  // SVG Polygon path for the quadrilateral
  const points = `${corners.topLeft.x * 100},${corners.topLeft.y * 100} ${
    corners.topRight.x * 100
  },${corners.topRight.y * 100} ${corners.bottomRight.x * 100},${
    corners.bottomRight.y * 100
  } ${corners.bottomLeft.x * 100},${corners.bottomLeft.y * 100}`;

  return (
    <div className="space-y-4">
      <div 
        ref={containerRef}
        className="relative w-full aspect-video bg-muted rounded-xl overflow-hidden border border-border/50 shadow-inner select-none"
      >
        <img 
          src={imageUrl} 
          alt="Scene" 
          className="absolute inset-0 w-full h-full object-contain pointer-events-none" 
        />
        
        {/* Overlay SVG for the quadrilateral */}
        <svg className="absolute inset-0 w-full h-full pointer-events-none z-20">
          <polygon
            points={points}
            fill="rgba(var(--premium-rgb), 0.1)"
            stroke="currentColor"
            strokeWidth="2"
            className="text-premium"
          />
          {/* Visual guides for corners */}
          <line x1={`${corners.topLeft.x * 100}%`} y1={`${corners.topLeft.y * 100}%`} x2={`${corners.topRight.x * 100}%`} y2={`${corners.topRight.y * 100}%`} stroke="rgba(255,255,255,0.3)" strokeDasharray="4" />
          <line x1={`${corners.topRight.x * 100}%`} y1={`${corners.topRight.y * 100}%`} x2={`${corners.bottomRight.x * 100}%`} y2={`${corners.bottomRight.y * 100}%`} stroke="rgba(255,255,255,0.3)" strokeDasharray="4" />
          <line x1={`${corners.bottomRight.x * 100}%`} y1={`${corners.bottomRight.y * 100}%`} x2={`${corners.bottomLeft.x * 100}%`} y2={`${corners.bottomLeft.y * 100}%`} stroke="rgba(255,255,255,0.3)" strokeDasharray="4" />
          <line x1={`${corners.bottomLeft.x * 100}%`} y1={`${corners.bottomLeft.y * 100}%`} x2={`${corners.topLeft.x * 100}%`} y2={`${corners.topLeft.y * 100}%`} stroke="rgba(255,255,255,0.3)" strokeDasharray="4" />
        </svg>

        {/* Handles */}
        {renderHandle("topLeft")}
        {renderHandle("topRight")}
        {renderHandle("bottomRight")}
        {renderHandle("bottomLeft")}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 rounded-xl bg-muted/30 border border-border/50 text-[10px] font-mono uppercase tracking-wider">
        <div className="space-y-1">
          <p className="text-muted-foreground">Top Left</p>
          <p className="text-foreground">{corners.topLeft.x.toFixed(3)}, {corners.topLeft.y.toFixed(3)}</p>
        </div>
        <div className="space-y-1">
          <p className="text-muted-foreground">Top Right</p>
          <p className="text-foreground">{corners.topRight.x.toFixed(3)}, {corners.topRight.y.toFixed(3)}</p>
        </div>
        <div className="space-y-1">
          <p className="text-muted-foreground">Bottom Right</p>
          <p className="text-foreground">{corners.bottomRight.x.toFixed(3)}, {corners.bottomRight.y.toFixed(3)}</p>
        </div>
        <div className="space-y-1">
          <p className="text-muted-foreground">Bottom Left</p>
          <p className="text-foreground">{corners.bottomLeft.x.toFixed(3)}, {corners.bottomLeft.y.toFixed(3)}</p>
        </div>
      </div>
    </div>
  );
};
