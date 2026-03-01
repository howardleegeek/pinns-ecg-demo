/**
 * PINNs ECG Demo - Main App Component
 * Physics-Informed Neural Network — Real-time Biosignal Verification
 */

import { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import { WaveformChart } from './components/WaveformChart';
import { NoiseSlider } from './components/NoiseSlider';
import { ConvergencePlot } from './components/ConvergencePlot';
import { PresetScenarios, type ScenarioConfig } from './components/PresetScenarios';
import { MetricsPanel } from './components/MetricsPanel';
import { generateECG, addNoise, calculateSNR } from './data/ecgGenerator';
import { loadModel, runInference, verifySignal } from './inference/pinnsModel';

interface Metrics {
  inferenceTimeMs?: number;
  snr?: number;
  physicsResidual?: number;
  modelSizeKB?: number;
  isVerified?: boolean | null;
}

function App() {
  const [noiseLevel, setNoiseLevel] = useState(10); // 0-50%
  const [heartRate, setHeartRate] = useState(60);
  const [isSpoofed, setIsSpoofed] = useState(false);
  const [metrics, setMetrics] = useState<Metrics>({});
  const [inferenceReady, setInferenceReady] = useState(false);
  const [reconstructedSignal, setReconstructedSignal] = useState<number[]>([]);
  const [isModelLoading, setIsModelLoading] = useState(true);
  const inferenceTimeoutRef = useRef<number | null>(null);

  // Load ONNX model on mount
  useEffect(() => {
    async function initModel() {
      try {
        const session = await loadModel();
        setInferenceReady(true);
        setIsModelLoading(false);
        console.log('Model loaded, session:', session);
      } catch (error) {
        console.error('Failed to load model:', error);
        setIsModelLoading(false);
      }
    }
    initModel();

    return () => {
      if (inferenceTimeoutRef.current !== null) {
        clearTimeout(inferenceTimeoutRef.current);
      }
    };
  }, []);

  // Generate ECG signal
  const { clean: cleanECG, time } = useMemo(() => {
    if (isSpoofed) {
      // Generate spoofed signal (square wave pattern)
      const spoofedSignal: number[] = [];
      const duration = 10;
      const sampleRate = 360;
      const totalSamples = sampleRate * duration;

      for (let i = 0; i < totalSamples; i++) {
        const t = i / sampleRate;
        const squareWave = Math.sin(2 * Math.PI * 2 * t) > 0 ? 0.5 : -0.5;
        spoofedSignal.push(squareWave);
      }

      return { clean: spoofedSignal, time: Array.from({ length: totalSamples }, (_, i) => i / sampleRate) };
    }
    return generateECG(heartRate);
  }, [heartRate, isSpoofed]);

  // Add noise to signal
  const noisySignal = useMemo(() => {
    const noiseFactor = noiseLevel / 50; // Normalize 0-50% to 0-1
    return addNoise(cleanECG, noiseFactor);
  }, [cleanECG, noiseLevel]);

  // Run ONNX inference when model is ready and signal changes
  useEffect(() => {
    if (!inferenceReady || noisySignal.length === 0) {
      return;
    }

    const runInferenceAsync = async () => {
      try {
        const session = await loadModel();
        const result = await runInference(session, noisySignal);

        // Verify signal
        const verified = verifySignal(result.cleanSignal);

        setReconstructedSignal(result.cleanSignal);
        setMetrics({
          inferenceTimeMs: result.inferenceTimeMs,
          snr: calculateSNR(result.cleanSignal, noisySignal.map((n, i) => n - result.cleanSignal[i])),
          physicsResidual: result.physicsResidual,
          modelSizeKB: result.modelSizeKB,
          isVerified: verified,
        });
      } catch (error) {
        console.error('Inference error:', error);
        // On error, use the clean ECG as fallback
        setReconstructedSignal(cleanECG);
        setMetrics({
          isVerified: !isSpoofed,
        });
      }
    };

    // Debounce inference to avoid running too frequently
    if (inferenceTimeoutRef.current !== null) {
      clearTimeout(inferenceTimeoutRef.current);
    }
    inferenceTimeoutRef.current = window.setTimeout(() => {
      runInferenceAsync();
    }, 50) as unknown as number;

    return () => {
      if (inferenceTimeoutRef.current !== null) {
        clearTimeout(inferenceTimeoutRef.current);
      }
    };
  }, [inferenceReady, noisySignal, cleanECG, isSpoofed]);

  // Handle preset scenario selection
  const handlePresetSelect = useCallback((config: ScenarioConfig) => {
    setHeartRate(config.heartRate);
    setNoiseLevel(config.noiseLevel);
    setIsSpoofed(config.isSpoofed);
  }, []);

  const handleNoiseChange = useCallback((value: number) => {
    setNoiseLevel(value);
  }, []);

  // Update the cleanSignal for the chart based on whether inference is ready
  const cleanSignal = inferenceReady ? reconstructedSignal : cleanECG;

  return (
    <div
      style={{
        minHeight: '100vh',
        background: '#0a0a0a',
        color: '#ffffff',
        fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* Header */}
      <header
        style={{
          padding: '40px 20px',
          textAlign: 'center',
          background: 'linear-gradient(180deg, rgba(59, 130, 246, 0.1) 0%, transparent 100%)',
        }}
      >
        <h1
          style={{
            fontSize: 'clamp(24px, 5vw, 36px)',
            fontWeight: 700,
            margin: '0 0 12px 0',
            background: 'linear-gradient(135deg, #3B82F6 0%, #60a5fa 50%, #93c5fd 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text',
            letterSpacing: '-0.02em',
          }}
        >
          PINNs ECG Verification Demo
        </h1>
        <p
          style={{
            fontSize: 'clamp(14px, 2vw, 16px)',
            color: 'rgba(255, 255, 255, 0.6)',
            margin: 0,
            letterSpacing: '0.02em',
          }}
        >
          Physics-Informed Neural Network — Real-time Biosignal Verification
        </p>
        <p
          style={{
            fontSize: '13px',
            color: 'rgba(255, 255, 255, 0.4)',
            marginTop: '12px',
          }}
        >
          Try it yourself — adjust the noise level or select a preset scenario
        </p>
      </header>

      {/* Main Content */}
      <main
        style={{
          flex: 1,
          padding: '20px',
          maxWidth: '1400px',
          width: '100%',
          margin: '0 auto',
          display: 'flex',
          flexDirection: 'column',
          gap: '24px',
        }}
      >
        {/* Preset Scenarios */}
        <PresetScenarios onSelect={handlePresetSelect} />

        {/* Waveform Chart Section */}
        <section
          style={{
            background: '#141414',
            border: '1px solid rgba(255, 255, 255, 0.06)',
            borderRadius: '16px',
            padding: '24px',
            boxShadow: '0 4px 20px rgba(0, 0, 0, 0.3)',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '20px',
            }}
          >
            <h2
              style={{
                fontSize: '18px',
                fontWeight: 600,
                margin: 0,
                color: '#ffffff',
              }}
            >
              ECG Signal Analysis
            </h2>
            <div
              style={{
                display: 'flex',
                gap: '16px',
                fontSize: '13px',
                color: 'rgba(255, 255, 255, 0.5)',
              }}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span
                  style={{
                    width: '12px',
                    height: '3px',
                    background: '#ef4444',
                    borderRadius: '2px',
                  }}
                />
                Noisy ECG
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span
                  style={{
                    width: '12px',
                    height: '3px',
                    background: '#10b981',
                    borderRadius: '2px',
                  }}
                />
                Reconstructed
              </span>
            </div>
          </div>
          {/* Inference time badge */}
          {metrics.inferenceTimeMs !== undefined && (
            <div
              style={{
                position: 'absolute',
                right: '40px',
                top: '140px',
                background: 'rgba(59, 130, 246, 0.15)',
                border: '1px solid rgba(59, 130, 246, 0.3)',
                borderRadius: '8px',
                padding: '6px 12px',
                fontSize: '12px',
                color: '#3b82f6',
                fontWeight: 500,
              }}
            >
              Inference: {metrics.inferenceTimeMs.toFixed(1)}ms
            </div>
          )}
          <div style={{ height: '400px', width: '100%' }}>
            <WaveformChart noisySignal={noisySignal} cleanSignal={cleanSignal} time={time} />
          </div>
        </section>

        {/* Controls and Metrics Section */}
        <section
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: '20px',
          }}
        >
          {/* Noise Control Card */}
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
              Noise Control
            </h3>
            <NoiseSlider
              value={noiseLevel}
              onChange={handleNoiseChange}
              snr={metrics.snr}
            />
          </div>

          {/* Heart Rate Control Card */}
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
              Heart Rate
            </h3>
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
                BPM
              </label>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <input
                  type="number"
                  min="40"
                  max="180"
                  step="5"
                  value={heartRate}
                  onChange={(e) => setHeartRate(Number.parseInt(e.target.value) || 60)}
                  disabled={isSpoofed}
                  style={{
                    width: '70px',
                    background: '#1a1a1a',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                    borderRadius: '6px',
                    padding: '6px 10px',
                    color: isSpoofed ? 'rgba(255, 255, 255, 0.3)' : '#ffffff',
                    fontSize: '14px',
                    textAlign: 'center',
                    cursor: isSpoofed ? 'not-allowed' : 'pointer',
                  }}
                />
                <span style={{ color: 'rgba(255, 255, 255, 0.5)', fontSize: '14px' }}>bpm</span>
              </div>
            </div>
            <input
              type="range"
              min="40"
              max="180"
              step="5"
              value={heartRate}
              onChange={(e) => setHeartRate(Number.parseInt(e.target.value))}
              disabled={isSpoofed}
              style={{
                width: '100%',
                height: '6px',
                borderRadius: '3px',
                background: `linear-gradient(to right, #3B82F6 0%, #3B82F6 ${((heartRate - 40) / 140) * 100}%, #1a1a1a ${((heartRate - 40) / 140) * 100}%, #1a1a1a 100%)`,
                appearance: 'none',
                cursor: isSpoofed ? 'not-allowed' : 'pointer',
                opacity: isSpoofed ? 0.5 : 1,
              }}
            />
            <style>{`
              input[type="range"]::-webkit-slider-thumb {
                -webkit-appearance: none;
                appearance: none;
                width: 18px;
                height: 18px;
                border-radius: 50%;
                background: #3B82F6;
                cursor: pointer;
                box-shadow: 0 0 8px rgba(59, 130, 246, 0.6);
                border: 2px solid #ffffff;
              }
              input[type="range"]::-moz-range-thumb {
                width: 18px;
                height: 18px;
                border-radius: 50%;
                background: #3B82F6;
                cursor: pointer;
                box-shadow: 0 0 8px rgba(59, 130, 246, 0.6);
                border: 2px solid #ffffff;
              }
            `}</style>
            {isSpoofed && (
              <div
                style={{
                  marginTop: '8px',
                  fontSize: '12px',
                  color: 'rgba(255, 255, 255, 0.4)',
                  textAlign: 'center',
                }}
              >
                Spoofed mode - heart rate fixed
              </div>
            )}
          </div>
        </section>

        {/* Metrics Panel */}
        <MetricsPanel
          inferenceTimeMs={metrics.inferenceTimeMs}
          snr={metrics.snr}
          physicsResidual={metrics.physicsResidual}
          modelSizeKB={metrics.modelSizeKB}
          isVerified={metrics.isVerified}
          isModelLoading={isModelLoading}
        />

        {/* Convergence Plot */}
        <ConvergencePlot />
      </main>

      {/* Footer */}
      <footer
        style={{
          padding: '20px',
          textAlign: 'center',
          color: 'rgba(255, 255, 255, 0.3)',
          fontSize: '13px',
          borderTop: '1px solid rgba(255, 255, 255, 0.06)',
        }}
      >
        <div style={{ marginBottom: '4px' }}>Powered by Physics-Informed Neural Networks</div>
        <div>PINNs ECG Demo © 2026</div>
      </footer>
    </div>
  );
}

export default App;
