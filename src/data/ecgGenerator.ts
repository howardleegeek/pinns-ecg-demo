/**
 * ECG Signal Generator
 * Generates standard PQRST waveform using sine wave superposition
 */

const SAMPLE_RATE = 360; // Hz
const DURATION = 10; // seconds
const TOTAL_SAMPLES = SAMPLE_RATE * DURATION;

/**
 * Adds Gaussian noise to a signal
 * @param signal - The input signal
 * @param level - Noise level (0.0 to 1.0)
 * @returns Signal with added noise
 */
export function addGaussianNoise(signal: number[], level: number): number[] {
  return signal.map(value => {
    // Box-Muller transform for Gaussian random numbers
    const u1 = Math.random();
    const u2 = Math.random();
    const gaussianNoise = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    return value + gaussianNoise * level;
  });
}

/**
 * Generates a single PQRST cardiac cycle
 * @param t - Time within the cycle (0 to 1, normalized)
 * @returns Voltage at the given time
 */
function generatePQRST(t: number): number {
  let voltage = 0;

  // P wave: low amplitude sine wave (~0.1-0.2mV, ~80ms)
  // Occurs at 0.1-0.2 of the cycle
  if (t >= 0.1 && t <= 0.2) {
    const pWave = Math.sin(((t - 0.1) / 0.1) * Math.PI) * 0.15;
    voltage += pWave;
  }

  // Q wave: small negative deflection (~0.1mV, ~20ms)
  // Occurs at 0.35-0.36 of the cycle
  if (t >= 0.35 && t <= 0.36) {
    voltage -= 0.1;
  }

  // R wave: large positive deflection (~1.0mV, ~50ms)
  // Occurs at 0.36-0.41 of the cycle
  if (t >= 0.36 && t <= 0.41) {
    const rWave = Math.sin(((t - 0.36) / 0.05) * Math.PI) * 1.0;
    voltage += rWave;
  }

  // S wave: small negative deflection (~0.15mV, ~30ms)
  // Occurs at 0.41-0.44 of the cycle
  if (t >= 0.41 && t <= 0.44) {
    voltage -= 0.15;
  }

  // T wave: wide positive sine wave (~0.3mV, ~160ms)
  // Occurs at 0.5-0.7 of the cycle
  if (t >= 0.5 && t <= 0.7) {
    const tWave = Math.sin(((t - 0.5) / 0.2) * Math.PI) * 0.3;
    voltage += tWave;
  }

  return voltage;
}

/**
 * Generates a complete ECG signal
 * @param heartRate - Heart rate in beats per minute (default: 60)
 * @returns Object containing clean signal and time array
 */
export function generateECG(heartRate: number = 60): { clean: number[]; time: number[] } {
  const cleanSignal: number[] = [];
  const time: number[] = [];
  const cycleDuration = 60 / heartRate; // Duration of one cardiac cycle in seconds
  const samplesPerCycle = Math.round(cycleDuration * SAMPLE_RATE);

  for (let i = 0; i < TOTAL_SAMPLES; i++) {
    const t = i / SAMPLE_RATE; // Time in seconds
    const cyclePosition = (i % samplesPerCycle) / samplesPerCycle; // Position within cycle (0-1)

    const voltage = generatePQRST(cyclePosition);

    // Baseline wander (very slow sine wave)
    const baselineWander = Math.sin(2 * Math.PI * 0.1 * t) * 0.02;

    cleanSignal.push(voltage + baselineWander);
    time.push(t);
  }

  return { clean: cleanSignal, time };
}

/**
 * Adds noise to a signal (alias for addGaussianNoise)
 * @param signal - The input signal
 * @param noiseLevel - Noise level (0.0 to 1.0)
 * @returns Signal with added noise
 */
export function addNoise(signal: number[], noiseLevel: number): number[] {
  return addGaussianNoise(signal, noiseLevel);
}

/**
 * Calculates Signal-to-Noise Ratio (SNR) in dB
 * @param signal - The original clean signal
 * @param noise - The noise component
 * @returns SNR in dB
 */
export function calculateSNR(signal: number[], noise: number[]): number {
  const signalPower = signal.reduce((sum, val) => sum + val * val, 0) / signal.length;
  const noisePower = noise.reduce((sum, val) => sum + val * val, 0) / noise.length;

  if (noisePower === 0) return Infinity;

  const snr = 10 * Math.log10(signalPower / noisePower);
  return snr;
}
