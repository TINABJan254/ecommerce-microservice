import React from 'react';
import { Star } from 'lucide-react';

const Stars = ({ rating, onChange = null, size = 18 }) => {
  const starsArray = [1, 2, 3, 4, 5];

  return (
    <div style={{ display: 'inline-flex', gap: '4px', alignItems: 'center' }}>
      {starsArray.map((star) => {
        const isFilled = star <= rating;
        const isInteractive = onChange !== null;

        return (
          <Star
            key={star}
            size={size}
            onClick={isInteractive ? () => onChange(star) : undefined}
            style={{
              cursor: isInteractive ? 'pointer' : 'default',
              fill: isFilled ? '#fbbf24' : 'transparent', // Amber 400
              stroke: isFilled ? '#fbbf24' : 'var(--text-muted)',
              transition: 'transform 0.15s ease',
            }}
            onMouseEnter={
              isInteractive 
                ? (e) => (e.currentTarget.style.transform = 'scale(1.2)') 
                : undefined
            }
            onMouseLeave={
              isInteractive 
                ? (e) => (e.currentTarget.style.transform = 'scale(1)') 
                : undefined
            }
          />
        );
      })}
    </div>
  );
};

export default Stars;
