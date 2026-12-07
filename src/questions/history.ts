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

/** Field Notes for Aurelia (ancient Rome inspired). */
export const AURELIA_NOTES: string[] = [
  'The Romans built long, straight roads paved with stones. Soldiers and traders used them to travel far.',
  'Aqueducts were bridge-like channels that carried water into Roman cities. The water flowed downhill.',
  'A Roman legion was a big group of soldiers. It had about 5,000 men.',
  'The Colosseum is a huge stadium in Rome. It is almost 2,000 years old and could hold about 50,000 people.',
  'Latin was the language of the Romans. Many English words come from Latin.',
  'Roman numerals use letters for numbers. I is 1, V is 5, X is 10, L is 50 and C is 100.',
  'Roman mosaics are pictures made from tiny pieces of colored stone or glass. Many were set into floors.',
  'The Forum was the busy center of Rome. People met, shopped and talked about the news there.',
  'Gladiators were trained fighters who performed in arenas like the Colosseum.',
  'In a formation called the testudo, soldiers held shields over their heads and sides. It looked like a tortoise shell.',
  'The Pantheon in Rome has a giant dome with a round hole at the top. It still stands today.',
];

// Grade 2-3 reading comprehension about Aurelia.
export const AURELIA_HISTORY: Item[] = [
  // Level 1
  [1, 'The Romans built long roads out of stone. What did the Romans build roads from?', 'stone', ['ice', 'paper', 'sand'], 'The passage says the roads were made of stone.'],
  [1, 'Aqueducts carried water to Roman cities. What did aqueducts carry?', 'water', ['wheat', 'soldiers', 'gold'], 'Aqueducts carried water to the cities.'],
  [1, 'Roman numerals use letters. What do Roman numerals use?', 'letters', ['animals', 'colors', 'songs'], 'Roman numerals use letters for numbers.'],
  [1, 'The Colosseum was a huge stadium in Rome. What was the Colosseum?', 'a huge stadium', ['a small boat', 'a tiny shop', 'a deep well'], 'The Colosseum was a huge stadium.'],

  // Level 2
  [2, 'A Roman legion was a big group of soldiers. What was a legion?', 'a big group of soldiers', ['a kind of road', 'a Roman coin', 'a type of bread'], 'A legion was a big group of soldiers.'],
  [2, 'In Roman numerals, X means 10. What does X mean?', '10', ['5', '100', '1'], 'The passage says X means 10.'],
  [2, 'Latin was the language of the Romans. Which language did the Romans speak?', 'Latin', ['Japanese', 'Chinese', 'Egyptian'], 'The Romans spoke Latin.'],
  [2, 'The Forum was the busy center of Rome. People met, shopped and talked there. What did people do at the Forum?', 'met, shopped and talked', ['slept and dreamed', 'sailed boats', 'raced chariots'], 'The passage says people met, shopped and talked at the Forum.'],

  // Level 3
  [3, 'Roman roads were straight so soldiers and traders could travel far. Why were the roads built?', 'to help people travel far', ['to grow food', 'to stop the rain', 'to make a city look old'], 'The roads helped soldiers and traders travel far.'],
  [3, 'Aqueducts used gravity. Water flowed downhill through them to the city. Which way did the water flow?', 'downhill', ['uphill', 'in circles', 'up into the sky'], 'The passage says the water flowed downhill.'],
  [3, 'Mosaics are pictures made from tiny pieces of stone or glass. How were mosaics made?', 'from tiny pieces of stone or glass', ['from one big block of wood', 'by weaving cloth', 'with wet sand'], 'Mosaics are made from tiny pieces of stone or glass.'],
  [3, 'In the testudo, soldiers held shields over their heads and sides. It looked like a tortoise shell. What did the shields look like?', 'a tortoise shell', ['a bird wing', 'a snake skin', 'a flower'], 'The shields made the group look like a tortoise shell.'],
  [3, 'A legion had about 5,000 soldiers. About how many soldiers were in a legion?', '5,000', ['50', '500', '50,000'], 'The passage says a legion had about 5,000 soldiers.'],

  // Level 4
  [4, 'The Pantheon has a big dome with a round hole at the top. It still stands today. What does the passage say about the Pantheon?', 'It still stands today', ['It was never built', 'It is made of ice', 'It is under the sea'], 'The passage says the Pantheon still stands today.'],
  [4, 'Many English words come from Latin. What does this tell us?', 'Roman words still help make English', ['The Romans spoke English', 'Latin has no words', 'English is older than Latin'], 'Many of our words started in Latin.'],
  [4, 'The Colosseum could hold about 50,000 people who came to watch shows. Why did people go to the Colosseum?', 'to watch shows', ['to buy bread', 'to learn Latin', 'to sail boats'], 'People filled the Colosseum to watch shows.'],
  [4, 'Some Roman roads and aqueducts still stand today. What does this show?', 'The Romans built them very well', ['The Romans never built anything', 'They were built last year', 'They are made of paper'], 'They have lasted a very long time, so they were built well.'],

  // Level 5
  [5, 'Roman engineers planned roads and aqueducts. What is an engineer?', 'a person who designs and builds things', ['a person who sells fruit', 'a person who sings songs', 'a person who tells jokes'], 'An engineer plans and builds things.'],
  [5, 'The Romans built an empire. An empire is many lands ruled together. What is an empire?', 'many lands ruled together', ['a small farm', 'a kind of sword', 'a type of ship'], 'An empire is many lands under one government.'],
  [5, 'Roman soldiers were disciplined. What does "disciplined" mean?', 'following rules and orders', ['sleepy and slow', 'loud and silly', 'lost and scared'], 'Disciplined means following rules and orders.'],
  [5, 'The Colosseum is an ancient building. What does "ancient" mean?', 'very, very old', ['brand new', 'very small', 'very noisy'], 'Ancient means very, very old.'],
];

