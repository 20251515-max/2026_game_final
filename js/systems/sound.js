import { storage } from './storage.js';
import { SOUND, SCENE_MUSIC } from '../data/soundData.js';
import { SFX } from '../audio/sfx.js';
import { MusicPlayer } from '../audio/music.js';
import { createReverb } from '../audio/synth.js';

// 배경음악과 효과음 (spec.md "소리"). 장면은 sound.play('이름')만 부른다.
// 소리는 Phaser 사운드 관리자의 AudioContext에서 합성하고 그 출력(destination)으로 보낸다.
// 그래서 Phaser가 하는 일(첫 터치로 소리 켜기, 다른 창으로 가면 멈춤)과 원스토어 무음 모드(game.sound.mute)가 그대로 적용된다.
class SoundSystem {
  constructor() {
    this.ctx = null;
    this.settings = { enabled: true };
    this.trackId = null; // 지금 장면의 곡 (음악을 꺼 두었어도 기억해 두었다가 켜면 이 곡을 튼다)
    this.player = null; // 지금 연주 중인 곡 (언제나 하나뿐)
    this.lastPlayed = {};
  }

  init(game) {
    const saved = storage.loadSoundSettings();
    // 이전 { music, sfx } 저장값은 둘 다 켜져 있을 때만 켜짐으로 옮긴다.
    this.settings = saved && typeof saved.enabled === 'boolean'
      ? { enabled: saved.enabled }
      : { enabled: !(saved && (saved.music === false || saved.sfx === false)) };
    const manager = game.sound;
    if (!manager || !manager.context) return; // 소리를 낼 수 없는 브라우저: 조용히 게임만 한다
    this.ctx = manager.context;
    this.musicBus = this.ctx.createGain();
    this.musicBus.gain.value = SOUND.musicVolume;
    this.musicBus.connect(manager.destination);
    this.sfxBus = this.ctx.createGain();
    this.sfxBus.gain.value = SOUND.sfxVolume;
    this.sfxBus.connect(manager.destination);
    this.reverbSend = this.ctx.createGain();
    this.reverbSend.gain.value = SOUND.reverb;
    const reverb = createReverb(this.ctx);
    this.reverbSend.connect(reverb);
    reverb.connect(this.musicBus);
    // 원스토어 앱이 게임을 잠시 멈추면(onestore.js pauseAll) 합성한 소리도 함께 멈춘다
    manager.on('pauseall', () => this.ctx.suspend());
    manager.on('resumeall', () => { if (!manager.locked) this.ctx.resume(); });
  }

  // 효과음. options.pitch: 반음 단위로 높이기
  play(name, options = {}) {
    if (!this.ctx || !this.settings.enabled || this.ctx.state !== 'running') return;
    const now = performance.now();
    const gap = SOUND.minGapMs[name] ?? SOUND.minGapMs.default;
    if (now - (this.lastPlayed[name] || 0) < gap) return;
    this.lastPlayed[name] = now;
    SFX[name](this.ctx, this.sfxBus, this.ctx.currentTime + 0.01, options);
  }

  // 장면이 시작될 때 (SoundScenePlugin). 같은 곡이면 그대로 이어서 연주해 겹치거나 처음부터 다시 시작하지 않는다
  setTrack(trackId) {
    if (trackId === this.trackId) return;
    this.trackId = trackId;
    this.restartMusic();
  }

  restartMusic() {
    if (this.player) this.player.stop();
    this.player = null;
    if (!this.ctx || !this.settings.enabled || !this.trackId) return;
    this.player = new MusicPlayer(this.ctx, this.musicBus, this.reverbSend, this.trackId);
    this.player.start();
  }

  setOn(on) {
    this.settings.enabled = on;
    storage.saveSoundSettings(this.settings);
    this.restartMusic();
  }

  toggle() {
    this.setOn(!this.settings.enabled);
    return this.settings.enabled;
  }

  get isOn() {
    return this.settings.enabled;
  }
}

export const sound = new SoundSystem();

// 모든 장면에 붙는 플러그인: 장면이 시작될 때 그 장면의 곡으로 바꾼다 (data/soundData.js SCENE_MUSIC)
export class SoundScenePlugin extends Phaser.Plugins.ScenePlugin {
  boot() {
    this.systems.events.on(Phaser.Scenes.Events.START, this.apply, this);
  }

  apply() {
    const trackId = SCENE_MUSIC[this.systems.settings.key];
    if (trackId) sound.setTrack(trackId);
  }
}
