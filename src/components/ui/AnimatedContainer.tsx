"use client";

import { useEffect, useRef, ReactNode } from "react";
import { animate, stagger } from "animejs";

interface AnimatedContainerProps {
  children: ReactNode;
  type?: "fade-up" | "fade-in" | "stagger-fade-up" | "scale-up" | "slide-in-right" | "slide-in-left" | "stagger-scale-up";
  delay?: number;
  duration?: number;
  staggerDelay?: number;
  easing?: string;
  className?: string;
  triggerOnScroll?: boolean;
}

export function AnimatedContainer({
  children,
  type = "fade-up",
  delay = 0,
  duration = 800,
  staggerDelay = 60,
  easing = "easeOutQuad",
  className = "",
  triggerOnScroll = true,
}: AnimatedContainerProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    const animateEl = () => {
      const el = containerRef.current;
      if (!el) return;

      let targets: any = el;
      const isStagger = type.startsWith("stagger");

      if (isStagger) {
        targets = el.children;
      }

      // Initialize style states to prevent sudden flash of elements
      if (isStagger) {
        Array.from(el.children).forEach((child: any) => {
          child.style.opacity = "0";
          if (type === "stagger-fade-up") {
            child.style.transform = "translateY(30px)";
          } else if (type === "stagger-scale-up") {
            child.style.transform = "scale(0.95)";
          }
        });
      } else {
        el.style.opacity = "0";
        if (type === "fade-up") {
          el.style.transform = "translateY(30px)";
        } else if (type === "scale-up") {
          el.style.transform = "scale(0.95)";
        } else if (type === "slide-in-right") {
          el.style.transform = "translateX(50px)";
        } else if (type === "slide-in-left") {
          el.style.transform = "translateX(-50px)";
        }
      }

      const getAnimationParams = () => {
        const base = {
          delay: isStagger ? stagger(staggerDelay, { start: delay }) : delay,
          duration,
          easing,
          onBegin: () => {
            if (isStagger) {
              Array.from(el.children).forEach((child: any) => {
                child.style.visibility = "visible";
              });
            } else {
              el.style.visibility = "visible";
            }
          }
        };

        switch (type) {
          case "fade-in":
            return { ...base, opacity: [0, 1] };
          case "fade-up":
          case "stagger-fade-up":
            return { ...base, opacity: [0, 1], translateY: [30, 0] };
          case "scale-up":
          case "stagger-scale-up":
            return { ...base, opacity: [0, 1], scale: [0.95, 1] };
          case "slide-in-right":
            return { ...base, opacity: [0, 1], translateX: [50, 0] };
          case "slide-in-left":
            return { ...base, opacity: [0, 1], translateX: [-50, 0] };
          default:
            return { ...base, opacity: [0, 1] };
        }
      };

      animate(targets, getAnimationParams());
    };

    if (triggerOnScroll && "IntersectionObserver" in window) {
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              animateEl();
              observer.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.05, rootMargin: "0px 0px -50px 0px" }
      );
      observer.observe(containerRef.current);
      return () => observer.disconnect();
    } else {
      // Small timeout to allow render completion
      const timer = setTimeout(animateEl, 20);
      return () => clearTimeout(timer);
    }
  }, [type, delay, duration, staggerDelay, easing, triggerOnScroll]);

  return (
    <div
      ref={containerRef}
      className={className}
      style={{ visibility: "hidden" }} // Hide layout initially to prevent layout flash/shifts
    >
      {children}
    </div>
  );
}
