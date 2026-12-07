import { Question, Rng, Subject, randInt, withChoices } from './types';

/** [level, skill, prompt, right answer, wrong answers, explanation] */
export type Item = [number, string, string, string, string[], string];

// Grade 2-3 science: living things, matter, weather, Earth and space, forces, the body.
export const SCIENCE: Item[] = [
  // Level 1
  [1, 'plants', 'What do plants need to grow?', 'sunlight, water and air', ['candy and juice', 'toys and music', 'snow and sand only'], 'Plants make their food using sunlight, water and air.'],
  [1, 'space', 'Which star gives us light and heat during the day?', 'the Sun', ['the Moon', 'Mars', 'a cloud'], 'The Sun is a star. Its light and heat warm the Earth.'],
  [1, 'body', 'Which body part do we use to see?', 'eyes', ['ears', 'nose', 'tongue'], 'We see with our eyes.'],
  [1, 'body', 'Which body part do we use to hear?', 'ears', ['eyes', 'hands', 'knees'], 'We hear sounds with our ears.'],
  [1, 'animals', 'Which animal is a mammal?', 'a dog', ['a frog', 'a goldfish', 'a snake'], 'Mammals have fur or hair and feed milk to their babies. Dogs are mammals.'],
  [1, 'weather', 'What falls from clouds when it rains?', 'water drops', ['sand', 'leaves', 'sparks'], 'Rain is drops of water falling from clouds.'],
  [1, 'matter', 'What happens to ice when it gets warm?', 'it melts into water', ['it turns into sand', 'it grows bigger', 'it turns into wood'], 'Warmth melts ice. Solid ice turns into liquid water.'],
  [1, 'space', 'When do we see the Sun in the sky?', 'during the day', ['only at night', 'only in winter', 'never'], 'The Sun lights our sky in the daytime.'],

  // Level 2
  [2, 'plants', 'Which part of a plant takes in water from the soil?', 'the roots', ['the leaves', 'the flower', 'the seeds'], 'Roots soak up water and hold the plant in the ground.'],
  [2, 'animals', 'What is a baby frog called?', 'a tadpole', ['a puppy', 'a caterpillar', 'a cub'], 'A frog starts life as a tadpole in the water.'],
  [2, 'animals', 'A caterpillar changes into what?', 'a butterfly', ['a beetle', 'a worm', 'a spider'], 'A caterpillar grows, makes a chrysalis and then becomes a butterfly.'],
  [2, 'matter', 'Which one is a liquid?', 'milk', ['a rock', 'a book', 'a pencil'], 'A liquid flows and takes the shape of its cup. Milk is a liquid.'],
  [2, 'matter', 'Which one is a solid?', 'a brick', ['juice', 'steam', 'air'], 'A solid keeps its own shape. A brick is a solid.'],
  [2, 'weather', 'Which season is usually the coldest?', 'winter', ['summer', 'spring', 'fall'], 'Winter has the shortest days and the coldest weather in most places.'],
  [2, 'space', 'What does the Earth do to make day and night?', 'it spins', ['it stops and starts', 'it gets bigger', 'it moves closer to the Sun'], 'The Earth spins once a day. The side facing the Sun has day.'],
  [2, 'body', 'What organ pumps blood around your body?', 'the heart', ['the lungs', 'the stomach', 'the brain'], 'Your heart pumps blood to every part of your body.'],

  // Level 3
  [3, 'plants', 'What do leaves help a plant do?', 'make food from sunlight', ['drink from the soil', 'hold up the plant', 'smell flowers'], 'Leaves use sunlight, water and air to make food for the plant.'],
  [3, 'animals', 'A habitat is...', 'the place where an animal lives', ['an animal\'s favorite food', 'a kind of baby animal', 'an animal\'s sound'], 'A habitat has the food, water and shelter an animal needs.'],
  [3, 'matter', 'When water freezes, it becomes...', 'ice', ['steam', 'rain', 'sand'], 'Cold turns liquid water into solid ice.'],
  [3, 'weather', 'What is the water cycle step where water drops fall from clouds?', 'precipitation', ['evaporation', 'sunshine', 'freezing'], 'Rain, snow and sleet are all precipitation.'],
  [3, 'forces', 'What does a magnet pull toward itself?', 'things made of iron', ['paper', 'plastic toys', 'wooden spoons'], 'Magnets attract iron and some other metals, like steel.'],
  [3, 'forces', 'What force pulls things down toward the ground?', 'gravity', ['magnetism', 'wind', 'sound'], 'Gravity pulls objects toward the Earth, so a ball you drop falls.'],
  [3, 'space', 'What do we call the way the Moon looks different over a month?', 'phases of the Moon', ['seasons', 'the water cycle', 'tides of the Sun'], 'The Moon does not make light. We see more or less of its sunlit side as it travels around Earth.'],
  [3, 'body', 'Which sense do we use our tongue for?', 'taste', ['smell', 'hearing', 'sight'], 'Our tongue tells us if food is sweet, sour, salty or bitter.'],

  // Level 4
  [4, 'plants', 'Which part of a flower later grows into fruit with seeds inside?', 'the part that was pollinated', ['the roots', 'the stem only', 'the dirt below it'], 'After pollination, a flower can make seeds, and often a fruit that holds them.'],
  [4, 'animals', 'Which list shows the stages of a butterfly life cycle in order?', 'egg, caterpillar, chrysalis, butterfly', ['butterfly, egg, chrysalis, caterpillar', 'caterpillar, egg, butterfly, chrysalis', 'chrysalis, butterfly, egg, caterpillar'], 'A butterfly begins as an egg, then it is a caterpillar, a chrysalis and finally a butterfly.'],
  [4, 'animals', 'A polar bear has thick fur and fat. How does this help it?', 'it keeps the bear warm in the cold', ['it helps it fly', 'it helps it climb trees', 'it keeps it cool in the desert'], 'Thick fur and fat are adaptations that protect polar bears from freezing weather.'],
  [4, 'matter', 'When water boils, it turns into a gas called...', 'water vapor', ['ice', 'a solid', 'sand'], 'Heat turns liquid water into water vapor, a gas.'],
  [4, 'weather', 'Evaporation happens when...', 'the Sun warms water and it rises as vapor', ['water freezes into ice', 'rain falls from a cloud', 'wind blows leaves'], 'In evaporation, liquid water warms up and rises into the air as a gas.'],
  [4, 'forces', 'You push a toy car and it rolls. What does a bigger push do?', 'it makes the car move faster', ['it makes the car stop', 'it makes the car heavier', 'it makes the car invisible'], 'A bigger push makes an object start moving faster.'],
  [4, 'space', 'About how long does the Earth take to go around the Sun once?', 'one year', ['one day', 'one week', 'one month'], 'The Earth takes about 365 days to go around the Sun. That is one year.'],
  [4, 'body', 'What do your lungs do?', 'bring air in and out', ['pump blood', 'break down food', 'help you taste'], 'Lungs take in oxygen when you breathe in and let out carbon dioxide when you breathe out.'],

  // Level 5
  [5, 'plants', 'Why do seeds spread away from the parent plant?', 'so new plants have room to grow', ['so they can hide from the sun', 'so they can make noise', 'so they can turn into animals'], 'Wind, water and animals carry seeds so new plants have space, light and water.'],
  [5, 'animals', 'What is a food chain?', 'a path that shows who eats what', ['a necklace made of food', 'a list of animal homes', 'a map of the ocean'], 'A food chain shows how energy moves from plants to the animals that eat them.'],
  [5, 'animals', 'In a food chain, what is a predator?', 'an animal that hunts other animals', ['a plant that makes seeds', 'a baby animal', 'an animal that only drinks'], 'A predator catches and eats other animals, called prey.'],
  [5, 'matter', 'Which change can be undone by freezing again?', 'ice melting into water', ['paper burning', 'an egg being cooked', 'wood turning into ash'], 'Melting is a change in state. Freezing can turn the water back into ice.'],
  [5, 'forces', 'A ball rolls on grass and slows down. Which force slows it?', 'friction', ['gravity only', 'magnetism', 'light'], 'Friction happens when things rub together. It slows moving objects down.'],
  [5, 'weather', 'What tool measures how hot or cold the air is?', 'a thermometer', ['a ruler', 'a scale', 'a clock'], 'A thermometer shows temperature.'],
  [5, 'space', 'Why do we have seasons on Earth?', 'because Earth is tilted as it goes around the Sun', ['because the Sun turns off and on', 'because the Moon blocks the Sun', 'because the Earth stops spinning'], 'The Earth\'s tilt changes how much sunlight each part gets during the year.'],
  [5, 'body', 'What does the skeleton do for your body?', 'it holds you up and protects organs', ['it digests food', 'it makes you hear', 'it pumps blood'], 'Bones give your body shape and protect parts like your brain and heart.'],
];

