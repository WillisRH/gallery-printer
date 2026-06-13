import React, { useState, useEffect } from "react";

interface QualityImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  originalSrc: string;
  quality: number;
}

export function QualityImage({ originalSrc, quality, ...props }: QualityImageProps) {
  const [src, setSrc] = useState(originalSrc);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    setIsReady(false);
    
    // If quality is 100%, just use the original source immediately
    if (quality >= 100) {
      setSrc(originalSrc);
      setIsReady(true);
      return;
    }

    let active = true;
    
    // Debounce the canvas generation so we don't lag when sliding the quality slider
    const timeout = setTimeout(() => {
      const img = new Image();
      img.src = originalSrc;
      img.onload = () => {
        if (!active) return;
        const canvas = document.createElement("canvas");
        const scale = Math.max(0.1, quality / 100);
        
        // Scale down the physical dimensions
        canvas.width = Math.max(1, img.naturalWidth * scale);
        canvas.height = Math.max(1, img.naturalHeight * scale);
        
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          // Export at reduced JPEG quality as well to mimic true quality loss
          setSrc(canvas.toDataURL("image/jpeg", scale));
          setIsReady(true);
        }
      };
    }, 250);

    return () => {
      active = false;
      clearTimeout(timeout);
    };
  }, [originalSrc, quality]);

  return <img src={src} data-quality-ready={isReady ? "true" : "false"} {...props} />;
}
