// Звук Ashborn: процедурные эффекты и музыка на WebAudio (временная замена записям CC0 и Suno),
// озвучка из public/audio/voice/<id>.mp3. Шины: master → music / sfx / voice; музыка приглушается под речь.
export type Bus = 'master' | 'music' | 'sfx' | 'voice';
const LS = 'ashborn.audio.v1';

class AudioSys {
  ctx?: AudioContext;
  private bus: Partial<Record<Bus, GainNode>> = {};
  vol: Record<Bus, number> = { master: 0.8, music: 0.55, sfx: 0.8, voice: 1 };
  private noise?: AudioBuffer;
  private musicNodes: AudioNode[] = [];
  private musicTimer = 0;
  private voiceEl?: HTMLAudioElement;
  zone = '';

  constructor() { try { Object.assign(this.vol, JSON.parse(localStorage.getItem(LS) || '{}')); } catch { /* */ } }

  // звук включается только после первого нажатия (правило браузеров)
  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') void this.ctx.resume(); return; }
    const c = new AudioContext(); this.ctx = c;
    const m = c.createGain(); m.connect(c.destination); this.bus.master = m;
    for (const b of ['music', 'sfx', 'voice'] as Bus[]) { const g = c.createGain(); g.connect(m); this.bus[b] = g; }
    this.applyVol();
    const n = c.createBuffer(1, c.sampleRate, c.sampleRate), d = n.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.noise = n;
    if (this.zone) this.music(this.zone, true);
  }

  setVol(b: Bus, v: number) { this.vol[b] = v; this.applyVol(); try { localStorage.setItem(LS, JSON.stringify(this.vol)); } catch { /* */ } }
  private applyVol() { for (const b of Object.keys(this.bus) as Bus[]) this.bus[b]!.gain.value = this.vol[b] * (b === 'master' ? 1 : 1); }

  private env(g: GainNode, t: number, a: number, d: number, peak: number) {
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  }
  private noiseHit(t: number, dur: number, f0: number, f1: number, q: number, peak: number, type: BiquadFilterType = 'bandpass') {
    const c = this.ctx!; const s = c.createBufferSource(); s.buffer = this.noise!;
    const f = c.createBiquadFilter(); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = c.createGain(); this.env(g, t, 0.005, dur, peak);
    s.connect(f).connect(g).connect(this.bus.sfx!); s.start(t, Math.random() * 0.5, dur + 0.05);
  }
  private tone(t: number, dur: number, f0: number, f1: number, type: OscillatorType, peak: number, bus: Bus = 'sfx') {
    const c = this.ctx!; const o = c.createOscillator(); o.type = type;
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    const g = c.createGain(); this.env(g, t, 0.008, dur, peak); o.connect(g).connect(this.bus[bus]!); o.start(t); o.stop(t + dur + 0.05);
  }

  sfx(name: string) {
    const c = this.ctx; if (!c || !this.noise) return; const t = c.currentTime;
    const r = 0.9 + Math.random() * 0.2; // вариации, чтобы не повторялось
    switch (name) {
      case 'swing': this.noiseHit(t, 0.22, 600 * r, 3200 * r, 1.2, 0.5); this.noiseHit(t + 0.02, 0.18, 300, 900, 0.8, 0.2, 'lowpass'); break;
      case 'swing3': this.noiseHit(t, 0.35, 300 * r, 2600, 1, 0.7); this.tone(t, 0.3, 160, 60, 'sawtooth', 0.12); break;
      case 'hit': this.noiseHit(t, 0.12, 1800 * r, 400, 2, 0.7); this.tone(t, 0.14, 180 * r, 60, 'sine', 0.6); break;
      case 'block': this.tone(t, 0.25, 1400 * r, 1200, 'triangle', 0.3); this.tone(t, 0.2, 2100, 1900, 'sine', 0.15); this.noiseHit(t, 0.08, 4000, 2000, 3, 0.3); break;
      case 'kill': this.noiseHit(t, 0.45, 2500, 200, 0.7, 0.6, 'lowpass'); this.tone(t, 0.3, 220, 50, 'sine', 0.5); break;
      case 'jump': this.noiseHit(t, 0.12, 500, 1500, 1, 0.25); break;
      case 'jump2': this.noiseHit(t, 0.25, 400, 2400, 0.8, 0.4); this.tone(t, 0.25, 500, 900, 'triangle', 0.1); break;
      case 'land': this.noiseHit(t, 0.1, 600, 150, 1, 0.35, 'lowpass'); break;
      case 'dash': this.noiseHit(t, 0.3, 300, 2500, 0.9, 0.55); this.tone(t, 0.25, 90, 200, 'sawtooth', 0.1); break;
      case 'hurt': this.tone(t, 0.25, 420, 140, 'square', 0.25); this.noiseHit(t, 0.2, 900, 300, 1, 0.4); break;
      case 'chain': for (let i = 0; i < 4; i++) this.tone(t + i * 0.035, 0.06, 2600 + i * 300, 2200, 'triangle', 0.12); break;
      case 'pickup': [880, 1175, 1568].forEach((f, i) => this.tone(t + i * 0.08, 0.3, f, f, 'sine', 0.25)); break;
      case 'altar': this.noiseHit(t, 1.2, 200, 3000, 0.6, 0.6); [262, 330, 392, 523].forEach((f, i) => this.tone(t + 0.1 + i * 0.12, 1.4, f, f, 'triangle', 0.18)); break;
      case 'ability': [392, 523, 659, 784, 1047].forEach((f, i) => this.tone(t + i * 0.1, 1.0, f, f, 'triangle', 0.2)); break;
      case 'rebirth': this.noiseHit(t, 0.8, 150, 2000, 0.7, 0.5); this.tone(t + 0.2, 0.8, 196, 392, 'triangle', 0.2); break;
      case 'jetwarn': this.noiseHit(t, 0.5, 200, 400, 2, 0.15, 'lowpass'); break;
      case 'jet': this.noiseHit(t, 0.7, 800, 300, 0.5, 0.5); break;
      case 'crumble': this.noiseHit(t, 0.6, 1200, 200, 0.6, 0.45, 'lowpass'); break;
      case 'ignite': this.noiseHit(t, 0.5, 200, 3500, 0.7, 0.6); this.tone(t, 0.4, 110, 330, 'sawtooth', 0.15); break;
      case 'roar': this.tone(t, 1.2, 90, 45, 'sawtooth', 0.5); this.noiseHit(t, 1.2, 400, 120, 0.8, 0.5, 'lowpass'); break;
      case 'quake': this.tone(t, 0.6, 60, 30, 'sine', 0.8); this.noiseHit(t, 0.6, 300, 80, 0.7, 0.6, 'lowpass'); break;
      case 'ui': this.tone(t, 0.08, 660, 660, 'triangle', 0.15); break;
    }
  }

  // музыка зоны: мягкие аккорды-пэды + колокольчики; бой и босс — ритм; всё процедурно
  music(zone: string, force = false) {
    if (zone === this.zone && !force) return;
    this.zone = zone;
    const c = this.ctx; if (!c) return;
    for (const n of this.musicNodes) try { (n as OscillatorNode).stop?.(); n.disconnect(); } catch { /* */ }
    this.musicNodes = []; clearInterval(this.musicTimer);
    if (zone === 'none') return;
    const S: Record<string, { chords: number[][]; bpm: number; bell: boolean; drum: boolean; type: OscillatorType }> = {
      menu: { chords: [[220, 262, 330], [196, 247, 294], [175, 220, 262], [196, 247, 330]], bpm: 60, bell: true, drum: false, type: 'triangle' },
      ruins: { chords: [[147, 175, 220], [131, 165, 196], [117, 147, 175], [131, 156, 196]], bpm: 66, bell: true, drum: false, type: 'triangle' },
      temple: { chords: [[123, 147, 185], [110, 131, 165], [117, 139, 175], [104, 123, 156]], bpm: 56, bell: true, drum: false, type: 'sawtooth' },
      boss: { chords: [[110, 131, 165], [104, 123, 156], [98, 117, 147], [104, 131, 156]], bpm: 112, bell: false, drum: true, type: 'sawtooth' },
      ending: { chords: [[262, 330, 392], [220, 277, 330], [247, 311, 370], [196, 247, 294]], bpm: 60, bell: true, drum: false, type: 'triangle' },
    };
    const s = S[zone] ?? S.ruins; const beat = 60 / s.bpm; let step = 0;
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = zone === 'boss' ? 1400 : 900; lp.connect(this.bus.music!);
    this.musicNodes.push(lp);
    const play = () => {
      const t = c.currentTime + 0.05, ch = s.chords[Math.floor(step / 4) % s.chords.length];
      if (step % 4 === 0) for (const f of ch) {
        const o = c.createOscillator(); o.type = s.type; o.frequency.value = f; o.detune.value = (Math.random() - 0.5) * 8;
        const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.05, t + beat * 1.5); g.gain.linearRampToValueAtTime(0.0001, t + beat * 4.2);
        o.connect(g).connect(lp); o.start(t); o.stop(t + beat * 4.3);
      }
      if (s.bell && Math.random() < 0.55) {
        const f = ch[Math.floor(Math.random() * 3)] * (Math.random() < 0.5 ? 2 : 4);
        const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = f; const g = c.createGain();
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.05, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + beat * 3);
        o.connect(g).connect(this.bus.music!); o.start(t); o.stop(t + beat * 3);
      }
      if (s.drum) {
        const o = c.createOscillator(); o.frequency.setValueAtTime(step % 2 ? 70 : 55, t); o.frequency.exponentialRampToValueAtTime(30, t + 0.2);
        const g = c.createGain(); g.gain.setValueAtTime(step % 2 ? 0.25 : 0.4, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
        o.connect(g).connect(this.bus.music!); o.start(t); o.stop(t + 0.3);
      }
      step++;
    };
    play(); this.musicTimer = window.setInterval(play, beat * 1000);
  }

  // реплика: голос из файла (если есть), музыка приглушается на время речи
  voice(id: string, onEnd?: () => void) {
    this.voiceEl?.pause();
    const el = new Audio(`audio/voice/${id}.mp3`); this.voiceEl = el;
    el.volume = Math.min(1, this.vol.voice * this.vol.master);
    const m = this.bus.music;
    if (m && this.ctx) m.gain.setTargetAtTime(this.vol.music * 0.35, this.ctx.currentTime, 0.1);
    const done = () => { if (m && this.ctx) m.gain.setTargetAtTime(this.vol.music, this.ctx.currentTime, 0.3); onEnd?.(); };
    el.onended = done; el.onerror = done;
    void el.play().catch(done);
  }
}

export const audio = new AudioSys();
