"use client";

import React, { useEffect, useState } from "react";

export function CursorGlow() {
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isVisible, setIsVisible] = useState(false);
  const [isHovering, setIsHovering] = useState(false);

  useEffect(() => {
    const onMouseMove = (e: MouseEvent) => {
      setPosition({ x: e.clientX, y: e.clientY });
      setIsVisible(true);
    };

    const onMouseOver = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (
        target.tagName === "BUTTON" ||
        target.tagName === "A" ||
        target.closest("button") ||
        target.closest("a") ||
        target.classList.contains("bcard") ||
        target.classList.contains("testi-card") ||
        target.classList.contains("d-stat") ||
        target.classList.contains("cn")
      ) {
        setIsHovering(true);
      } else {
        setIsHovering(false);
      }
    };

    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseover", onMouseOver);
    return () => {
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseover", onMouseOver);
    };
  }, []);

  if (!isVisible) return null;

  return (
    <>
      <div
        className={`fixed pointer-events-none z-[9999] border-2 rounded-full -translate-x-1/2 -translate-y-1/2 transition-all duration-200 mix-blend-normal ${
          isHovering
            ? "w-[50px] h-[50px] border-teal-500/50"
            : "w-[20px] h-[20px] border-teal-500"
        }`}
        style={{
          left: `${position.x}px`,
          top: `${position.y}px`,
        }}
      />
      <div
        className="fixed pointer-events-none z-0 w-[600px] h-[600px] rounded-full -translate-x-1/2 -translate-y-1/2 transition-opacity duration-300 mix-blend-normal bg-[radial-gradient(circle,rgba(0,201,167,0.06)_0%,transparent_70%)] dark:bg-[radial-gradient(circle,rgba(0,201,167,0.10)_0%,transparent_70%)]"
        style={{
          left: `${position.x}px`,
          top: `${position.y}px`,
        }}
      />
    </>
  );
}
