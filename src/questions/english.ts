import { Question, Rng, randInt, withChoices } from './types';

/** [level, skill, prompt, right answer, wrong answers, explanation] */
type Item = [number, string, string, string, string[], string];

// Grade 2-3 English: spelling, vocabulary, grammar, punctuation.
export const ENGLISH_BANK: Item[] = [
  // Level 1: spelling and simple words
  [1, 'spelling', 'Which word is spelled correctly?', 'friend', ['freind', 'frend', 'frient'], '"Friend" has "i" before "e": f-r-i-e-n-d.'],
  [1, 'spelling', 'Which word is spelled correctly?', 'because', ['becuz', 'becuase', 'beacause'], 'B-e-c-a-u-s-e. Try "big elephants can always understand small elephants."'],
  [1, 'spelling', 'Which word is spelled correctly?', 'castle', ['casel', 'cassle', 'kastle'], '"Castle" has a silent "t": c-a-s-t-l-e.'],
  [1, 'rhymes', 'Which word rhymes with "knight"?', 'bright', ['knot', 'king', 'knife'], '"Knight" and "bright" both end with the "ite" sound. The "k" in knight is silent!'],
  [1, 'opposites', 'Which word is the opposite of "brave"?', 'scared', ['strong', 'bold', 'loud'], 'Brave means not afraid, so the opposite is scared.'],
  [1, 'opposites', 'Which word is the opposite of "tall"?', 'short', ['big', 'wide', 'long'], 'Tall and short are opposites (antonyms).'],
  [1, 'plurals', 'More than one fox is called...', 'foxes', ['foxs', 'foxies', 'fox'], 'Words ending in "x" add "-es" to make more than one: foxes.'],
  [1, 'nouns', 'Which is a naming word (a noun)?', 'shield', ['run', 'happy', 'quickly'], 'A noun names a person, place or thing. A shield is a thing.'],

  // Level 2: vocabulary and grammar
  [2, 'synonyms', 'Which word means the same as "huge"?', 'giant', ['tiny', 'quick', 'quiet'], 'Huge and giant both mean very big. They are synonyms.'],
  [2, 'synonyms', 'Which word means the same as "fast"?', 'quick', ['slow', 'heavy', 'calm'], 'Fast and quick mean the same thing.'],
  [2, 'plurals', 'More than one wolf is called...', 'wolves', ['wolfs', 'wolfes', 'wolvs'], 'Many words ending in "f" change to "v" and add "-es": wolf → wolves.'],
  [2, 'plurals', 'More than one child is called...', 'children', ['childs', 'childes', 'childrens'], '"Children" is an irregular plural. It does not just add "s".'],
  [2, 'verbs', 'Pick the action word (verb): "The bear climbs the tree."', 'climbs', ['bear', 'tree', 'the'], 'A verb is an action. Climbing is what the bear does.'],
  [2, 'homophones', 'Fill in: "The soldiers put on ___ helmets."', 'their', ['there', "they're", 'thier'], '"Their" shows something belongs to them.'],
  [2, 'verbs', 'Fill in: "Yesterday the eagle ___ over the hills."', 'flew', ['fly', 'flyed', 'flying'], '"Flew" is the past tense of "fly".'],
  [2, 'punctuation', 'Which sentence is written correctly?', 'The fox ran into the forest.', ['the fox ran into the forest.', 'The fox ran into the forest', 'the Fox ran into the Forest'], 'A sentence starts with a capital letter and ends with a punctuation mark.'],
  [2, 'adjectives', 'Which word describes (an adjective)? "The shiny sword glowed."', 'shiny', ['sword', 'glowed', 'the'], 'An adjective describes a noun. "Shiny" tells what the sword is like.'],
  [2, 'spelling', 'Which word is spelled correctly?', 'answer', ['anser', 'ansewr', 'answr'], '"Answer" has a silent "w": a-n-s-w-e-r.'],

  // Level 3: richer vocabulary, contractions, homophones
  [3, 'vocabulary', '"The army will retreat." What does "retreat" mean?', 'move back', ['charge ahead', 'celebrate', 'fall asleep'], 'To retreat means to move back, away from danger.'],
  [3, 'vocabulary', 'What does "ancient" mean?', 'very old', ['very new', 'very loud', 'very small'], 'Ancient means from a very long time ago, like ancient Rome.'],
  [3, 'contractions', 'Which is the short way (contraction) of "do not"?', "don't", ["do'nt", 'dont', "don't'"], 'The apostrophe takes the place of the missing "o": do not → don\'t.'],
  [3, 'homophones', 'Fill in: "___ going to the castle today."', "They're", ['Their', 'There', 'Thier'], '"They\'re" is short for "they are".'],
  [3, 'spelling', 'Fill in: "The knight rode ___ the bridge."', 'across', ['acros', 'accross', 'a cross'], '"Across" has one "c" and two "s": a-c-r-o-s-s.'],
  [3, 'opposites', 'Which word means the opposite of "victory"?', 'defeat', ['triumph', 'win', 'glory'], 'A victory is a win; a defeat is a loss.'],
  [3, 'punctuation', 'Which sentence asks a question?', 'Where is the hidden fortress?', ['The fortress is hidden.', 'Find the fortress!', 'What a big fortress!'], 'A question asks something and ends with a question mark.'],
  [3, 'grammar', 'Fill in: "The fox is ___ than the badger."', 'faster', ['fastest', 'more fast', 'fastly'], 'Use "-er" to compare two things: faster.'],
  [3, 'word parts', 'What is the root word of "unhappy"?', 'happy', ['un', 'hap', 'unhap'], '"Un-" is a prefix that means "not". The root word is happy.'],

  // Level 4: prefixes, suffixes, context clues
  [4, 'word parts', 'What does the prefix "re-" mean in "rebuild"?', 'again', ['not', 'before', 'under'], '"Re-" means again. Rebuild means build again.'],
  [4, 'word parts', 'What does "fearless" mean?', 'without fear', ['full of fear', 'a little afraid', 'causing fear'], 'The suffix "-less" means without.'],
  [4, 'vocabulary', '"The general was cunning and tricked the enemy." "Cunning" means...', 'clever', ['clumsy', 'sleepy', 'honest'], 'The clue "tricked the enemy" tells you cunning means clever (in a sneaky way).'],
  [4, 'punctuation', 'Which sentence uses commas correctly?', 'We packed bread, cheese, and apples.', ['We packed, bread cheese and apples.', 'We packed bread cheese, and, apples.', 'We, packed bread cheese and apples.'], 'Commas separate items in a list.'],
  [4, 'synonyms', 'Which word is a synonym for "journey"?', 'trip', ['home', 'rest', 'map'], 'A journey is a trip from one place to another.'],
  [4, 'grammar', 'Fill in: "The two armies made peace with ___ other."', 'each', ['ech', 'eech', 'eatch'], '"Each other" is used for two people or groups.'],

  // Level 5: tougher words and grammar
  [5, 'vocabulary', 'What does "fortress" mean?', 'a strong, protected building', ['a fast horse', 'a type of sword', 'a small boat'], 'A fortress is built to protect people inside from attack.'],
  [5, 'vocabulary', '"The ninja moved stealthily." What does "stealthily" mean?', 'quietly, so no one notices', ['loudly and proudly', 'very slowly', 'while singing'], 'Stealthy means secret and quiet.'],
  [5, 'adverbs', 'Which word is an adverb? "The eagle soared gracefully."', 'gracefully', ['eagle', 'soared', 'the'], 'An adverb tells how something is done. Many end in "-ly".'],
  [5, 'grammar', 'Choose the correct sentence.', 'Gio and I trained at the academy.', ['Me and Gio trained at the academy.', 'Gio and me trained at the academy.', 'I and Gio trains at the academy.'], 'Use "I" when you are doing the action, and put the other person first.'],
  [5, 'vocabulary', 'What does "alliance" mean?', 'a group that agrees to work together', ['a long battle', 'a royal crown', 'a secret map'], 'Countries form an alliance when they team up.'],
];

export function englishQuestion(rng: Rng, level: number): Question {
  const lv = Math.max(1, Math.min(5, level));
  // Mostly at the current level, sometimes one below for confidence.
  const target = rng() < 0.75 ? lv : Math.max(1, lv - 1);
  const pool = ENGLISH_BANK.filter((i) => i[0] === target);
  const [l, skill, prompt, right, wrong, explain] = pool[randInt(rng, 0, pool.length - 1)];
  return withChoices(rng, { subject: 'english', level: l, prompt, explain, skill }, right, wrong);
}