/** Field Notes for Olympos (ancient Greece inspired). */
export const OLYMPOS_NOTES: string[] = [
  'The first Olympic Games were held in Olympia, Greece, more than 2,700 years ago. They honored Zeus.',
  'In Athens, citizens voted on laws. Not everyone was a citizen, but this idea led to democracy today.',
  'The Parthenon is a famous temple on a hill in Athens called the Acropolis.',
  'Greek actors wore masks in plays. Masks showed feelings and helped faraway people see the actors.',
  'A hoplite was a Greek soldier with a spear and a round shield.',
  'In a phalanx, hoplites stood close together with their shields touching to protect each other.',
  'Spartans trained to be soldiers from the time they were young.',
  'The ancient Greeks told a story about a big wooden horse that helped soldiers enter the city of Troy.',
  'The ancient Greeks told stories that the goddess Athena had an owl as her symbol.',
  'The ancient Greeks told stories that Zeus, king of the gods, lived on Mount Olympus. Mount Olympus is a real mountain in Greece.',
  'The Greek alphabet begins with alpha and beta. The word alphabet comes from them. Archimedes was a Greek thinker who loved math and inventions.',
];

// Grade 2-3 reading comprehension about Olympos.
export const OLYMPOS_HISTORY: Item[] = [
  // Level 1
  [1, 'The Olympic Games began in ancient Greece. Where did the Olympic Games begin?', 'ancient Greece', ['ancient Egypt', 'old Japan', 'the North Pole'], 'The passage says the games began in ancient Greece.'],
  [1, 'The Parthenon is a famous temple in Athens. What is the Parthenon?', 'a famous temple', ['a tiny boat', 'a kind of fruit', 'a Greek coin'], 'The Parthenon is a famous temple.'],
  [1, 'The ancient Greeks told a story about a big wooden horse. What was the horse made of?', 'wood', ['gold', 'glass', 'ice'], 'The story says the horse was made of wood.'],
  [1, 'Greek actors wore masks in plays. What did Greek actors wear?', 'masks', ['crowns', 'snow boots', 'sunglasses'], 'Greek actors wore masks.'],

  // Level 2
  [2, 'The first Olympic Games were held in a place called Olympia. Where were they held?', 'Olympia', ['Sparta', 'Troy', 'Rome'], 'The first games were held in Olympia.'],
  [2, 'The ancient Greeks told stories about gods who lived on Mount Olympus. Where did the stories say the gods lived?', 'on Mount Olympus', ['under the sea', 'in a desert', 'on the moon'], 'The stories said the gods lived on Mount Olympus.'],
  [2, 'The Greek alphabet begins with alpha and beta. What are the first two letters?', 'alpha and beta', ['gamma and delta', 'omega and sigma', 'A and Z'], 'The passage says the first two letters are alpha and beta.'],
  [2, 'The ancient Greeks told stories about the goddess Athena. An owl was her symbol. Which animal was her symbol?', 'an owl', ['a lion', 'a shark', 'a snake'], 'In the stories, the owl was Athena\'s symbol.'],

  // Level 3
  [3, 'In Athens, citizens voted on laws. What did citizens do?', 'voted on laws', ['made the coins', 'ruled as kings', 'sailed to Troy'], 'Citizens in Athens voted on laws.'],
  [3, 'A hoplite was a Greek soldier with a spear and a round shield. What did a hoplite carry?', 'a spear and a shield', ['a bow and a harp', 'a net and a rope', 'a book and a pen'], 'A hoplite carried a spear and a round shield.'],
  [3, 'Spartans trained to be soldiers from the time they were young. When did Spartan training begin?', 'when they were young', ['when they were old', 'after they retired', 'never'], 'The passage says training began when they were young.'],
  [3, 'Archimedes was a Greek thinker who loved math and inventions. What did Archimedes love?', 'math and inventions', ['sleeping all day', 'racing horses', 'baking bread'], 'The passage says he loved math and inventions.'],

  // Level 4
  [4, 'The Greeks told a story that soldiers hid inside a wooden horse to enter Troy. It is a story, not a proven fact. How should we think about it?', 'as a story the Greeks told', ['as a photograph', 'as a news report from today', 'as a math rule'], 'It is a famous story. We do not know that it really happened.'],
  [4, 'In a phalanx, hoplites stood close together with their shields touching. Why did they stand this way?', 'to protect each other', ['to play games', 'to hide from rain', 'to look taller'], 'Shields touching helped the soldiers protect each other.'],
  [4, 'Masks showed feelings like happy or sad. They also helped faraway people see the actors. Why were masks helpful?', 'They showed feelings that people far away could see', ['They kept actors warm', 'They made actors quiet', 'They hid the stage'], 'Masks showed feelings to people sitting far away.'],
  [4, 'The ancient Olympic Games were held to honor Zeus, king of the gods in Greek stories. Who did the games honor?', 'Zeus', ['Archimedes', 'a Spartan king', 'a Roman soldier'], 'The games honored Zeus.'],

  // Level 5
  [5, 'Athens was a democracy. What does "democracy" mean?', 'people have a say in decisions', ['one king makes all the rules', 'nobody makes any rules', 'soldiers rule by force'], 'In a democracy, people have a say in decisions.'],
  [5, 'Greek stories about gods and heroes are called myths. What is a myth?', 'a very old story, often about gods or heroes', ['a true news report', 'a kind of sword', 'a math problem'], 'A myth is a very old story, often about gods or heroes.'],
  [5, 'Archimedes was an inventor. What does "inventor" mean?', 'a person who makes up new things', ['a person who plants seeds', 'a person who sails ships', 'a person who guards a gate'], 'An inventor thinks up and makes new things.'],
  [5, 'Athens and Sparta were city-states. A city-state is a city with its own government. What is a city-state?', 'a city with its own government', ['a state with no cities', 'a very large boat', 'a kind of mask'], 'A city-state is a city that governs itself.'],
];

