/**
 * ConvergencePlot Component
 * Displays training loss curves: L_data (blue), L_physics (green), L_total (red)
 */

import { useState, useEffect } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';
import { loadTrainingLog } from '../inference/pinnsModel';

interface ChartDataPoint {
  epoch: number;
  dataLoss: number;
  physicsLoss: number;
  totalLoss: number;
}

interface TooltipPayload {
  value: number;
  name: string;
  payload: ChartDataPoint;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: TooltipPayload[];
}

// Custom tooltip with better styling
function CustomTooltip({ active, payload }: CustomTooltipProps) {
  if (active && payload && payload.length > 0) {
    const epoch = payload[0].payload.epoch;
    const dataLoss = payload.find((p) => p.name === 'L_data')?.value ?? 0;
    const physicsLoss = payload.find((p) => p.name === 'L_physics')?.value ?? 0;
    const totalLoss = payload.find((p) => p.name === 'L_total')?.value ?? 0;

    return (
      <div
        style={{
          background: '#1a1a1a',
          border: '1px solid rgba(255, 255, 255, 0.15)',
          borderRadius: '8px',
          padding: '12px',
          boxShadow: '0 4px 16px rgba(0, 0, 0, 0.6)',
          minWidth: '140px',
        }}
      >
        <div style={{ color: '#ffffff', marginBottom: '8px', fontSize: '13px', fontWeight: 600 }}>
          Epoch {epoch}
        </div>
        <div style={{ color: '#3b82f6', fontSize: '12px', marginBottom: '4px' }}>
          L_data: {dataLoss.toExponential(2)}
        </div>
        <div style={{ color: '#10b981', fontSize: '12px', marginBottom: '4px' }}>
          L_physics: {physicsLoss.toExponential(2)}
        </div>
        <div style={{ color: '#ef4444', fontSize: '12px' }}>
          L_total: {totalLoss.toExponential(2)}
        </div>
      </div>
    );
  }
  return null;
}

