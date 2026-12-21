import {loadTextToSpeech, loadVoiceStyle, writeWavFile} from './helper.js';

let loading = null, engine = null, queue = Promise.resolve();
export let backend = '';
const styles = {};

export function load(){
  return loading ||= (async () => {
    for (const ep of ['webgpu', 'wasm']) {
      try {
        engine = (await loadTextToSpeech('/supertonic/onnx', {executionProviders:[ep]})).textToSpeech;
        backend = ep;
        return;
      } catch (e) { if (ep === 'wasm') { loading = null; throw e; } }
    }
  })();
}

// pitch > 1: sampel dibaca lebih rapat (nada naik), model disuruh bicara lebih pelan supaya tempo tetap
async function run(text, voice, speed, pitch){
  await load();
  styles[voice] ||= await loadVoiceStyle([`/supertonic/voice_styles/${voice}.json`]);
  const wanted = 1.05 * speed / pitch;
  const model = Math.min(2, Math.max(.7, wanted)); // rentang yang didukung model
  const {wav, duration} = await engine.call(text, 'id', styles[voice], 8, model);
  const src = wav.slice(0, Math.floor(engine.sampleRate * duration[0]));
  const out = new Float32Array(Math.floor(src.length / pitch));
  for (let i = 0; i < out.length; i++) {
    const x = i*pitch, j = Math.floor(x);
    out[i] = src[j] + ((src[j+1] ?? src[j]) - src[j]) * (x-j);
  }
  return {blob: new Blob([writeWavFile(out, engine.sampleRate)], {type:'audio/wav'}), rate: wanted / model};
}

// model tidak boleh dipakai dua permintaan sekaligus, jadi diantrekan
export function synth(...args){
  const job = queue.then(() => run(...args));
  queue = job.catch(() => {});
  return job;
}
