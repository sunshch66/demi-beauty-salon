/**
 * Daimie Beauty Salon — Ambient French Salon Music Engine
 * 預設絕對關閉（isPlaying = false），不建立 AudioContext、不自動播放。
 * 僅當使用者主動點擊「音樂開關」後，才會以柔和漸入方式演奏浪漫法式沙龍氛圍音樂。
 */

class SalonMusicEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.delayNode = null;
    this.filterNode = null;
    this.isPlaying = false;
    this.volume = 0.35;
    this.stepTimer = null;
    this.stepIndex = 0;
    this.listeners = new Set();

    // 柔和浪漫的 Fmaj7 循環和弦（法式美學沙龍療癒氛圍）
    this.chords = [
      [174.61, 220.00, 261.63, 329.63], // Fmaj7
      [164.81, 196.00, 246.94, 293.66], // Em7
      [146.83, 174.61, 220.00, 261.63], // Dm7
      [130.81, 196.00, 246.94, 329.63], // Cmaj7
      [233.08, 293.66, 349.23, 440.00], // Bbmaj7
      [220.00, 261.63, 329.63, 392.00], // Am7
      [196.00, 233.08, 293.66, 349.23], // Gm7
      [196.00, 246.94, 293.66, 349.23]  // G7sus / C9 feel
    ];

    // 高音域柔和八音盒 / 豎琴分解音符
    this.arpeggios = [
      [523.25, 659.25, 698.46, 880.00, 698.46, 659.25],
      [493.88, 587.33, 659.25, 783.99, 659.25, 587.33],
      [440.00, 523.25, 587.33, 698.46, 587.33, 523.25],
      [392.00, 493.88, 523.25, 659.25, 523.25, 493.88],
      [466.16, 587.33, 698.46, 880.00, 698.46, 587.33],
      [440.00, 523.25, 659.25, 783.99, 659.25, 523.25],
      [392.00, 466.16, 587.33, 698.46, 587.33, 466.16],
      [392.00, 523.25, 587.33, 698.46, 659.25, 587.33]
    ];

    this.beatMs = 880; // ~68 BPM 舒緩步調
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  notify() {
    this.listeners.forEach((fn) => fn(this.isPlaying, this.volume));
  }

  ensureContext() {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) {
      throw new Error("此瀏覽器不支援 Web Audio API");
    }
    this.ctx = new AudioCtx();

    // 總輸出音量（從 0 淡入）
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.setValueAtTime(0.0001, this.ctx.currentTime);

    // 暖色低通濾波器，營造絲絨般的法式沙龍質感
    this.filterNode = this.ctx.createBiquadFilter();
    this.filterNode.type = "lowpass";
    this.filterNode.frequency.setValueAtTime(1180, this.ctx.currentTime);
    this.filterNode.Q.setValueAtTime(0.7, this.ctx.currentTime);

    // 輕柔空間迴音（模擬沙龍殘響）
    this.delayNode = this.ctx.createDelay(1.0);
    this.delayNode.delayTime.setValueAtTime(0.42, this.ctx.currentTime);
    const feedback = this.ctx.createGain();
    feedback.gain.setValueAtTime(0.32, this.ctx.currentTime);
    const wetGain = this.ctx.createGain();
    wetGain.gain.setValueAtTime(0.28, this.ctx.currentTime);

    this.filterNode.connect(this.masterGain);
    this.filterNode.connect(this.delayNode);
    this.delayNode.connect(feedback);
    feedback.connect(this.delayNode);
    this.delayNode.connect(wetGain);
    wetGain.connect(this.masterGain);
    this.masterGain.connect(this.ctx.destination);
  }

  playPadChord(notes, durationSec) {
    if (!this.ctx || !this.filterNode) return;
    const now = this.ctx.currentTime;

    notes.forEach((freq, i) => {
      // 柔和主音 sine
      const osc = this.ctx.createOscillator();
      osc.type = i % 2 === 0 ? "sine" : "triangle";
      osc.frequency.setValueAtTime(freq, now);
      // 微量失諧營造溫暖 chorus 質感
      osc.detune.setValueAtTime((i - 1.5) * 3.2, now);

      const env = this.ctx.createGain();
      const peak = i === 0 ? 0.095 : 0.055;
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(peak, now + 0.9);
      env.gain.exponentialRampToValueAtTime(peak * 0.65, now + durationSec * 0.65);
      env.gain.exponentialRampToValueAtTime(0.0001, now + durationSec + 0.6);

      osc.connect(env);
      env.connect(this.filterNode);
      osc.start(now);
      osc.stop(now + durationSec + 0.7);
    });
  }

  playPluckNote(freq, delayOffset = 0, durationSec = 1.8) {
    if (!this.ctx || !this.filterNode) return;
    const start = this.ctx.currentTime + delayOffset;

    const osc = this.ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, start);

    const overtone = this.ctx.createOscillator();
    overtone.type = "triangle";
    overtone.frequency.setValueAtTime(freq * 2, start);

    const overGain = this.ctx.createGain();
    overGain.gain.setValueAtTime(0.08, start);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, start);
    env.gain.linearRampToValueAtTime(0.075, start + 0.03);
    env.gain.exponentialRampToValueAtTime(0.0001, start + durationSec);

    osc.connect(env);
    overtone.connect(overGain);
    overGain.connect(env);
    env.connect(this.filterNode);

    osc.start(start);
    overtone.start(start);
    osc.stop(start + durationSec + 0.1);
    overtone.stop(start + durationSec + 0.1);
  }

  scheduleStep() {
    if (!this.isPlaying) return;
    const chordIdx = Math.floor(this.stepIndex / 6) % this.chords.length;
    const subStep = this.stepIndex % 6;

    // 每小節開頭觸發溫暖和弦鋪底
    if (subStep === 0) {
      const chordDuration = (this.beatMs * 6) / 1000;
      this.playPadChord(this.chords[chordIdx], chordDuration);
    }

    // 輕柔豎琴／八音盒旋律
    const arpFreq = this.arpeggios[chordIdx][subStep];
    if (arpFreq && subStep !== 5) {
      this.playPluckNote(arpFreq, 0, 2.2);
    } else if (arpFreq && Math.random() > 0.35) {
      this.playPluckNote(arpFreq, 0.08, 1.9);
    }

    // 偶爾加入高八度星光泛音
    if (subStep === 2 && chordIdx % 2 === 0) {
      this.playPluckNote(arpFreq * 2, 0.22, 2.4);
    }

    this.stepIndex += 1;
  }

  async start() {
    this.ensureContext();
    if (this.ctx.state === "suspended") {
      await this.ctx.resume();
    }
    if (this.isPlaying) return;

    this.isPlaying = true;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
    this.masterGain.gain.linearRampToValueAtTime(this.volume, now + 0.85);

    this.scheduleStep();
    this.stepTimer = window.setInterval(() => this.scheduleStep(), this.beatMs);
    this.notify();
  }

  stop() {
    if (!this.isPlaying) return;
    this.isPlaying = false;

    if (this.stepTimer) {
      window.clearInterval(this.stepTimer);
      this.stepTimer = null;
    }

    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
      this.masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.5);

      window.setTimeout(() => {
        if (!this.isPlaying && this.ctx && this.ctx.state === "running") {
          this.ctx.suspend().catch(() => {});
        }
      }, 560);
    }

    this.notify();
  }

  async toggle() {
    if (this.isPlaying) {
      this.stop();
    } else {
      await this.start();
    }
  }

  setVolume(val) {
    const clamped = Math.max(0, Math.min(1, Number(val)));
    this.volume = clamped;
    if (this.ctx && this.masterGain && this.isPlaying) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(clamped, now, 0.08);
    }
    this.notify();
  }
}

window.salonMusic = new SalonMusicEngine();
