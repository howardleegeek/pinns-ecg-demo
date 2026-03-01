/**
 * NoiseSlider Component
 * Range slider for controlling noise level (0% - 50%)
 * Debounced real-time updates with SNR display
 */

import { useState, useEffect, useCallback } from 'react';

interface NoiseSliderProps {
  value: number;
  onChange: (value: number) => void;
  snr?: number;
}

export function NoiseSlider({ value, onChange, snr }: NoiseSliderProps) {
  const [displayValue, setDisplayValue] = useState(value);

  // Update display value when external value changes
  useEffect(() => {
    setDisplayValue(value);
  }, [value]);

  // Debounced handler for real-time updates (50ms debounce)
  const handleChange = useCallback(
    (newValue: number) => {
      setDisplayValue(newValue);

      const debounceTimer = setTimeout(() => {
        onChange(newValue);
      }, 50);

      return () => clearTimeout(debounceTimer);
    },
    [onChange]
  );

  const handleSliderChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = Number.parseFloat(event.target.value);
    handleChange(newValue);
  };

  const handleInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = Number.parseFloat(event.target.value);
    if (!Number.isNaN(newValue) && newValue >= 0 && newValue <= 50) {
      handleChange(newValue);
    }
  };

  return (
    <div style={{ width: '100%' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '12px',
        }}
      >
        <label
          style={{
            color: 'rgba(255, 255, 255, 0.7)',
            fontSize: '14px',
            fontWeight: 500,
          }}
        >
          Noise Level
        </label>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          <input
            type="number"
            min="0"
            max="50"
            step="1"
            value={displayValue.toFixed(0)}
            onChange={handleInputChange}
            style={{
              width: '60px',
              background: '#1a1a1a',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              borderRadius: '6px',
              padding: '6px 10px',
              color: '#ffffff',
              fontSize: '13px',
              textAlign: 'center',
            }}
          />
          <span style={{ color: 'rgba(255, 255, 255, 0.5)', fontSize: '14px' }}>%</span>
        </div>
      </div>

      <div style={{ position: 'relative', marginBottom: '16px' }}>
        {/* Noise slider with gradient: green -> yellow -> red */}
        <input
          type="range"
          min="0"
          max="50"
          step="0.5"
          value={displayValue}
          onChange={handleSliderChange}
          style={{
            width: '100%',
            height: '6px',
            borderRadius: '3px',
            background: `linear-gradient(to right,
              #10b981 0%,
              #10b981 ${Math.min(displayValue / 50 * 30, 30)}%,
              #f59e0b ${Math.min(displayValue / 50 * 70, 70)}%,
              #ef4444 100%
            )`,
            appearance: 'none',
            cursor: 'pointer',
          }}
        />
        <style>{`
          input[type="range"]::-webkit-slider-thumb {
            -webkit-appearance: none;
            appearance: none;
            width: 18px;
            height: 18px;
            border-radius: 50%;
            background: ${displayValue < 17 ? '#10b981' : displayValue < 34 ? '#f59e0b' : '#ef4444'};
            cursor: pointer;
            box-shadow: 0 0 8px ${displayValue < 17 ? 'rgba(16, 185, 129, 0.6)' : displayValue < 34 ? 'rgba(245, 158, 11, 0.6)' : 'rgba(239, 68, 68, 0.6)'};
            border: 2px solid #ffffff;
            transition: all 0.2s ease;
          }
          input[type="range"]::-moz-range-thumb {
            width: 18px;
            height: 18px;
            border-radius: 50%;
            background: ${displayValue < 17 ? '#10b981' : displayValue < 34 ? '#f59e0b' : '#ef4444'};
            cursor: pointer;
            box-shadow: 0 0 8px ${displayValue < 17 ? 'rgba(16, 185, 129, 0.6)' : displayValue < 34 ? 'rgba(245, 158, 11, 0.6)' : 'rgba(239, 68, 68, 0.6)'};
            border: 2px solid #ffffff;
            transition: all 0.2s ease;
          }
        `}</style>
      </div>

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '12px 16px',
          background: '#1a1a1a',
          border: '1px solid rgba(255, 255, 255, 0.06)',
          borderRadius: '8px',
        }}
      >
        <span
          style={{
            color: 'rgba(255, 255, 255, 0.6)',
            fontSize: '13px',
          }}
        >
          Signal-to-Noise Ratio
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div
            style={{
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              background: snr !== undefined && snr > 20 ? '#10b981' : snr !== undefined && snr > 10 ? '#f59e0b' : '#ef4444',
              boxShadow: snr !== undefined && snr > 20
                ? '0 0 6px rgba(16, 185, 129, 0.6)'
                : snr !== undefined && snr > 10
                  ? '0 0 6px rgba(245, 158, 11, 0.6)'
                  : '0 0 6px rgba(239, 68, 68, 0.6)',
            }}
          />
          <span
            style={{
              color: snr !== undefined && snr > 20 ? '#10b981' : snr !== undefined && snr > 10 ? '#f59e0b' : '#ef4444',
              fontSize: '15px',
              fontWeight: 600,
            }}
          >
            {snr !== undefined && snr !== Infinity ? `${snr.toFixed(2)} dB` : '∞ dB'}
          </span>
        </div>
      </div>
    </div>
  );
}