export const HISTORY_BANKS: Record<string, Item[]> = {
  isles: ISLES_HISTORY,
  aurelia: AURELIA_HISTORY,
  olympos: OLYMPOS_HISTORY,
};

export function hasHistory(country?: string): boolean {
  return !!country && Object.prototype.hasOwnProperty.call(HISTORY_BANKS, country);
}

export function historyQuestion(rng: Rng, wanted: number, country = 'isles'): Question {
  const bank = (hasHistory(country) ? HISTORY_BANKS[country] : undefined) ?? ISLES_HISTORY;
  const lv = Math.max(1, Math.min(5, wanted));
  // Mostly at the current level, sometimes one below for confidence.
  const level = rng() < 0.75 ? lv : Math.max(1, lv - 1);
  // Fall back to the nearest level that has items.
  let target = level;
  let best = Infinity;
  for (const [l] of bank) {
    const d = Math.abs(l - level);
    if (d < best || (d === best && l < target)) {
      best = d;
      target = l;
    }
  }
  const pool = bank.filter((i) => i[0] === target);
  const [l, prompt, right, wrong, explain] = pool[randInt(rng, 0, pool.length - 1)];
  return withChoices(rng, { subject: 'english', level: l, prompt, explain, skill: 'history' }, right, wrong);
}
