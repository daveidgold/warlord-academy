import type { Element } from './units';
import type { Stat } from './jobs';

/** Short effects that sit on a unit for a few of its turns. */
export type Status = 'burn' | 'chill' | 'dim' | 'ward' | 'regen' | 'haste';

export const STATUS: Record<Status, { emoji: string; name: string; desc: string }> = {
  burn: { emoji: '🔥', name: 'Burn', desc: 'Loses 3 HP at the start of each turn' },
  chill: { emoji: '❄️', name: 'Chill', desc: 'Moves 2 squares less' },
  dim: { emoji: '🌑', name: 'Dim', desc: 'Attack is 3 lower' },
  ward: { emoji: '🔮', name: 'Ward', desc: 'The next hit does half damage' },
  regen: { emoji: '🌱', name: 'Regrow', desc: 'Heals 4 HP at the start of each turn' },
  haste: { emoji: '💨', name: 'Haste', desc: 'Moves 2 squares more' },
};

/**
 * Who a skill can be aimed at.
 * enemy: one enemy in range. friend: one teammate in range (or yourself). fallen: a knocked-out teammate in range.
 * self: no aiming, it happens around the user.
 */
export type Aim = 'enemy' | 'friend' | 'fallen' | 'self';

export interface Skill {
  kind: 'skill';
  id: string;
  job: string;
  name: string;
  emoji: string;
  desc: string;
  /** Job points to learn it. */
  jp: number;
  /** MP to use it. */
  mp: number;
  aim: Aim;
  /** Reach in squares. Leave out to use the unit's own attack range. */
  range?: number;
  /** Also reaches everyone this close to the target (or to the user for self skills). */
  area?: number;
  /** Jumps on to this many more enemies close by. */
  chain?: number;
  /** Damage compared with a normal attack. 0 or missing means no damage. */
  dmg?: number;
  /** Extra damage multiplier for each teammate standing next to the target. */
  pack?: number;
  /** Ignores armor. */
  pierce?: boolean;
  /** Heals this share of max HP. */
  heal?: number;
  status?: Status;
  /** How many of its turns the effect lasts. */
  turns?: number;
  stun?: boolean;
  /** Pushes the target back this many squares. */
  push?: number;
  /** Appears behind the target first. */
  behind?: boolean;
  /** The chosen teammate takes another turn right away. */
  again?: boolean;
  element?: Element;
  /** A spirit animal that appears, with a true fact about it. */
  spirit?: { emoji: string; fact: string };
}

export type TalentKind = 'regen' | 'mpRegen' | 'thorns' | 'counter' | 'startWard' | 'float';

export interface Talent {
  kind: 'talent';
  id: string;
  job: string;
  name: string;
  emoji: string;
  desc: string;
  jp: number;
  stats?: Partial<Record<Stat | 'mag', number>>;
  perk?: TalentKind;
}

export type Ability = Skill | Talent;

type S = Omit<Skill, 'kind' | 'job'>;
type T = Omit<Talent, 'kind' | 'job'>;
const job = (id: string, skills: S[], talent: T): Ability[] => [
  ...skills.map((s): Skill => ({ kind: 'skill', job: id, ...s })),
  { kind: 'talent', job: id, ...talent },
];

