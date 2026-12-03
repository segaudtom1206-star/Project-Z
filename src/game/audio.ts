import {
  AudioMixerSettings,
  BarricadeAudioKind,
  ElementalAmmoMod,
  PackAPunchAudioPhase,
  PerkId,
  PowerUpKind,
  SpatialAudioPos,
  WeaponId,
  ZombieArchetype,
  ZombieVocalKind,
} from './types';

const MIXER_STORAGE_KEY = 'lockdown_audio_mixer_v1';
const LEGACY_MIXER_STORAGE_KEY = 'ironblock_audio_mixer_v1';

export const DEFAULT_AUDIO_MIXER: AudioMixerSettings = {
  master: 0.85,
  music: 0.65,
  sfx: 0.88,
  vox: 0.92,
  reverb: 0.68,
};

const MENU_THEME_URL = '/assets/aistudio/Call_of_Duty_Black_Ops_Zombies_Main_Menu_Theme_d550d518.mp3';
const AMBIENCE_STREAM_URL = '/audio/bo2/ambience/nacht_ambience.mp3';

const MENU_THEME_BASE_VOL = 0.56;
const AMBIENCE_BASE_VOL = 0.52;
const AMBIENCE_BOOST_NOMINAL = 2.55;

const BO2_SINGLE_CLIPS = {
  roundStart: '/audio/bo2/rounds/round_start.mp3',
  roundOver: '/audio/bo2/rounds/round_over.mp3',
  dogStart: '/audio/bo2/rounds/dog_start.mp3',
  dogEnd: '/audio/bo2/rounds/dog_end.mp3',
  victoryTheme: '/audio/bo2/rounds/victory_theme.mp3',
  gameover: '/audio/bo2/rounds/gameover.mp3',
  laughter: '/audio/bo2/rounds/laughter.mp3',

  perkJingleQuickRevive: '/audio/bo2/perks/jingle_quick_revive.mp3',
  perkJingleJuggernog: '/audio/bo2/perks/jingle_juggernog.mp3',
  perkJingleSpeedCola: '/audio/bo2/perks/jingle_speed_cola.mp3',
  perkJingleDoubleTap: '/audio/bo2/perks/jingle_double_tap.mp3',
  perkJingleStaminUp: '/audio/bo2/perks/jingle_stamin_up.mp3',
  perkJingleElectricCherry: '/assets/aistudio/Electric_Cherry_Perk-A-Cola_Jingle_544b0f53.mp3',
  perkJinglePhdFlopper: '/assets/aistudio/PHD_Flopper_Jingle__HD__73257674.mp3',

  tacticalPing: '/assets/aistudio/Retro_Ping_Sound_Effect_Classic_8-Bit_Tech_Beep_Download_8e7e2228.mp3',
  energyBuildUp: '/assets/aistudio/Pulsing_Energy_Source_Build_Up_Sound_Effect_c8672d70.mp3',
  energyPulsing: '/assets/aistudio/Energy_Source_Pulsing_Sound_Effect_eba0852c.mp3',
  energyHum: '/assets/aistudio/Energy_Hum_Sound_Effect_f356c76a.mp3',
  generatorHum: '/assets/aistudio/Sound_effect_of_a_GENERATOR_HUM_00_da3a310c.mp3',

  monkeyRatchet: '/assets/aistudio/Monkey_ratchet_aeb26880.wav',
  monkeyCymbalMono: '/assets/aistudio/Monkey_cymbal_mono_13587342.wav',
  monkeyCymbalStereo: '/assets/aistudio/Monkey_cymbal_stereo_c32a0462.wav',
  monkeyDubstep: '/assets/aistudio/wpn_dubstep_monkey_00_bb5ef364.wav',
  monkeyScream: '/assets/aistudio/monkey_scream_vox_00_edb380d9.wav',
  monkeyScreamUpgraded: '/assets/aistudio/monkey_scream_vox_00_upgraded_aa2ac7e3.wav',

  an94Shot: '/assets/aistudio/wpn_an94_shot_plr.LN65.pc.snd_cfc4316f.mp3',
  hamrShot: '/assets/aistudio/wpn_hamr_shot_plr.LN65.pc.snd_8b92f9e7.mp3',
  raygunShot: '/audio/bo2/weapons/raygun_shot.mp3',
  raygunExp: '/audio/bo2/weapons/raygun_exp.mp3',
  papShot: '/audio/bo2/weapons/pap_shot.mp3',

  dryfireRifle: '/audio/bo2/weapons/dryfire_rifle.mp3',
  dryfireLmg: '/audio/bo2/weapons/dryfire_lmg.mp3',
  dryfirePistol: '/audio/bo2/weapons/dryfire_pistol.mp3',

  an94Magout: '/audio/bo2/weapons/an94_magout.mp3',
  an94Magin: '/audio/bo2/weapons/an94_magin.mp3',
  an94Charge: '/audio/bo2/weapons/an94_charge.mp3',
  hamrOpen: '/audio/bo2/weapons/hamr_open.mp3',
  hamrBoxout: '/audio/bo2/weapons/hamr_boxout.mp3',
  hamrMagin: '/audio/bo2/weapons/hamr_magin.mp3',
  hamrBolt: '/audio/bo2/weapons/hamr_bolt.mp3',
  raygunReloadOpen: '/audio/bo2/weapons/raygun_reload_open.mp3',
  raygunReloadOut: '/audio/bo2/weapons/raygun_reload_out.mp3',
  raygunReloadIn: '/audio/bo2/weapons/raygun_reload_in.mp3',
  raygunReloadClose: '/audio/bo2/weapons/raygun_reload_close.mp3',

  papInsert: '/audio/bo2/pap/insert.mp3',
  papUpgrade: '/audio/bo2/pap/upgrade.mp3',
  papReady: '/audio/bo2/pap/ready.mp3',
  papDeny: '/audio/bo2/pap/deny.mp3',
  papHumLoop: '/audio/bo2/pap/hum_loop.wav',

  perkDispense: '/audio/bo2/perks/dispense.mp3',
  perkOpen: '/audio/bo2/perks/open.mp3',
  perkSwallow: '/audio/bo2/perks/swallow.mp3',
  perkBelch: '/audio/bo2/perks/belch.mp3',
  perkHumLoop: '/audio/bo2/perks/hum_loop.wav',

  barricadeRepair: '/audio/bo2/barricades/repair.mp3',

  powerupSpawn: '/audio/bo2/powerups/spawn.mp3',
  powerupLoop: '/audio/bo2/powerups/loop.wav',
  powerupGrab: '/audio/bo2/powerups/grab.mp3',
  powerupMaxAmmo: '/audio/bo2/powerups/max_ammo.mp3',
  powerupInstaKill: '/audio/bo2/powerups/instakill.mp3',
  powerupDblOff: '/audio/bo2/powerups/double_points_off.mp3',
  powerupNuke: '/audio/bo2/powerups/nuke.mp3',
  powerupNukeFlash: '/audio/bo2/powerups/nuke_flash.mp3',
  powerupCarpenterEnd: '/audio/bo2/powerups/carpenter_end.mp3',

  voxMaxAmmo: '/audio/bo2/vox/maxammo.mp3',
  voxInstaKill: '/audio/bo2/vox/instakill.mp3',
  voxDoublePoints: '/audio/bo2/vox/doublepoints.mp3',
  voxNuke: '/audio/bo2/vox/nuke.mp3',
  voxCarpenter: '/audio/bo2/vox/carpenter.mp3',
  voxDogStart: '/audio/bo2/vox/dogstart.mp3',
  voxFireSale: '/audio/bo2/vox/firesale.mp3',
  voxMagicBox: '/audio/bo2/vox/magicbox.mp3',

  wallBuy: '/audio/bo2/events/wall_buy.mp3',
  mysteryBox: '/audio/bo2/events/mystery_box.mp3',
  raygunStinger: '/audio/bo2/events/raygun_stinger.mp3',
  purchaseAccept: '/audio/bo2/events/purchase_accept.mp3',
  purchaseDeny: '/audio/bo2/events/purchase_deny.mp3',

  heartbeat: '/audio/bo2/player/heartbeat.mp3',
} as const;

type SingleClipKey = keyof typeof BO2_SINGLE_CLIPS;

const BO2_POOL_CLIPS = {
  barricadeSlam: [
    '/audio/bo2/barricades/slam_00.mp3',
    '/audio/bo2/barricades/slam_01.mp3',
    '/audio/bo2/barricades/slam_02.mp3',
  ],
  barricadeSnap: [
    '/audio/bo2/barricades/snap_00.mp3',
    '/audio/bo2/barricades/snap_01.mp3',
    '/audio/bo2/barricades/snap_02.mp3',
    '/audio/bo2/barricades/snap_03.mp3',
  ],
  plrSteps: [
    '/audio/bo2/steps/plr_concrete_00.mp3',
    '/audio/bo2/steps/plr_concrete_01.mp3',
    '/audio/bo2/steps/plr_concrete_02.mp3',
    '/audio/bo2/steps/plr_concrete_03.mp3',
    '/audio/bo2/steps/plr_concrete_04.mp3',
    '/audio/bo2/steps/plr_concrete_05.mp3',
  ],
  zmbSteps: [
    '/audio/bo2/steps/zmb_step_00.mp3',
    '/audio/bo2/steps/zmb_step_01.mp3',
    '/audio/bo2/steps/zmb_step_02.mp3',
    '/audio/bo2/steps/zmb_step_03.mp3',
  ],
  zmbSlowSteps: [
    '/audio/bo2/steps/zmb_slow_00.mp3',
    '/audio/bo2/steps/zmb_slow_01.mp3',
    '/audio/bo2/steps/zmb_slow_02.mp3',
  ],
  bruteSteps: [
    '/audio/bo2/steps/brute_step_00.mp3',
    '/audio/bo2/steps/brute_step_01.mp3',
    '/audio/bo2/steps/brute_step_02.mp3',
    '/audio/bo2/steps/brute_step_03.mp3',
  ],
  fleshHit: [
    '/audio/bo2/impacts/flesh_00.mp3',
    '/audio/bo2/impacts/flesh_01.mp3',
    '/audio/bo2/impacts/flesh_02.mp3',
  ],
  headshot: [
    '/audio/bo2/impacts/headshot_00.mp3',
    '/audio/bo2/impacts/headshot_01.mp3',
  ],
  headpop: [
    '/audio/bo2/impacts/headpop_00.mp3',
    '/audio/bo2/impacts/headpop_01.mp3',
    '/audio/bo2/impacts/headpop_02.mp3',
  ],
  gib: [
    '/audio/bo2/impacts/gib_00.mp3',
    '/audio/bo2/impacts/gib_01.mp3',
    '/audio/bo2/impacts/gib_02.mp3',
    '/audio/bo2/impacts/gib_03.mp3',
  ],
  bodyfall: [
    '/audio/bo2/impacts/bodyfall_00.mp3',
    '/audio/bo2/impacts/bodyfall_01.mp3',
    '/audio/bo2/impacts/bodyfall_02.mp3',
  ],
  concreteImpact: [
    '/audio/bo2/impacts/concrete_00.mp3',
    '/audio/bo2/impacts/concrete_01.mp3',
    '/audio/bo2/impacts/concrete_02.mp3',
    '/audio/bo2/impacts/concrete_03.mp3',
  ],
  metalImpact: [
    '/audio/bo2/impacts/metal_00.mp3',
    '/audio/bo2/impacts/metal_01.mp3',
    '/audio/bo2/impacts/metal_02.mp3',
  ],
  ricochet: [
    '/audio/bo2/impacts/ricochet_00.mp3',
    '/audio/bo2/impacts/ricochet_01.mp3',
    '/audio/bo2/impacts/ricochet_02.mp3',
  ],
  shellConcrete: [
    '/audio/bo2/impacts/shell_concrete_00.mp3',
    '/audio/bo2/impacts/shell_concrete_01.mp3',
    '/audio/bo2/impacts/shell_concrete_02.mp3',
  ],
  zmbSwing: [
    '/audio/bo2/zombies/swing_00.mp3',
    '/audio/bo2/zombies/swing_01.mp3',
    '/audio/bo2/zombies/swing_02.mp3',
  ],
  zmbSwipe: [
    '/audio/bo2/player/zmb_swipe_00.mp3',
    '/audio/bo2/player/zmb_swipe_01.mp3',
    '/audio/bo2/player/zmb_swipe_02.mp3',
  ],
  plrHurt: [
    '/audio/bo2/player/hurt_00.mp3',
    '/audio/bo2/player/hurt_01.mp3',
  ],
  metalStress: [
    '/audio/bo2/ambience/metal_stress_00.mp3',
    '/audio/bo2/ambience/metal_stress_01.mp3',
    '/audio/bo2/ambience/metal_stress_02.mp3',
  ],
  distantScream: [
    '/audio/bo2/ambience/distant_scream_00.mp3',
    '/audio/bo2/ambience/distant_scream_01.mp3',
    '/audio/bo2/ambience/distant_scream_02.mp3',
  ],
  zmbAmb: [
    '/audio/bo2/zombies/amb_00.mp3',
    '/audio/bo2/zombies/amb_01.mp3',
    '/audio/bo2/zombies/amb_02.mp3',
    '/audio/bo2/zombies/amb_03.mp3',
    '/audio/bo2/zombies/amb_04.mp3',
    '/audio/bo2/zombies/amb_05.mp3',
  ],
  zmbAttack: [
    '/audio/bo2/zombies/attack_00.mp3',
    '/audio/bo2/zombies/attack_01.mp3',
    '/audio/bo2/zombies/attack_02.mp3',
    '/audio/bo2/zombies/attack_03.mp3',
    '/audio/bo2/zombies/attack_04.mp3',
    '/audio/bo2/zombies/attack_05.mp3',
  ],
  zmbBehind: [
    '/audio/bo2/zombies/behind_00.mp3',
    '/audio/bo2/zombies/behind_01.mp3',
    '/audio/bo2/zombies/behind_02.mp3',
    '/audio/bo2/zombies/behind_03.mp3',
    '/audio/bo2/zombies/behind_04.mp3',
  ],
  zmbDeath: [
    '/audio/bo2/zombies/death_00.mp3',
    '/audio/bo2/zombies/death_01.mp3',
    '/audio/bo2/zombies/death_02.mp3',
    '/audio/bo2/zombies/death_03.mp3',
    '/audio/bo2/zombies/death_04.mp3',
    '/audio/bo2/zombies/death_05.mp3',
  ],
  zmbSprint: [
    '/audio/bo2/zombies/sprint_00.mp3',
    '/audio/bo2/zombies/sprint_01.mp3',
    '/audio/bo2/zombies/sprint_02.mp3',
    '/audio/bo2/zombies/sprint_03.mp3',
    '/audio/bo2/zombies/sprint_04.mp3',
  ],
  zmbTaunt: [
    '/audio/bo2/zombies/taunt_00.mp3',
    '/audio/bo2/zombies/taunt_01.mp3',
    '/audio/bo2/zombies/taunt_02.mp3',
    '/audio/bo2/zombies/taunt_03.mp3',
  ],
  zmbElec: [
    '/audio/bo2/zombies/elec_00.mp3',
    '/audio/bo2/zombies/elec_01.mp3',
    '/audio/bo2/zombies/elec_02.mp3',
  ],
  customExplosion: [
    '/assets/aistudio/explosion_01_52783277.wav',
    '/assets/aistudio/explosion_02_018d6dea.wav',
    '/assets/aistudio/explosion_03_76e43ed6.wav',
    '/assets/aistudio/explosion_04_93bfb61c.wav',
    '/assets/aistudio/explosion_05_0d272df5.wav',
    '/assets/aistudio/explosion_06_0e4eb785.wav',
  ],
  monkeySong: [
    '/assets/aistudio/Monkey_song_00_92310eba.wav',
    '/assets/aistudio/Monkey_song_01_f6962c7a.wav',
    '/assets/aistudio/Monkey_song_02_dd61dc31.wav',
  ],
  monkeyLand: [
    '/assets/aistudio/land_00_1ef2b8d2.wav',
    '/assets/aistudio/land_01_eae50561.wav',
    '/assets/aistudio/land_02_161cd467.wav',
    '/assets/aistudio/land_03_c43efdbc.wav',
  ],
  monkeyThrow: [
    '/assets/aistudio/throw_00_13ffbbee.wav',
    '/assets/aistudio/throw_01_b3e55d23.wav',
    '/assets/aistudio/throw_02_b2fec6aa.wav',
    '/assets/aistudio/throw_03_feeceadd.wav',
  ],
  monkeyThrowUpgraded: [
    '/assets/aistudio/throw_00_upgraded_44e9d7a5.wav',
    '/assets/aistudio/throw_01_upgraded_eedfd373.wav',
    '/assets/aistudio/throw_02_upgraded_51b2475f.wav',
    '/assets/aistudio/throw_03_upgraded_48e23886.wav',
  ],
  monkeyRaiseVox: [
    '/assets/aistudio/raise_vox_00_2bf51a35.wav',
    '/assets/aistudio/raise_vox_01_a69ae1fa.wav',
    '/assets/aistudio/raise_vox_02_ee8467af.wav',
    '/assets/aistudio/raise_vox_03_cb150e11.wav',
    '/assets/aistudio/raise_vox_04_6f03a8e1.wav',
    '/assets/aistudio/raise_vox_05_744b5a04.wav',
    '/assets/aistudio/raise_vox_06_26ca0806.wav',
    '/assets/aistudio/raise_vox_07_6b714add.wav',
    '/assets/aistudio/raise_vox_08_71d272ce.wav',
    '/assets/aistudio/raise_vox_09_fe16d51a.wav',
    '/assets/aistudio/raise_vox_10_9d54e7a0.wav',
    '/assets/aistudio/raise_vox_11_a96bb288.wav',
  ],
  monkeyRaiseVoxUpgraded: [
    '/assets/aistudio/raise_vox_00_upgraded_192f6ab0.wav',
    '/assets/aistudio/raise_vox_01_upgraded_dfe99cd4.wav',
    '/assets/aistudio/raise_vox_02_upgraded_d5c7d4c2.wav',
    '/assets/aistudio/raise_vox_03_upgraded_d5fb8ea1.wav',
    '/assets/aistudio/raise_vox_04_upgraded_7323a2cf.wav',
    '/assets/aistudio/raise_vox_05_upgraded_bcefd80c.wav',
  ],
  monkeyExplodeVox: [
    '/assets/aistudio/explode_vox_00_ea9d971b.wav',
    '/assets/aistudio/explode_vox_01_f18b5e0b.wav',
    '/assets/aistudio/explode_vox_02_698344cf.wav',
    '/assets/aistudio/explode_vox_03_94f6cf27.wav',
    '/assets/aistudio/explode_vox_04_00ce9231.wav',
    '/assets/aistudio/explode_vox_05_90905bc9.wav',
    '/assets/aistudio/explode_vox_06_02ab5d5b.wav',
    '/assets/aistudio/explode_vox_07_73054a76.wav',
    '/assets/aistudio/explode_vox_08_6cbaa944.wav',
    '/assets/aistudio/explode_vox_09_d4f83392.wav',
    '/assets/aistudio/explode_vox_10_a5eeca62.wav',
    '/assets/aistudio/explode_vox_11_8627dab7.wav',
  ],
  monkeyExplodeVoxUpgraded: [
    '/assets/aistudio/explode_vox_00_upgraded_80231bd9.wav',
    '/assets/aistudio/explode_vox_01_upgraded_44234571.wav',
    '/assets/aistudio/explode_vox_02_upgraded_5b4237b0.wav',
    '/assets/aistudio/explode_vox_03_upgraded_41312866.wav',
    '/assets/aistudio/explode_vox_04_upgraded_634a92a8.wav',
    '/assets/aistudio/explode_vox_05_upgraded_7c44399b.wav',
  ],
} as const;

type PoolClipKey = keyof typeof BO2_POOL_CLIPS;
type BusKind = 'music' | 'sfx' | 'vox';

interface SpatialPlayOptions {
  pos?: SpatialAudioPos;
  gain: number;
  maxDist?: number;
  reverbSend?: number;
  playbackRate?: number;
  delaySec?: number;
  offsetSec?: number;
  is2D?: boolean;
  onEnded?: () => void;
}

function clamp01(v: number): number {
  if (!Number.isFinite(v)) return 0;
  return Math.max(0, Math.min(1, v));
}

function pickRandom<T>(items: readonly T[]): T | undefined {
  if (items.length === 0) return undefined;
  return items[Math.floor(Math.random() * items.length)];
}

/**
 * Spatial BO2 Zombies Horror Audio Engine:
 * - Sub-bus mixer (Master, Music & Ambience, SFX & Weapons, Voices & Zombies, Prison Reverb)
 * - Stereo 2.35s concrete prison ConvolverNode reverb with early reflections + dark lowpass tail
 * - 2D spatial panner, distance attenuation & wall-occlusion muffling (+ boosted corridor echo)
 * - Polyphony & rate-limiting guards for 60 FPS stability in dense waves
 */
