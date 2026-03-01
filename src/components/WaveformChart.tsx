/**
 * WaveformChart Component
 * Displays dual ECG waveforms: noisy (left) and reconstructed (right)
 */

import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';

interface WaveformChartProps {
  noisySignal: number[];
  cleanSignal: number[];
  time: number[];
  title?: string;
}

interface DataPoint {
  time: number;
  noisy: number;
  clean: number;
}

/**
 * Converts raw signal arrays to chart data format
 */
function formatChartData(time: number[], noisy: number[], clean: number[]): DataPoint[] {
  // Downsample for performance if needed (show every 10th point for 3600 points = 360 points)
  const step = Math.max(1, Math.floor(time.length / 500));

  return time.filter((_, i) => i % step === 0).map((t, i) => ({
    time: t,
    noisy: noisy[i * step] ?? 0,
    clean: clean[i * step] ?? 0,
  }));
}

/**
 * Custom tooltip for displaying precise values on hover
 */
interface TooltipPayload {
  value: number;
  name: string;
  payload: DataPoint;
}

function CustomTooltip({ active, payload }: { active?: boolean; payload?: TooltipPayload[] }) {
  if (active && payload && payload.length > 0) {
    const time = payload[0].payload.time;
    const noisyValue = payload.find((p) => p.name === 'Noisy ECG')?.value ?? 0;
    const cleanValue = payload.find((p) => p.name === 'Clean ECG')?.value ?? 0;

    return (
      <div
        style={{
          background: '#1a1a1a',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          borderRadius: '8px',
          padding: '12px',
          boxShadow: '0 4px 12px rgba(0, 0, 0, 0.5)',
        }}
      >
        <div style={{ color: '#ffffff', marginBottom: '8px', fontSize: '14px', fontWeight: 600 }}>
          Time: {time.toFixed(3)}s
        </div>
        <div style={{ color: '#ef4444', fontSize: '13px' }}>
          Noisy: {noisyValue.toFixed(3)} mV
        </div>
        <div style={{ color: '#10b981', fontSize: '13px' }}>
          Clean: {cleanValue.toFixed(3)} mV
        </div>
      </div>
    );
  }
  return null;
}

export function WaveformChart({ noisySignal, cleanSignal, time, title = 'ECG Waveform' }: WaveformChartProps) {
  const chartData = formatChartData(time, noisySignal, cleanSignal);

  return (
    <div style={{ width: '100%', height: '100%' }}>
      {title && (
        <h3 style={{ color: '#ffffff', marginBottom: '16px', fontSize: '16px', fontWeight: 600 }}>
          {title}
        </h3>
      )}
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={chartData} margin={{ top: 5, right: 10, left: 10, bottom: 20 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255, 255, 255, 0.1)" />
          <XAxis
            dataKey="time"
            stroke="rgba(255, 255, 255, 0.5)"
            tick={{ fill: 'rgba(255, 255, 255, 0.5)', fontSize: 11 }}
            tickFormatter={(value) => `${value.toFixed(1)}s`}
            label={{
              value: 'Time (s)',
              position: 'insideBottom',
              offset: -5,
              fill: 'rgba(255, 255, 255, 0.5)',
              fontSize: 11,
            }}
          />
          <YAxis
            stroke="rgba(255, 255, 255, 0.5)"
            tick={{ fill: 'rgba(255, 255, 255, 0.5)', fontSize: 11 }}
            tickFormatter={(value) => `${value.toFixed(1)}`}
            label={{
              value: 'Voltage (mV)',
              angle: -90,
              position: 'insideLeft',
              fill: 'rgba(255, 255, 255, 0.5)',
              fontSize: 11,
            }}
          />
          <Tooltip content={<CustomTooltip />} />
          <ReferenceLine y={0} stroke="rgba(255, 255, 255, 0.2)" strokeDasharray="2 2" />
          <Line
            type="monotone"
            dataKey="noisy"
            name="Noisy ECG"
            stroke="#ef4444"
            strokeWidth={1.5}
            dot={false}
            isAnimationActive={false}
            activeDot={{ r: 4, fill: '#ef4444', stroke: '#ffffff', strokeWidth: 2 }}
          />
          <Line
            type="monotone"
            dataKey="clean"
            name="Clean ECG"
            stroke="#10b981"
            strokeWidth={1.5}
            dot={false}
            isAnimationActive={false}
            activeDot={{ r: 4, fill: '#10b981', stroke: '#ffffff', strokeWidth: 2 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
