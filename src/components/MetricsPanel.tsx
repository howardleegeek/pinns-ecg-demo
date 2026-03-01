/**
 * MetricsPanel Component
 * Displays inference metrics: time, SNR, physics residual, model size, verdict
 */

interface MetricsPanelProps {
  inferenceTimeMs?: number;
  snr?: number;
  physicsResidual?: number;
  modelSizeKB?: number;
  isVerified?: boolean | null;
  isModelLoading?: boolean;
}

interface MetricCardProps {
  label: string;
  value: string | number;
  unit?: string;
  status?: 'good' | 'warning' | 'bad' | 'neutral';
  icon?: React.ReactNode;
}

function MetricCard({ label, value, unit, status = 'neutral', icon }: MetricCardProps) {
  const getStatusColor = () => {
    switch (status) {
      case 'good':
        return { bg: 'rgba(16, 185, 129, 0.1)', text: '#10b981', border: 'rgba(16, 185, 129, 0.3)' };
      case 'warning':
        return { bg: 'rgba(245, 158, 11, 0.1)', text: '#f59e0b', border: 'rgba(245, 158, 11, 0.3)' };
      case 'bad':
        return { bg: 'rgba(239, 68, 68, 0.1)', text: '#ef4444', border: 'rgba(239, 68, 68, 0.3)' };
      default:
        return { bg: 'rgba(255, 255, 255, 0.05)', text: '#ffffff', border: 'rgba(255, 255, 255, 0.1)' };
    }
  };

  const colors = getStatusColor();

  return (
    <div
      style={{
        background: colors.bg,
        border: `1px solid ${colors.border}`,
        borderRadius: '10px',
        padding: '14px 16px',
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
      }}
    >
      {icon && (
        <div
          style={{
            width: '32px',
            height: '32px',
            borderRadius: '6px',
            background: colors.bg,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: colors.text,
          }}
        >
          {icon}
        </div>
      )}
      <div style={{ flex: 1 }}>
        <div
          style={{
            fontSize: '11px',
            color: 'rgba(255, 255, 255, 0.5)',
            marginBottom: '4px',
            textTransform: 'uppercase',
            letterSpacing: '0.05em',
          }}
        >
          {label}
        </div>
        <div
          style={{
            fontSize: '18px',
            fontWeight: 600,
            color: colors.text,
            display: 'flex',
            alignItems: 'baseline',
            gap: '4px',
          }}
        >
          <span>{value}</span>
          {unit && <span style={{ fontSize: '12px', fontWeight: 400 }}>{unit}</span>}
        </div>
      </div>
    </div>
  );
}

export function MetricsPanel({
  inferenceTimeMs,
  snr,
  physicsResidual,
  modelSizeKB,
  isVerified,
  isModelLoading = false,
}: MetricsPanelProps) {
  const getSNRStatus = (): 'good' | 'warning' | 'bad' | 'neutral' => {
    if (snr === undefined) return 'neutral';
    if (snr > 20) return 'good';
    if (snr > 10) return 'warning';
    return 'bad';
  };

  const getTimeStatus = (): 'good' | 'warning' | 'bad' | 'neutral' => {
    if (inferenceTimeMs === undefined) return 'neutral';
    if (inferenceTimeMs < 10) return 'good';
    if (inferenceTimeMs < 50) return 'warning';
    return 'bad';
  };

  const getPhysicsResidualStatus = (): 'good' | 'warning' | 'bad' | 'neutral' => {
    if (physicsResidual === undefined) return 'neutral';
    if (physicsResidual < 0.1) return 'good';
    if (physicsResidual < 0.3) return 'warning';
    return 'bad';
  };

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
        Metrics
      </h3>

      {isModelLoading ? (
        <div
          style={{
            padding: '24px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '12px',
            color: 'rgba(255, 255, 255, 0.5)',
            fontSize: '14px',
          }}
        >
          <div
            style={{
              width: '20px',
              height: '20px',
              border: '2px solid rgba(59, 130, 246, 0.2)',
              borderTopColor: '#3b82f6',
              borderRadius: '50%',
              animation: 'spin 1s linear infinite',
            }}
          />
          <span>Loading ONNX model...</span>
          <style>{`
            @keyframes spin {
              to { transform: rotate(360deg); }
            }
          `}</style>
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '12px',
          }}
        >
          <MetricCard
            label="Inference Time"
            value={inferenceTimeMs !== undefined ? inferenceTimeMs.toFixed(2) : '--'}
            unit="ms"
            status={getTimeStatus()}
            icon={
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10" />
                <polyline points="12 6 12 12 16 14" />
              </svg>
            }
          />

          <MetricCard
            label="Signal-to-Noise"
            value={snr !== undefined && snr !== Infinity ? snr.toFixed(1) : '∞'}
            unit="dB"
            status={getSNRStatus()}
            icon={
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 3v18" />
                <path d="M6 12h12" />
              </svg>
            }
          />

          <MetricCard
            label="Physics Residual"
            value={physicsResidual !== undefined ? physicsResidual.toFixed(3) : '--'}
            status={getPhysicsResidualStatus()}
            icon={
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M3 12h4l2-6 4 12 2-6h6" />
              </svg>
            }
          />

          <MetricCard
            label="Model Size"
            value={modelSizeKB !== undefined && modelSizeKB > 0 ? modelSizeKB.toFixed(0) : '--'}
            unit="KB"
            status="neutral"
            icon={
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="2" y="3" width="20" height="14" rx="2" ry="2" />
                <line x1="8" y1="21" x2="16" y2="21" />
                <line x1="12" y1="17" x2="12" y2="21" />
              </svg>
            }
          />
        </div>
      )}

      {/* Verdict Badge */}
      <div
        style={{
          marginTop: '16px',
          padding: '16px',
          borderRadius: '10px',
          background: isVerified === false
            ? 'rgba(239, 68, 68, 0.1)'
            : isVerified === true
              ? 'rgba(16, 185, 129, 0.1)'
              : 'rgba(255, 255, 255, 0.05)',
          border: isVerified === false
            ? '1px solid rgba(239, 68, 68, 0.3)'
            : isVerified === true
              ? '1px solid rgba(16, 185, 129, 0.3)'
              : '1px solid rgba(255, 255, 255, 0.1)',
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
        }}
      >
        <div
          style={{
            width: '36px',
            height: '36px',
            borderRadius: '50%',
            background: isVerified === false
              ? 'rgba(239, 68, 68, 0.2)'
              : isVerified === true
                ? 'rgba(16, 185, 129, 0.2)'
                : 'rgba(255, 255, 255, 0.1)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '18px',
          }}
        >
          {isVerified === false ? '✗' : isVerified === true ? '✓' : '?'}
        </div>
        <div style={{ flex: 1 }}>
          <div
            style={{
              fontSize: '14px',
              fontWeight: 600,
              color: isVerified === false
                ? '#ef4444'
                : isVerified === true
                  ? '#10b981'
                  : 'rgba(255, 255, 255, 0.5)',
              marginBottom: '4px',
            }}
          >
            {isVerified === false
              ? 'REJECTED'
              : isVerified === true
                ? 'VERIFIED'
                : 'PENDING VERIFICATION'}
          </div>
          <div
            style={{
              fontSize: '12px',
              color: 'rgba(255, 255, 255, 0.5)',
            }}
          >
            {isVerified === false
              ? 'Signal does not meet physiological constraints'
              : isVerified === true
                ? 'Signal verified as valid ECG waveform'
                : 'Waiting for inference result...'}
          </div>
        </div>
      </div>
    </div>
  );
}