export class HorrorAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private musicBus: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private voxBus: GainNode | null = null;
  private reverbSendBus: GainNode | null = null;
  private reverbNode: ConvolverNode | null = null;
  private reverbReturnGain: GainNode | null = null;
  private ambienceDroneGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private muted = false;
  private paused = false;
  private mixer: AudioMixerSettings = { ...DEFAULT_AUDIO_MIXER };
  private listenerX = 0;
  private listenerY = 0;

  private ambienceStarted = false;
  private dripTimer = 2.5;
  private crackleTimer = 0.6;
  private horrorEventTimer = 9.0;
  private heartbeatTimer = 0.6;

  // Polyphony & rate-limit trackers (performance & anti-mud guards)
  private lastZombieStepMs = 0;
  private activeZombieSteps = 0;
  private lastZombieVocalMs = 0;
  private activeZombieVocals = 0;
  private lastImpactMs = 0;
  private lastShellMs = 0;
  private lastWallImpactMs = 0;

  // Dual streaming HTMLAudioElements (instant start without decoding long MP3s)
  private menuAudio: HTMLAudioElement | null = null;
  private menuThemeDesired = false;
  private menuFadeTimer: number | null = null;

  private ambienceAudio: HTMLAudioElement | null = null;
  private ambienceDesired = false;
  private ambienceFadeTimer: number | null = null;
  private ambienceSourceNode: MediaElementAudioSourceNode | null = null;
  private ambienceBoostGain: GainNode | null = null;
  private ambienceGainScale = 1.0;

  private iosAudioPrimed = false;
  private htmlAudioPrimed = false;

  // Decoded AudioBuffer caches
  private singleBuffers = new Map<SingleClipKey, AudioBuffer>();
  private singleInflight = new Map<SingleClipKey, Promise<AudioBuffer | null>>();
  private clipTrimOffsets = new Map<SingleClipKey, number>();
  private poolBuffers = new Map<PoolClipKey, AudioBuffer[]>();
  private decodeStarted = false;
  private criticalDecodePromise: Promise<void> | null = null;

  private activeRoundSource: AudioBufferSourceNode | null = null;
  private activeRoundGain: GainNode | null = null;
  private roundPlayNonce = 0;

  private activePerkJingleSource: AudioBufferSourceNode | null = null;
  private activePerkJingleGain: GainNode | null = null;
  private perkJingleNonce = 0;

  // Continuous Electric Trap loop nodes
  private trapHumGain: GainNode | null = null;
  private trapHumOscA: OscillatorNode | null = null;
  private trapHumOscB: OscillatorNode | null = null;
  private trapNoiseSrc: AudioBufferSourceNode | null = null;
  private trapPanner: StereoPannerNode | null = null;
  private trapOcclFilter: BiquadFilterNode | null = null;
  private trapSparkTimer = 0;

  // Active Brownout & Monkey Bomb loops
  private brownoutLoopSrc: AudioBufferSourceNode | null = null;
  private brownoutLoopGain: GainNode | null = null;
  private activeMonkeySongs = new Map<number, AudioBufferSourceNode[]>();

  constructor() {
    this.loadMixerSettings();
    this.initStreamingElements();
  }

  private loadMixerSettings(): void {
    try {
      if (typeof localStorage === 'undefined') return;
      const currentRaw = localStorage.getItem(MIXER_STORAGE_KEY);
      const legacyRaw = currentRaw ? null : localStorage.getItem(LEGACY_MIXER_STORAGE_KEY);
      const raw = currentRaw ?? legacyRaw;
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<AudioMixerSettings>;
      this.mixer = {
        master: typeof parsed.master === 'number' ? clamp01(parsed.master) : DEFAULT_AUDIO_MIXER.master,
        music: typeof parsed.music === 'number' ? clamp01(parsed.music) : DEFAULT_AUDIO_MIXER.music,
        sfx: typeof parsed.sfx === 'number' ? clamp01(parsed.sfx) : DEFAULT_AUDIO_MIXER.sfx,
        vox: typeof parsed.vox === 'number' ? clamp01(parsed.vox) : DEFAULT_AUDIO_MIXER.vox,
        reverb: typeof parsed.reverb === 'number' ? clamp01(parsed.reverb) : DEFAULT_AUDIO_MIXER.reverb,
      };
      if (legacyRaw) {
        localStorage.setItem(MIXER_STORAGE_KEY, JSON.stringify(this.mixer));
      }
    } catch {
      this.mixer = { ...DEFAULT_AUDIO_MIXER };
    }
  }

  private saveMixerSettings(): void {
    try {
      if (typeof localStorage === 'undefined') return;
      localStorage.setItem(MIXER_STORAGE_KEY, JSON.stringify(this.mixer));
    } catch {
      // ignore storage errors
    }
  }

  public getMixerSettings(): AudioMixerSettings {
    return { ...this.mixer };
  }

  public setMixerSettings(partial: Partial<AudioMixerSettings>): void {
    this.mixer = {
      master: partial.master !== undefined ? clamp01(partial.master) : this.mixer.master,
      music: partial.music !== undefined ? clamp01(partial.music) : this.mixer.music,
      sfx: partial.sfx !== undefined ? clamp01(partial.sfx) : this.mixer.sfx,
      vox: partial.vox !== undefined ? clamp01(partial.vox) : this.mixer.vox,
      reverb: partial.reverb !== undefined ? clamp01(partial.reverb) : this.mixer.reverb,
    };
    this.saveMixerSettings();
    this.applyMixerGains();
  }

  public resetMixerSettings(): void {
    this.mixer = { ...DEFAULT_AUDIO_MIXER };
    this.saveMixerSettings();
    this.applyMixerGains();
  }

  public setListenerPosition(x: number, y: number): void {
    this.listenerX = x;
    this.listenerY = y;
  }

  private applyMixerGains(): void {
    if (this.ctx) {
      const t = this.ctx.currentTime;
      if (this.masterGain) {
        this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.mixer.master, t, 0.03);
      }
      if (this.musicBus) {
        this.musicBus.gain.setTargetAtTime(this.mixer.music, t, 0.04);
      }
      if (this.sfxBus) {
        this.sfxBus.gain.setTargetAtTime(this.mixer.sfx, t, 0.04);
      }
      if (this.voxBus) {
        this.voxBus.gain.setTargetAtTime(this.mixer.vox, t, 0.04);
      }
      if (this.reverbReturnGain) {
        this.reverbReturnGain.gain.setTargetAtTime(this.mixer.reverb * 0.65, t, 0.04);
      }
      if (this.ambienceDroneGain) {
        this.ambienceDroneGain.gain.setTargetAtTime(
          this.paused ? 0.015 : 0.045 * this.mixer.music,
          t,
          0.12
        );
      }
    }

    if (this.menuAudio) {
      this.menuAudio.muted = this.muted;
      if (this.menuFadeTimer === null) {
        this.menuAudio.volume = clamp01(MENU_THEME_BASE_VOL * this.mixer.master * this.mixer.music);
      }
    }
    if (this.ambienceAudio) {
      this.ambienceAudio.muted = this.muted;
      const duck = this.paused ? 0.25 : 1.0;
      if (this.ambienceSourceNode && this.ambienceBoostGain && this.ctx) {
        this.ambienceAudio.volume = 1.0;
        this.ambienceBoostGain.gain.setTargetAtTime(
          AMBIENCE_BOOST_NOMINAL * duck * this.ambienceGainScale,
          this.ctx.currentTime,
          0.06
        );
      } else if (this.ambienceFadeTimer === null) {
        this.ambienceAudio.volume = clamp01(
          AMBIENCE_BASE_VOL * this.mixer.master * this.mixer.music * duck * this.ambienceGainScale
        );
      }
    }
  }

  private initStreamingElements(): void {
    if (typeof Audio === 'undefined') return;

    const menuEl = new Audio(MENU_THEME_URL);
    menuEl.loop = true;
    menuEl.preload = 'auto';
    menuEl.muted = this.muted;
    menuEl.volume = clamp01(MENU_THEME_BASE_VOL * this.mixer.master * this.mixer.music);
    this.menuAudio = menuEl;

    const ambEl = new Audio(AMBIENCE_STREAM_URL);
    ambEl.loop = true;
    ambEl.preload = 'metadata';
    ambEl.muted = this.muted;
    ambEl.volume = clamp01(AMBIENCE_BASE_VOL * this.mixer.master * this.mixer.music);
    this.ambienceAudio = ambEl;
  }

  private clearMenuFade(): void {
    if (this.menuFadeTimer !== null) {
      window.clearInterval(this.menuFadeTimer);
      this.menuFadeTimer = null;
    }
  }

  private clearAmbienceFade(): void {
    if (this.ambienceFadeTimer !== null) {
      window.clearInterval(this.ambienceFadeTimer);
      this.ambienceFadeTimer = null;
    }
  }

  /** Starts or resumes the iconic Black Ops Zombies Main Menu Theme */
  public startMenuTheme(): void {
    this.menuThemeDesired = true;
    if (!this.menuAudio) return;
    this.clearMenuFade();
    this.menuAudio.muted = this.muted;
    this.menuAudio.volume = clamp01(MENU_THEME_BASE_VOL * this.mixer.master * this.mixer.music);
    if (this.menuAudio.paused) {
      this.menuAudio.play().catch(() => {
        // Browser blocked autoplay prior to first user gesture
      });
    }
  }

  /** Smoothly fades out and pauses the Main Menu Theme when entering gameplay */
  public stopMenuTheme(fadeSeconds = 0.85): void {
    this.menuThemeDesired = false;
    if (!this.menuAudio) return;
    this.clearMenuFade();
    if (this.menuAudio.paused) return;

    const el = this.menuAudio;
    const startVol = el.volume;
    const steps = Math.max(1, Math.round((fadeSeconds * 1000) / 30));
    let step = 0;

    this.menuFadeTimer = window.setInterval(() => {
      step += 1;
      const frac = Math.max(0, 1 - step / steps);
      el.volume = startVol * frac;
      if (step >= steps) {
        this.clearMenuFade();
        el.pause();
        el.currentTime = 0;
        el.volume = clamp01(MENU_THEME_BASE_VOL * this.mixer.master * this.mixer.music);
      }
    }, 30);
  }

  /** Starts looping the official Nacht Der Untoten horror ambience track */
  public startGameAmbience(): void {
    this.ambienceDesired = true;
    if (!this.ambienceAudio) return;
    this.clearAmbienceFade();
    this.ambienceAudio.muted = this.muted;
    this.ambienceGainScale = 0;

    if (this.ambienceSourceNode && this.ambienceBoostGain && this.ctx) {
      this.ambienceAudio.volume = 1.0;
      this.ambienceBoostGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.02);
    } else {
      this.ambienceAudio.volume = 0;
    }

    if (this.ambienceAudio.paused) {
      this.ambienceAudio.play().catch(() => {});
    }

    let step = 0;
    const steps = 20;
    this.ambienceFadeTimer = window.setInterval(() => {
      step += 1;
      if (!this.ambienceAudio) {
        this.clearAmbienceFade();
        return;
      }
      this.ambienceGainScale = Math.min(1, step / steps);
      const duck = this.paused ? 0.25 : 1.0;
      if (this.ambienceSourceNode && this.ambienceBoostGain && this.ctx) {
        this.ambienceAudio.volume = 1.0;
        this.ambienceBoostGain.gain.setTargetAtTime(
          AMBIENCE_BOOST_NOMINAL * duck * this.ambienceGainScale,
          this.ctx.currentTime,
          0.03
        );
      } else {
        this.ambienceAudio.volume = clamp01(
          AMBIENCE_BASE_VOL * this.mixer.master * this.mixer.music * duck * this.ambienceGainScale
        );
      }
      if (step >= steps) {
        this.clearAmbienceFade();
        this.ambienceGainScale = 1.0;
        this.applyMixerGains();
      }
    }, 35);
  }

  /** Smoothly fades out the looping gameplay horror ambience */
  public stopGameAmbience(fadeSeconds = 0.6): void {
    this.ambienceDesired = false;
    if (!this.ambienceAudio) return;
    this.clearAmbienceFade();
    if (this.ambienceAudio.paused) {
      this.ambienceGainScale = 1.0;
      return;
    }

    const el = this.ambienceAudio;
    const startScale = this.ambienceGainScale;
    const startFallbackVol = el.volume;
    const steps = Math.max(1, Math.round((fadeSeconds * 1000) / 30));
    let step = 0;

    this.ambienceFadeTimer = window.setInterval(() => {
      step += 1;
      const frac = Math.max(0, 1 - step / steps);
      this.ambienceGainScale = startScale * frac;
      if (this.ambienceSourceNode && this.ambienceBoostGain && this.ctx) {
        const duck = this.paused ? 0.25 : 1.0;
        this.ambienceBoostGain.gain.setTargetAtTime(
          AMBIENCE_BOOST_NOMINAL * duck * this.ambienceGainScale,
          this.ctx.currentTime,
          0.02
        );
      } else {
        el.volume = startFallbackVol * frac;
      }
      if (step >= steps) {
        this.clearAmbienceFade();
        el.pause();
        el.currentTime = 0;
        this.ambienceGainScale = 1.0;
        this.applyMixerGains();
      }
    }, 30);
  }

  public destroy(): void {
    this.clearMenuFade();
    this.clearAmbienceFade();
    this.stopActiveRoundAudio();
    this.stopElectricTrapAudio();
    this.setBrownoutLoop(false);
    this.stopAllMonkeyAudio();
    this.ambienceSourceNode = null;
    this.ambienceBoostGain = null;
    if (this.menuAudio) {
      this.menuAudio.pause();
      this.menuAudio.src = '';
      this.menuAudio = null;
    }
    if (this.ambienceAudio) {
      this.ambienceAudio.pause();
      this.ambienceAudio.src = '';
      this.ambienceAudio = null;
    }
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }

  /** Exact duration (seconds) of the new BO2 round-end audio clip */
  public getRoundEndDuration(): number {
    const buf = this.singleBuffers.get('roundOver');
    return buf ? buf.duration : 9.21;
  }

  /** Exact duration (seconds) of the new BO2 round-start audio clip */
  public getRoundStartDuration(): number {
    const buf = this.singleBuffers.get('roundStart');
    return buf ? buf.duration : 14.02;
  }

  private computeTrimOffset(buf: AudioBuffer, threshold = 0.04): number {
    const ch0 = buf.getChannelData(0);
    for (let i = 0; i < ch0.length; i++) {
      if (Math.abs(ch0[i]) >= threshold) {
        return Math.max(0, i / buf.sampleRate - 0.004);
      }
    }
    return 0;
  }

  private async fetchAndDecode(ctx: AudioContext, url: string): Promise<AudioBuffer | null> {
    try {
      const res = await fetch(url);
      if (!res.ok) return null;
      const arr = await res.arrayBuffer();
      return await ctx.decodeAudioData(arr);
    } catch {
      return null;
    }
  }

  private async loadSingleClipNow(key: SingleClipKey): Promise<AudioBuffer | null> {
    const cached = this.singleBuffers.get(key);
    if (cached) return cached;
    if (!this.ctx || typeof fetch === 'undefined') return null;

    const inflight = this.singleInflight.get(key);
    if (inflight) return inflight;

    const ctx = this.ctx;
    const promise = this.fetchAndDecode(ctx, BO2_SINGLE_CLIPS[key]).then((buf) => {
      this.singleInflight.delete(key);
      if (buf) {
        this.singleBuffers.set(key, buf);
        this.clipTrimOffsets.set(key, this.computeTrimOffset(buf));
      }
      return buf;
    });
    this.singleInflight.set(key, promise);
    return promise;
  }

  private startDecodeAllClips(): void {
    if (this.decodeStarted || !this.ctx || typeof fetch === 'undefined') return;
    this.decodeStarted = true;
    const ctx = this.ctx;

    const loadSingle = async (key: SingleClipKey): Promise<void> => {
      await this.loadSingleClipNow(key);
    };

    const loadPool = async (key: PoolClipKey): Promise<void> => {
      const urls = BO2_POOL_CLIPS[key];
      const decoded = await Promise.all(urls.map((u) => this.fetchAndDecode(ctx, u)));
      const valid = decoded.filter((b): b is AudioBuffer => b !== null);
      if (valid.length > 0) this.poolBuffers.set(key, valid);
    };

    // Phase 1: Critical combat, round, weapon, step, barricade & powerup clips first
    const criticalSingles: SingleClipKey[] = [
      'roundStart',
      'roundOver',
      'an94Shot',
      'hamrShot',
      'raygunShot',
      'raygunExp',
      'papShot',
      'dryfireRifle',
      'dryfireLmg',
      'dryfirePistol',
      'an94Magout',
      'an94Magin',
      'an94Charge',
      'hamrOpen',
      'hamrBoxout',
      'hamrMagin',
      'hamrBolt',
      'raygunReloadOpen',
      'raygunReloadOut',
      'raygunReloadIn',
      'raygunReloadClose',
      'barricadeRepair',
      'powerupSpawn',
      'powerupGrab',
      'powerupMaxAmmo',
      'powerupInstaKill',
      'powerupNuke',
      'powerupNukeFlash',
      'powerupCarpenterEnd',
      'voxMaxAmmo',
      'voxInstaKill',
      'voxDoublePoints',
      'voxNuke',
      'voxCarpenter',
      'wallBuy',
      'purchaseAccept',
      'purchaseDeny',
      'raygunStinger',
      'perkDispense',
      'perkOpen',
      'perkSwallow',
      'papInsert',
      'papUpgrade',
      'papReady',
      'papDeny',
      'heartbeat',
      'gameover',
      'laughter',
      'tacticalPing',
      'energyBuildUp',
      'energyPulsing',
      'energyHum',
      'generatorHum',
    ];

    const criticalPools: PoolClipKey[] = [
      'plrSteps',
      'zmbSteps',
      'zmbSlowSteps',
      'bruteSteps',
      'barricadeSlam',
      'barricadeSnap',
      'fleshHit',
      'headshot',
      'headpop',
      'gib',
      'concreteImpact',
      'metalImpact',
      'ricochet',
      'shellConcrete',
      'zmbSwing',
      'zmbSwipe',
      'plrHurt',
      'customExplosion',
    ];

    this.criticalDecodePromise = Promise.allSettled([
      ...criticalSingles.map((k) => loadSingle(k)),
      ...criticalPools.map((k) => loadPool(k)),
    ]).then(() => {
      // Phase 2: Secondary pools & zombie vocals decoded asynchronously right after
      const secondarySingles: SingleClipKey[] = [
        'dogStart',
        'dogEnd',
        'victoryTheme',
        'perkJingleQuickRevive',
        'perkJingleJuggernog',
        'perkJingleSpeedCola',
        'perkJingleDoubleTap',
        'perkJingleStaminUp',
        'perkJingleElectricCherry',
        'perkJinglePhdFlopper',
        'monkeyRatchet',
        'monkeyCymbalMono',
        'monkeyCymbalStereo',
        'monkeyDubstep',
        'monkeyScream',
        'monkeyScreamUpgraded',
        'voxDogStart',
        'voxFireSale',
        'voxMagicBox',
        'mysteryBox',
        'papHumLoop',
        'perkBelch',
        'perkHumLoop',
        'powerupLoop',
        'powerupDblOff',
      ];
      const secondaryPools: PoolClipKey[] = [
        'zmbAmb',
        'zmbAttack',
        'zmbBehind',
        'zmbDeath',
        'zmbSprint',
        'zmbTaunt',
        'zmbElec',
        'bodyfall',
        'metalStress',
        'distantScream',
        'monkeySong',
        'monkeyLand',
        'monkeyThrow',
        'monkeyThrowUpgraded',
        'monkeyRaiseVox',
        'monkeyRaiseVoxUpgraded',
        'monkeyExplodeVox',
        'monkeyExplodeVoxUpgraded',
      ];
      void Promise.allSettled([
        ...secondarySingles.map((k) => loadSingle(k)),
        ...secondaryPools.map((k) => loadPool(k)),
      ]);
    });
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(m: boolean): void {
    this.muted = m;
    this.applyMixerGains();
    if (!m && this.menuThemeDesired && this.menuAudio && this.menuAudio.paused) {
      this.menuAudio.play().catch(() => {});
    }
    if (!m && this.ambienceDesired && this.ambienceAudio && this.ambienceAudio.paused) {
      this.ambienceAudio.play().catch(() => {});
    }
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  private ensureContext(): AudioContext | null {
    if (this.ctx) return this.ctx;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    const ctx = new AudioCtx();
    this.ctx = ctx;

    // Soft master limiter protects ears during intense multi-zombie + LMG + Nuke bursts
    this.compressor = ctx.createDynamicsCompressor();
    this.compressor.threshold.value = -9;
    this.compressor.knee.value = 12;
    this.compressor.ratio.value = 6;
    this.compressor.attack.value = 0.003;
    this.compressor.release.value = 0.14;

    this.masterGain = ctx.createGain();
    this.masterGain.gain.value = this.muted ? 0 : this.mixer.master;
    this.masterGain.connect(this.compressor).connect(ctx.destination);

    this.musicBus = ctx.createGain();
    this.musicBus.gain.value = this.mixer.music;
    this.musicBus.connect(this.masterGain);

    this.sfxBus = ctx.createGain();
    this.sfxBus.gain.value = this.mixer.sfx;
    this.sfxBus.connect(this.masterGain);

    this.voxBus = ctx.createGain();
    this.voxBus.gain.value = this.mixer.vox;
    this.voxBus.connect(this.masterGain);

    // Stereo Concrete Prison Corridor Convolver Reverb
    this.reverbSendBus = ctx.createGain();
    this.reverbSendBus.gain.value = 1.0;

    this.reverbNode = ctx.createConvolver();
    this.reverbNode.buffer = this.createPrisonReverbIR(ctx, 2.35);

    const reverbFilter = ctx.createBiquadFilter();
    reverbFilter.type = 'lowpass';
    reverbFilter.frequency.value = 2600;

    this.reverbReturnGain = ctx.createGain();
    this.reverbReturnGain.gain.value = this.mixer.reverb * 0.65;

    this.reverbSendBus
      .connect(this.reverbNode)
      .connect(reverbFilter)
      .connect(this.reverbReturnGain)
      .connect(this.masterGain);

    this.noiseBuffer = this.createNoiseBuffer(ctx, 2.5);

    // Route looping Nacht Der Untoten ambience through Web Audio GainNode ONCE for audible boost (>1.0)
    if (this.musicBus && this.ambienceAudio && !this.ambienceSourceNode) {
      try {
        this.ambienceSourceNode = ctx.createMediaElementSource(this.ambienceAudio);
        this.ambienceBoostGain = ctx.createGain();
        const duck = this.paused ? 0.25 : 1.0;
        this.ambienceBoostGain.gain.value = AMBIENCE_BOOST_NOMINAL * duck * this.ambienceGainScale;
        this.ambienceSourceNode.connect(this.ambienceBoostGain).connect(this.musicBus);
        this.ambienceAudio.volume = 1.0;
      } catch {
        this.ambienceSourceNode = null;
        this.ambienceBoostGain = null;
      }
    }

    return ctx;
  }

  private primeHtmlAudioElement(el: HTMLAudioElement | null, isDesired: () => boolean): void {
    if (!el || !el.paused) return;
    if (isDesired()) {
      el.muted = this.muted;
      el.play().catch(() => {});
      return;
    }
    el.muted = true;
    const playPromise = el.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise
        .then(() => {
          if (!isDesired()) {
            el.pause();
            el.currentTime = 0;
          }
          el.muted = this.muted;
        })
        .catch(() => {
          el.muted = this.muted;
        });
    } else {
      el.muted = this.muted;
    }
  }

  public unlock(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    // Synchronously resume inside user gesture for iOS Safari / Android Chrome
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    // Play a 1-sample silent buffer once so iOS Safari reliably unmutes Web Audio
    if (!this.iosAudioPrimed) {
      this.iosAudioPrimed = true;
      try {
        const silentBuf = ctx.createBuffer(1, 1, 22050);
        const silentSrc = ctx.createBufferSource();
        silentSrc.buffer = silentBuf;
        silentSrc.connect(ctx.destination);
        silentSrc.start(0);
      } catch {
        // Ignore if context cannot start yet
      }
    }

    // Resume desired streaming audio or silently prime paused HTMLAudioElements on gesture
    if (this.menuThemeDesired && this.menuAudio && this.menuAudio.paused) {
      this.menuAudio.muted = this.muted;
      this.menuAudio.play().catch(() => {});
    }
    if (this.ambienceDesired && this.ambienceAudio && this.ambienceAudio.paused) {
      this.ambienceAudio.muted = this.muted;
      this.ambienceAudio.play().catch(() => {});
    }
    if (!this.htmlAudioPrimed) {
      this.htmlAudioPrimed = true;
      if (this.menuAudio && !this.menuThemeDesired) {
        this.primeHtmlAudioElement(this.menuAudio, () => this.menuThemeDesired);
      }
      if (this.ambienceAudio && !this.ambienceDesired) {
        this.primeHtmlAudioElement(this.ambienceAudio, () => this.ambienceDesired);
      }
    }

    this.startDecodeAllClips();
    if (!this.ambienceStarted) {
      this.startPrisonAmbience();
    }
    this.applyMixerGains();
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
    if (paused) {
      this.stopElectricTrapAudio();
      this.setBrownoutLoop(false);
    }
    if (this.ctx && this.activeRoundGain) {
      this.activeRoundGain.gain.setTargetAtTime(paused ? 0.18 : 0.92, this.ctx.currentTime, 0.12);
    }
    if (this.ctx && this.activePerkJingleGain) {
      this.activePerkJingleGain.gain.setTargetAtTime(paused ? 0.16 : 0.78, this.ctx.currentTime, 0.12);
    }
    this.applyMixerGains();
  }

  /**
   * Generates a dark, cavernous concrete cellblock impulse response:
   * crisp early metallic/stone reflections (18-95 ms) + decaying stereo diffuse tail.
   */
  private createPrisonReverbIR(ctx: AudioContext, durationSec: number): AudioBuffer {
    const sr = ctx.sampleRate;
    const length = Math.floor(sr * durationSec);
    const ir = ctx.createBuffer(2, length, sr);

    const earlyMs = [18, 29, 43, 61, 79, 97];
    for (let ch = 0; ch < 2; ch++) {
      const data = ir.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < length; i++) {
        const t = i / sr;
        const env = Math.exp(-t * 2.15) * (0.42 + 0.58 * Math.exp(-t * 6.5));
        const white = Math.random() * 2 - 1;
        // Progressive high-frequency absorption as concrete corridor tail decays
        const damp = Math.max(0.18, 0.72 - t * 0.25);
        lp = lp + (white - lp) * damp;
        data[i] = lp * env * 0.55;
      }
      for (let e = 0; e < earlyMs.length; e++) {
        const idx = Math.floor(((earlyMs[e] + ch * 5) / 1000) * sr);
        if (idx < length) {
          const sign = (e + ch) % 2 === 0 ? 1 : -1;
          data[idx] += sign * (0.48 - e * 0.055);
        }
      }
    }
    return ir;
  }

  private createNoiseBuffer(ctx: AudioContext, durationSec: number): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * durationSec);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  private getBusNode(bus: BusKind): GainNode | null {
    if (bus === 'music') return this.musicBus;
    if (bus === 'vox') return this.voxBus;
    return this.sfxBus;
  }

  private playBuffer(
    buffer: AudioBuffer,
    bus: BusKind,
    opts: SpatialPlayOptions
  ): AudioBufferSourceNode | null {
    if (!this.ctx || !this.masterGain) return null;
    const busNode = this.getBusNode(bus);
    if (!busNode) return null;

    const maxDist = opts.maxDist ?? 980;
    let att = 1.0;
    let pan = 0;
    let occluded = false;

    if (opts.pos && !opts.is2D) {
      const dx = opts.pos.x - this.listenerX;
      const dy = opts.pos.y - this.listenerY;
      const dist = Math.hypot(dx, dy);
      if (dist >= maxDist) {
        opts.onEnded?.();
        return null;
      }
      att = Math.pow(Math.max(0, 1 - dist / maxDist), 1.65);
      pan = Math.max(-0.92, Math.min(0.92, dx / 480));
      occluded = Boolean(opts.pos.occluded);
    }

    const ctx = this.ctx;
    const startTime = ctx.currentTime + (opts.delaySec ?? 0);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    if (opts.playbackRate !== undefined) {
      src.playbackRate.value = opts.playbackRate;
    }

    const dryGain = ctx.createGain();
    dryGain.gain.value = opts.gain * att * (occluded ? 0.72 : 1.0);

    let lastDryNode: AudioNode = src;
    if (occluded) {
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 780;
      lp.Q.value = 0.9;
      lastDryNode.connect(lp);
      lastDryNode = lp;
    }

    if (Math.abs(pan) > 0.02 && typeof ctx.createStereoPanner === 'function') {
      const panner = ctx.createStereoPanner();
      panner.pan.value = pan;
      lastDryNode.connect(panner);
      lastDryNode = panner;
    }

    lastDryNode.connect(dryGain).connect(busNode);

    // Distance- & occlusion-scaled prison reverb send
    const baseRev = opts.reverbSend ?? 0;
    const distNorm =
      opts.pos && !opts.is2D
        ? Math.min(1, Math.hypot(opts.pos.x - this.listenerX, opts.pos.y - this.listenerY) / maxDist)
        : 0;
    const wetAmount = Math.min(
      1.0,
      baseRev + (occluded ? 0.25 : 0) + (opts.pos && !opts.is2D ? distNorm * 0.45 : 0)
    );
    if (this.reverbSendBus && wetAmount > 0.01) {
      const wetGain = ctx.createGain();
      wetGain.gain.value = opts.gain * att * wetAmount;
      lastDryNode.connect(wetGain).connect(this.reverbSendBus);
    }

    if (opts.onEnded) {
      src.onended = opts.onEnded;
    }
    const rawOffset = opts.offsetSec ?? 0;
    const safeOffset = Math.max(0, Math.min(Math.max(0, buffer.duration - 0.02), rawOffset));
    src.start(startTime, safeOffset);
    return src;
  }

  private playTrimmedSingle(
    key: SingleClipKey,
    bus: BusKind,
    opts: SpatialPlayOptions
  ): AudioBufferSourceNode | null {
    const buf = this.singleBuffers.get(key);
    if (!buf) {
      opts.onEnded?.();
      return null;
    }
    const offsetSec = this.clipTrimOffsets.get(key) ?? 0;
    return this.playBuffer(buf, bus, { ...opts, offsetSec });
  }

  private playPool(
    poolKey: PoolClipKey,
    bus: BusKind,
    opts: SpatialPlayOptions
  ): AudioBufferSourceNode | null {
    const pool = this.poolBuffers.get(poolKey);
    const buf = pool ? pickRandom(pool) : undefined;
    if (!buf) {
      opts.onEnded?.();
      return null;
    }
    return this.playBuffer(buf, bus, opts);
  }

  private startPrisonAmbience(): void {
    if (!this.ctx || !this.musicBus || !this.noiseBuffer) return;
    this.ambienceStarted = true;

    // Subtle dark sub-frequency ventilation hum blended underneath Nacht Der Untoten Ambience
    this.ambienceDroneGain = this.ctx.createGain();
    this.ambienceDroneGain.gain.value = 0.045 * this.mixer.music;
    this.ambienceDroneGain.connect(this.musicBus);

    const drone1 = this.ctx.createOscillator();
    drone1.type = 'sawtooth';
    drone1.frequency.value = 44;
    const droneFilter = this.ctx.createBiquadFilter();
    droneFilter.type = 'lowpass';
    droneFilter.frequency.value = 95;
    const d1Gain = this.ctx.createGain();
    d1Gain.gain.value = 0.28;
    drone1.connect(droneFilter).connect(d1Gain).connect(this.ambienceDroneGain);
    drone1.start();

    const drone2 = this.ctx.createOscillator();
    drone2.type = 'sine';
    drone2.frequency.value = 58.2;
    const d2Gain = this.ctx.createGain();
    d2Gain.gain.value = 0.2;
    drone2.connect(d2Gain).connect(this.ambienceDroneGain);
    drone2.start();
  }

  /** Schedules atmospheric water drips, barrel fire crackles, and echoing prison horror events */
  public updateAmbience(dt: number, active: boolean): void {
    if (!active || !this.ctx || !this.sfxBus || this.muted) return;

    this.dripTimer -= dt;
    if (this.dripTimer <= 0) {
      this.dripTimer = 4.2 + Math.random() * 6.5;
      this.playWaterDrip();
    }

    this.crackleTimer -= dt;
    if (this.crackleTimer <= 0) {
      this.crackleTimer = 0.4 + Math.random() * 1.2;
      this.playFireCrackle();
    }

    this.horrorEventTimer -= dt;
    if (this.horrorEventTimer <= 0) {
      this.horrorEventTimer = 11 + Math.random() * 12;
      const offsetX = (Math.random() < 0.5 ? -1 : 1) * (280 + Math.random() * 340);
      const offsetY = (Math.random() - 0.5) * 420;
      const pos: SpatialAudioPos = {
        x: this.listenerX + offsetX,
        y: this.listenerY + offsetY,
        occluded: true,
      };
      if (Math.random() < 0.62) {
        this.playPool('metalStress', 'sfx', {
          pos,
          gain: 0.24,
          maxDist: 1050,
          reverbSend: 0.72,
          playbackRate: 0.92 + Math.random() * 0.14,
        });
      } else {
        this.playPool('distantScream', 'vox', {
          pos,
          gain: 0.18,
          maxDist: 1050,
          reverbSend: 0.75,
          playbackRate: 0.9 + Math.random() * 0.16,
        });
      }
    }
  }

  public updateLowHealthHeartbeat(dt: number, hpRatio: number, active: boolean): void {
    if (!active || !this.ctx || !this.sfxBus || this.muted || hpRatio >= 0.35) {
      this.heartbeatTimer = 0.15;
      return;
    }
    this.heartbeatTimer -= dt;
    if (this.heartbeatTimer <= 0) {
      const clamped = Math.max(0.05, Math.min(0.35, hpRatio));
      this.heartbeatTimer = 0.44 + (clamped / 0.35) * 0.48;
      const hb = this.singleBuffers.get('heartbeat');
      if (hb) {
        this.playBuffer(hb, 'sfx', {
          gain: 0.45 + (1 - clamped / 0.35) * 0.32,
          reverbSend: 0.12,
          is2D: true,
        });
      }
    }
  }

  private playFireCrackle(): void {
    if (!this.ctx || !this.sfxBus || !this.noiseBuffer) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.value = 2600 + Math.random() * 2400;
    hp.Q.value = 2.4;
    const g = this.ctx.createGain();
    const peak = 0.012 + Math.random() * 0.018;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.028 + Math.random() * 0.025);
    src.connect(hp).connect(g).connect(this.sfxBus);
    src.start(t, Math.random() * 1.5, 0.06);
  }

  private playWaterDrip(): void {
    if (!this.ctx || !this.sfxBus) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    const base = 780 + Math.random() * 420;
    osc.frequency.setValueAtTime(base, t);
    osc.frequency.exponentialRampToValueAtTime(base * 1.9, t + 0.055);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.028, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
    osc.connect(g).connect(this.sfxBus);
    if (this.reverbSendBus) {
      const wet = this.ctx.createGain();
      wet.gain.value = 0.55;
      g.connect(wet).connect(this.reverbSendBus);
    }
    osc.start(t);
    osc.stop(t + 0.15);
  }

  public playGunshot(weaponId: WeaponId, isPackAPunched = false): void {
    if (!this.ctx || !this.sfxBus || !this.noiseBuffer) return;

    const rate = 0.97 + Math.random() * 0.06;
    if (weaponId === 'M1911') {
      if (isPackAPunched) {
        // Mustang & Sally: staggered dual explosive grenade pistols
        const exp = this.singleBuffers.get('raygunExp');
        const pap = this.singleBuffers.get('papShot');
        for (const delay of [0, 0.042]) {
          if (exp) {
            this.playBuffer(exp, 'sfx', {
              gain: 0.56,
              reverbSend: 0.34,
              playbackRate: 1.08 + Math.random() * 0.08,
              delaySec: delay,
              is2D: true,
            });
          }
          if (pap) {
            this.playBuffer(pap, 'sfx', {
              gain: 0.46,
              reverbSend: 0.24,
              playbackRate: 1.06 + Math.random() * 0.06,
              delaySec: delay,
              is2D: true,
            });
          }
          this.playWeaponPunchLayer(155, 42, 0.14, 1950, 0.28, delay);
        }
        return;
      }
      const buf = this.singleBuffers.get('an94Shot');
      if (buf) {
        this.playBuffer(buf, 'sfx', {
          gain: 0.58,
          reverbSend: 0.16,
          playbackRate: 1.38 + Math.random() * 0.07,
          is2D: true,
        });
      }
      this.playWeaponPunchLayer(245, 76, 0.065, 1750, 0.24, 0);
    } else if (weaponId === 'MP5') {
      const buf = this.singleBuffers.get('an94Shot');
      if (buf) {
        this.playBuffer(buf, 'sfx', {
          gain: 0.64,
          reverbSend: 0.14,
          playbackRate: 1.24 + Math.random() * 0.06,
          is2D: true,
        });
      }
      this.playWeaponPunchLayer(285, 92, 0.048, 2200, 0.2, 0);
    } else if (weaponId === 'REMINGTON_870') {
      const buf = this.singleBuffers.get('hamrShot');
      if (buf) {
        this.playBuffer(buf, 'sfx', {
          gain: 0.94,
          reverbSend: 0.34,
          playbackRate: 0.77 + Math.random() * 0.05,
          is2D: true,
        });
      }
      this.playWeaponPunchLayer(135, 32, 0.21, 1450, 0.42, 0);
      const pump = this.singleBuffers.get('an94Charge');
      if (pump) {
        this.playBuffer(pump, 'sfx', {
          gain: 0.28,
          reverbSend: 0.12,
          playbackRate: 1.22,
          delaySec: 0.24,
          is2D: true,
        });
      }
    } else if (weaponId === 'AN_94') {
      const buf = this.singleBuffers.get('an94Shot');
      if (buf) {
        this.playBuffer(buf, 'sfx', { gain: 0.84, reverbSend: 0.18, playbackRate: rate, is2D: true });
      }
    } else if (weaponId === 'HAMR') {
      const buf = this.singleBuffers.get('hamrShot');
      if (buf) {
        this.playBuffer(buf, 'sfx', { gain: 0.9, reverbSend: 0.22, playbackRate: rate, is2D: true });
      }
    } else if (weaponId === 'RAY_GUN') {
      const buf = this.singleBuffers.get('raygunShot');
      if (buf) {
        this.playBuffer(buf, 'sfx', { gain: 0.82, reverbSend: 0.26, playbackRate: rate, is2D: true });
      } else {
        this.playSynthRayGunShot();
      }
    } else if (weaponId === 'BLUNDERGAT') {
      const buf = this.singleBuffers.get('hamrShot');
      if (buf) {
        this.playBuffer(buf, 'sfx', {
          gain: 0.96,
          reverbSend: 0.42,
          playbackRate: 0.66 + Math.random() * 0.04,
          is2D: true,
        });
      }
      const exp = this.singleBuffers.get('raygunExp');
      if (exp) {
        this.playBuffer(exp, 'sfx', {
          gain: 0.44,
          reverbSend: 0.38,
          playbackRate: 0.82 + Math.random() * 0.05,
          is2D: true,
        });
      }
      this.playWeaponPunchLayer(96, 24, 0.29, 1180, 0.52, 0);
    }

    if (isPackAPunched) {
      const papBuf = this.singleBuffers.get('papShot');
      if (papBuf) {
        this.playBuffer(papBuf, 'sfx', {
          gain: weaponId === 'BLUNDERGAT' || weaponId === 'REMINGTON_870' ? 0.68 : 0.58,
          reverbSend: 0.24,
          playbackRate:
            weaponId === 'BLUNDERGAT'
              ? 0.82 + Math.random() * 0.04
              : weaponId === 'REMINGTON_870'
              ? 0.88 + Math.random() * 0.04
              : 0.98 + Math.random() * 0.05,
          is2D: true,
        });
      } else {
        this.playPackAPunchLaserLayer(weaponId === 'RAY_GUN');
      }
    }
  }

  private playWeaponPunchLayer(
    freqStart: number,
    freqEnd: number,
    durSec: number,
    noiseCenterHz: number,
    gainPeak: number,
    delaySec = 0
  ): void {
    if (!this.ctx || !this.sfxBus || !this.noiseBuffer) return;
    const t = this.ctx.currentTime + delaySec;

    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freqStart, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(18, freqEnd), t + durSec);
    const og = this.ctx.createGain();
    og.gain.setValueAtTime(0.0001, t);
    og.gain.linearRampToValueAtTime(gainPeak, t + 0.004);
    og.gain.exponentialRampToValueAtTime(0.0001, t + durSec);
    osc.connect(og).connect(this.sfxBus);
    osc.start(t);
    osc.stop(t + durSec + 0.015);

    const nSrc = this.ctx.createBufferSource();
    nSrc.buffer = this.noiseBuffer;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.setValueAtTime(noiseCenterHz, t);
    filt.frequency.exponentialRampToValueAtTime(Math.max(180, noiseCenterHz * 0.28), t + durSec);
    filt.Q.value = 1.1;
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.0001, t);
    ng.gain.linearRampToValueAtTime(gainPeak * 0.85, t + 0.003);
    ng.gain.exponentialRampToValueAtTime(0.0001, t + durSec * 1.12);
    nSrc.connect(filt).connect(ng).connect(this.sfxBus);
    if (this.reverbSendBus) {
      const wet = this.ctx.createGain();
      wet.gain.value = 0.22;
      ng.connect(wet).connect(this.reverbSendBus);
    }
    nSrc.start(t, Math.random() * 1.2, durSec * 1.15);
  }

  private playSynthRayGunShot(): void {
    if (!this.ctx || !this.sfxBus) return;
    const t = this.ctx.currentTime;
    const osc1 = this.ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc1.frequency.setValueAtTime(1240, t);
    osc1.frequency.exponentialRampToValueAtTime(185, t + 0.24);
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.setValueAtTime(1600, t);
    filt.frequency.exponentialRampToValueAtTime(320, t + 0.24);
    filt.Q.value = 3.2;
    const g1 = this.ctx.createGain();
    g1.gain.setValueAtTime(0.45, t);
    g1.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
    osc1.connect(filt).connect(g1).connect(this.sfxBus);
    osc1.start(t);
    osc1.stop(t + 0.27);
  }

  private playPackAPunchLaserLayer(isPlasma: boolean): void {
    if (!this.ctx || !this.sfxBus) return;
    const t = this.ctx.currentTime;
    const dur = isPlasma ? 0.17 : 0.125;
    const zap = this.ctx.createOscillator();
    zap.type = 'sawtooth';
    zap.frequency.setValueAtTime(isPlasma ? 2450 : 1920 + Math.random() * 140, t);
    zap.frequency.exponentialRampToValueAtTime(isPlasma ? 240 : 320, t + dur);
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.setValueAtTime(isPlasma ? 2600 : 2100, t);
    filt.frequency.exponentialRampToValueAtTime(460, t + dur);
    filt.Q.value = 3.4;
    const zg = this.ctx.createGain();
    zg.gain.setValueAtTime(isPlasma ? 0.24 : 0.21, t);
    zg.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    zap.connect(filt).connect(zg).connect(this.sfxBus);
    zap.start(t);
    zap.stop(t + dur + 0.015);
  }

  public playPlasmaExplosion(pos?: SpatialAudioPos): void {
    const buf = this.singleBuffers.get('raygunExp');
    if (buf) {
      this.playBuffer(buf, 'sfx', {
        pos,
        gain: 0.88,
        maxDist: 1050,
        reverbSend: 0.48,
        playbackRate: 0.96 + Math.random() * 0.08,
      });
      return;
    }
    if (!this.ctx || !this.sfxBus || !this.noiseBuffer) return;
    const t = this.ctx.currentTime;
    const sub = this.ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(125, t);
    sub.frequency.exponentialRampToValueAtTime(24, t + 0.36);
    const sg = this.ctx.createGain();
    sg.gain.setValueAtTime(0.62, t);
    sg.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
    sub.connect(sg).connect(this.sfxBus);
    sub.start(t);
    sub.stop(t + 0.4);
  }

  public playDryFire(weaponId: WeaponId = 'AN_94'): void {
    const key: SingleClipKey =
      weaponId === 'HAMR' || weaponId === 'BLUNDERGAT'
        ? 'dryfireLmg'
        : weaponId === 'RAY_GUN' || weaponId === 'M1911' || weaponId === 'MP5'
        ? 'dryfirePistol'
        : 'dryfireRifle';
    const buf = this.singleBuffers.get(key);
    if (buf) {
      this.playBuffer(buf, 'sfx', {
        gain: 0.55,
        reverbSend: 0.1,
        playbackRate: weaponId === 'BLUNDERGAT' ? 0.82 : weaponId === 'M1911' ? 1.12 : 1.0,
        is2D: true,
      });
      return;
    }
    if (!this.ctx || !this.sfxBus) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(1400, t);
    osc.frequency.exponentialRampToValueAtTime(420, t + 0.025);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.14, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.03);
    osc.connect(g).connect(this.sfxBus);
    osc.start(t);
    osc.stop(t + 0.035);
  }

  public playReloadStart(weaponId: WeaponId = 'AN_94'): void {
    if (weaponId === 'RAY_GUN') {
      const open = this.singleBuffers.get('raygunReloadOpen');
      const out = this.singleBuffers.get('raygunReloadOut');
      if (open) this.playBuffer(open, 'sfx', { gain: 0.52, reverbSend: 0.12, is2D: true });
      if (out) this.playBuffer(out, 'sfx', { gain: 0.52, reverbSend: 0.12, delaySec: 0.24, is2D: true });
      if (open || out) return;
    } else if (weaponId === 'HAMR' || weaponId === 'BLUNDERGAT') {
      const open = this.singleBuffers.get('hamrOpen');
      const out = this.singleBuffers.get('hamrBoxout');
      const rate = weaponId === 'BLUNDERGAT' ? 0.78 : 1.0;
      if (open) this.playBuffer(open, 'sfx', { gain: 0.54, reverbSend: 0.14, playbackRate: rate, is2D: true });
      if (out) this.playBuffer(out, 'sfx', { gain: 0.56, reverbSend: 0.14, playbackRate: rate, delaySec: 0.2, is2D: true });
      if (open || out) return;
    } else if (weaponId === 'REMINGTON_870') {
      const open = this.singleBuffers.get('hamrOpen');
      if (open) {
        this.playBuffer(open, 'sfx', { gain: 0.5, reverbSend: 0.14, playbackRate: 1.15, is2D: true });
        return;
      }
    } else {
      const out = this.singleBuffers.get('an94Magout');
      const rate = weaponId === 'M1911' ? 1.32 : weaponId === 'MP5' ? 1.18 : 1.0;
      if (out) {
        this.playBuffer(out, 'sfx', { gain: 0.58, reverbSend: 0.12, playbackRate: rate, is2D: true });
        return;
      }
    }

    if (!this.ctx || !this.sfxBus) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(620, t);
    osc.frequency.exponentialRampToValueAtTime(220, t + 0.06);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.22, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
    osc.connect(g).connect(this.sfxBus);
    osc.start(t);
    osc.stop(t + 0.08);
  }

  public playReloadComplete(weaponId: WeaponId = 'AN_94'): void {
    if (weaponId === 'RAY_GUN') {
      const inn = this.singleBuffers.get('raygunReloadIn');
      const close = this.singleBuffers.get('raygunReloadClose');
      if (inn) this.playBuffer(inn, 'sfx', { gain: 0.55, reverbSend: 0.14, is2D: true });
      if (close) this.playBuffer(close, 'sfx', { gain: 0.55, reverbSend: 0.14, delaySec: 0.14, is2D: true });
      if (inn || close) return;
    } else if (weaponId === 'HAMR' || weaponId === 'BLUNDERGAT') {
      const magin = this.singleBuffers.get('hamrMagin');
      const bolt = this.singleBuffers.get('hamrBolt');
      const rate = weaponId === 'BLUNDERGAT' ? 0.76 : 1.0;
      if (magin) this.playBuffer(magin, 'sfx', { gain: 0.58, reverbSend: 0.16, playbackRate: rate, is2D: true });
      if (bolt) this.playBuffer(bolt, 'sfx', { gain: 0.62, reverbSend: 0.16, playbackRate: rate, delaySec: 0.16, is2D: true });
      if (magin || bolt) return;
    } else if (weaponId === 'REMINGTON_870') {
      const magin = this.singleBuffers.get('hamrMagin');
      const bolt = this.singleBuffers.get('hamrBolt');
      if (magin) this.playBuffer(magin, 'sfx', { gain: 0.52, reverbSend: 0.14, playbackRate: 1.15, is2D: true });
      if (bolt) this.playBuffer(bolt, 'sfx', { gain: 0.6, reverbSend: 0.16, playbackRate: 1.22, delaySec: 0.14, is2D: true });
      if (magin || bolt) return;
    } else {
      const magin = this.singleBuffers.get('an94Magin');
      const charge = this.singleBuffers.get('an94Charge');
      const rate = weaponId === 'M1911' ? 1.3 : weaponId === 'MP5' ? 1.18 : 1.0;
      if (magin) this.playBuffer(magin, 'sfx', { gain: 0.58, reverbSend: 0.14, playbackRate: rate, is2D: true });
      if (charge) {
        this.playBuffer(charge, 'sfx', {
          gain: 0.54,
          reverbSend: 0.14,
          playbackRate: rate,
          delaySec: weaponId === 'M1911' ? 0.09 : 0.12,
          is2D: true,
        });
      }
      if (magin || charge) return;
    }

    if (!this.ctx || !this.sfxBus) return;
    const t = this.ctx.currentTime;
    for (const [offset, freq] of [
      [0, 480],
      [0.075, 860],
    ]) {
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, t + offset);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.45, t + offset + 0.045);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.22, t + offset);
      g.gain.exponentialRampToValueAtTime(0.001, t + offset + 0.055);
      osc.connect(g).connect(this.sfxBus);
      osc.start(t + offset);
      osc.stop(t + offset + 0.06);
    }
  }

  public playFleshHit(gibbed = false, isCritical = false, pos?: SpatialAudioPos): void {
    const now = performance.now();
    if (!gibbed && !isCritical && now - this.lastImpactMs < 40) return;
    this.lastImpactMs = now;

    if (isCritical) {
      this.playPool('headshot', 'sfx', {
        pos,
        gain: 0.55,
        maxDist: 920,
        reverbSend: 0.25,
        playbackRate: 0.96 + Math.random() * 0.08,
      });
    }

    if (gibbed) {
      this.playPool('gib', 'sfx', {
        pos,
        gain: 0.62,
        maxDist: 920,
        reverbSend: 0.34,
        playbackRate: 0.94 + Math.random() * 0.12,
      });
      if (isCritical) {
        this.playPool('headpop', 'sfx', { pos, gain: 0.52, maxDist: 920, reverbSend: 0.28 });
      } else {
        this.playPool('bodyfall', 'sfx', { pos, gain: 0.4, maxDist: 860, reverbSend: 0.36, delaySec: 0.12 });
      }
      return;
    }

    const played = this.playPool('fleshHit', 'sfx', {
      pos,
      gain: 0.44,
      maxDist: 900,
      reverbSend: 0.18,
      playbackRate: 0.94 + Math.random() * 0.14,
    });
    if (!played && this.ctx && this.sfxBus && this.noiseBuffer) {
      const t = this.ctx.currentTime;
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(540, t);
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.2, t);
      ng.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
      noise.connect(lp).connect(ng).connect(this.sfxBus);
      noise.start(t);
      noise.stop(t + 0.08);
    }
  }

  public playWallImpact(isMetal = false, pos?: SpatialAudioPos): void {
    const now = performance.now();
    if (now - this.lastWallImpactMs < 48) return;
    this.lastWallImpactMs = now;

    this.playPool(isMetal ? 'metalImpact' : 'concreteImpact', 'sfx', {
      pos,
      gain: 0.34,
      maxDist: 860,
      reverbSend: 0.32,
      playbackRate: 0.93 + Math.random() * 0.14,
    });

    if (Math.random() < 0.22) {
      this.playPool('ricochet', 'sfx', {
        pos,
        gain: 0.22,
        maxDist: 900,
        reverbSend: 0.44,
        playbackRate: 0.92 + Math.random() * 0.18,
      });
    }
  }

  public playShellBounce(pos?: SpatialAudioPos): void {
    const now = performance.now();
    if (now - this.lastShellMs < 95) return;
    this.lastShellMs = now;
    this.playPool('shellConcrete', 'sfx', {
      pos,
      gain: 0.14,
      maxDist: 420,
      reverbSend: 0.22,
      playbackRate: 0.95 + Math.random() * 0.12,
    });
  }

  public playPlayerStep(): void {
    this.playPool('plrSteps', 'sfx', {
      gain: 0.26,
      reverbSend: 0.22,
      playbackRate: 0.94 + Math.random() * 0.12,
      is2D: true,
    });
  }

  public playZombieStep(archetype: ZombieArchetype, pos: SpatialAudioPos): void {
    const now = performance.now();
    if (now - this.lastZombieStepMs < 65 || this.activeZombieSteps >= 5) return;
    this.lastZombieStepMs = now;

    const poolKey: PoolClipKey =
      archetype === 'BRUTE'
        ? 'bruteSteps'
        : archetype === 'RUNNER'
        ? 'zmbSteps'
        : Math.random() < 0.55
        ? 'zmbSlowSteps'
        : 'zmbSteps';

    this.activeZombieSteps += 1;
    const src = this.playPool(poolKey, 'sfx', {
      pos,
      gain: archetype === 'BRUTE' ? 0.58 : 0.38,
      maxDist: archetype === 'BRUTE' ? 880 : 740,
      reverbSend: archetype === 'BRUTE' ? 0.56 : 0.48,
      playbackRate:
        archetype === 'BRUTE'
          ? 0.88 + Math.random() * 0.08
          : archetype === 'RUNNER'
          ? 1.06 + Math.random() * 0.1
          : 0.92 + Math.random() * 0.14,
      onEnded: () => {
        this.activeZombieSteps = Math.max(0, this.activeZombieSteps - 1);
      },
    });
    if (!src) {
      this.activeZombieSteps = Math.max(0, this.activeZombieSteps - 1);
    }
  }

  public playZombieVocal(kind: ZombieVocalKind, pos?: SpatialAudioPos, isBrute = false): void {
    const now = performance.now();
    const isPriority = kind === 'BEHIND' || kind === 'DEATH' || kind === 'ELEC';
    if (!isPriority && now - this.lastZombieVocalMs < 170) return;
    if (this.activeZombieVocals >= 5 && !isPriority) return;
    this.lastZombieVocalMs = now;

    const poolMap: Record<ZombieVocalKind, PoolClipKey> = {
      AMB: 'zmbAmb',
      ATTACK: 'zmbAttack',
      BEHIND: 'zmbBehind',
      DEATH: 'zmbDeath',
      SPRINT: 'zmbSprint',
      TAUNT: 'zmbTaunt',
      ELEC: 'zmbElec',
    };

    const rate = isBrute
      ? 0.78 + Math.random() * 0.08
      : kind === 'SPRINT'
      ? 1.04 + Math.random() * 0.09
      : 0.94 + Math.random() * 0.12;

    const reverb = kind === 'TAUNT' || kind === 'AMB' ? 0.62 : 0.45;
    this.activeZombieVocals += 1;
    const src = this.playPool(poolMap[kind], 'vox', {
      pos,
      gain: kind === 'BEHIND' ? 0.68 : kind === 'DEATH' ? 0.54 : 0.48,
      maxDist: 920,
      reverbSend: reverb,
      playbackRate: rate,
      onEnded: () => {
        this.activeZombieVocals = Math.max(0, this.activeZombieVocals - 1);
      },
    });
    if (!src) {
      this.activeZombieVocals = Math.max(0, this.activeZombieVocals - 1);
    }
  }

  public playZombieMeleeSwing(pos: SpatialAudioPos): void {
    this.playPool('zmbSwing', 'sfx', {
      pos,
      gain: 0.36,
      maxDist: 560,
      reverbSend: 0.24,
      playbackRate: 0.95 + Math.random() * 0.1,
    });
  }

  public playZombieGroan(highPitch = false): void {
    const kind: ZombieVocalKind = highPitch ? 'SPRINT' : 'AMB';
    if (this.poolBuffers.has(highPitch ? 'zmbSprint' : 'zmbAmb')) {
      this.playZombieVocal(kind, undefined, false);
      return;
    }
    if (!this.ctx || !this.voxBus) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    const base = highPitch ? 250 + Math.random() * 90 : 88 + Math.random() * 35;
    osc.frequency.setValueAtTime(base, t);
    osc.frequency.linearRampToValueAtTime(base * (highPitch ? 1.25 : 0.72), t + 0.34);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = highPitch ? 680 : 280;
    filter.Q.value = 3.0;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(highPitch ? 0.13 : 0.11, t + 0.06);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
    osc.connect(filter).connect(g).connect(this.voxBus);
    osc.start(t);
    osc.stop(t + 0.4);
  }

  public playPlayerHurt(): void {
    const swiped = this.playPool('zmbSwipe', 'sfx', { gain: 0.65, reverbSend: 0.18, is2D: true });
    const hurt = this.playPool('plrHurt', 'vox', {
      gain: 0.62,
      reverbSend: 0.22,
      delaySec: 0.04,
      is2D: true,
    });
    if (!swiped && !hurt && this.ctx && this.sfxBus) {
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(115, t);
      osc.frequency.exponentialRampToValueAtTime(38, t + 0.22);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.5, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      osc.connect(g).connect(this.sfxBus);
      osc.start(t);
      osc.stop(t + 0.25);
    }
  }

  public playCratePurchase(isWonderWeapon = false): void {
    const accept = this.singleBuffers.get('purchaseAccept');
    const buy = this.singleBuffers.get('wallBuy');
    if (accept) {
      // Trimmed BO2 cash-register cha-ching plays instantaneously with 0 ms lead-in delay
      this.playTrimmedSingle('purchaseAccept', 'sfx', { gain: 0.78, reverbSend: 0.25, is2D: true });
    } else if (buy) {
      this.playTrimmedSingle('wallBuy', 'sfx', { gain: 0.78, reverbSend: 0.25, is2D: true });
    }
    if (isWonderWeapon) {
      const stinger = this.singleBuffers.get('raygunStinger');
      if (stinger) {
        this.playBuffer(stinger, 'music', { gain: 0.75, reverbSend: 0.28, delaySec: 0.15, is2D: true });
      }
    }
    if (accept || buy) return;

    if (!this.ctx || !this.sfxBus) return;
    const t = this.ctx.currentTime;
    const notes = isWonderWeapon ? [330, 440, 659, 880] : [260, 390, 520];
    notes.forEach((f, idx) => {
      if (!this.ctx || !this.sfxBus) return;
      const osc = this.ctx.createOscillator();
      osc.type = isWonderWeapon ? 'triangle' : 'square';
      osc.frequency.setValueAtTime(f, t + idx * 0.07);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.16, t + idx * 0.07);
      g.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.07 + 0.22);
      osc.connect(g).connect(this.sfxBus);
      osc.start(t + idx * 0.07);
      osc.stop(t + idx * 0.07 + 0.24);
    });
  }

  public playPurchaseDeny(): void {
    const deny = this.singleBuffers.get('purchaseDeny');
    if (deny) {
      this.playBuffer(deny, 'sfx', { gain: 0.65, reverbSend: 0.2, is2D: true });
      return;
    }
    this.playDryFire('AN_94');
  }

  public playPackAPunchDeny(): void {
    const deny = this.singleBuffers.get('papDeny') ?? this.singleBuffers.get('purchaseDeny');
    if (deny) {
      this.playBuffer(deny, 'sfx', { gain: 0.68, reverbSend: 0.26, is2D: true });
      return;
    }
    this.playDryFire('AN_94');
  }

  public stopActivePerkJingle(): void {
    this.perkJingleNonce += 1;
    if (this.activePerkJingleSource && this.activePerkJingleGain && this.ctx) {
      const t = this.ctx.currentTime;
      const src = this.activePerkJingleSource;
      const g = this.activePerkJingleGain;
      try {
        g.gain.cancelScheduledValues(t);
        g.gain.setTargetAtTime(0.0001, t, 0.04);
        src.stop(t + 0.16);
      } catch {
        // already stopped
      }
    }
    this.activePerkJingleSource = null;
    this.activePerkJingleGain = null;
  }

  private playPerkJingleBuffer(buffer: AudioBuffer, delaySec = 0.22): void {
    if (!this.ctx || !this.musicBus) return;
    if (this.activePerkJingleSource && this.activePerkJingleGain) {
      const t = this.ctx.currentTime;
      try {
        this.activePerkJingleGain.gain.cancelScheduledValues(t);
        this.activePerkJingleGain.gain.setTargetAtTime(0.0001, t, 0.04);
        this.activePerkJingleSource.stop(t + 0.16);
      } catch {
        // already stopped
      }
    }

    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    const gain = this.ctx.createGain();
    gain.gain.value = this.paused ? 0.16 : 0.78;
    source.connect(gain).connect(this.musicBus);
    if (this.reverbSendBus) {
      const wet = this.ctx.createGain();
      wet.gain.value = 0.22;
      source.connect(wet).connect(this.reverbSendBus);
    }

    this.activePerkJingleSource = source;
    this.activePerkJingleGain = gain;
    source.onended = () => {
      if (this.activePerkJingleSource === source) {
        this.activePerkJingleSource = null;
        this.activePerkJingleGain = null;
      }
    };
    source.start(this.ctx.currentTime + Math.max(0, delaySec));
  }

  public stopActiveRoundAudio(): void {
    this.roundPlayNonce += 1;
    this.stopActivePerkJingle();
    if (this.activeRoundSource && this.activeRoundGain && this.ctx) {
      const t = this.ctx.currentTime;
      const src = this.activeRoundSource;
      const g = this.activeRoundGain;
      try {
        g.gain.cancelScheduledValues(t);
        g.gain.setTargetAtTime(0.0001, t, 0.04);
        src.stop(t + 0.16);
      } catch {
        // already stopped
      }
    }
    this.activeRoundSource = null;
    this.activeRoundGain = null;
  }

  private playRoundBuffer(buffer: AudioBuffer, volume = 0.92, reverbSend = 0.16): void {
    if (!this.ctx || !this.musicBus) return;
    if (this.activeRoundSource && this.activeRoundGain) {
      const t = this.ctx.currentTime;
      try {
        this.activeRoundGain.gain.cancelScheduledValues(t);
        this.activeRoundGain.gain.setTargetAtTime(0.0001, t, 0.04);
        this.activeRoundSource.stop(t + 0.16);
      } catch {
        // already stopped
      }
    }

    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    const gain = this.ctx.createGain();
    gain.gain.value = volume;
    source.connect(gain).connect(this.musicBus);
    if (this.reverbSendBus && reverbSend > 0) {
      const wet = this.ctx.createGain();
      wet.gain.value = volume * reverbSend;
      source.connect(wet).connect(this.reverbSendBus);
    }

    this.activeRoundSource = source;
    this.activeRoundGain = gain;
    source.onended = () => {
      if (this.activeRoundSource === source) {
        this.activeRoundSource = null;
        this.activeRoundGain = null;
      }
    };
    source.start(0);
  }

  /** Plays the new BO2 Zombies Round-End sting (mus_zombie_round_over.wav) */
  public playRoundEnd(): void {
    if (!this.ctx || !this.musicBus) return;
    const nonce = ++this.roundPlayNonce;
    const buf = this.singleBuffers.get('roundOver');
    if (buf) {
      this.playRoundBuffer(buf, 0.92, 0.18);
      return;
    }
    if (this.criticalDecodePromise) {
      this.criticalDecodePromise.then(() => {
        if (this.roundPlayNonce !== nonce) return;
        const loaded = this.singleBuffers.get('roundOver');
        if (loaded) this.playRoundBuffer(loaded, 0.92, 0.18);
        else this.playWaveBell();
      });
    } else {
      this.playWaveBell();
    }
  }

  /** Plays the new BO2 Zombies Round-Start sting (mus_zombie_round_start.wav) */
  public playRoundStart(): void {
    if (!this.ctx || !this.musicBus) return;
    const nonce = ++this.roundPlayNonce;
    const buf = this.singleBuffers.get('roundStart');
    if (buf) {
      this.playRoundBuffer(buf, 0.94, 0.18);
      return;
    }
    if (this.criticalDecodePromise) {
      this.criticalDecodePromise.then(() => {
        if (this.roundPlayNonce !== nonce) return;
        const loaded = this.singleBuffers.get('roundStart');
        if (loaded) this.playRoundBuffer(loaded, 0.94, 0.18);
        else this.playWaveBell();
      });
    } else {
      this.playWaveBell();
    }
  }

  /** Plays Die Rise Game Over theme + Samantha demonic laughter */
  public playGameOver(): void {
    this.stopGameAmbience(0.5);
    this.stopActiveRoundAudio();
    this.stopElectricTrapAudio();
    const go = this.singleBuffers.get('gameover');
    const laugh = this.singleBuffers.get('laughter');
    if (go) {
      this.playRoundBuffer(go, 0.94, 0.25);
    }
    if (laugh) {
      this.playBuffer(laugh, 'vox', {
        gain: 0.78,
        reverbSend: 0.55,
        delaySec: 0.35,
        is2D: true,
      });
    }
  }

  /** Pre-wired BO2 Hellhounds round start/end & Mystery Box audio */
  public playDogRoundStart(): void {
    const mus = this.singleBuffers.get('dogStart');
    const vox = this.singleBuffers.get('voxDogStart');
    if (mus) this.playRoundBuffer(mus, 0.92, 0.2);
    if (vox) this.playBuffer(vox, 'vox', { gain: 0.85, reverbSend: 0.35, delaySec: 0.6, is2D: true });
  }

  public playDogRoundEnd(): void {
    const mus = this.singleBuffers.get('dogEnd');
    if (mus) this.playRoundBuffer(mus, 0.92, 0.2);
  }

  public playMysteryBox(pos?: SpatialAudioPos): void {
    const box = this.singleBuffers.get('mysteryBox');
    if (box) {
      this.playBuffer(box, 'music', { pos, gain: 0.78, maxDist: 920, reverbSend: 0.34 });
    }
  }

  public playWaveBell(): void {
    if (!this.ctx || !this.musicBus) return;
    const t = this.ctx.currentTime;
    const partials = [
      [146.8, 0.28, 2.2],
      [293.6, 0.16, 1.8],
      [349.2, 0.12, 1.6],
      [518.0, 0.07, 1.1],
    ];
    for (const [freq, amp, dur] of partials) {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(amp, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(g).connect(this.musicBus);
      osc.start(t);
      osc.stop(t + dur + 0.05);
    }
  }

  private scheduleNote(
    startTime: number,
    freqStart: number,
    freqEnd: number,
    dur: number,
    type: OscillatorType,
    gainPeak: number,
    lowpassHz?: number
  ): void {
    if (!this.ctx || !this.sfxBus) return;
    const osc = this.ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, startTime);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), startTime + dur);
    }
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, startTime);
    g.gain.linearRampToValueAtTime(gainPeak, startTime + Math.min(0.015, dur * 0.2));
    g.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);
    if (lowpassHz) {
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(lowpassHz, startTime);
      osc.connect(lp).connect(g).connect(this.sfxBus);
    } else {
      osc.connect(g).connect(this.sfxBus);
    }
    osc.start(startTime);
    osc.stop(startTime + dur + 0.02);
  }

  /** Plays real BO2 plank repair, slam, and wood snap SFX spatialized with prison reverb */
  public playBarricadePlank(kind: BarricadeAudioKind, pos?: SpatialAudioPos): void {
    if (kind === 'BREAK_PLANK') {
      const played = this.playPool('barricadeSnap', 'sfx', {
        pos,
        gain: 0.62,
        maxDist: 920,
        reverbSend: 0.44,
        playbackRate: 0.94 + Math.random() * 0.12,
      });
      if (played) return;
    } else if (kind === 'FULL_REPAIR') {
      const rep = this.singleBuffers.get('barricadeRepair');
      const slam = this.playPool('barricadeSlam', 'sfx', {
        pos,
        gain: 0.62,
        maxDist: 860,
        reverbSend: 0.36,
      });
      if (rep) {
        this.playBuffer(rep, 'sfx', { pos, gain: 0.45, maxDist: 860, reverbSend: 0.32 });
      }
      if (rep || slam) return;
    } else {
      const slam = this.playPool('barricadeSlam', 'sfx', {
        pos,
        gain: 0.56,
        maxDist: 860,
        reverbSend: 0.34,
        playbackRate: 0.96 + Math.random() * 0.08,
      });
      if (slam) return;
    }

    if (!this.ctx || !this.sfxBus) return;
    const t = this.ctx.currentTime;
    this.scheduleNote(t, kind === 'BREAK_PLANK' ? 132 : 178, 52, 0.1, 'triangle', 0.3, 680);
  }

  /** Plays official BO2 bottle dispense/open/swallow foley + authentic Perk-a-Cola song jingle */
  public playPerkJingle(perkId: PerkId): void {
    if (!this.ctx || !this.sfxBus) return;
    const dispense = this.singleBuffers.get('perkDispense');
    const open = this.singleBuffers.get('perkOpen');
    const swallow = this.singleBuffers.get('perkSwallow');

    if (dispense) this.playBuffer(dispense, 'sfx', { gain: 0.65, reverbSend: 0.25, is2D: true });
    if (open) this.playBuffer(open, 'sfx', { gain: 0.65, reverbSend: 0.2, delaySec: 0.28, is2D: true });
    if (swallow) this.playBuffer(swallow, 'sfx', { gain: 0.68, reverbSend: 0.18, delaySec: 0.62, is2D: true });

    const jingleKeyMap: Record<PerkId, SingleClipKey> = {
      QUICK_REVIVE: 'perkJingleQuickRevive',
      JUGGERNOG: 'perkJingleJuggernog',
      SPEED_COLA: 'perkJingleSpeedCola',
      DOUBLE_TAP: 'perkJingleDoubleTap',
      STAMIN_UP: 'perkJingleStaminUp',
      ELECTRIC_CHERRY: 'perkJingleElectricCherry',
      PHD_FLOPPER: 'perkJinglePhdFlopper',
    };
    const key = jingleKeyMap[perkId];
    this.stopActivePerkJingle();
    const nonce = this.perkJingleNonce;
    const cached = this.singleBuffers.get(key);
    if (cached) {
      this.playPerkJingleBuffer(cached, 0.22);
      return;
    }

    void this.loadSingleClipNow(key).then((buf) => {
      if (this.perkJingleNonce !== nonce) return;
      if (buf) {
        this.playPerkJingleBuffer(buf, 0.05);
        return;
      }
      if (!this.ctx) return;
      const jingleStart = this.ctx.currentTime + 0.05;
      if (perkId === 'QUICK_REVIVE') {
        [349.23, 440.0, 523.25, 587.33, 698.46].forEach((f, idx) => {
          this.scheduleNote(jingleStart + idx * 0.085, f, f, 0.18, 'triangle', 0.17);
        });
      } else if (perkId === 'JUGGERNOG') {
        [261.63, 329.63, 392.0, 523.25].forEach((f, idx) => {
          this.scheduleNote(jingleStart + idx * 0.1, f, f, 0.22, 'sawtooth', 0.14, 1400);
        });
      } else if (perkId === 'SPEED_COLA') {
        [392.0, 493.88, 587.33, 659.25, 783.99].forEach((f, idx) => {
          this.scheduleNote(jingleStart + idx * 0.072, f, f, 0.14, 'triangle', 0.16);
        });
      } else if (perkId === 'DOUBLE_TAP') {
        [293.66, 369.99, 440.0, 440.0, 587.33].forEach((f, idx) => {
          this.scheduleNote(jingleStart + idx * 0.092, f, idx === 4 ? f * 1.02 : f, 0.17, 'triangle', 0.16);
        });
      } else {
        [329.63, 392.0, 493.88, 659.25].forEach((f, idx) => {
          this.scheduleNote(jingleStart + idx * 0.088, f, f, 0.18, 'square', 0.09, 1800);
        });
      }
    });
  }

  public playPowerUpSpawn(pos?: SpatialAudioPos): void {
    const sp = this.singleBuffers.get('powerupSpawn');
    if (sp) {
      this.playBuffer(sp, 'sfx', { pos, gain: 0.52, maxDist: 980, reverbSend: 0.45 });
    }
  }

  /** Plays BO2 Power-Up SFX + Richtofen Announcer voice line with haunted reverb */
  public playPowerUp(kind: PowerUpKind, pos?: SpatialAudioPos): void {
    const grab = this.singleBuffers.get('powerupGrab');
    if (grab) {
      this.playBuffer(grab, 'sfx', { pos, gain: 0.72, reverbSend: 0.32, is2D: true });
    }

    if (kind === 'MAX_AMMO') {
      const sfx = this.singleBuffers.get('powerupMaxAmmo');
      const vox = this.singleBuffers.get('voxMaxAmmo');
      if (sfx) this.playBuffer(sfx, 'sfx', { gain: 0.72, reverbSend: 0.28, is2D: true });
      if (vox) this.playBuffer(vox, 'vox', { gain: 0.9, reverbSend: 0.42, delaySec: 0.18, is2D: true });
    } else if (kind === 'INSTA_KILL') {
      const sfx = this.singleBuffers.get('powerupInstaKill');
      const vox = this.singleBuffers.get('voxInstaKill');
      if (sfx) this.playBuffer(sfx, 'sfx', { gain: 0.72, reverbSend: 0.34, is2D: true });
      if (vox) this.playBuffer(vox, 'vox', { gain: 0.9, reverbSend: 0.42, delaySec: 0.18, is2D: true });
    } else if (kind === 'DOUBLE_POINTS') {
      const vox = this.singleBuffers.get('voxDoublePoints');
      if (vox) this.playBuffer(vox, 'vox', { gain: 0.9, reverbSend: 0.42, delaySec: 0.14, is2D: true });
    } else if (kind === 'NUKE') {
      const nuke = this.singleBuffers.get('powerupNuke');
      const flash = this.singleBuffers.get('powerupNukeFlash');
      const vox = this.singleBuffers.get('voxNuke');
      if (flash) this.playBuffer(flash, 'sfx', { gain: 1.18, reverbSend: 0.56, is2D: true });
      if (nuke) this.playBuffer(nuke, 'sfx', { gain: 1.24, reverbSend: 0.65, delaySec: 0.04, is2D: true });
      this.playNukeMassiveSynth();
      if (vox) this.playBuffer(vox, 'vox', { gain: 0.96, reverbSend: 0.46, delaySec: 0.36, is2D: true });
    } else if (kind === 'CARPENTER') {
      const end = this.singleBuffers.get('powerupCarpenterEnd');
      const vox = this.singleBuffers.get('voxCarpenter');
      if (end) this.playBuffer(end, 'sfx', { gain: 0.72, reverbSend: 0.36, is2D: true });
      if (vox) this.playBuffer(vox, 'vox', { gain: 0.9, reverbSend: 0.42, delaySec: 0.18, is2D: true });
    } else if (kind === 'FIRE_SALE') {
      const stinger = this.singleBuffers.get('raygunStinger');
      const vox = this.singleBuffers.get('voxFireSale');
      if (stinger) this.playBuffer(stinger, 'music', { gain: 0.66, reverbSend: 0.34, delaySec: 0.06, is2D: true });
      if (vox) this.playBuffer(vox, 'vox', { gain: 0.92, reverbSend: 0.42, delaySec: 0.16, is2D: true });
    } else if (kind === 'EMPTY_PERK_BOTTLE') {
      const open = this.singleBuffers.get('perkOpen');
      const stinger = this.singleBuffers.get('raygunStinger');
      if (open) this.playBuffer(open, 'sfx', { gain: 0.72, reverbSend: 0.28, is2D: true });
      if (stinger) this.playBuffer(stinger, 'music', { gain: 0.7, reverbSend: 0.4, delaySec: 0.08, is2D: true });
    }
  }

  /** Massive BO2 Nuke synth layer (S4-FX-01): brief bright flash + 54->18Hz sub-bass + 2.1s saturated shockwave */
  private playNukeMassiveSynth(): void {
    if (!this.ctx || !this.sfxBus) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;

    // 1. Brief blinding high-frequency flash transient prior to Richtofen "Kaboom!"
    const flashOsc = ctx.createOscillator();
    flashOsc.type = 'sawtooth';
    flashOsc.frequency.setValueAtTime(2800, t);
    flashOsc.frequency.exponentialRampToValueAtTime(380, t + 0.11);
    const flashGain = ctx.createGain();
    flashGain.gain.setValueAtTime(0.0001, t);
    flashGain.gain.linearRampToValueAtTime(0.42, t + 0.004);
    flashGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.13);
    flashOsc.connect(flashGain).connect(this.sfxBus);
    if (this.reverbSendBus) {
      const fw = ctx.createGain();
      fw.gain.value = 0.48;
      flashGain.connect(fw).connect(this.reverbSendBus);
    }
    flashOsc.start(t);
    flashOsc.stop(t + 0.14);

    // 2. Heavy sub-bass drop (54 Hz -> 18 Hz over 1.85 s)
    const subOsc = ctx.createOscillator();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(54, t);
    subOsc.frequency.exponentialRampToValueAtTime(18, t + 1.85);

    const subHarmonic = ctx.createOscillator();
    subHarmonic.type = 'triangle';
    subHarmonic.frequency.setValueAtTime(108, t);
    subHarmonic.frequency.exponentialRampToValueAtTime(36, t + 1.65);

    const subGain = ctx.createGain();
    subGain.gain.setValueAtTime(0.0001, t);
    subGain.gain.linearRampToValueAtTime(1.0, t + 0.014);
    subGain.gain.setValueAtTime(0.92, t + 0.35);
    subGain.gain.exponentialRampToValueAtTime(0.0001, t + 1.85);

    const harmGain = ctx.createGain();
    harmGain.gain.value = 0.32;

    subOsc.connect(subGain);
    subHarmonic.connect(harmGain).connect(subGain);
    subGain.connect(this.sfxBus);
    if (this.reverbSendBus) {
      const subWet = ctx.createGain();
      subWet.gain.value = 0.62;
      subGain.connect(subWet).connect(this.reverbSendBus);
    }
    subOsc.start(t);
    subOsc.stop(t + 1.88);
    subHarmonic.start(t);
    subHarmonic.stop(t + 1.7);

    // 3. Saturated lowpass shockwave roar (2.1 s)
    if (this.noiseBuffer) {
      const shockSrc = ctx.createBufferSource();
      shockSrc.buffer = this.noiseBuffer;

      const shaper = ctx.createWaveShaper();
      const samples = 256;
      const curve = new Float32Array(samples);
      for (let i = 0; i < samples; i++) {
        const x = (i * 2) / samples - 1;
        curve[i] = Math.tanh(x * 3.4);
      }
      shaper.curve = curve;

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1850, t + 0.015);
      lp.frequency.exponentialRampToValueAtTime(135, t + 2.1);
      lp.Q.value = 1.5;

      const shockGain = ctx.createGain();
      shockGain.gain.setValueAtTime(0.0001, t);
      shockGain.gain.linearRampToValueAtTime(0.88, t + 0.025);
      shockGain.gain.exponentialRampToValueAtTime(0.0001, t + 2.1);

      shockSrc.connect(shaper).connect(lp).connect(shockGain).connect(this.sfxBus);
      if (this.reverbSendBus) {
        const shockWet = ctx.createGain();
        shockWet.gain.value = 0.58;
        shockGain.connect(shockWet).connect(this.reverbSendBus);
      }
      shockSrc.start(t, 0, Math.min(2.15, this.noiseBuffer.duration));
    }
  }

  /** Plays official BO2 Pack-a-Punch insert, upgrade crunch/jingle, and ready chime */
  public playPackAPunch(phase: PackAPunchAudioPhase, pos?: SpatialAudioPos): void {
    const key: SingleClipKey =
      phase === 'INSERT' ? 'papInsert' : phase === 'JINGLE' ? 'papUpgrade' : 'papReady';
    const buf = this.singleBuffers.get(key);
    if (buf) {
      this.playBuffer(buf, 'sfx', {
        pos,
        gain: 0.78,
        maxDist: 920,
        reverbSend: 0.34,
      });
      return;
    }

    if (!this.ctx || !this.sfxBus) return;
    const t = this.ctx.currentTime;
    if (phase === 'INSERT') {
      this.scheduleNote(t, 160, 54, 0.12, 'square', 0.2, 620);
    } else if (phase === 'JINGLE') {
      [392.0, 440.0, 493.88, 587.33, 523.25, 659.25].forEach((f, idx) => {
        this.scheduleNote(t + idx * 0.11, f, f, 0.2, 'triangle', 0.18);
      });
    } else {
      [587.33, 880.0, 1174.66].forEach((f, idx) => {
        this.scheduleNote(t + 0.04 + idx * 0.055, f, f, 0.26, 'sine', 0.18);
      });
    }
  }

  private createSpatialSynthOut(
    pos: SpatialAudioPos | undefined,
    maxDist: number,
    reverbSend: number,
    bus: BusKind = 'sfx'
  ): GainNode | null {
    const busNode = this.getBusNode(bus);
    if (!this.ctx || !busNode) return null;
    const ctx = this.ctx;
    let att = 1.0;
    let pan = 0;
    let occluded = false;

    if (pos) {
      const dx = pos.x - this.listenerX;
      const dy = pos.y - this.listenerY;
      const dist = Math.hypot(dx, dy);
      if (dist >= maxDist) return null;
      att = Math.pow(Math.max(0, 1 - dist / maxDist), 1.65);
      pan = Math.max(-0.92, Math.min(0.92, dx / 480));
      occluded = Boolean(pos.occluded);
    }

    const input = ctx.createGain();
    input.gain.value = att * (occluded ? 0.72 : 1.0);

    let chain: AudioNode = input;
    if (occluded) {
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 820;
      chain.connect(lp);
      chain = lp;
    }
    if (Math.abs(pan) > 0.02 && typeof ctx.createStereoPanner === 'function') {
      const panner = ctx.createStereoPanner();
      panner.pan.value = pan;
      chain.connect(panner);
      chain = panner;
    }
    chain.connect(busNode);

    if (this.reverbSendBus && reverbSend > 0.01) {
      const wet = ctx.createGain();
      wet.gain.value = Math.min(1.0, reverbSend + (occluded ? 0.22 : 0));
      chain.connect(wet).connect(this.reverbSendBus);
    }
    return input;
  }

  public playKnifeSlash(hit: boolean): void {
    if (!this.ctx || !this.sfxBus) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;

    if (this.noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(3400, t);
      bp.frequency.exponentialRampToValueAtTime(580, t + 0.11);
      bp.Q.value = 1.5;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.36, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
      src.connect(bp).connect(g).connect(this.sfxBus);
      src.start(t, Math.random() * 0.8, 0.13);
    }

    if (hit) {
      this.playPool('zmbSwipe', 'sfx', { gain: 0.72, reverbSend: 0.22, is2D: true });
      this.playPool('fleshHit', 'sfx', { gain: 0.65, reverbSend: 0.22, delaySec: 0.02, is2D: true });
      this.scheduleNote(t + 0.01, 165, 44, 0.11, 'triangle', 0.34, 720);
    }
  }

  public playGrenadePin(): void {
    if (!this.ctx || !this.sfxBus) return;
    const t = this.ctx.currentTime;
    this.scheduleNote(t, 2400, 1450, 0.032, 'triangle', 0.22);
    this.scheduleNote(t + 0.045, 3100, 1900, 0.038, 'sine', 0.24);
  }

  public playGrenadeBounce(pos?: SpatialAudioPos): void {
    const played = this.playPool('shellConcrete', 'sfx', {
      pos,
      gain: 0.42,
      maxDist: 780,
      reverbSend: 0.34,
      playbackRate: 0.76 + Math.random() * 0.12,
    });
    if (played) return;

    const out = this.createSpatialSynthOut(pos, 780, 0.32);
    if (!out || !this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(920, t);
    osc.frequency.exponentialRampToValueAtTime(340, t + 0.045);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.24, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.055);
    osc.connect(g).connect(out);
    osc.start(t);
    osc.stop(t + 0.06);
  }

  public playGrenadeExplosion(pos?: SpatialAudioPos): void {
    const exp = this.singleBuffers.get('raygunExp');
    if (exp) {
      this.playBuffer(exp, 'sfx', {
        pos,
        gain: 0.92,
        maxDist: 1200,
        reverbSend: 0.56,
        playbackRate: 0.86 + Math.random() * 0.08,
      });
    }
    this.playPool('concreteImpact', 'sfx', {
      pos,
      gain: 0.52,
      maxDist: 1050,
      reverbSend: 0.46,
      delaySec: 0.06,
      playbackRate: 0.82 + Math.random() * 0.12,
    });

    const out = this.createSpatialSynthOut(pos, 1200, 0.54);
    if (!out || !this.ctx) return;
    const t = this.ctx.currentTime;

    const sub = this.ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(108, t);
    sub.frequency.exponentialRampToValueAtTime(25, t + 0.46);
    const sg = this.ctx.createGain();
    sg.gain.setValueAtTime(0.72, t);
    sg.gain.exponentialRampToValueAtTime(0.0001, t + 0.48);
    sub.connect(sg).connect(out);
    sub.start(t);
    sub.stop(t + 0.5);

    if (this.noiseBuffer) {
      const nSrc = this.ctx.createBufferSource();
      nSrc.buffer = this.noiseBuffer;
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(2200, t);
      lp.frequency.exponentialRampToValueAtTime(210, t + 0.65);
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.68, t);
      ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.68);
      nSrc.connect(lp).connect(ng).connect(out);
      nSrc.start(t, 0, 0.7);
    }
  }

  public playDoorOpen(pos?: SpatialAudioPos): void {
    this.playTrimmedSingle('purchaseAccept', 'sfx', {
      pos,
      gain: 0.76,
      maxDist: 920,
      reverbSend: 0.34,
    });
    this.playPool('barricadeSlam', 'sfx', {
      pos,
      gain: 0.65,
      maxDist: 960,
      reverbSend: 0.46,
      delaySec: 0.04,
      playbackRate: 0.74,
    });

    const out = this.createSpatialSynthOut(pos, 960, 0.48);
    if (!out || !this.ctx) return;
    const t = this.ctx.currentTime;
    const grind = this.ctx.createOscillator();
    grind.type = 'sawtooth';
    grind.frequency.setValueAtTime(145, t + 0.05);
    grind.frequency.linearRampToValueAtTime(72, t + 0.52);
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.value = 360;
    filt.Q.value = 2.4;
    const gg = this.ctx.createGain();
    gg.gain.setValueAtTime(0.0001, t + 0.05);
    gg.gain.linearRampToValueAtTime(0.32, t + 0.12);
    gg.gain.exponentialRampToValueAtTime(0.0001, t + 0.54);
    grind.connect(filt).connect(gg).connect(out);
    grind.start(t + 0.05);
    grind.stop(t + 0.56);
  }

  public playPowerSwitch(): void {
    this.playTrimmedSingle('purchaseAccept', 'sfx', {
      gain: 0.78,
      reverbSend: 0.3,
      is2D: true,
    });
    this.playPool('barricadeSlam', 'sfx', {
      gain: 0.7,
      reverbSend: 0.38,
      playbackRate: 0.84,
      is2D: true,
    });

    if (!this.ctx || !this.sfxBus) return;
    const t = this.ctx.currentTime;

    // Industrial generator turbine power-up surge
    const surge = this.ctx.createOscillator();
    surge.type = 'sawtooth';
    surge.frequency.setValueAtTime(58, t + 0.06);
    surge.frequency.exponentialRampToValueAtTime(310, t + 0.95);
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(240, t + 0.06);
    lp.frequency.exponentialRampToValueAtTime(1450, t + 0.95);
    const sg = this.ctx.createGain();
    sg.gain.setValueAtTime(0.0001, t + 0.06);
    sg.gain.linearRampToValueAtTime(0.34, t + 0.22);
    sg.gain.exponentialRampToValueAtTime(0.0001, t + 1.15);
    surge.connect(lp).connect(sg).connect(this.sfxBus);
    if (this.reverbSendBus) {
      const wet = this.ctx.createGain();
      wet.gain.value = 0.45;
      sg.connect(wet).connect(this.reverbSendBus);
    }
    surge.start(t + 0.06);
    surge.stop(t + 1.18);

    // High-voltage breaker arc snap
    this.scheduleNote(t + 0.14, 1650, 420, 0.14, 'square', 0.16, 2200);
  }

  public playElectricTrap(phase: 'START' | 'ZAP' | 'END', pos?: SpatialAudioPos): void {
    if (phase === 'ZAP') {
      this.playPool('zmbElec', 'vox', {
        pos,
        gain: 0.56,
        maxDist: 920,
        reverbSend: 0.42,
        playbackRate: 0.96 + Math.random() * 0.12,
      });
    } else if (phase === 'START') {
      this.playTrimmedSingle('purchaseAccept', 'sfx', {
        pos,
        gain: 0.72,
        maxDist: 920,
        reverbSend: 0.28,
      });
      this.playPool('barricadeSlam', 'sfx', {
        pos,
        gain: 0.6,
        maxDist: 920,
        reverbSend: 0.35,
        playbackRate: 0.9,
      });
    } else if (phase === 'END') {
      this.stopElectricTrapAudio();
    }

    const out = this.createSpatialSynthOut(pos, 960, 0.48);
    if (!out || !this.ctx) return;
    const t = this.ctx.currentTime;

    if (phase === 'START') {
      const hum = this.ctx.createOscillator();
      hum.type = 'sawtooth';
      hum.frequency.setValueAtTime(60, t);
      hum.frequency.linearRampToValueAtTime(145, t + 0.35);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.38, t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.52);
      hum.connect(g).connect(out);
      hum.start(t);
      hum.stop(t + 0.55);
      this.scheduleNote(t + 0.02, 2200, 520, 0.14, 'sawtooth', 0.28, 3200);
    } else if (phase === 'ZAP') {
      const arc = this.ctx.createOscillator();
      arc.type = 'sawtooth';
      arc.frequency.setValueAtTime(1850 + Math.random() * 450, t);
      arc.frequency.exponentialRampToValueAtTime(220, t + 0.12);
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1400;
      bp.Q.value = 2.0;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.38, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.13);
      arc.connect(bp).connect(g).connect(out);
      arc.start(t);
      arc.stop(t + 0.14);
    } else {
      const down = this.ctx.createOscillator();
      down.type = 'sawtooth';
      down.frequency.setValueAtTime(210, t);
      down.frequency.exponentialRampToValueAtTime(42, t + 0.36);
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 650;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.3, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.38);
      down.connect(lp).connect(g).connect(out);
      down.start(t);
      down.stop(t + 0.4);
    }
  }

  public stopElectricTrapAudio(): void {
    try {
      this.trapHumOscA?.stop();
    } catch {
      // ignore already stopped
    }
    try {
      this.trapHumOscB?.stop();
    } catch {
      // ignore already stopped
    }
    try {
      this.trapNoiseSrc?.stop();
    } catch {
      // ignore already stopped
    }
    this.trapHumOscA?.disconnect();
    this.trapHumOscB?.disconnect();
    this.trapNoiseSrc?.disconnect();
    this.trapOcclFilter?.disconnect();
    this.trapPanner?.disconnect();
    this.trapHumGain?.disconnect();

    this.trapHumOscA = null;
    this.trapHumOscB = null;
    this.trapNoiseSrc = null;
    this.trapOcclFilter = null;
    this.trapPanner = null;
    this.trapHumGain = null;
    this.trapSparkTimer = 0;
  }

  public updateElectricTrapAudio(active: boolean, pos?: SpatialAudioPos, dt = 0.016): void {
    if (!active || this.paused || this.muted || !this.ctx || !this.sfxBus) {
      if (this.trapHumGain) {
        this.stopElectricTrapAudio();
      }
      return;
    }

    const ctx = this.ctx;
    const maxDist = 960;
    let att = 1.0;
    let pan = 0;
    let occluded = false;
    if (pos) {
      const dx = pos.x - this.listenerX;
      const dy = pos.y - this.listenerY;
      const dist = Math.hypot(dx, dy);
      att = dist >= maxDist ? 0 : Math.pow(Math.max(0, 1 - dist / maxDist), 1.55);
      pan = Math.max(-0.9, Math.min(0.9, dx / 480));
      occluded = Boolean(pos.occluded);
    }

    if (!this.trapHumGain) {
      const gainNode = ctx.createGain();
      gainNode.gain.value = 0.0001;
      const occl = ctx.createBiquadFilter();
      occl.type = 'lowpass';
      occl.frequency.value = occluded ? 780 : 3400;

      let outNode: AudioNode = gainNode;
      if (typeof ctx.createStereoPanner === 'function') {
        const panner = ctx.createStereoPanner();
        panner.pan.value = pan;
        gainNode.connect(panner).connect(this.sfxBus);
        this.trapPanner = panner;
        outNode = panner;
      } else {
        gainNode.connect(this.sfxBus);
      }

      if (this.reverbSendBus) {
        const wet = ctx.createGain();
        wet.gain.value = 0.36;
        outNode.connect(wet).connect(this.reverbSendBus);
      }

      occl.connect(gainNode);

      // 60 Hz & 120 Hz transformer buzz
      const oscA = ctx.createOscillator();
      oscA.type = 'sawtooth';
      oscA.frequency.value = 60;
      const gA = ctx.createGain();
      gA.gain.value = 0.42;
      oscA.connect(gA).connect(occl);

      const oscB = ctx.createOscillator();
      oscB.type = 'square';
      oscB.frequency.value = 120;
      const gB = ctx.createGain();
      gB.gain.value = 0.22;
      oscB.connect(gB).connect(occl);

      oscA.start();
      oscB.start();
      this.trapHumOscA = oscA;
      this.trapHumOscB = oscB;

      // High-voltage crackle noise bed
      if (this.noiseBuffer) {
        const nSrc = ctx.createBufferSource();
        nSrc.buffer = this.noiseBuffer;
        nSrc.loop = true;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 1950;
        bp.Q.value = 1.6;
        const gN = ctx.createGain();
        gN.gain.value = 0.55;
        nSrc.connect(bp).connect(gN).connect(occl);
        nSrc.start();
        this.trapNoiseSrc = nSrc;
      }

      this.trapOcclFilter = occl;
      this.trapHumGain = gainNode;
      this.trapSparkTimer = 0.12;
    }

    const now = ctx.currentTime;
    const targetGain = 0.28 * att * (occluded ? 0.65 : 1.0);
    this.trapHumGain.gain.setTargetAtTime(targetGain, now, 0.05);
    if (this.trapPanner) {
      this.trapPanner.pan.setTargetAtTime(pan, now, 0.05);
    }
    if (this.trapOcclFilter) {
      this.trapOcclFilter.frequency.setTargetAtTime(occluded ? 780 : 3400, now, 0.06);
    }

    this.trapSparkTimer -= Math.max(0, dt);
    if (this.trapSparkTimer <= 0 && att > 0.03) {
      this.trapSparkTimer = 0.14 + Math.random() * 0.24;
      const sparkOut = this.createSpatialSynthOut(pos, maxDist, 0.35);
      if (sparkOut) {
        const sparkOsc = ctx.createOscillator();
        sparkOsc.type = 'sawtooth';
        sparkOsc.frequency.setValueAtTime(1600 + Math.random() * 1400, now);
        sparkOsc.frequency.exponentialRampToValueAtTime(240 + Math.random() * 180, now + 0.075);
        const sg = ctx.createGain();
        sg.gain.setValueAtTime(0.18, now);
        sg.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);
        sparkOsc.connect(sg).connect(sparkOut);
        sparkOsc.start(now);
        sparkOsc.stop(now + 0.09);
      }
    }
  }

  public playHellhound(kind: 'SPAWN' | 'BARK' | 'DEATH', pos?: SpatialAudioPos): void {
    if (kind === 'SPAWN') {
      const exp = this.singleBuffers.get('raygunExp');
      if (exp) {
        this.playBuffer(exp, 'sfx', { pos, gain: 0.42, maxDist: 1050, reverbSend: 0.56, playbackRate: 1.12 });
      }
      this.playPool('zmbBehind', 'vox', {
        pos,
        gain: 0.54,
        maxDist: 980,
        reverbSend: 0.52,
        playbackRate: 1.24,
      });
      return;
    }

    if (kind === 'BARK') {
      this.playPool('zmbAttack', 'vox', {
        pos,
        gain: 0.52,
        maxDist: 900,
        reverbSend: 0.38,
        playbackRate: 1.32 + Math.random() * 0.1,
      });
      const out = this.createSpatialSynthOut(pos, 900, 0.35);
      if (out && this.ctx) {
        const t = this.ctx.currentTime;
        const bark = this.ctx.createOscillator();
        bark.type = 'sawtooth';
        bark.frequency.setValueAtTime(340, t);
        bark.frequency.exponentialRampToValueAtTime(140, t + 0.14);
        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 640;
        bp.Q.value = 2.8;
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.26, t + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
        bark.connect(bp).connect(g).connect(out);
        bark.start(t);
        bark.stop(t + 0.18);
      }
      return;
    }

    // DEATH
    this.playPool('zmbDeath', 'vox', {
      pos,
      gain: 0.58,
      maxDist: 940,
      reverbSend: 0.44,
      playbackRate: 1.26,
    });
    const out = this.createSpatialSynthOut(pos, 940, 0.4);
    if (out && this.ctx) {
      const t = this.ctx.currentTime;
      const yelp = this.ctx.createOscillator();
      yelp.type = 'triangle';
      yelp.frequency.setValueAtTime(560, t);
      yelp.frequency.exponentialRampToValueAtTime(130, t + 0.32);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.24, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.34);
      yelp.connect(g).connect(out);
      yelp.start(t);
      yelp.stop(t + 0.36);
    }
  }

  public playMysteryBoxTeddy(pos?: SpatialAudioPos): void {
    const laugh = this.singleBuffers.get('laughter');
    const vox = this.singleBuffers.get('voxMagicBox');
    if (laugh) {
      this.playBuffer(laugh, 'vox', { pos, gain: 0.82, maxDist: 1050, reverbSend: 0.55 });
    }
    if (vox) {
      this.playBuffer(vox, 'vox', { pos, gain: 0.8, maxDist: 1050, reverbSend: 0.45, delaySec: 0.9 });
    }

    const out = this.createSpatialSynthOut(pos, 1050, 0.5);
    if (out && this.ctx) {
      const t = this.ctx.currentTime;
      [659.25, 622.25, 587.33, 493.88].forEach((f, idx) => {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, t + idx * 0.14);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.18, t + idx * 0.14);
        g.gain.exponentialRampToValueAtTime(0.0001, t + idx * 0.14 + 0.24);
        osc.connect(g).connect(out);
        osc.start(t + idx * 0.14);
        osc.stop(t + idx * 0.14 + 0.26);
      });
    }
  }

  public playRevive(phase: 'DOWN' | 'REVIVE'): void {
    if (!this.ctx || !this.sfxBus) return;
    const t = this.ctx.currentTime;
    if (phase === 'DOWN') {
      const hb = this.singleBuffers.get('heartbeat');
      if (hb) this.playBuffer(hb, 'sfx', { gain: 0.85, reverbSend: 0.3, is2D: true });
      this.scheduleNote(t, 138, 34, 0.52, 'sine', 0.48);
    } else {
      const open = this.singleBuffers.get('perkOpen');
      if (open) this.playBuffer(open, 'sfx', { gain: 0.55, reverbSend: 0.22, is2D: true });
      [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
        this.scheduleNote(t + idx * 0.065, f, f, 0.24, 'triangle', 0.18);
      });
    }
  }

  /** S5-UI-01: Cracked masonry blast + falling rubble + mysterious discovery chime */
  public playSecretWallBreak(pos?: SpatialAudioPos): void {
    const exp = this.singleBuffers.get('raygunExp');
    if (exp) {
      this.playBuffer(exp, 'sfx', {
        pos,
        gain: 0.72,
        maxDist: 1200,
        reverbSend: 0.58,
        playbackRate: 0.62,
      });
    }
    this.playPool('concreteImpact', 'sfx', {
      pos,
      gain: 0.68,
      maxDist: 1100,
      reverbSend: 0.52,
      delaySec: 0.04,
      playbackRate: 0.76,
    });
    this.playPool('barricadeSnap', 'sfx', {
      pos,
      gain: 0.5,
      maxDist: 1050,
      reverbSend: 0.46,
      delaySec: 0.12,
      playbackRate: 0.78,
    });
    this.playPool('concreteImpact', 'sfx', {
      pos,
      gain: 0.44,
      maxDist: 1050,
      reverbSend: 0.5,
      delaySec: 0.24,
      playbackRate: 0.92,
    });

    const out = this.createSpatialSynthOut(pos, 1200, 0.56);
    if (!out || !this.ctx) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;

    // Deep muffled masonry thud
    const thud = ctx.createOscillator();
    thud.type = 'sine';
    thud.frequency.setValueAtTime(92, t);
    thud.frequency.exponentialRampToValueAtTime(24, t + 0.42);
    const tg = ctx.createGain();
    tg.gain.setValueAtTime(0.62, t);
    tg.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
    thud.connect(tg).connect(out);
    thud.start(t);
    thud.stop(t + 0.47);

    // Filtered rubble crumble bed
    if (this.noiseBuffer) {
      const rubble = ctx.createBufferSource();
      rubble.buffer = this.noiseBuffer;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1450, t);
      lp.frequency.exponentialRampToValueAtTime(175, t + 0.68);
      const rg = ctx.createGain();
      rg.gain.setValueAtTime(0.48, t);
      rg.gain.exponentialRampToValueAtTime(0.0001, t + 0.72);
      rubble.connect(lp).connect(rg).connect(out);
      rubble.start(t, 0, Math.min(0.75, this.noiseBuffer.duration));
    }

    // Mysterious secret discovery chime
    [392.0, 493.88, 587.33, 783.99].forEach((freq, idx) => {
      const start = t + 0.22 + idx * 0.085;
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      const cg = ctx.createGain();
      cg.gain.setValueAtTime(0.0001, start);
      cg.gain.linearRampToValueAtTime(0.2, start + 0.015);
      cg.gain.exponentialRampToValueAtTime(0.0001, start + 0.48);
      osc.connect(cg).connect(out);
      osc.start(start);
      osc.stop(start + 0.5);
    });
  }

  /** S5-UI-01: Rising electric power-coil pulse scaled by collected / total + chime */
  public playFusePickup(collected: number, total: number, pos?: SpatialAudioPos): void {
    const ratio = total > 0 ? Math.max(0, Math.min(1, collected / total)) : 1;
    this.playTrimmedSingle('purchaseAccept', 'sfx', {
      pos,
      gain: 0.56,
      maxDist: 860,
      reverbSend: 0.28,
      playbackRate: 0.96 + ratio * 0.18,
    });

    const out = this.createSpatialSynthOut(pos, 920, 0.38);
    if (!out || !this.ctx) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;

    // Electric coil charge sweep rising with quest progress
    const coil = ctx.createOscillator();
    coil.type = 'sawtooth';
    coil.frequency.setValueAtTime(160 + ratio * 180, t);
    coil.frequency.exponentialRampToValueAtTime(520 + ratio * 660, t + 0.26);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(860 + ratio * 1050, t);
    bp.Q.value = 2.4;
    const cg = ctx.createGain();
    cg.gain.setValueAtTime(0.0001, t);
    cg.gain.linearRampToValueAtTime(0.32, t + 0.02);
    cg.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
    coil.connect(bp).connect(cg).connect(out);
    coil.start(t);
    coil.stop(t + 0.3);

    // Ascending electric chime according to collected / total
    const baseFreq = 440 * Math.pow(1.22, Math.max(0, collected - 1));
    [baseFreq, baseFreq * 1.25, baseFreq * 1.5].forEach((freq, idx) => {
      const start = t + 0.05 + idx * 0.065;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.0001, start);
      ng.gain.linearRampToValueAtTime(0.24, start + 0.01);
      ng.gain.exponentialRampToValueAtTime(0.0001, start + 0.32);
      osc.connect(ng).connect(out);
      osc.start(start);
      osc.stop(start + 0.34);
    });
  }

  /** S5-UI-01: Deep containment siren + heavy hydraulic release + arcane PaP chord */
  public playVaultUnlock(pos?: SpatialAudioPos): void {
    this.playPool('barricadeSlam', 'sfx', {
      pos,
      gain: 0.78,
      maxDist: 1300,
      reverbSend: 0.56,
      playbackRate: 0.62,
    });
    const sp = this.singleBuffers.get('powerupSpawn');
    if (sp) {
      this.playBuffer(sp, 'sfx', {
        pos,
        gain: 0.62,
        maxDist: 1200,
        reverbSend: 0.5,
        delaySec: 0.16,
        playbackRate: 0.82,
      });
    }
    const ready = this.singleBuffers.get('papReady');
    if (ready) {
      this.playBuffer(ready, 'sfx', {
        pos,
        gain: 0.86,
        maxDist: 1300,
        reverbSend: 0.52,
        delaySec: 0.4,
      });
    }

    const out = this.createSpatialSynthOut(pos, 1300, 0.6);
    if (!out || !this.ctx) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;

    // Deep containment siren
    const siren = ctx.createOscillator();
    siren.type = 'sawtooth';
    siren.frequency.setValueAtTime(108, t);
    siren.frequency.linearRampToValueAtTime(216, t + 0.42);
    siren.frequency.linearRampToValueAtTime(142, t + 0.95);
    const sirenLp = ctx.createBiquadFilter();
    sirenLp.type = 'lowpass';
    sirenLp.frequency.value = 760;
    const sg = ctx.createGain();
    sg.gain.setValueAtTime(0.0001, t);
    sg.gain.linearRampToValueAtTime(0.36, t + 0.08);
    sg.gain.exponentialRampToValueAtTime(0.0001, t + 1.0);
    siren.connect(sirenLp).connect(sg).connect(out);
    siren.start(t);
    siren.stop(t + 1.04);

    // Heavy hydraulic pneumatic release
    if (this.noiseBuffer) {
      const hydro = ctx.createBufferSource();
      hydro.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(720, t + 0.08);
      bp.frequency.exponentialRampToValueAtTime(240, t + 0.72);
      bp.Q.value = 1.8;
      const hg = ctx.createGain();
      hg.gain.setValueAtTime(0.0001, t + 0.08);
      hg.gain.linearRampToValueAtTime(0.42, t + 0.14);
      hg.gain.exponentialRampToValueAtTime(0.0001, t + 0.76);
      hydro.connect(bp).connect(hg).connect(out);
      hydro.start(t + 0.08, 0, Math.min(0.75, this.noiseBuffer.duration));
    }

    // Arcane Pack-a-Punch chord
    [220.0, 277.18, 329.63, 440.0, 554.37, 659.25].forEach((freq, idx) => {
      const start = t + 0.32 + idx * 0.035;
      const osc = ctx.createOscillator();
      osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, start);
      const ag = ctx.createGain();
      ag.gain.setValueAtTime(0.0001, start);
      ag.gain.linearRampToValueAtTime(0.16, start + 0.03);
      ag.gain.exponentialRampToValueAtTime(0.0001, start + 0.92);
      osc.connect(ag).connect(out);
      osc.start(start);
      osc.stop(start + 0.96);
    });
  }

  /** S5-UI-01: Instant cha-ching + glorious raygunStinger secret cache reward */
  public playSecretStash(): void {
    this.playTrimmedSingle('purchaseAccept', 'sfx', {
      gain: 0.84,
      reverbSend: 0.26,
      is2D: true,
    });
    this.playTrimmedSingle('wallBuy', 'sfx', {
      gain: 0.62,
      reverbSend: 0.3,
      delaySec: 0.04,
      is2D: true,
    });
    const stinger = this.singleBuffers.get('raygunStinger');
    if (stinger) {
      this.playBuffer(stinger, 'music', {
        gain: 0.88,
        reverbSend: 0.42,
        delaySec: 0.08,
        is2D: true,
      });
    }

    if (!this.ctx || !this.sfxBus) return;
    const t = this.ctx.currentTime;
    this.scheduleNote(t, 1760.0, 1760.0, 0.14, 'sine', 0.22);
    this.scheduleNote(t + 0.06, 2637.02, 2637.02, 0.24, 'triangle', 0.22);
  }

  /** Subtle short high-pass metallic tick for BO2 menu hover (safe before AudioContext resume) */
  public playUiHover(): void {
    if (!this.ctx || !this.sfxBus || this.muted || this.ctx.state !== 'running') return;
    const ctx = this.ctx;
    const t = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(2400, t);
    osc.frequency.exponentialRampToValueAtTime(1180, t + 0.022);

    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 1100;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.065, t + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.026);

    osc.connect(hp).connect(gain).connect(this.sfxBus);
    osc.start(t);
    osc.stop(t + 0.03);

    if (this.noiseBuffer) {
      const nSrc = ctx.createBufferSource();
      nSrc.buffer = this.noiseBuffer;
      const nHp = ctx.createBiquadFilter();
      nHp.type = 'highpass';
      nHp.frequency.value = 2600;
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.035, t);
      nGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.016);
      nSrc.connect(nHp).connect(nGain).connect(this.sfxBus);
      nSrc.start(t, Math.random() * 0.5, 0.02);
    }
  }

  /** Crisp BO2 Zombies double-transient mechanical confirm click */
  public playUiClick(): void {
    if (!this.ctx || !this.sfxBus || this.muted) return;
    const ctx = this.ctx;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    if (ctx.state !== 'running') return;

    const t = ctx.currentTime;

    // First transient: crisp mechanical switch snap
    const osc1 = ctx.createOscillator();
    osc1.type = 'square';
    osc1.frequency.setValueAtTime(1680, t);
    osc1.frequency.exponentialRampToValueAtTime(420, t + 0.02);
    const bp1 = ctx.createBiquadFilter();
    bp1.type = 'bandpass';
    bp1.frequency.value = 1450;
    bp1.Q.value = 1.4;
    const g1 = ctx.createGain();
    g1.gain.setValueAtTime(0.0001, t);
    g1.gain.linearRampToValueAtTime(0.16, t + 0.002);
    g1.gain.exponentialRampToValueAtTime(0.0001, t + 0.024);
    osc1.connect(bp1).connect(g1).connect(this.sfxBus);
    osc1.start(t);
    osc1.stop(t + 0.028);

    // Second transient: solid smoked-metal latch confirm (+26ms)
    const t2 = t + 0.026;
    const osc2 = ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(920, t2);
    osc2.frequency.exponentialRampToValueAtTime(280, t2 + 0.032);
    const g2 = ctx.createGain();
    g2.gain.setValueAtTime(0.0001, t2);
    g2.gain.linearRampToValueAtTime(0.14, t2 + 0.003);
    g2.gain.exponentialRampToValueAtTime(0.0001, t2 + 0.036);
    osc2.connect(g2).connect(this.sfxBus);
    if (this.reverbSendBus) {
      const wet = ctx.createGain();
      wet.gain.value = 0.14;
      g2.connect(wet).connect(this.reverbSendBus);
    }
    osc2.start(t2);
    osc2.stop(t2 + 0.04);

    if (this.noiseBuffer) {
      const nSrc = ctx.createBufferSource();
      nSrc.buffer = this.noiseBuffer;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 1850;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.11, t);
      ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.015);
      nSrc.connect(hp).connect(ng).connect(this.sfxBus);
      nSrc.start(t, Math.random() * 0.6, 0.02);
    }
  }

  /** Heavy ominous prison foghorn/alarm swell + deep metallic sub-bass slam on Warden arrival */
  public playBossSpawn(variant: 'WARDEN' | 'ELECTRO_WARDEN'): void {
    this.playPool('barricadeSlam', 'sfx', {
      gain: 0.78,
      reverbSend: 0.58,
      playbackRate: 0.54,
      is2D: true,
    });
    this.playPool('metalStress', 'sfx', {
      gain: 0.58,
      reverbSend: 0.66,
      delaySec: 0.06,
      playbackRate: 0.72,
      is2D: true,
    });

    if (!this.ctx || !this.sfxBus || this.muted) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;

    const dryOut = ctx.createGain();
    dryOut.gain.value = 1.0;
    dryOut.connect(this.sfxBus);
    if (this.reverbSendBus) {
      const wet = ctx.createGain();
      wet.gain.value = 0.68;
      dryOut.connect(wet).connect(this.reverbSendBus);
    }

    // Deep metallic sub-bass slam
    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(92, t);
    sub.frequency.exponentialRampToValueAtTime(24, t + 0.62);
    const subGain = ctx.createGain();
    subGain.gain.setValueAtTime(0.0001, t);
    subGain.gain.linearRampToValueAtTime(0.72, t + 0.014);
    subGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.68);
    sub.connect(subGain).connect(dryOut);
    sub.start(t);
    sub.stop(t + 0.72);

    // Metallic iron cellblock ring
    const clangPartials = variant === 'ELECTRO_WARDEN' ? [164, 246, 372] : [148, 211, 317];
    clangPartials.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx === 0 ? 'triangle' : 'square';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.86, t + 0.45);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = freq * 1.4;
      bp.Q.value = 3.2;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.18 / (idx + 1), t + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.48);
      osc.connect(bp).connect(g).connect(dryOut);
      osc.start(t);
      osc.stop(t + 0.52);
    });

    // Heavy ominous prison foghorn / alarm swell
    const hornBase = variant === 'ELECTRO_WARDEN' ? 61.74 : 55.0;
    const hornFreqs = [hornBase, hornBase * 1.018, hornBase * 2.0];
    const hornLp = ctx.createBiquadFilter();
    hornLp.type = 'lowpass';
    hornLp.frequency.setValueAtTime(180, t + 0.05);
    hornLp.frequency.linearRampToValueAtTime(640, t + 0.42);
    hornLp.frequency.exponentialRampToValueAtTime(190, t + 1.85);
    const hornGain = ctx.createGain();
    hornGain.gain.setValueAtTime(0.0001, t + 0.05);
    hornGain.gain.linearRampToValueAtTime(0.34, t + 0.36);
    hornGain.gain.exponentialRampToValueAtTime(0.0001, t + 1.9);
    hornLp.connect(hornGain).connect(dryOut);

    hornFreqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, t + 0.05);
      osc.frequency.linearRampToValueAtTime(f * 0.94, t + 1.85);
      const pg = ctx.createGain();
      pg.gain.value = idx === 2 ? 0.32 : 0.45;
      osc.connect(pg).connect(hornLp);
      osc.start(t + 0.05);
      osc.stop(t + 1.92);
    });

    // Secondary prison klaxon alarm pulse (plus high-voltage arc surge for Electro Warden)
    const alarmStart = t + 0.22;
    const alarmOsc = ctx.createOscillator();
    alarmOsc.type = 'sawtooth';
    alarmOsc.frequency.setValueAtTime(variant === 'ELECTRO_WARDEN' ? 240 : 196, alarmStart);
    alarmOsc.frequency.linearRampToValueAtTime(
      variant === 'ELECTRO_WARDEN' ? 310 : 168,
      alarmStart + 0.55
    );
    const alarmBp = ctx.createBiquadFilter();
    alarmBp.type = 'bandpass';
    alarmBp.frequency.value = 520;
    alarmBp.Q.value = 2.0;
    const alarmGain = ctx.createGain();
    alarmGain.gain.setValueAtTime(0.0001, alarmStart);
    alarmGain.gain.linearRampToValueAtTime(0.22, alarmStart + 0.14);
    alarmGain.gain.exponentialRampToValueAtTime(0.0001, alarmStart + 0.95);
    alarmOsc.connect(alarmBp).connect(alarmGain).connect(dryOut);
    alarmOsc.start(alarmStart);
    alarmOsc.stop(alarmStart + 0.98);

    if (variant === 'ELECTRO_WARDEN' && this.noiseBuffer) {
      const arcStart = t + 0.14;
      const nSrc = ctx.createBufferSource();
      nSrc.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(2400, arcStart);
      bp.frequency.exponentialRampToValueAtTime(640, arcStart + 0.52);
      bp.Q.value = 2.6;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.0001, arcStart);
      ng.gain.linearRampToValueAtTime(0.28, arcStart + 0.04);
      ng.gain.exponentialRampToValueAtTime(0.0001, arcStart + 0.54);
      nSrc.connect(bp).connect(ng).connect(dryOut);
      nSrc.start(arcStart, 0, Math.min(0.58, this.noiseBuffer.duration));
    }
  }

  /** Thunderous low-end ground impact + crunching concrete debris + prison reverb tail */
  public playBossSlam(pos?: SpatialAudioPos): void {
    this.playPool('barricadeSlam', 'sfx', {
      pos,
      gain: 0.85,
      maxDist: 1200,
      reverbSend: 0.58,
      playbackRate: 0.58 + Math.random() * 0.06,
    });
    this.playPool('concreteImpact', 'sfx', {
      pos,
      gain: 0.72,
      maxDist: 1120,
      reverbSend: 0.52,
      delaySec: 0.03,
      playbackRate: 0.72 + Math.random() * 0.1,
    });
    this.playPool('bruteSteps', 'sfx', {
      pos,
      gain: 0.64,
      maxDist: 1100,
      reverbSend: 0.48,
      playbackRate: 0.64,
    });

    const out = this.createSpatialSynthOut(pos, 1250, 0.62, 'sfx');
    if (!out || !this.ctx || this.muted) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;

    // Thunderous sub-bass seismic drop
    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(118, t);
    sub.frequency.exponentialRampToValueAtTime(24, t + 0.44);
    const sg = ctx.createGain();
    sg.gain.setValueAtTime(0.0001, t);
    sg.gain.linearRampToValueAtTime(0.78, t + 0.008);
    sg.gain.exponentialRampToValueAtTime(0.0001, t + 0.48);
    sub.connect(sg).connect(out);
    sub.start(t);
    sub.stop(t + 0.5);

    // Mid-low shockwave thump
    const punch = ctx.createOscillator();
    punch.type = 'triangle';
    punch.frequency.setValueAtTime(175, t);
    punch.frequency.exponentialRampToValueAtTime(42, t + 0.18);
    const pg = ctx.createGain();
    pg.gain.setValueAtTime(0.45, t);
    pg.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
    punch.connect(pg).connect(out);
    punch.start(t);
    punch.stop(t + 0.22);

    // Crunching concrete debris bed + tumbling rock transients
    if (this.noiseBuffer) {
      const debris = ctx.createBufferSource();
      debris.buffer = this.noiseBuffer;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(2400, t);
      lp.frequency.exponentialRampToValueAtTime(180, t + 0.58);
      const dg = ctx.createGain();
      dg.gain.setValueAtTime(0.56, t);
      dg.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
      debris.connect(lp).connect(dg).connect(out);
      debris.start(t, 0, Math.min(0.64, this.noiseBuffer.duration));

      const crunchTimes = [0.035, 0.11, 0.195];
      const crunchFreqs = [960, 680, 480];
      crunchTimes.forEach((offset, idx) => {
        if (!this.noiseBuffer) return;
        const cSrc = ctx.createBufferSource();
        cSrc.buffer = this.noiseBuffer;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = crunchFreqs[idx] ?? 600;
        bp.Q.value = 1.9;
        const cg = ctx.createGain();
        cg.gain.setValueAtTime(0.0001, t + offset);
        cg.gain.linearRampToValueAtTime(0.32 - idx * 0.06, t + offset + 0.006);
        cg.gain.exponentialRampToValueAtTime(0.0001, t + offset + 0.09);
        cSrc.connect(bp).connect(cg).connect(out);
        cSrc.start(t + offset, (idx * 0.37) % 1.2, 0.1);
      });
    }
  }

  /** Crisp metallic armor shatter + electric crackle + deep guttural Warden roar */
  public playBossHelmetBreak(pos?: SpatialAudioPos): void {
    this.playPool('metalImpact', 'sfx', {
      pos,
      gain: 0.86,
      maxDist: 1150,
      reverbSend: 0.48,
      playbackRate: 1.05 + Math.random() * 0.1,
    });
    this.playPool('ricochet', 'sfx', {
      pos,
      gain: 0.68,
      maxDist: 1150,
      reverbSend: 0.5,
      delaySec: 0.025,
      playbackRate: 1.18 + Math.random() * 0.12,
    });
    this.playPool('zmbElec', 'vox', {
      pos,
      gain: 0.45,
      maxDist: 1100,
      reverbSend: 0.44,
      delaySec: 0.04,
      playbackRate: 0.88,
    });
    this.playPool('zmbTaunt', 'vox', {
      pos,
      gain: 0.72,
      maxDist: 1200,
      reverbSend: 0.56,
      delaySec: 0.06,
      playbackRate: 0.64,
    });

    if (!this.ctx || this.muted) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;

    // 1. Metallic armor shatter + electric crackle -> sfxBus
    const sfxOut = this.createSpatialSynthOut(pos, 1180, 0.52, 'sfx');
    if (sfxOut) {
      const shardFreqs = [1380, 2140, 2920, 3760];
      shardFreqs.forEach((freq, idx) => {
        const start = t + idx * 0.022;
        const osc = ctx.createOscillator();
        osc.type = idx % 2 === 0 ? 'triangle' : 'square';
        osc.frequency.setValueAtTime(freq, start);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.48, start + 0.16 + idx * 0.025);
        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 950;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, start);
        g.gain.linearRampToValueAtTime(0.24 - idx * 0.03, start + 0.003);
        g.gain.exponentialRampToValueAtTime(0.0001, start + 0.18 + idx * 0.03);
        osc.connect(hp).connect(g).connect(sfxOut);
        osc.start(start);
        osc.stop(start + 0.28);
      });

      // Electric arc crackle bursts
      const spark = ctx.createOscillator();
      spark.type = 'sawtooth';
      spark.frequency.setValueAtTime(1950, t + 0.02);
      spark.frequency.exponentialRampToValueAtTime(340, t + 0.17);
      const spBp = ctx.createBiquadFilter();
      spBp.type = 'bandpass';
      spBp.frequency.value = 1850;
      spBp.Q.value = 2.2;
      const spG = ctx.createGain();
      spG.gain.setValueAtTime(0.26, t + 0.02);
      spG.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
      spark.connect(spBp).connect(spG).connect(sfxOut);
      spark.start(t + 0.02);
      spark.stop(t + 0.2);

      if (this.noiseBuffer) {
        const shatterNoise = ctx.createBufferSource();
        shatterNoise.buffer = this.noiseBuffer;
        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 1600;
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0.46, t);
        ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
        shatterNoise.connect(hp).connect(ng).connect(sfxOut);
        shatterNoise.start(t, 0, Math.min(0.26, this.noiseBuffer.duration));
      }
    }

    // 2. Deep guttural Warden roar -> voxBus
    const voxOut = this.createSpatialSynthOut(pos, 1200, 0.58, 'vox');
    if (voxOut) {
      const roarStart = t + 0.04;
      const formant = ctx.createBiquadFilter();
      formant.type = 'bandpass';
      formant.frequency.setValueAtTime(360, roarStart);
      formant.frequency.exponentialRampToValueAtTime(185, roarStart + 0.65);
      formant.Q.value = 2.6;

      const roarGain = ctx.createGain();
      roarGain.gain.setValueAtTime(0.0001, roarStart);
      roarGain.gain.linearRampToValueAtTime(0.55, roarStart + 0.06);
      roarGain.gain.exponentialRampToValueAtTime(0.0001, roarStart + 0.72);
      formant.connect(roarGain).connect(voxOut);

      [82, 86.5, 123].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, roarStart);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.58, roarStart + 0.68);
        const og = ctx.createGain();
        og.gain.value = idx === 2 ? 0.25 : 0.42;
        osc.connect(og).connect(formant);
        osc.start(roarStart);
        osc.stop(roarStart + 0.74);
      });
    }
  }

  /** Sharp high-voltage arc whip */
  public playBossShockBolt(pos?: SpatialAudioPos): void {
    this.playPool('zmbElec', 'sfx', {
      pos,
      gain: 0.42,
      maxDist: 960,
      reverbSend: 0.34,
      playbackRate: 1.24 + Math.random() * 0.14,
    });

    const out = this.createSpatialSynthOut(pos, 1020, 0.42, 'sfx');
    if (!out || !this.ctx || this.muted) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;

    // High-voltage whip sweep
    const whip = ctx.createOscillator();
    whip.type = 'sawtooth';
    whip.frequency.setValueAtTime(3400 + Math.random() * 450, t);
    whip.frequency.exponentialRampToValueAtTime(260, t + 0.13);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2100, t);
    bp.frequency.exponentialRampToValueAtTime(750, t + 0.13);
    bp.Q.value = 1.6;
    const wg = ctx.createGain();
    wg.gain.setValueAtTime(0.0001, t);
    wg.gain.linearRampToValueAtTime(0.42, t + 0.003);
    wg.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
    whip.connect(bp).connect(wg).connect(out);
    whip.start(t);
    whip.stop(t + 0.15);

    // Harmonic snap + 120Hz arc buzz
    const snap = ctx.createOscillator();
    snap.type = 'square';
    snap.frequency.setValueAtTime(1900, t);
    snap.frequency.exponentialRampToValueAtTime(190, t + 0.09);
    const sg = ctx.createGain();
    sg.gain.setValueAtTime(0.24, t);
    sg.gain.exponentialRampToValueAtTime(0.0001, t + 0.095);
    snap.connect(sg).connect(out);
    snap.start(t);
    snap.stop(t + 0.11);

    const buzz = ctx.createOscillator();
    buzz.type = 'sawtooth';
    buzz.frequency.setValueAtTime(120, t);
    const bg = ctx.createGain();
    bg.gain.setValueAtTime(0.22, t);
    bg.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
    buzz.connect(bg).connect(out);
    buzz.start(t);
    buzz.stop(t + 0.15);

    if (this.noiseBuffer) {
      const crack = ctx.createBufferSource();
      crack.buffer = this.noiseBuffer;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 2200;
      const cg = ctx.createGain();
      cg.gain.setValueAtTime(0.38, t);
      cg.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
      crack.connect(hp).connect(cg).connect(out);
      crack.start(t, Math.random() * 0.8, 0.15);
    }
  }

  /** Iron chain & padlock slam when locked=true; crisp lock snap & hydraulic hiss release when locked=false */
  public playMachineLockdown(locked: boolean, pos?: SpatialAudioPos): void {
    if (locked) {
      this.playPool('metalImpact', 'sfx', {
        pos,
        gain: 0.78,
        maxDist: 1050,
        reverbSend: 0.48,
        playbackRate: 0.84 + Math.random() * 0.08,
      });
      this.playPool('barricadeSlam', 'sfx', {
        pos,
        gain: 0.74,
        maxDist: 1050,
        reverbSend: 0.5,
        delaySec: 0.08,
        playbackRate: 0.78,
      });
      this.playTrimmedSingle('papDeny', 'sfx', {
        pos,
        gain: 0.54,
        maxDist: 1000,
        reverbSend: 0.36,
        delaySec: 0.12,
      });
    } else {
      this.playPool('metalImpact', 'sfx', {
        pos,
        gain: 0.58,
        maxDist: 1000,
        reverbSend: 0.4,
        playbackRate: 1.22,
      });
      this.playTrimmedSingle('purchaseAccept', 'sfx', {
        pos,
        gain: 0.54,
        maxDist: 1000,
        reverbSend: 0.35,
        delaySec: 0.05,
      });
    }

    const out = this.createSpatialSynthOut(pos, 1050, locked ? 0.5 : 0.42, 'sfx');
    if (!out || !this.ctx || this.muted) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;

    if (locked) {
      // Heavy clanking iron chain links
      const clinkPairs: readonly (readonly [number, number])[] = [
        [920, 1410],
        [1180, 1790],
        [760, 1230],
      ];
      clinkPairs.forEach(([f1, f2], idx) => {
        const start = t + idx * 0.045;
        [f1, f2].forEach((freq) => {
          const osc = ctx.createOscillator();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, start);
          osc.frequency.exponentialRampToValueAtTime(freq * 0.72, start + 0.075);
          const g = ctx.createGain();
          g.gain.setValueAtTime(0.0001, start);
          g.gain.linearRampToValueAtTime(0.22, start + 0.003);
          g.gain.exponentialRampToValueAtTime(0.0001, start + 0.085);
          osc.connect(g).connect(out);
          osc.start(start);
          osc.stop(start + 0.095);
        });
      });

      // Heavy padlock slam
      const slamAt = t + 0.11;
      const slamSub = ctx.createOscillator();
      slamSub.type = 'sine';
      slamSub.frequency.setValueAtTime(150, slamAt);
      slamSub.frequency.exponentialRampToValueAtTime(38, slamAt + 0.22);
      const ssg = ctx.createGain();
      ssg.gain.setValueAtTime(0.58, slamAt);
      ssg.gain.exponentialRampToValueAtTime(0.0001, slamAt + 0.24);
      slamSub.connect(ssg).connect(out);
      slamSub.start(slamAt);
      slamSub.stop(slamAt + 0.26);

      const latch = ctx.createOscillator();
      latch.type = 'square';
      latch.frequency.setValueAtTime(640, slamAt);
      latch.frequency.exponentialRampToValueAtTime(180, slamAt + 0.08);
      const lg = ctx.createGain();
      lg.gain.setValueAtTime(0.32, slamAt);
      lg.gain.exponentialRampToValueAtTime(0.0001, slamAt + 0.09);
      latch.connect(lg).connect(out);
      latch.start(slamAt);
      latch.stop(slamAt + 0.1);
    } else {
      // Crisp lock snap
      const snapSteps: readonly [number, number, number][] = [
        [0, 1920, 680],
        [0.032, 2450, 920],
      ];
      snapSteps.forEach(([delay, fStart, fEnd]) => {
        const start = t + delay;
        const osc = ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(fStart, start);
        osc.frequency.exponentialRampToValueAtTime(fEnd, start + 0.042);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, start);
        g.gain.linearRampToValueAtTime(0.3, start + 0.002);
        g.gain.exponentialRampToValueAtTime(0.0001, start + 0.048);
        osc.connect(g).connect(out);
        osc.start(start);
        osc.stop(start + 0.055);
      });

      // Hydraulic hiss release
      const hissAt = t + 0.035;
      if (this.noiseBuffer) {
        const hiss = ctx.createBufferSource();
        hiss.buffer = this.noiseBuffer;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(1800, hissAt);
        bp.frequency.exponentialRampToValueAtTime(520, hissAt + 0.34);
        bp.Q.value = 1.5;
        const hg = ctx.createGain();
        hg.gain.setValueAtTime(0.0001, hissAt);
        hg.gain.linearRampToValueAtTime(0.44, hissAt + 0.025);
        hg.gain.exponentialRampToValueAtTime(0.0001, hissAt + 0.36);
        hiss.connect(bp).connect(hg).connect(out);
        hiss.start(hissAt, 0, Math.min(0.4, this.noiseBuffer.duration));
      }

      const hydroTone = ctx.createOscillator();
      hydroTone.type = 'triangle';
      hydroTone.frequency.setValueAtTime(160, hissAt);
      hydroTone.frequency.exponentialRampToValueAtTime(310, hissAt + 0.2);
      const htg = ctx.createGain();
      htg.gain.setValueAtTime(0.0001, hissAt);
      htg.gain.linearRampToValueAtTime(0.18, hissAt + 0.02);
      htg.gain.exponentialRampToValueAtTime(0.0001, hissAt + 0.22);
      hydroTone.connect(htg).connect(out);
      hydroTone.start(hissAt);
      hydroTone.stop(hissAt + 0.24);
    }
  }

  /** Crisp metallic brass key chime + low dramatic reveal hit */
  public playKeyPickup(pos?: SpatialAudioPos): void {
    const out = this.createSpatialSynthOut(pos, 960, 0.44, 'sfx');
    if (!out || !this.ctx || this.muted) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;

    // Metallic brass key ring transients (inharmonic bell partials)
    const chimeNotes: readonly [number, number, number][] = [
      [0, 1480, 0.24],
      [0.025, 2217.46, 0.2],
      [0.055, 2959.96, 0.18],
      [0.095, 3520, 0.15],
    ];
    chimeNotes.forEach(([delay, freq, peak]) => {
      const start = t + delay;
      const osc = ctx.createOscillator();
      osc.type = delay === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, start);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.985, start + 0.34);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(peak, start + 0.003);
      g.gain.exponentialRampToValueAtTime(0.0001, start + 0.38);
      osc.connect(g).connect(out);
      osc.start(start);
      osc.stop(start + 0.4);
    });

    // Crisp brass key jingle scrape
    if (this.noiseBuffer) {
      const jingle = ctx.createBufferSource();
      jingle.buffer = this.noiseBuffer;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 2800;
      const jg = ctx.createGain();
      jg.gain.setValueAtTime(0.0001, t);
      jg.gain.linearRampToValueAtTime(0.24, t + 0.006);
      jg.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
      jingle.connect(hp).connect(jg).connect(out);
      jingle.start(t, 0, Math.min(0.11, this.noiseBuffer.duration));
    }

    // Low dramatic reveal sub hit
    const revealAt = t + 0.035;
    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(132, revealAt);
    sub.frequency.exponentialRampToValueAtTime(42, revealAt + 0.42);
    const sg = ctx.createGain();
    sg.gain.setValueAtTime(0.0001, revealAt);
    sg.gain.linearRampToValueAtTime(0.46, revealAt + 0.012);
    sg.gain.exponentialRampToValueAtTime(0.0001, revealAt + 0.46);
    sub.connect(sg).connect(out);
    sub.start(revealAt);
    sub.stop(revealAt + 0.48);
  }

  /** Rising spectral shimmer + chime routed through sfxBus & reverbSendBus */
  public playSoulAbsorb(pos?: SpatialAudioPos): void {
    const out = this.createSpatialSynthOut(pos, 1020, 0.56, 'sfx');
    if (!out || !this.ctx || this.muted) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;

    // Rising spectral harmonic shimmer
    const shimmerVoices: readonly [number, number, number][] = [
      [246.94, 740, 0.16],
      [369.99, 1108.73, 0.13],
    ];
    shimmerVoices.forEach(([fStart, fEnd, peak], idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx === 0 ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(fStart, t);
      osc.frequency.exponentialRampToValueAtTime(fEnd, t + 0.36);

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(fStart * 1.4, t);
      bp.frequency.exponentialRampToValueAtTime(fEnd * 1.35, t + 0.36);
      bp.Q.value = 2.2;

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(peak, t + 0.07);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
      osc.connect(bp).connect(g).connect(out);
      osc.start(t);
      osc.stop(t + 0.44);
    });

    // Ethereal rising breath whoosh
    if (this.noiseBuffer) {
      const breath = ctx.createBufferSource();
      breath.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(480, t);
      bp.frequency.exponentialRampToValueAtTime(2200, t + 0.34);
      bp.Q.value = 3.0;
      const bg = ctx.createGain();
      bg.gain.setValueAtTime(0.0001, t);
      bg.gain.linearRampToValueAtTime(0.22, t + 0.08);
      bg.gain.exponentialRampToValueAtTime(0.0001, t + 0.38);
      breath.connect(bp).connect(bg).connect(out);
      breath.start(t, Math.random() * 0.6, Math.min(0.4, this.noiseBuffer.duration));
    }

    // Crystalline relay-capture chime
    [659.25, 987.77, 1318.51].forEach((freq, idx) => {
      const start = t + 0.14 + idx * 0.045;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      const cg = ctx.createGain();
      cg.gain.setValueAtTime(0.0001, start);
      cg.gain.linearRampToValueAtTime(0.15, start + 0.01);
      cg.gain.exponentialRampToValueAtTime(0.0001, start + 0.34);
      osc.connect(cg).connect(out);
      osc.start(start);
      osc.stop(start + 0.36);
    });
  }

  /** Resonant warm 3-note lock-on chord + electric relay thump */
  public playRelayComplete(pos?: SpatialAudioPos): void {
    const out = this.createSpatialSynthOut(pos, 1180, 0.52, 'sfx');
    if (!out || !this.ctx || this.muted) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;

    // Electric relay thump
    const thump = ctx.createOscillator();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(165, t);
    thump.frequency.exponentialRampToValueAtTime(44, t + 0.26);
    const tg = ctx.createGain();
    tg.gain.setValueAtTime(0.0001, t);
    tg.gain.linearRampToValueAtTime(0.56, t + 0.006);
    tg.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
    thump.connect(tg).connect(out);
    thump.start(t);
    thump.stop(t + 0.3);

    if (this.noiseBuffer) {
      const snap = ctx.createBufferSource();
      snap.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1350;
      bp.Q.value = 2.0;
      const sg = ctx.createGain();
      sg.gain.setValueAtTime(0.28, t);
      sg.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
      snap.connect(bp).connect(sg).connect(out);
      snap.start(t, 0, Math.min(0.1, this.noiseBuffer.duration));
    }

    // Resonant warm 3-note lock-on chord (D major: D4, F#4, A4 + warm D5 bloom)
    const chordFreqs: readonly [number, number][] = [
      [293.66, 0.04],
      [369.99, 0.11],
      [440.0, 0.18],
      [587.33, 0.22],
    ];
    chordFreqs.forEach(([freq, delay], idx) => {
      const start = t + delay;
      const osc = ctx.createOscillator();
      osc.type = idx < 3 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, start);

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(2200, start);
      lp.frequency.exponentialRampToValueAtTime(780, start + 0.72);

      const cg = ctx.createGain();
      cg.gain.setValueAtTime(0.0001, start);
      cg.gain.linearRampToValueAtTime(idx === 3 ? 0.14 : 0.21, start + 0.018);
      cg.gain.exponentialRampToValueAtTime(0.0001, start + 0.78);
      osc.connect(lp).connect(cg).connect(out);
      osc.start(start);
      osc.stop(start + 0.82);
    });
  }

  /** Prison evacuation klaxon alarm burst echoing in prison reverb */
  public playExtractionSiren(): void {
    if (!this.ctx || !this.sfxBus || this.muted) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;

    const dryOut = ctx.createGain();
    dryOut.gain.value = 0.86;
    dryOut.connect(this.sfxBus);
    if (this.reverbSendBus) {
      const wet = ctx.createGain();
      wet.gain.value = 0.65;
      dryOut.connect(wet).connect(this.reverbSendBus);
    }

    // 3 repeating industrial evacuation klaxon bursts
    const burstStarts = [0, 0.48, 0.96];
    burstStarts.forEach((offset) => {
      const start = t + offset;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(680, start);
      bp.frequency.linearRampToValueAtTime(980, start + 0.16);
      bp.frequency.linearRampToValueAtTime(620, start + 0.36);
      bp.Q.value = 2.2;

      const bg = ctx.createGain();
      bg.gain.setValueAtTime(0.0001, start);
      bg.gain.linearRampToValueAtTime(0.28, start + 0.035);
      bg.gain.setValueAtTime(0.26, start + 0.24);
      bg.gain.exponentialRampToValueAtTime(0.0001, start + 0.41);
      bp.connect(bg).connect(dryOut);

      [392, 396.5].forEach((baseFreq) => {
        const osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(baseFreq, start);
        osc.frequency.linearRampToValueAtTime(baseFreq * 1.48, start + 0.16);
        osc.frequency.linearRampToValueAtTime(baseFreq * 1.08, start + 0.38);
        osc.connect(bp);
        osc.start(start);
        osc.stop(start + 0.43);
      });
    });
  }

  /** Deep rhythmic twin-blade helicopter rotor pulse + dramatic brass horn */
  public playChopperApproach(): void {
    if (!this.ctx || !this.sfxBus || this.muted) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;

    const out = ctx.createGain();
    out.gain.value = 0.92;
    out.connect(this.sfxBus);
    if (this.reverbSendBus) {
      const wet = ctx.createGain();
      wet.gain.value = 0.52;
      out.connect(wet).connect(this.reverbSendBus);
    }

    // Rhythmic twin-blade helicopter rotor pulses (~13 slaps across 2.1s)
    const pulseCount = 13;
    for (let i = 0; i < pulseCount; i++) {
      const progress = i / (pulseCount - 1);
      const pulseAt = t + i * 0.155;
      const envGain = 0.14 + Math.sin(progress * Math.PI * 0.85) * 0.34;

      const rotorSub = ctx.createOscillator();
      rotorSub.type = 'sine';
      rotorSub.frequency.setValueAtTime(64, pulseAt);
      rotorSub.frequency.exponentialRampToValueAtTime(32, pulseAt + 0.095);
      const rsg = ctx.createGain();
      rsg.gain.setValueAtTime(0.0001, pulseAt);
      rsg.gain.linearRampToValueAtTime(envGain, pulseAt + 0.012);
      rsg.gain.exponentialRampToValueAtTime(0.0001, pulseAt + 0.115);
      rotorSub.connect(rsg).connect(out);
      rotorSub.start(pulseAt);
      rotorSub.stop(pulseAt + 0.125);

      if (this.noiseBuffer) {
        const slap = ctx.createBufferSource();
        slap.buffer = this.noiseBuffer;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(220 + progress * 180, pulseAt);
        bp.Q.value = 1.6;
        const sg = ctx.createGain();
        sg.gain.setValueAtTime(0.0001, pulseAt);
        sg.gain.linearRampToValueAtTime(envGain * 0.72, pulseAt + 0.014);
        sg.gain.exponentialRampToValueAtTime(0.0001, pulseAt + 0.1);
        slap.connect(bp).connect(sg).connect(out);
        slap.start(pulseAt, (i * 0.13) % 1.1, Math.min(0.11, this.noiseBuffer.duration));
      }
    }

    // Dramatic brass extraction horn swell
    const hornAt = t + 0.28;
    const hornFilter = ctx.createBiquadFilter();
    hornFilter.type = 'lowpass';
    hornFilter.frequency.setValueAtTime(220, hornAt);
    hornFilter.frequency.linearRampToValueAtTime(980, hornAt + 0.55);
    hornFilter.frequency.exponentialRampToValueAtTime(340, hornAt + 1.85);

    const hornGain = ctx.createGain();
    hornGain.gain.setValueAtTime(0.0001, hornAt);
    hornGain.gain.linearRampToValueAtTime(0.32, hornAt + 0.38);
    hornGain.gain.exponentialRampToValueAtTime(0.0001, hornAt + 1.9);
    hornFilter.connect(hornGain).connect(out);

    [73.42, 74.1, 110.0, 146.83].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, hornAt);
      const pg = ctx.createGain();
      pg.gain.value = idx < 2 ? 0.34 : 0.24;
      osc.connect(pg).connect(hornFilter);
      osc.start(hornAt);
      osc.stop(hornAt + 1.95);
    });
  }

  /** Plays the Call of Duty Black Ops Victory Theme on helicopter extraction victory */
  public playVictoryFanfare(): void {
    this.stopGameAmbience(0.5);
    this.stopActiveRoundAudio();
    this.stopElectricTrapAudio();
    if (!this.ctx || !this.musicBus) return;
    const nonce = ++this.roundPlayNonce;
    const buf = this.singleBuffers.get('victoryTheme');
    if (buf) {
      this.playRoundBuffer(buf, 0.94, 0.22);
      return;
    }

    void this.loadSingleClipNow('victoryTheme').then((loaded) => {
      if (this.roundPlayNonce !== nonce) return;
      if (loaded) {
        this.playRoundBuffer(loaded, 0.94, 0.22);
        return;
      }
      this.playSynthVictoryFallback();
    });
  }

  private playSynthVictoryFallback(): void {
    if (!this.ctx || !this.musicBus || this.muted) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;

    const musicOut = ctx.createGain();
    musicOut.gain.value = 0.88;
    musicOut.connect(this.musicBus);
    if (this.reverbSendBus) {
      const wet = ctx.createGain();
      wet.gain.value = 0.58;
      musicOut.connect(wet).connect(this.reverbSendBus);
    }

    // Opening sub-bass impact hit on sfxBus (falls back to musicOut if needed)
    const impactBus = this.sfxBus ?? musicOut;
    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(118, t);
    sub.frequency.exponentialRampToValueAtTime(32, t + 0.65);
    const sg = ctx.createGain();
    sg.gain.setValueAtTime(0.0001, t);
    sg.gain.linearRampToValueAtTime(0.68, t + 0.01);
    sg.gain.exponentialRampToValueAtTime(0.0001, t + 0.72);
    sub.connect(sg).connect(impactBus);
    sub.start(t);
    sub.stop(t + 0.76);

    if (this.noiseBuffer) {
      const crash = ctx.createBufferSource();
      crash.buffer = this.noiseBuffer;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 1500;
      const cg = ctx.createGain();
      cg.gain.setValueAtTime(0.28, t);
      cg.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
      crash.connect(hp).connect(cg).connect(impactBus);
      crash.start(t, 0, Math.min(0.6, this.noiseBuffer.duration));
    }

    // 3-chord BO2 dark-triumphant progression: Dm -> Csus2 -> D Major (Picardy third resolution)
    const progression: readonly { start: number; dur: number; freqs: readonly number[]; peak: number }[] = [
      {
        start: 0.02,
        dur: 0.9,
        freqs: [146.83, 174.61, 220.0, 293.66],
        peak: 0.16,
      },
      {
        start: 0.72,
        dur: 0.85,
        freqs: [130.81, 196.0, 220.0, 329.63],
        peak: 0.17,
      },
      {
        start: 1.42,
        dur: 2.25,
        freqs: [146.83, 220.0, 293.66, 369.99, 440.0, 587.33],
        peak: 0.19,
      },
    ];

    progression.forEach((chord) => {
      chord.freqs.forEach((freq, idx) => {
        const noteStart = t + chord.start + idx * 0.032;
        const osc = ctx.createOscillator();
        osc.type = idx % 2 === 0 ? 'sawtooth' : 'triangle';
        osc.frequency.setValueAtTime(freq, noteStart);

        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(2400, noteStart);
        lp.frequency.exponentialRampToValueAtTime(620, noteStart + chord.dur);

        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0.0001, noteStart);
        ng.gain.linearRampToValueAtTime(chord.peak, noteStart + 0.022);
        ng.gain.exponentialRampToValueAtTime(0.0001, noteStart + chord.dur);

        osc.connect(lp).connect(ng).connect(musicOut);
        osc.start(noteStart);
        osc.stop(noteStart + chord.dur + 0.05);
      });
    });
  }

  /** Crisp retro tactical ping beep (local + co-op synced) */
  public playTacticalPing(pos?: SpatialAudioPos): void {
    const cached = this.singleBuffers.get('tacticalPing');
    if (cached) {
      this.playBuffer(cached, 'sfx', {
        pos,
        gain: 0.56,
        maxDist: 1600,
        reverbSend: 0.22,
        is2D: !pos,
      });
      return;
    }
    void this.loadSingleClipNow('tacticalPing').then((buf) => {
      if (buf) {
        this.playBuffer(buf, 'sfx', { pos, gain: 0.56, maxDist: 1600, reverbSend: 0.22, is2D: !pos });
      }
    });
  }

  /** Heavy explosion pool for Red Fuel Barrels, PhD Flopper dives, and Monkey Bomb blasts */
  public playCustomExplosion(pos?: SpatialAudioPos, gainScale = 1.0): void {
    const src = this.playPool('customExplosion', 'sfx', {
      pos,
      gain: 0.92 * gainScale,
      maxDist: 1350,
      reverbSend: 0.46,
      playbackRate: 0.94 + Math.random() * 0.12,
    });
    if (!src) {
      this.playGrenadeExplosion(pos);
    }
  }

  /** Electric Cherry reload discharge burst */
  public playElectricCherryBurst(pos?: SpatialAudioPos): void {
    const hum = this.singleBuffers.get('energyHum');
    if (hum) {
      this.playBuffer(hum, 'sfx', {
        pos,
        gain: 0.62,
        maxDist: 920,
        reverbSend: 0.34,
        playbackRate: 1.35,
      });
    }
    this.playPool('zmbElec', 'sfx', {
      pos,
      gain: 0.76,
      maxDist: 920,
      reverbSend: 0.36,
      playbackRate: 1.08 + Math.random() * 0.12,
    });
  }

  /** PhD Flopper dive shockwave boom */
  public playPhdFlopperBoom(pos?: SpatialAudioPos): void {
    this.playCustomExplosion(pos, 1.05);
    const pulse = this.singleBuffers.get('energyPulsing');
    if (pulse) {
      this.playBuffer(pulse, 'sfx', {
        pos,
        gain: 0.46,
        maxDist: 980,
        reverbSend: 0.35,
        playbackRate: 0.78,
      });
    }
  }

  /** Double Pack-a-Punch Elemental Ammo Mod proc audio */
  public playElementalModProc(mod: ElementalAmmoMod, pos?: SpatialAudioPos): void {
    if (mod === 'DEAD_WIRE') {
      const hum = this.singleBuffers.get('energyHum');
      if (hum) {
        this.playBuffer(hum, 'sfx', { pos, gain: 0.54, maxDist: 980, reverbSend: 0.32, playbackRate: 1.45 });
      }
      this.playPool('zmbElec', 'sfx', { pos, gain: 0.75, maxDist: 980, reverbSend: 0.36 });
    } else if (mod === 'BLAST_FURNACE') {
      this.playCustomExplosion(pos, 0.72);
    } else if (mod === 'CRYO_FREEZE') {
      const pulse = this.singleBuffers.get('energyPulsing');
      if (pulse) {
        this.playBuffer(pulse, 'sfx', { pos, gain: 0.48, maxDist: 920, reverbSend: 0.4, playbackRate: 1.65 });
      }
    } else if (mod === 'BRAIN_ROT') {
      const build = this.singleBuffers.get('energyBuildUp');
      if (build) {
        this.playBuffer(build, 'sfx', { pos, gain: 0.55, maxDist: 920, reverbSend: 0.45, playbackRate: 1.25 });
      }
    }
  }

  /** Generator Brownout warning / blackout surge / power restore cues */
  public playBrownoutWarning(): void {
    const pulse = this.singleBuffers.get('energyPulsing');
    if (pulse) {
      this.playBuffer(pulse, 'sfx', { gain: 0.62, reverbSend: 0.48, is2D: true, playbackRate: 0.86 });
    }
  }

  public playBrownoutStart(): void {
    const gen = this.singleBuffers.get('generatorHum');
    if (gen) {
      this.playBuffer(gen, 'sfx', { gain: 0.68, reverbSend: 0.55, is2D: true, playbackRate: 0.68 });
    }
    this.setBrownoutLoop(true);
  }

  public playBrownoutRestore(): void {
    this.setBrownoutLoop(false);
    const build = this.singleBuffers.get('energyBuildUp');
    if (build) {
      this.playBuffer(build, 'sfx', { gain: 0.72, reverbSend: 0.42, is2D: true, playbackRate: 1.05 });
    }
  }

  public setBrownoutLoop(active: boolean): void {
    if (!active) {
      if (this.brownoutLoopSrc) {
        try {
          this.brownoutLoopSrc.stop();
          this.brownoutLoopSrc.disconnect();
        } catch {
          // ignore
        }
        this.brownoutLoopSrc = null;
      }
      if (this.brownoutLoopGain) {
        try {
          this.brownoutLoopGain.disconnect();
        } catch {
          // ignore
        }
        this.brownoutLoopGain = null;
      }
      return;
    }

    if (this.brownoutLoopSrc || !this.ctx || !this.sfxBus) return;
    const buf = this.singleBuffers.get('generatorHum') ?? this.singleBuffers.get('energyHum');
    if (!buf) return;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    src.playbackRate.value = 0.76;

    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 420;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, this.ctx.currentTime);
    g.gain.linearRampToValueAtTime(0.24, this.ctx.currentTime + 0.8);

    src.connect(lp).connect(g).connect(this.sfxBus);
    src.start();
    this.brownoutLoopSrc = src;
    this.brownoutLoopGain = g;
  }

  /** Monkey Bomb full authentic audio lifecycle: wind-up ratchet + raise/throw vox */
  public playMonkeyThrow(upgraded: boolean, pos?: SpatialAudioPos): void {
    const ratchet = this.singleBuffers.get('monkeyRatchet');
    if (ratchet) {
      this.playBuffer(ratchet, 'sfx', { pos, gain: 0.65, maxDist: 980, reverbSend: 0.24 });
    }
    this.playPool(upgraded ? 'monkeyRaiseVoxUpgraded' : 'monkeyRaiseVox', 'vox', {
      pos,
      gain: 0.72,
      maxDist: 1050,
      reverbSend: 0.34,
      delaySec: 0.04,
    });
    this.playPool(upgraded ? 'monkeyThrowUpgraded' : 'monkeyThrow', 'sfx', {
      pos,
      gain: 0.68,
      maxDist: 980,
      reverbSend: 0.28,
      delaySec: 0.14,
    });
  }

  /** Monkey Bomb lands: impact + authentic Monkey song (or rare dubstep!) + cymbal claps */
  public playMonkeyLandAndLure(monkeyId: number, upgraded: boolean, pos?: SpatialAudioPos): void {
    this.playPool('monkeyLand', 'sfx', {
      pos,
      gain: 0.64,
      maxDist: 1050,
      reverbSend: 0.3,
    });

    const nodes: AudioBufferSourceNode[] = [];
    const useDubstep = upgraded || Math.random() < 0.12;
    const dubBuf = useDubstep ? this.singleBuffers.get('monkeyDubstep') : undefined;
    if (dubBuf) {
      const s = this.playBuffer(dubBuf, 'sfx', {
        pos,
        gain: 0.72,
        maxDist: 1200,
        reverbSend: 0.35,
      });
      if (s) nodes.push(s);
    } else {
      const s = this.playPool('monkeySong', 'sfx', {
        pos,
        gain: 0.74,
        maxDist: 1200,
        reverbSend: 0.36,
      });
      if (s) nodes.push(s);
    }

    const cymbal =
      this.singleBuffers.get(pos ? 'monkeyCymbalMono' : 'monkeyCymbalStereo') ??
      this.singleBuffers.get('monkeyCymbalStereo');
    if (cymbal) {
      for (const d of [0.35, 1.35, 2.35, 3.25, 4.0]) {
        const cs = this.playBuffer(cymbal, 'sfx', {
          pos,
          gain: 0.44,
          maxDist: 1100,
          reverbSend: 0.32,
          delaySec: d,
        });
        if (cs) nodes.push(cs);
      }
    }

    this.activeMonkeySongs.set(monkeyId, nodes);
  }

  /** Final warning scream right before Monkey Bomb explodes */
  public playMonkeyScream(upgraded: boolean, pos?: SpatialAudioPos): void {
    const key: SingleClipKey = upgraded ? 'monkeyScreamUpgraded' : 'monkeyScream';
    const buf = this.singleBuffers.get(key) ?? this.singleBuffers.get('monkeyScream');
    if (buf) {
      this.playBuffer(buf, 'vox', { pos, gain: 0.82, maxDist: 1200, reverbSend: 0.4 });
    }
  }

  /** Monkey Bomb massive detonation + authentic explode vox */
  public playMonkeyExplode(monkeyId: number, upgraded: boolean, pos?: SpatialAudioPos): void {
    this.stopMonkeyAudio(monkeyId);
    this.playPool(upgraded ? 'monkeyExplodeVoxUpgraded' : 'monkeyExplodeVox', 'vox', {
      pos,
      gain: 0.84,
      maxDist: 1200,
      reverbSend: 0.42,
    });
    this.playCustomExplosion(pos, 1.15);
  }

  public stopMonkeyAudio(monkeyId: number): void {
    const nodes = this.activeMonkeySongs.get(monkeyId);
    if (!nodes) return;
    for (const n of nodes) {
      try {
        n.stop();
        n.disconnect();
      } catch {
        // ignore
      }
    }
    this.activeMonkeySongs.delete(monkeyId);
  }

  public stopAllMonkeyAudio(): void {
    for (const id of Array.from(this.activeMonkeySongs.keys())) {
      this.stopMonkeyAudio(id);
    }
  }
}