export function ConvergencePlot() {
  const [chartData, setChartData] = useState<ChartDataPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [animationProgress, setAnimationProgress] = useState(0);

  // Animation effect
  useEffect(() => {
    if (chartData.length > 0) {
      const duration = 1500; // 1.5s animation
      const startTime = performance.now();

      const animate = (currentTime: number) => {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);
        setAnimationProgress(progress);

        if (progress < 1) {
          requestAnimationFrame(animate);
        }
      };

      requestAnimationFrame(animate);
    }
  }, [chartData]);

  // Load training log on mount
  useEffect(() => {
    async function loadLog() {
      try {
        setLoading(true);
        const log = await loadTrainingLog();

        // Downsample if too many points (max 500 for performance)
        const step = Math.max(1, Math.floor(log.length / 500));
        const downsampled = log.filter((_, i) => i % step === 0);

        const data: ChartDataPoint[] = downsampled.map((entry) => ({
          epoch: entry.epoch,
          dataLoss: entry.data_loss,
          physicsLoss: entry.physics_loss,
          totalLoss: entry.total_loss,
        }));

        setChartData(data);
        setLoading(false);
      } catch (err) {
        console.error('Failed to load training log:', err);
        setError('Failed to load training history');
        setLoading(false);
      }
    }

    loadLog();
  }, []);

  // Get animated data based on progress
  const animatedData = chartData.slice(0, Math.ceil(chartData.length * animationProgress));

  // Find the point where physics constraint kicks in (around epoch 2-3 based on log)
  const physicsKickInEpoch = 2;

  if (loading) {
    return (
      <div
        style={{
          background: '#141414',
          border: '1px solid rgba(255, 255, 255, 0.06)',
          borderRadius: '16px',
          padding: '24px',
          minHeight: '300px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <div style={{ textAlign: 'center', color: 'rgba(255, 255, 255, 0.5)' }}>
          <div style={{ fontSize: '14px', marginBottom: '8px' }}>Loading training history...</div>
          <div
            style={{
              width: '32px',
              height: '32px',
              border: '2px solid rgba(59, 130, 246, 0.2)',
              borderTopColor: '#3b82f6',
              borderRadius: '50%',
              margin: '0 auto',
              animation: 'spin 1s linear infinite',
            }}
          />
          <style>{`
            @keyframes spin {
              to { transform: rotate(360deg); }
            }
          `}</style>
        </div>
      </div>
    );
  }

  if (error || animatedData.length === 0) {
    return (
      <div
        style={{
          background: '#141414',
          border: '1px solid rgba(255, 255, 255, 0.06)',
          borderRadius: '16px',
          padding: '24px',
          minHeight: '300px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <div style={{ textAlign: 'center', color: '#ef4444', fontSize: '14px' }}>
          {error || 'No training data available'}
        </div>
      </div>
    );
  }

  return (
    <div
      style={{
        background: '#141414',
        border: '1px solid rgba(255, 255, 255, 0.06)',
        borderRadius: '16px',
        padding: '24px',
        position: 'relative',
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
          Training Convergence
        </h2>
        <div
          style={{
            display: 'flex',
            gap: '16px',
            fontSize: '12px',
            color: 'rgba(255, 255, 255, 0.5)',
          }}
        >
          <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span
              style={{
                width: '12px',
                height: '3px',
                background: '#3b82f6',
                borderRadius: '2px',
              }}
            />
            L_data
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
            L_physics
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span
              style={{
                width: '12px',
                height: '3px',
                background: '#ef4444',
                borderRadius: '2px',
              }}
            />
            L_total
          </span>
        </div>
      </div>

      <div style={{ height: '300px', width: '100%' }}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={animatedData} margin={{ top: 5, right: 10, left: 10, bottom: 20 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255, 255, 255, 0.1)" />
            <XAxis
              dataKey="epoch"
              stroke="rgba(255, 255, 255, 0.5)"
              tick={{ fill: 'rgba(255, 255, 255, 0.5)', fontSize: 11 }}
              label={{
                value: 'Epoch',
                position: 'insideBottom',
                offset: -5,
                fill: 'rgba(255, 255, 255, 0.5)',
                fontSize: 11,
              }}
            />
            <YAxis
              stroke="rgba(255, 255, 255, 0.5)"
              tick={{ fill: 'rgba(255, 255, 255, 0.5)', fontSize: 11 }}
              scale="log"
              domain={['auto', 'auto']}
              tickFormatter={(value) => value.toExponential(1)}
              label={{
                value: 'Loss (log scale)',
                angle: -90,
                position: 'insideLeft',
                fill: 'rgba(255, 255, 255, 0.5)',
                fontSize: 11,
              }}
            />
            <Tooltip content={<CustomTooltip />} />
            <ReferenceLine
              x={physicsKickInEpoch}
              stroke="rgba(255, 255, 255, 0.3)"
              strokeDasharray="4 4"
            />
            <Line
              type="monotone"
              dataKey="dataLoss"
              name="L_data"
              stroke="#3b82f6"
              strokeWidth={2}
              dot={false}
              isAnimationActive={false}
            />
            <Line
              type="monotone"
              dataKey="physicsLoss"
              name="L_physics"
              stroke="#10b981"
              strokeWidth={2}
              dot={false}
              isAnimationActive={false}
            />
            <Line
              type="monotone"
              dataKey="totalLoss"
              name="L_total"
              stroke="#ef4444"
              strokeWidth={2}
              dot={false}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Annotation for physics constraint kick-in */}
      {animationProgress > 0.8 && (
        <div
          style={{
            position: 'absolute',
            top: '60px',
            left: '90px',
            background: 'rgba(16, 185, 129, 0.1)',
            border: '1px solid rgba(16, 185, 129, 0.3)',
            borderRadius: '4px',
            padding: '4px 8px',
            fontSize: '11px',
            color: '#10b981',
            whiteSpace: 'nowrap',
          }}
        >
          Physics constraint kicks in
        </div>
      )}
    </div>
  );
}
