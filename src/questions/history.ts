import { Question, Rng, randInt, withChoices } from './types';

/** [level, prompt, right answer, wrong answers, explanation] */
type Item = [number, string, string, string[], string];

/** Field Notes for the Hidden Isles (feudal Japan inspired). */
export const ISLES_NOTES: string[] = [
  'Ninja were real spies in old Japan. They were called shinobi.',
  'Two areas of Japan, Iga and Koka, were famous for their ninja families.',
  'Real ninja often dressed like farmers or travelers so no one would notice them.',
  'The all-black ninja outfit mostly comes from later stage plays, not from real life.',
  'Ninja used ropes and hooks to help them climb walls and other tall places.',
  'Samurai were warriors who served a lord. They followed a code called bushido.',
  'Samurai were often paid in rice, which was very valuable back then.',
  'Himeji Castle is a famous Japanese castle with small openings in its walls. Defenders used them to shoot arrows and drop stones.',
  'Japan is made of thousands of islands. The four main islands are Honshu, Hokkaido, Kyushu and Shikoku.',
  'In spring, people in Japan gather under cherry trees to enjoy the pink blossoms. This is called hanami.',
  'A torii gate marks the entrance to a Shinto shrine.',
];

// Grade 2-3 reading comprehension about the Hidden Isles.
export const ISLES_HISTORY: Item[] = [
  // Level 1
  [1, 'Ninja were real spies in old Japan. What were ninja?', 'spies', ['farmers', 'sailors', 'bakers'], 'The passage says ninja were real spies.'],
  [1, 'A torii gate marks the entrance to a Shinto shrine. What does a torii gate mark?', 'the entrance to a shrine', ['the top of a mountain', 'the end of a river', 'the door of a school'], 'A torii gate marks the entrance to a shrine.'],
  [1, 'In spring, people gather under cherry trees to enjoy the pink blossoms. What do people enjoy?', 'the pink blossoms', ['the snow', 'the red leaves', 'the hot sun'], 'People enjoy the pink cherry blossoms in spring.'],

  // Level 2
  [2, 'Samurai were warriors who served a lord. Who did samurai serve?', 'a lord', ['a farmer', 'a sailor', 'a baker'], 'The passage says samurai served a lord.'],
  [2, 'Ninja used ropes and hooks to climb. What did ninja use to climb?', 'ropes and hooks', ['boats and nets', 'ladders and drums', 'horses and carts'], 'The passage says ropes and hooks helped ninja climb.'],
  [2, 'Japan has four main islands: Honshu, Hokkaido, Kyushu and Shikoku. How many main islands does Japan have?', 'four', ['two', 'three', 'ten'], 'The passage names four main islands.'],

  // Level 3
  [3, 'Ninja often dressed like farmers so no one would notice them. Why did ninja dress like farmers?', 'to blend in', ['to grow rice', 'to look fancy', 'to find a lord'], 'Farmers were a common sight, so ninja dressed like them to blend in.'],
  [3, 'Samurai were often paid in rice, which was very valuable. How were samurai often paid?', 'with rice', ['with fish', 'with paper', 'with shells'], 'The passage says samurai were often paid in rice.'],
  [3, 'Samurai followed a code called bushido. What was bushido?', 'a code samurai followed', ['a kind of boat', 'a type of castle', 'a spring festival'], 'Bushido was the code that samurai followed.'],

  // Level 4
  [4, 'The all-black ninja outfit mostly comes from later stage plays. Where does the all-black outfit mostly come from?', 'stage plays', ['real battles', 'farm work', 'school lessons'], 'Real ninja often dressed like ordinary people. The all-black look mostly comes from later plays.'],
  [4, 'Himeji Castle has small openings in its walls. Defenders used them to shoot arrows and drop stones. Why were the openings useful?', 'Defenders could protect the castle from them', ['They let in the sunshine', 'They were used as doors', 'They held the castle flags'], 'The openings let defenders shoot arrows and drop stones to protect the castle.'],
  [4, 'Iga and Koka were famous for their ninja families. Why were Iga and Koka well known?', 'They were home to famous ninja families', ['They had the tallest castles', 'They were the main islands', 'They had the best rice farms'], 'The passage says these areas were famous for ninja families.'],

  // Level 5
  [5, 'Ninja used a disguise, such as dressing like a traveler, to avoid being noticed. What is a disguise?', 'a way of looking like someone else', ['a kind of rope', 'a place to hide food', 'a loud warning'], 'A disguise changes how you look so people do not know who you are.'],
  [5, 'A samurai was loyal to his lord and followed the code of bushido. What does "loyal" mean?', 'faithful and true to someone', ['tall and strong', 'rich and famous', 'quiet and shy'], 'Being loyal means staying faithful to someone.'],
  [5, 'A fortress like Himeji Castle has strong walls and small openings to help defenders. What is a fortress?', 'a strong place built for protection', ['a garden for picnics', 'a boat for fishing', 'a shop for rice'], 'A fortress is built with strong walls to keep people safe.'],
];

export function historyQuestion(rng: Rng, level: number): Question {
  const lv = Math.max(1, Math.min(5, level));
  // Mostly at the current level, sometimes one below for confidence.
  const wanted = rng() < 0.75 ? lv : Math.max(1, lv - 1);
  // Fall back to the nearest level that has items.
  let target = wanted;
  let best = Infinity;
  for (const [l] of ISLES_HISTORY) {
    const d = Math.abs(l - wanted);
    if (d < best || (d === best && l < target)) {
      best = d;
      target = l;
    }
  }
  const pool = ISLES_HISTORY.filter((i) => i[0] === target);
  const [l, prompt, right, wrong, explain] = pool[randInt(rng, 0, pool.length - 1)];
  return withChoices(rng, { subject: 'english', level: l, prompt, explain }, right, wrong);
}
