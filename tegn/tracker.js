// Kamera og MediaPipe. Alt regnes ud på enheden; ingen billeder sendes nogen steder hen.
import { FilesetResolver, HandLandmarker, PoseLandmarker } from './vendor/vision_bundle.mjs';
import { makeFrame } from './core.js';

let models;
let lastStamp = 0;

// Uden rigtig grafik-hardware er CPU'en flere gange hurtigere end emuleret GPU.
function hasRealGpu() {
  const gl = document.createElement('canvas').getContext('webgl2');
  if (!gl) return false;
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  const name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return !/swiftshader|llvmpipe|software|basic render/i.test(name);
}

export function loadModels() {
  models ||= (async () => {
    const files = await FilesetResolver.forVisionTasks('vendor/wasm');
    const make = async (Type, file, extra) => {
      const options = (delegate) => ({ baseOptions: { modelAssetPath: `vendor/${file}`, delegate }, runningMode: 'VIDEO', ...extra });
      if (!hasRealGpu()) return Type.createFromOptions(files, options('CPU'));
      try { return await Type.createFromOptions(files, options('GPU')); }
      catch { return Type.createFromOptions(files, options('CPU')); }
    };
    return {
      hand: await make(HandLandmarker, 'hand_landmarker.task', { numHands: 2 }),
      pose: await make(PoseLandmarker, 'pose_landmarker_lite.task', { numPoses: 1 }),
    };
  })();
  models.catch(() => { models = null; });
  return models;
}

/** t er tidspunktet i tegnet; MediaPipe får sit eget, altid stigende, stempel. */
export function detect(m, video, t) {
  lastStamp = Math.max(lastStamp + 1, Math.round(performance.now()));
  const pose = m.pose.detectForVideo(video, lastStamp).landmarks[0];
  const hands = m.hand.detectForVideo(video, lastStamp).landmarks;
  return { hands, frame: makeFrame(t, hands, pose, video.videoWidth / video.videoHeight) };
}

/** Læs et udsnit af en videofil billede for billede. */
export async function readClip(video, from, to, onProgress) {
  const m = await loadModels();
  const frames = [];
  video.pause();
  const count = Math.max(2, Math.ceil((to - from) * 15));
  for (let i = 0; i <= count; i++) {
    const at = from + ((to - from) * i) / count;
    if (Math.abs(video.currentTime - at) > 0.001) {
      await new Promise((ok, fail) => {
        const timer = setTimeout(() => fail(new Error('Videoen kunne ikke læses.')), 8000);
        video.addEventListener('seeked', () => { clearTimeout(timer); ok(); }, { once: true });
        video.currentTime = at;
      });
    }
    frames.push(detect(m, video, at * 1000).frame);
    onProgress(i / count);
    await new Promise((r) => setTimeout(r));
  }
  return frames;
}