// Grade 2-3 healthy eating and habits.
export const NUTRITION: Item[] = [
  // Level 1
  [1, 'drinks', 'Which drink is the best choice when you are thirsty?', 'water', ['soda', 'fruit punch', 'milkshake'], 'Water keeps your body working well and has no added sugar.'],
  [1, 'habits', 'When should you wash your hands?', 'before you eat', ['only on holidays', 'after you are clean', 'never'], 'Washing hands before eating helps wash away germs.'],
  [1, 'food groups', 'Which one is a fruit?', 'an apple', ['a carrot', 'a slice of bread', 'a glass of milk'], 'An apple is a fruit.'],
  [1, 'food groups', 'Which one is a vegetable?', 'broccoli', ['banana', 'cheese', 'rice'], 'Broccoli is a green vegetable.'],
  [1, 'habits', 'About how long should you scrub your hands with soap?', 'about 20 seconds', ['1 second', 'half a second', 'all day'], 'Scrubbing for about 20 seconds, like singing the ABC song twice, cleans hands well.'],
  [1, 'habits', 'Why is sleep important?', 'it helps your body and brain rest and grow', ['it makes you shorter', 'it is only for babies', 'it is not important'], 'Kids need sleep to grow and learn.'],

  // Level 2
  [2, 'food groups', 'Which food is in the dairy group?', 'yogurt', ['apple', 'chicken', 'bread'], 'Milk, yogurt and cheese are dairy foods.'],
  [2, 'food groups', 'Which food is in the grain group?', 'oatmeal', ['orange', 'milk', 'beans'], 'Bread, rice, pasta and oats are grains.'],
  [2, 'protein', 'Which food gives your body protein?', 'eggs', ['juice', 'lettuce', 'jelly'], 'Eggs, fish, meat, beans and nuts have protein.'],
  [2, 'snacks', 'Which snack is a healthy choice?', 'apple slices', ['a big bag of candy', 'a sugary soda', 'a handful of frosting'], 'Fruit is a good snack. It has vitamins and fiber.'],
  [2, 'habits', 'Which activity is exercise?', 'running and playing outside', ['watching TV all day', 'sitting still', 'sleeping all afternoon'], 'Moving your body makes your heart and muscles strong.'],
  [2, 'breakfast', 'Why is breakfast a good idea?', 'it gives you energy for the morning', ['it makes you sleepy', 'it stops you from growing', 'it is only for adults'], 'After sleeping, your body needs food for energy.'],

  // Level 3
  [3, 'protein', 'Why does your body need protein?', 'to help build and fix muscles', ['to help you float', 'to make you glow', 'to keep your shoes clean'], 'Protein helps your body grow and repair itself.'],
  [3, 'food groups', 'Which group helps give you calcium for strong bones?', 'dairy', ['candy', 'soda', 'chips'], 'Milk, cheese and yogurt have calcium for bones and teeth.'],
  [3, 'snacks', 'Cake and candy are "sometimes foods". What does that mean?', 'we enjoy them now and then, not every day', ['we can never eat them', 'we should eat them for every meal', 'they are healthy'], 'Treats can be part of a happy life when we enjoy a little now and then.'],
  [3, 'drinks', 'Which drink gives you calcium?', 'milk', ['soda', 'lemonade', 'sports drink'], 'Milk has calcium to help build strong bones.'],
  [3, 'food groups', 'Eating many colors of fruits and vegetables is good because...', 'different colors give different vitamins', ['colors make food taste sweet', 'it makes you taller right away', 'only red foods are healthy'], 'A rainbow of foods gives your body many kinds of vitamins.'],
  [3, 'breakfast', 'Which breakfast has whole grains and fruit?', 'oatmeal with berries', ['a candy bar', 'a soda', 'nothing at all'], 'Whole grains and fruit give you steady energy.'],

  // Level 4
  [4, 'food groups', 'What does fiber from fruits, vegetables and whole grains help with?', 'digestion', ['hearing', 'growing hair', 'seeing in the dark'], 'Fiber helps food move through your body.'],
  [4, 'snacks', 'Which snack has protein and healthy fats?', 'a handful of nuts or peanut butter on toast', ['a candy bar', 'a lollipop', 'a bowl of frosting'], 'Nuts and peanut butter have protein and fats. Check for food allergies first!'],
  [4, 'drinks', 'Which choice has the least added sugar?', 'a glass of water', ['fruit punch', 'soda', 'chocolate milk'], 'Water has no sugar added.'],
  [4, 'habits', 'How can you take care of your teeth?', 'brush twice a day and visit the dentist', ['never brush', 'brush only once a month', 'eat candy at bedtime'], 'Brushing and checkups keep teeth healthy.'],
  [4, 'habits', 'Why is it good to be active every day?', 'it keeps your heart and muscles strong', ['it makes you forget things', 'it is bad for your bones', 'it makes sleep harder'], 'Exercise helps your whole body work well.'],
  [4, 'food groups', 'Whole-grain bread is a good choice because...', 'it has more fiber than white bread', ['it has no grains', 'it is a vegetable', 'it is a dairy food'], 'Whole grains keep more of the grain, with extra fiber.'],

  // Level 5
  [5, 'food groups', 'What are the main food groups on a healthy plate?', 'fruits, vegetables, grains, protein and dairy', ['candy, soda, chips, cake and gum', 'only fruit', 'only bread'], 'A balanced plate includes foods from every group.'],
  [5, 'habits', 'What is a balanced meal?', 'a meal with foods from different groups', ['a meal with only one food', 'a meal that is all dessert', 'a meal you skip'], 'Different foods give your body different things it needs.'],
  [5, 'snacks', 'Which is the better choice for a snack before sports?', 'a banana', ['a big candy bar', 'a soda', 'a bag of marshmallows'], 'A banana gives you steady energy and potassium.'],
  [5, 'habits', 'How many hours of sleep do most kids ages 6 to 12 need each night?', 'about 9 to 12 hours', ['2 to 3 hours', '4 to 5 hours', '15 to 16 hours'], 'Kids this age need about 9 to 12 hours of sleep to grow and learn.'],
  [5, 'protein', 'Which of these is a plant food with protein?', 'beans', ['soda', 'jelly', 'lettuce only'], 'Beans, lentils and peas are plant foods that have protein.'],
];

function pick(bank: Item[], subject: Subject, rng: Rng, wanted: number): Question {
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
  const [l, skill, prompt, right, wrong, explain] = pool[randInt(rng, 0, pool.length - 1)];
  return withChoices(rng, { subject, level: l, prompt, explain, skill }, right, wrong);
}

export const scienceQuestion = (rng: Rng, level: number): Question => pick(SCIENCE, 'science', rng, level);
export const nutritionQuestion = (rng: Rng, level: number): Question => pick(NUTRITION, 'nutrition', rng, level);
