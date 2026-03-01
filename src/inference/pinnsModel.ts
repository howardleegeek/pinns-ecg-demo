/**
 * ONNX Inference Engine for PINNs ECG Model
 * Loads and runs ONNX model in browser using ONNX Runtime Web
 */

import * as ort from 'onnxruntime-web';

export interface InferenceResult {
  cleanSignal: number[];
  inferenceTimeMs: number;
  physicsResidual: number;
  modelSizeKB: number;
}

interface TrainingLogEntry {
  epoch: number;
  data_loss: number;
  physics_loss: number;
  total_loss: number;
}

// Global model session and loaded state
let modelSession: ort.InferenceSession | null = null;
let modelSizeKB: number = 0;

/**
 * Loads the ONNX model from public directory
 * @returns Promise resolving to the inference session
 */
export async function loadModel(): Promise<ort.InferenceSession> {
  if (modelSession !== null) {
    return modelSession;
  }

  try {
    // Set WASM backend for browser compatibility
    const session = await ort.InferenceSession.create('/model.onnx', {
      executionProviders: ['wasm'],
    });

    modelSession = session;
    console.log('ONNX model loaded successfully:', session);

    return session;
  } catch (error) {
    console.error('Failed to load ONNX model:', error);
    throw new Error(`Failed to load model: ${error instanceof Error ? error.message : String(error)}`);
  }
}

/**
 * Fetches the model file size
 * @returns Promise resolving to model size in KB
 */
export async function getModelSize(): Promise<number> {
  if (modelSizeKB > 0) {
    return modelSizeKB;
  }

  try {
    const response = await fetch('/model.onnx', { method: 'HEAD' });
    const contentLength = response.headers.get('Content-Length');
    if (contentLength) {
      modelSizeKB = Number.parseInt(contentLength, 10) / 1024;
    }
    return modelSizeKB;
  } catch {
    return 0;
  }
}

/**
 * Runs inference on a noisy signal
 * @param session - The ONNX inference session
 * @param noisySignal - The noisy input signal
 * @param windowSize - Size of sliding window for inference (default: 128)
 * @returns Promise resolving to inference result
 */
export async function runInference(
  session: ort.InferenceSession,
  noisySignal: number[],
  windowSize: number = 128
): Promise<InferenceResult> {
  const startTime = performance.now();

  try {
    const signalLength = noisySignal.length;
    const cleanSignal: number[] = [];

    // Process signal in overlapping windows
    const overlap = windowSize / 2;
    for (let i = 0; i < signalLength; i += overlap) {
      const windowEnd = Math.min(i + windowSize, signalLength);
      const windowSignal = noisySignal.slice(i, windowEnd);

      if (windowSignal.length < windowSize) {
        // Pad the last window
        const paddedSignal = [...windowSignal, ...new Array(windowSize - windowSignal.length).fill(0)];
        const result = await runWindowInference(session, paddedSignal);
        cleanSignal.push(...result.slice(0, windowSignal.length));
      } else {
        const result = await runWindowInference(session, windowSignal);
        cleanSignal.push(...result);
      }

      // Stop if we've processed enough
      if (windowEnd >= signalLength) {
        break;
      }
    }

    // Trim or extend to match input length
    while (cleanSignal.length < signalLength) {
      cleanSignal.push(0);
    }
    if (cleanSignal.length > signalLength) {
      cleanSignal.length = signalLength;
    }

    const endTime = performance.now();
    const inferenceTimeMs = endTime - startTime;

    // Calculate physics residual (simple proxy based on smoothing)
    const physicsResidual = calculatePhysicsResidual(noisySignal, cleanSignal);

    const sizeKB = await getModelSize();

    return {
      cleanSignal,
      inferenceTimeMs,
      physicsResidual,
      modelSizeKB: sizeKB,
    };
  } catch (error) {
    console.error('Inference failed:', error);
    throw new Error(`Inference failed: ${error instanceof Error ? error.message : String(error)}`);
  }
}

/**
 * Runs inference on a single window
 * @param session - The ONNX inference session
 * @param windowSignal - The input window signal
 * @returns Promise resolving to output signal
 */
async function runWindowInference(session: ort.InferenceSession, windowSignal: number[]): Promise<number[]> {
  try {
    // Create input tensor
    const inputTensor = new ort.Tensor('float32', new Float32Array(windowSignal), [1, windowSignal.length]);

    // Run inference
    const feeds = { input: inputTensor };
    const results = await session.run(feeds);

    // Get output tensor
    const outputTensor = results.output as ort.Tensor;

    // Convert to array
    return Array.from(outputTensor.data as Float32Array);
  } catch (error) {
    // If inference fails, return the input (identity fallback)
    console.warn('Window inference failed, returning input:', error);
    return windowSignal;
  }
}

/**
 * Calculates a physics residual metric
 * This is a simplified proxy - actual PINNs would use the physics equations
 * @param noisy - Noisy input signal
 * @param clean - Clean/reconstructed signal
 * @returns Physics residual value
 */
function calculatePhysicsResidual(noisy: number[], clean: number[]): number {
  // Calculate second derivatives (curvature) difference as a proxy for physics constraint
  let residual = 0;
  const n = Math.min(noisy.length, clean.length);

  for (let i = 2; i < n; i++) {
    // Second derivative approximation: f''(x) ≈ (f(x-1) - 2f(x) + f(x+1))
    const noisySecondDerivative = noisy[i - 1] - 2 * noisy[i] + noisy[i + 1];
    const cleanSecondDerivative = clean[i - 1] - 2 * clean[i] + clean[i + 1];
    residual += Math.abs(noisySecondDerivative - cleanSecondDerivative);
  }

  return residual / (n - 2);
}

/**
 * Verifies if a signal meets physics constraints
 * @param cleanSignal - The reconstructed signal
 * @param threshold - Threshold for rejection (default: 0.5)
 * @returns true if signal is valid, false if it should be rejected
 */
export function verifySignal(cleanSignal: number[], threshold: number = 0.5): boolean {
  // Check for unrealistic signal patterns (e.g., flat lines, extreme values)
  const max = Math.max(...cleanSignal.map(Math.abs));
  const variance = calculateVariance(cleanSignal);

  // Reject if signal is too flat (likely spoofed/invalid)
  if (variance < 0.001) {
    return false;
  }

  // Reject if signal exceeds threshold (invalid ECG)
  if (max > threshold * 10) {
    return false;
  }

  // Reject if signal has extreme values (invalid ECG)
  if (max > 5) {
    return false;
  }

  return true;
}

/**
 * Calculates variance of a signal
 * @param signal - Input signal
 * @returns Variance value
 */
function calculateVariance(signal: number[]): number {
  const mean = signal.reduce((sum, val) => sum + val, 0) / signal.length;
  const variance = signal.reduce((sum, val) => sum + (val - mean) ** 2, 0) / signal.length;
  return variance;
}

/**
 * Loads training log from public directory
 * @returns Promise resolving to training log entries
 */
export async function loadTrainingLog(): Promise<TrainingLogEntry[]> {
  try {
    const response = await fetch('/training_log.json');
    if (!response.ok) {
      throw new Error(`Failed to fetch training log: ${response.statusText}`);
    }
    const log: TrainingLogEntry[] = await response.json();
    return log;
  } catch (error) {
    console.error('Failed to load training log:', error);
    // Return empty array as fallback
    return [];
  }
}

/**
 * Checks if model is loaded
 * @returns true if model is loaded and ready
 */
export function isModelLoaded(): boolean {
  return modelSession !== null;
}
