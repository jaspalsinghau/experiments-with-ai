import type { IAudioEngine } from './types';
import { WebAudioEngine } from './WebAudioEngine';

export const audioEngine: IAudioEngine = new WebAudioEngine();