export const ABILITIES: Ability[] = [
  // ===== hero =====
  ...job('squire', [
    { id: 'shield_wall', name: 'Shield Wall', emoji: '🛡️', jp: 10, mp: 3, aim: 'self', area: 1, status: 'ward', turns: 3, desc: 'You and friends next to you take half damage from the next hit.' },
    { id: 'rally_cry', name: 'Rally Cry', emoji: '📣', jp: 25, mp: 4, aim: 'self', area: 3, status: 'haste', turns: 2, desc: 'Friends within 3 squares move farther for 2 turns.' },
    { id: 'heros_charge', name: "Hero's Charge", emoji: '💥', jp: 45, mp: 5, aim: 'enemy', range: 1, dmg: 2.4, push: 2, desc: 'A huge hit that pushes the enemy back.' },
  ], { id: 'strike_back', name: 'Strike Back', emoji: '🤺', jp: 30, perk: 'counter', desc: 'When an enemy next to you attacks, you hit back.' }),
  ...job('archer', [
    { id: 'pin_down', name: 'Pin Down', emoji: '📌', jp: 10, mp: 3, aim: 'enemy', dmg: 1.6, status: 'chill', turns: 2, desc: 'An arrow to the boots. The enemy moves slower.' },
    { id: 'long_shot', name: 'Long Shot', emoji: '🎯', jp: 25, mp: 3, aim: 'enemy', range: 6, dmg: 2, desc: 'Hits an enemy up to 6 squares away.' },
    { id: 'arrow_storm', name: 'Storm of Arrows', emoji: '🌧️', jp: 45, mp: 6, aim: 'enemy', area: 2, dmg: 1.6, desc: 'Arrows rain on every enemy within 2 squares of the target.' },
  ], { id: 'hawk_eyes', name: 'Hawk Eyes', emoji: '👁️', jp: 30, stats: { range: 1 }, desc: 'Attack from 1 square farther away.' }),
  ...job('healer', [
    { id: 'mend', name: 'Mend', emoji: '💚', jp: 10, mp: 3, aim: 'friend', range: 3, heal: 0.5, element: 'light', desc: 'Heals one friend for half their HP.' },
    { id: 'ward_of_light', name: 'Ward of Light', emoji: '🕯️', jp: 25, mp: 4, aim: 'friend', range: 3, area: 1, status: 'ward', turns: 3, element: 'light', desc: 'A glowing ward protects a friend and anyone next to them.' },
    { id: 'second_dawn', name: 'Second Dawn', emoji: '🌅', jp: 45, mp: 7, aim: 'fallen', range: 4, heal: 0.6, element: 'light', desc: 'Wakes a knocked-out friend from up to 4 squares away.' },
  ], { id: 'warm_heart', name: 'Warm Heart', emoji: '💗', jp: 30, perk: 'regen', desc: 'Heal 3 HP at the start of each turn.' }),
  ...job('ninja', [
    { id: 'throwing_star', name: 'Throwing Star', emoji: '✴️', jp: 10, mp: 2, aim: 'enemy', range: 3, dmg: 1.8, desc: 'A quick throw from up to 3 squares away.' },
    { id: 'shadow_step', name: 'Shadow Step', emoji: '👤', jp: 25, mp: 4, aim: 'enemy', range: 4, dmg: 1.8, behind: true, element: 'shadow', desc: 'Step through the shadows and strike from behind.' },
    { id: 'thousand_cuts', name: 'Thousand Cuts', emoji: '🌀', jp: 45, mp: 6, aim: 'self', area: 2, dmg: 1.7, desc: 'A blur of blades hits every enemy within 2 squares.' },
  ], { id: 'light_feet', name: 'Light Feet', emoji: '👣', jp: 30, stats: { move: 1 }, desc: 'Move 1 square farther.' }),
  ...job('mage', [
    { id: 'frost_ring', name: 'Frost Ring', emoji: '❄️', jp: 10, mp: 3, aim: 'enemy', range: 3, area: 1, dmg: 1.3, status: 'chill', turns: 2, element: 'frost', desc: 'Ice bursts around the target and slows every enemy it touches.' },
    { id: 'ember_curse', name: 'Ember Curse', emoji: '🔥', jp: 25, mp: 4, aim: 'enemy', range: 4, dmg: 1.7, status: 'burn', turns: 3, element: 'fire', desc: 'Magic embers keep burning for 3 turns.' },
    { id: 'falling_star', name: 'Falling Star', emoji: '☄️', jp: 45, mp: 8, aim: 'enemy', range: 5, area: 2, dmg: 2.2, element: 'star', desc: 'Pull a star from the sky onto a whole group of enemies.' },
  ], { id: 'arcane_mind', name: 'Arcane Mind', emoji: '🧠', jp: 30, stats: { mag: 3 }, desc: 'All your spells are stronger.' }),
  ...job('sage', [
    { id: 'chain_lightning', name: 'Chain Lightning', emoji: '⚡', jp: 10, mp: 4, aim: 'enemy', range: 3, chain: 2, dmg: 1.5, element: 'thunder', desc: 'Lightning jumps to 2 more enemies nearby.' },
    { id: 'gale', name: 'Gale', emoji: '🌪️', jp: 25, mp: 3, aim: 'enemy', range: 3, dmg: 1.5, push: 3, element: 'frost', desc: 'A blast of wind throws the enemy back 3 squares.' },
    { id: 'sky_wrath', name: 'Wrath of the Sky', emoji: '🌩️', jp: 45, mp: 8, aim: 'self', area: 20, dmg: 1.5, element: 'thunder', desc: 'Lightning strikes every enemy on the field.' },
  ], { id: 'cloud_walk', name: 'Cloud Walk', emoji: '☁️', jp: 30, perk: 'float', desc: 'Float over water, rocks and cliffs.' }),
  ...job('seer', [
    { id: 'slow_time', name: 'Slow Time', emoji: '⏳', jp: 10, mp: 3, aim: 'enemy', range: 4, area: 1, dmg: 1, status: 'chill', turns: 3, element: 'star', desc: 'Time runs slowly around a group of enemies.' },
    { id: 'borrowed_time', name: 'Borrowed Time', emoji: '⏰', jp: 25, mp: 6, aim: 'friend', range: 4, again: true, element: 'star', desc: 'A friend gets another turn right away.' },
    { id: 'eclipse', name: 'Eclipse', emoji: '🌘', jp: 45, mp: 8, aim: 'self', area: 20, dmg: 1, status: 'dim', turns: 3, element: 'star', desc: 'The sky goes dark. Every enemy is hurt and hits softer.' },
  ], { id: 'moon_well', name: 'Moon Well', emoji: '🌙', jp: 30, perk: 'mpRegen', desc: 'Gain 1 MP at the start of each turn.' }),
  ...job('caller', [
    { id: 'mammoth', name: 'Mammoth Spirit', emoji: '🦣', jp: 10, mp: 5, aim: 'enemy', range: 4, area: 1, dmg: 1.8, push: 1, element: 'spirit', desc: 'A ghostly woolly mammoth stomps the target and enemies next to it.',
      spirit: { emoji: '🦣', fact: 'The last woolly mammoths lived on an Arctic island about 4,000 years ago, when the pyramids of Egypt were already built.' } },
    { id: 'giant_deer', name: 'Giant Deer Spirit', emoji: '🦌', jp: 25, mp: 6, aim: 'self', area: 20, heal: 0.25, status: 'regen', turns: 3, element: 'spirit', desc: 'An ancient deer walks the field and heals the whole team.',
      spirit: { emoji: '🦌', fact: 'The extinct giant deer had antlers up to 12 feet wide. That is about as wide as a small car is long!' } },
    { id: 'sabertooth', name: 'Sabertooth Spirit', emoji: '🐅', jp: 45, mp: 9, aim: 'enemy', range: 5, dmg: 3.4, pierce: true, element: 'spirit', desc: 'A sabertooth cat leaps out of the mist with one mighty bite.',
      spirit: { emoji: '🐅', fact: 'Sabertooth cats lived in the Americas during the Ice Age. Their two long fangs were about as long as a banana.' } },
  ], { id: 'spirit_guard', name: 'Spirit Guard', emoji: '👻', jp: 30, perk: 'startWard', desc: 'Start every battle with a ward.' }),

  // ===== animals =====
  ...job('native', [
    { id: 'wild_roar', name: 'Wild Call', emoji: '🗯️', jp: 10, mp: 3, aim: 'self', area: 2, dmg: 0.8, status: 'dim', turns: 2, desc: 'A scary call makes enemies within 2 squares hit softer.' },
    { id: 'fury', name: 'Fury', emoji: '😤', jp: 25, mp: 4, aim: 'enemy', dmg: 2.4, desc: 'One very strong hit.' },
    { id: 'pack_attack', name: 'Pack Attack', emoji: '🐾', jp: 45, mp: 5, aim: 'enemy', dmg: 2, pack: 0.5, desc: 'Stronger for every friend standing next to the enemy.' },
  ], { id: 'thick_fur', name: 'Thick Fur', emoji: '🧥', jp: 30, stats: { hp: 7 }, desc: '+7 HP in every job.' }),
  ...job('swift', [
    { id: 'trip', name: 'Trip Up', emoji: '🍃', jp: 10, mp: 2, aim: 'enemy', range: 1, dmg: 1.6, status: 'chill', turns: 2, desc: 'Dash past and trip the enemy so it moves slower.' },
    { id: 'tail_wind', name: 'Tail Wind', emoji: '💨', jp: 25, mp: 3, aim: 'friend', range: 3, area: 1, status: 'haste', turns: 3, desc: 'A friend and anyone next to them move farther.' },
    { id: 'whirlwind', name: 'Whirlwind', emoji: '🌀', jp: 45, mp: 5, aim: 'self', area: 1, dmg: 2.1, desc: 'Spin and hit every enemy next to you.' },
  ], { id: 'soft_paws', name: 'Soft Paws', emoji: '🐾', jp: 30, stats: { move: 1 }, desc: 'Move 1 square farther.' }),
  ...job('shield', [
    { id: 'cover_friend', name: 'Cover Friend', emoji: '🛡️', jp: 10, mp: 2, aim: 'friend', range: 3, status: 'ward', turns: 3, desc: 'A friend takes half damage from the next hit.' },
    { id: 'shield_slam', name: 'Shield Slam', emoji: '🔨', jp: 25, mp: 4, aim: 'enemy', range: 1, dmg: 1.7, stun: true, desc: 'A heavy slam that stuns the enemy for a turn.' },
    { id: 'stone_wall', name: 'Stone Wall', emoji: '🧱', jp: 45, mp: 6, aim: 'self', area: 3, status: 'ward', turns: 4, heal: 0.15, desc: 'Friends within 3 squares heal a little and get a ward.' },
  ], { id: 'spiky_armor', name: 'Spiky Armor', emoji: '🌵', jp: 30, perk: 'thorns', desc: 'Enemies that hit you take 2 damage.' }),
  ...job('druid', [
    { id: 'vine_snare', name: 'Vine Snare', emoji: '🌿', jp: 10, mp: 3, aim: 'enemy', range: 3, dmg: 1.4, status: 'chill', turns: 2, element: 'nature', desc: 'Vines grab the enemy so it moves slower.' },
    { id: 'rain_song', name: 'Rain Song', emoji: '🌧️', jp: 25, mp: 5, aim: 'self', area: 3, status: 'regen', turns: 3, element: 'nature', desc: 'Gentle magic rain heals friends within 3 squares for 3 turns.' },
    { id: 'wake_forest', name: 'Wake the Forest', emoji: '🌳', jp: 45, mp: 7, aim: 'enemy', range: 4, area: 2, dmg: 1.7, status: 'chill', turns: 2, element: 'nature', desc: 'The old trees wake up and grab a whole group of enemies.' },
  ], { id: 'deep_roots', name: 'Deep Roots', emoji: '🌱', jp: 30, perk: 'regen', desc: 'Heal 3 HP at the start of each turn.' }),
  ...job('mystic', [
    { id: 'moonbeam', name: 'Moonbeam', emoji: '🌙', jp: 10, mp: 3, aim: 'enemy', range: 4, dmg: 1.7, pierce: true, element: 'light', desc: 'A beam of moonlight that goes right past armor.' },
    { id: 'dream_dust', name: 'Dream Dust', emoji: '💤', jp: 25, mp: 5, aim: 'enemy', range: 3, dmg: 0.8, stun: true, element: 'star', desc: 'Sparkling dust sends the enemy to sleep for a turn.' },
    { id: 'ghost_lights', name: 'Ghost Lights', emoji: '🏮', jp: 45, mp: 7, aim: 'enemy', range: 4, chain: 3, dmg: 1.6, status: 'burn', turns: 2, element: 'spirit', desc: 'Floating lights drift from enemy to enemy and burn them.' },
  ], { id: 'ghost_walk', name: 'Ghost Walk', emoji: '👻', jp: 30, perk: 'float', desc: 'Drift over water, rocks and cliffs.' }),
];

export const abilityById = (id: string) => ABILITIES.find((a) => a.id === id);
export const abilitiesOf = (jobId: string) => ABILITIES.filter((a) => a.job === jobId);
export const TALENT_SLOTS = 2;
