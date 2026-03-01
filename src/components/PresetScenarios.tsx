/**
 * PresetScenarios Component
 * Provides quick preset scenarios for ECG analysis
 */

import type { ReactNode } from 'react';

export type ScenarioType = 'normal' | 'noisy' | 'tachycardia' | 'spoofed';

export interface ScenarioConfig {
  heartRate: number;
  noiseLevel: number;
  isSpoofed: boolean;
}

interface PresetScenariosProps {
  onSelect: (config: ScenarioConfig) => void;
}

interface PresetButton {
  id: ScenarioType;
  label: string;
  description: string;
  config: ScenarioConfig;
  icon: ReactNode;
}

const presets: PresetButton[] = [
  {
    id: 'normal',
    label: 'Normal ECG',
    description: '72 BPM, 5% noise',
    config: { heartRate: 72, noiseLevel: 5, isSpoofed: false },
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M3 12h4l2-6 4 12 2-6h6" />
      </svg>
    ),
  },
  {
    id: 'noisy',
    label: 'Noisy Signal',
    description: '72 BPM, 35% noise',
    config: { heartRate: 72, noiseLevel: 35, isSpoofed: false },
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M3 12h4l2-6 4 12 2-6h6" opacity="0.4" />
        <path d="M3 12h20" strokeDasharray="2 2" />
      </svg>
    ),
  },
  {
    id: 'tachycardia',
    label: 'Tachycardia',
    description: '150 BPM, 15% noise',
    config: { heartRate: 150, noiseLevel: 15, isSpoofed: false },
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M3 12h2l1-3 2 6 1-3h2" />
        <path d="M12 12h2l1-3 2 6 1-3h2" />
      </svg>
    ),
  },
  {
    id: 'spoofed',
    label: 'Spoofed Data',
    description: 'Non-physiological signal',
    config: { heartRate: 60, noiseLevel: 10, isSpoofed: true },
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <rect x="3" y="9" width="4" height="6" />
        <rect x="9" y="9" width="4" height="6" />
        <rect x="15" y="9" width="4" height="6" />
        <path d="M22 12H2" />
      </svg>
    ),
  },
];

export function PresetScenarios({ onSelect }: PresetScenariosProps) {
  return (
    <div
      style={{
        background: '#141414',
        border: '1px solid rgba(255, 255, 255, 0.06)',
        borderRadius: '16px',
        padding: '24px',
      }}
    >
      <h3
        style={{
          fontSize: '16px',
          fontWeight: 600,
          margin: '0 0 20px 0',
          color: '#ffffff',
        }}
      >
        Preset Scenarios
      </h3>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
          gap: '12px',
        }}
      >
        {presets.map((preset) => (
          <button
            key={preset.id}
            onClick={() => onSelect(preset.config)}
            style={{
              background: 'rgba(255, 255, 255, 0.03)',
              border: '1px solid rgba(255, 255, 255, 0.08)',
              borderRadius: '12px',
              padding: '16px',
              cursor: 'pointer',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '12px',
              transition: 'all 0.2s ease',
              color: '#ffffff',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = 'rgba(255, 255, 255, 0.08)';
              e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.15)';
              e.currentTarget.style.transform = 'translateY(-2px)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'rgba(255, 255, 255, 0.03)';
              e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.08)';
              e.currentTarget.style.transform = 'translateY(0)';
            }}
          >
            <div
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '8px',
                background: preset.id === 'spoofed'
                  ? 'rgba(239, 68, 68, 0.15)'
                  : preset.id === 'noisy'
                    ? 'rgba(245, 158, 11, 0.15)'
                    : 'rgba(59, 130, 246, 0.15)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <div
                style={{
                  color: preset.id === 'spoofed'
                    ? '#ef4444'
                    : preset.id === 'noisy'
                      ? '#f59e0b'
                      : '#3b82f6',
                }}
              >
                {preset.icon}
              </div>
            </div>

            <div style={{ textAlign: 'center' }}>
              <div
                style={{
                  fontSize: '13px',
                  fontWeight: 600,
                  marginBottom: '4px',
                }}
              >
                {preset.label}
              </div>
              <div
                style={{
                  fontSize: '11px',
                  color: 'rgba(255, 255, 255, 0.5)',
                }}
              >
                {preset.description}
              </div>
            </div>
          </button>
        ))}
      </div>

      <div
        style={{
          marginTop: '16px',
          padding: '12px 16px',
          background: 'rgba(59, 130, 246, 0.08)',
          border: '1px solid rgba(59, 130, 246, 0.2)',
          borderRadius: '8px',
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
        }}
      >
        <div
          style={{
            width: '20px',
            height: '20px',
            borderRadius: '50%',
            background: 'rgba(59, 130, 246, 0.2)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#3b82f6',
            fontSize: '12px',
          }}
        >
          i
        </div>
        <div
          style={{
            fontSize: '12px',
            color: 'rgba(255, 255, 255, 0.7)',
          }}
        >
          Click a preset to instantly apply the configuration
        </div>
      </div>
    </div>
  );
}
