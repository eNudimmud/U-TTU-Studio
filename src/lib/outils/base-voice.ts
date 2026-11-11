// Changer de voix: the official template `audio-chatterbox_vc`, read with get_template on Comfy Cloud
// (9 Nov 2026) and written in api format by hand. The note node is dropped. Node 3 is the recording to
// re-voice, node 2 the voice it takes on. AudioCrop keeps the template's first 27 s. One save node (4).

import type { ApiGraph } from "../render/take-graph.ts";

export const VOICE_BASES: Record<string, ApiGraph> = {
  "audio-chatterbox_vc": {
    "3": { inputs: { audio: "chatterbox_input_gettysburg.wav" }, class_type: "LoadAudio", _meta: { title: "Load Audio" } },
    "5": { inputs: { start_time: "0:00", end_time: "0:27", audio: ["3", 0] }, class_type: "AudioCrop", _meta: { title: "AudioCrop" } },
    "2": { inputs: { audio: "chatterbox_input_target_voice.mp3" }, class_type: "LoadAudio", _meta: { title: "Load Audio" } },
    "1": { inputs: { seed: 1956129161, use_cpu: false, keep_model_loaded: false, input_audio: ["5", 0], target_voice: ["2", 0] }, class_type: "FL_ChatterboxVC", _meta: { title: "FL Chatterbox VC" } },
    "4": { inputs: { filename_prefix: "audio/ComfyUI", quality: "V0", audio: ["1", 0] }, class_type: "SaveAudioMP3", _meta: { title: "Save Audio (MP3) (DEPRECATED)" } },
  },
};
