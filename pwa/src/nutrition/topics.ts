export const nutritionCategories = [
  'Energy', 'Macronutrients', 'Vitamins and minerals', 'Hydration',
  'Meals and sport', 'Supplements', 'Food and well-being',
] as const

export type NutritionCategory = typeof nutritionCategories[number]

export type NutritionTopic = {
  id: string
  name: string
  category: NutritionCategory
  summary: string
  points: readonly string[]
  myth?: { claim: string; fact: string }
  related: readonly string[]
  training?: readonly string[]
  source: string
}

const energy = 'National Academies, Dietary Reference Intakes for Energy (2023)'
const macros = 'National Academies, Dietary Reference Intakes for Energy, Carbohydrate, Fiber, Fat, Fatty Acids, Cholesterol, Protein, and Amino Acids'
const who = 'World Health Organization, Healthy diet'
const ods = 'NIH Office of Dietary Supplements'
const performance = ods + ', Dietary Supplements for Exercise and Athletic Performance'
const sport = 'American Academy of Pediatrics, Sports Nutrition for Busy Families and Busy Lifestyles'
const safety = 'American Academy of Pediatrics, Performance-Enhancing Sports Supplements'
const timing = 'ISSN position stand on nutrient timing (adult exercise research)'

export const nutritionTopics: readonly NutritionTopic[] = [
  {
    id: 'calories', name: 'Calories', category: 'Energy',
    summary: 'A calorie measures energy. On a food label, Calories are kilocalories (kcal).',
    points: [
      'Food energy supports growing, thinking, moving and keeping organs working.',
      'Foods with similar energy can supply very different amounts of fiber, vitamins and minerals.',
    ],
    related: ['energy-balance', 'nutrition-labels'], source: energy,
  },
  {
    id: 'energy-balance', name: 'Energy balance', category: 'Energy',
    summary: 'Energy balance describes how energy from food relates to the energy the body uses and stores over time.',
    points: [
      'The body uses energy throughout the day, including during rest and sleep.',
      'Growing bodies also retain some energy as they build new tissue. Activity and growth change over time.',
    ],
    related: ['calories', 'bmr-tdee', 'sport-performance'], source: energy,
  },
  {
    id: 'bmr-tdee', name: 'BMR and TDEE', category: 'Energy',
    summary: 'Basal metabolic rate (BMR) is energy use at rest under controlled conditions. Total daily energy expenditure (TDEE) covers the whole day.',
    points: [
      'BMR reflects basic functions such as breathing, circulation and keeping cells working.',
      'The thermic effect of food (TEF) is the energy used to digest, absorb and process food.',
      'Exercise uses energy. Non-exercise activity thermogenesis (NEAT) covers everyday movement such as walking between classes, standing and fidgeting.',
    ],
    related: ['energy-balance', 'calories'], source: energy,
  },
  {
    id: 'protein', name: 'Protein', category: 'Macronutrients',
    summary: 'Protein supplies amino acids for building and maintaining tissues and making enzymes and other proteins.',
    points: [
      'Food supplies the amino acids the body needs but cannot make on its own. These are called essential amino acids.',
      'Beans, lentils, soy foods, dairy, eggs, fish and meat can all supply protein.',
    ],
    related: ['protein-quality', 'protein-distribution', 'protein-powder'], source: macros,
  },
  {
    id: 'carbohydrates', name: 'Carbohydrates', category: 'Macronutrients',
    summary: 'Carbohydrates include sugars, starches and fiber. Digestible carbohydrates provide energy.',
    points: [
      'Muscles and the liver store some glucose as glycogen. Muscles can draw on glycogen during activity.',
      'Fruit, beans and whole grains provide carbohydrates alongside fiber and other nutrients.',
    ],
    related: ['fiber', 'pre-workout', 'post-workout'], source: who + ' and ' + sport,
  },
  {
    id: 'fats', name: 'Fats', category: 'Macronutrients',
    summary: 'Dietary fats provide energy and help the body absorb vitamins A, D, E and K.',
    points: [
      'The body needs certain fatty acids from food. These include some omega-3 and omega-6 fats.',
      'Foods contain mixtures of fats. Nuts, seeds, many plant oils and fish supply unsaturated fats.',
    ],
    related: ['vitamin-d', 'fish-oil', 'nutrient-variety'], source: who,
  },
  {
    id: 'fiber', name: 'Fiber', category: 'Macronutrients',
    summary: 'Fiber is carbohydrate that human digestive enzymes cannot fully break down.',
    points: [
      'Some fibers help move stool through the gut. Gut microbes can ferment some fibers.',
      'Beans, vegetables, fruit, nuts and whole grains supply different kinds of fiber.',
    ],
    related: ['carbohydrates', 'nutrition-labels', 'hydration'], source: macros,
  },
  {
    id: 'alcohol', name: 'Alcohol', category: 'Food and well-being',
    summary: 'Alcohol provides energy and affects the brain, coordination and judgment. It is not an essential nutrient.',
    points: [
      'Alcohol can disrupt sleep quality even when it makes someone feel sleepy.',
      'Alcohol is unsafe for teens. A trusted adult or health professional can help with questions or pressure to drink.',
    ],
    related: ['calories', 'sleep-nutrition'], source: 'National Institute on Alcohol Abuse and Alcoholism, Underage Drinking and Alcohol and Sleep',
  },
  {
    id: 'protein-quality', name: 'Protein quality and leucine', category: 'Macronutrients',
    summary: 'Protein quality describes how well a food supplies essential amino acids the body can digest and use.',
    points: [
      'Leucine is an essential amino acid that helps signal muscle protein building. The body also needs the other essential amino acids to make muscle protein.',
      'Eating a variety of protein foods over the day can supply complementary amino acids.',
    ],
    related: ['protein', 'protein-distribution'], source: macros + ' and ' + performance,
  },
  {
    id: 'micronutrients', name: 'Vitamins and minerals', category: 'Vitamins and minerals',
    summary: 'Vitamins and minerals support processes such as growth, immune function and bone development.',
    points: [
      'Different micronutrients have different jobs. A varied diet provides a mix of them.',
      'High amounts from supplements can cause harm. A clinician can help assess a possible deficiency.',
    ],
    related: ['vitamin-d', 'iron', 'calcium', 'magnesium', 'sodium-potassium', 'multivitamin'],
    source: ods + ', Vitamin and Mineral Supplement Fact Sheets',
  },
  {
    id: 'vitamin-d', name: 'Vitamin D', category: 'Vitamins and minerals',
    summary: 'Vitamin D helps the body absorb calcium and supports bone health.',
    points: [
      'Oily fish and some fortified foods supply vitamin D. Skin can also make it in response to sunlight.',
      'A clinician can help decide whether testing or a supplement is appropriate.',
    ],
    related: ['micronutrients', 'calcium'], source: ods + ', Vitamin D',
  },
  {
    id: 'iron', name: 'Iron', category: 'Vitamins and minerals',
    summary: 'Iron helps red blood cells carry oxygen around the body.',
    points: [
      'Meat, beans, lentils and fortified cereals can supply iron. Vitamin C helps the body absorb iron from plant foods.',
      'Fatigue can have many causes. A clinician can check for low iron. Too much iron from supplements can be harmful.',
    ],
    related: ['micronutrients', 'sport-performance'], source: ods + ', Iron',
  },
  {
    id: 'calcium', name: 'Calcium', category: 'Vitamins and minerals',
    summary: 'Calcium helps build bones and teeth and supports muscle and nerve function.',
    points: [
      'Adolescence is an important time for building bone.',
      'Dairy, drinks fortified with calcium and tofu made with calcium salts are examples of sources.',
    ],
    related: ['micronutrients', 'vitamin-d'], source: ods + ', Calcium',
  },
  {
    id: 'magnesium', name: 'Magnesium', category: 'Vitamins and minerals',
    summary: 'Magnesium helps muscles and nerves work and is involved in making bone and protein.',
    points: [
      'Nuts, seeds, beans, leafy greens and whole grains can supply magnesium.',
      'Some magnesium supplements can cause digestive upset or interact with medicines.',
    ],
    related: ['micronutrients', 'electrolytes'], source: ods + ', Magnesium',
  },
  {
    id: 'sodium-potassium', name: 'Sodium and potassium', category: 'Vitamins and minerals',
    summary: 'Sodium and potassium help regulate fluid balance and let nerves and muscles send signals.',
    points: [
      'Sodium occurs in salt and many packaged foods. Beans, potatoes, yogurt and fruit can supply potassium.',
      'The kidneys help regulate both minerals. Kidney conditions and some medicines can affect that regulation.',
    ],
    related: ['micronutrients', 'electrolytes', 'nutrition-labels'], source: who + ' and ' + ods + ', Potassium',
  },
  {
    id: 'hydration', name: 'Hydration', category: 'Hydration',
    summary: 'Water helps regulate body temperature, transport nutrients and support circulation.',
    points: [
      'Drinks and foods contribute water. Sweating increases fluid loss, especially in heat or during hard activity.',
      'Thirst and darker urine can give clues about hydration. Other factors can also change urine color.',
    ],
    related: ['electrolytes', 'sport-performance'], source: 'American Academy of Pediatrics, Choose Water for Healthy Hydration',
  },
  {
    id: 'electrolytes', name: 'Electrolytes', category: 'Hydration',
    summary: 'Electrolytes are substances that form electrically charged particles in body fluids, such as sodium and potassium. They help nerves and muscles work.',
    points: [
      'Sweat contains water and electrolytes, especially sodium. Losses vary with the person, activity and conditions.',
      'Sports drinks can provide fluid, sodium and carbohydrate during prolonged or intense activity. Energy drinks typically contain stimulants and are a different product.',
    ],
    myth: { claim: 'Every workout requires a sports drink.', fact: 'Plain water works for many ordinary activities.' },
    related: ['hydration', 'sodium-potassium', 'caffeine'], source: 'American Academy of Pediatrics, Choose Water for Healthy Hydration',
  },
  {
    id: 'meal-timing', name: 'Meal timing', category: 'Meals and sport',
    summary: 'Meal timing is how eating fits around school, sleep, activity and the rest of the day.',
    points: [
      'Regular opportunities to eat can help support energy on busy days.',
      'The timing that feels comfortable before sport varies with the meal, the activity and the person.',
    ],
    related: ['pre-workout', 'post-workout', 'timing-myths'], source: sport,
  },
  {
    id: 'pre-workout', name: 'Eating before exercise', category: 'Meals and sport',
    summary: 'Food before activity can provide fuel. Comfort during movement matters too.',
    points: [
      'Carbohydrate foods provide fuel for working muscles, especially during intense activity.',
      'A large meal close to exercise can feel uncomfortable. Tolerance varies with the food, activity and person.',
    ],
    related: ['meal-timing', 'carbohydrates', 'hydration'], source: sport,
  },
  {
    id: 'post-workout', name: 'Eating after exercise', category: 'Meals and sport',
    summary: 'After activity, carbohydrate can help refill glycogen and protein supplies amino acids for repair.',
    points: [
      'A meal or snack can support recovery. Fluids help replace water lost in sweat.',
      'Refueling sooner can matter more when hard sessions are close together, such as at a tournament.',
    ],
    related: ['timing-myths', 'protein-distribution', 'sport-performance'],
    training: ['recovery'], source: sport + ' and ' + timing,
  },
  {
    id: 'protein-distribution', name: 'Protein distribution', category: 'Meals and sport',
    summary: 'Protein distribution describes how protein foods are spread across meals and snacks.',
    points: [
      'In adult exercise research, eating protein at different meals can give muscles repeated opportunities to build and repair proteins.',
      'Eating patterns also depend on appetite, schedules and access to food. Adult research does not establish a timetable for teens.',
    ],
    related: ['protein', 'protein-quality', 'post-workout'], source: timing,
  },
  {
    id: 'timing-myths', name: 'Nutrient timing myths', category: 'Meals and sport',
    summary: 'Nutrient timing looks at when food is eaten in relation to activity and recovery.',
    points: [
      'Food eaten before activity can still be digesting as recovery starts.',
      'Eating enough across the day and having time to rest both support recovery.',
    ],
    myth: {
      claim: 'Muscle recovery stops if a shake is delayed.',
      fact: 'Recovery continues well beyond the end of a workout, and everyday meals can support it.',
    },
    related: ['meal-timing', 'post-workout', 'protein-powder'], training: ['recovery'], source: timing,
  },
  {
    id: 'sport-performance', name: 'Eating for sport performance', category: 'Meals and sport',
    summary: 'Food and fluids support practice, competition, recovery and the needs of a growing body.',
    points: [
      'Harder sessions and tournament days put different demands on the body than easy practice days.',
      'Persistent tiredness or repeated injuries are reasons to talk with a trusted adult and a clinician.',
    ],
    related: ['pre-workout', 'post-workout', 'hydration', 'eating-disorders'],
    training: ['recovery', 'consistency'], source: sport,
  },
  {
    id: 'creatine', name: 'Creatine monohydrate', category: 'Supplements',
    summary: 'Creatine is a compound the body makes and stores mostly in muscle. It helps supply energy during brief, hard efforts.',
    points: [
      'Creatine monohydrate is the most studied supplement form. Adult studies show potential benefits for repeated short, intense efforts.',
      'Teen evidence is more limited. Teens considering supplements can talk with a parent or trusted adult and a doctor first.',
    ],
    related: ['supplement-safety', 'beta-alanine'], source: performance + ' and ' + safety,
  },
  {
    id: 'caffeine', name: 'Caffeine', category: 'Supplements',
    summary: 'Caffeine is a stimulant found in coffee, tea, energy drinks and some pre-workout products.',
    points: [
      'Caffeine can make it harder to sleep and can cause jitteriness or a racing heart.',
      'Energy drinks and concentrated stimulant products are unsuitable for teens. Combining products can increase exposure without making it obvious.',
    ],
    related: ['sleep-nutrition', 'electrolytes', 'supplement-safety'], source: performance + ' and ' + safety,
  },
  {
    id: 'protein-powder', name: 'Protein powder', category: 'Supplements',
    summary: 'Protein powders concentrate protein from sources such as milk, soy or peas.',
    points: [
      'Powders differ in ingredients and may contain allergens or added stimulants. Most young athletes can get protein from food.',
      'Teens considering a powder can bring the ingredient list to a doctor and discuss it with a parent or trusted adult.',
    ],
    related: ['protein', 'supplement-safety'], source: safety,
  },
  {
    id: 'multivitamin', name: 'Multivitamins', category: 'Supplements',
    summary: 'Multivitamins combine several vitamins and sometimes minerals. Products vary in what they contain.',
    points: [
      'Combining a multivitamin with other supplements can duplicate ingredients.',
      'A clinician can help assess a specific nutrient concern. Foods also supply energy and components such as fiber.',
    ],
    related: ['supplement-safety', 'micronutrients'], source: ods + ', Multivitamin/mineral Supplements',
  },
  {
    id: 'fish-oil', name: 'Fish oil', category: 'Supplements',
    summary: 'Fish oil supplements provide omega-3 fats such as EPA and DHA. The amounts vary by product.',
    points: [
      'Oily fish provide EPA and DHA alongside protein and other nutrients. Some algae oils also supply EPA or DHA.',
      'Fish oil can cause digestive side effects and can interact with some medicines. Personal questions belong with a clinician.',
    ],
    related: ['fats', 'supplement-safety'], source: ods + ', Omega-3 Fatty Acids',
  },
  {
    id: 'beta-alanine', name: 'Beta-alanine', category: 'Supplements',
    summary: 'Beta-alanine is an ingredient in some sports supplements. It helps the body make carnosine, which buffers changes in muscle acidity during hard efforts.',
    points: [
      'Adult studies have mixed results. Some report benefits in intense efforts lasting a few minutes.',
      'Beta-alanine can cause tingling. Research on athletic performance in teens is limited.',
    ],
    related: ['supplement-safety', 'creatine'], source: performance,
  },
  {
    id: 'supplement-safety', name: 'Supplement safety', category: 'Supplements',
    summary: 'Supplements can contain unexpected ingredients, interact with medicines or make claims that go beyond the research.',
    points: [
      'Independent third-party testing can check for certain contaminants and whether the contents match the label. It cannot prove a product works or is safe for everyone.',
      'Teens considering a supplement can check with a parent or trusted adult and a doctor first. Pre-workout products can contain stimulants. Mixing products can increase stimulant exposure.',
      'Avoid anabolic steroids and SARMs (selective androgen receptor modulators) for sports or appearance. They can cause serious harm and may be hidden in bodybuilding products.',
    ],
    related: ['caffeine', 'creatine', 'protein-powder', 'multivitamin', 'fish-oil', 'beta-alanine'],
    source: performance + ' and FDA, Warning on SARMs among teens and young adults',
  },
  {
    id: 'nutrition-labels', name: 'Reading nutrition labels', category: 'Food and well-being',
    summary: 'The Nutrition Facts label shows what is in a listed serving of a packaged food or drink.',
    points: [
      'Serving size tells what amount the label describes. Packages can contain multiple servings.',
      'Percent Daily Value (%DV) is a general label reference. Comparing foods is easier when the amounts being compared are similar.',
      'The ingredients list and allergen information answer different questions from the nutrient panel.',
    ],
    related: ['calories', 'processed-foods', 'sodium-potassium'], source: 'FDA, Nutrition Facts Label and Percent Daily Value',
  },
  {
    id: 'processed-foods', name: 'Whole and processed foods', category: 'Food and well-being',
    summary: 'Processing includes everyday steps like freezing, cooking, canning and fermenting.',
    points: [
      'Frozen vegetables, canned beans and yogurt are processed and can provide useful nutrients.',
      'Processing can help preserve foods or make them easier to prepare. The ingredients and nutrients still vary by product.',
    ],
    related: ['nutrition-labels', 'nutrient-variety'], source: who,
  },
  {
    id: 'nutrient-variety', name: 'Food quality and variety', category: 'Food and well-being',
    summary: 'Different foods supply different nutrients. A variety of foods can support health over time.',
    points: [
      'Fruits, vegetables, grains, protein foods and sources of fat contribute different combinations of nutrients.',
      'Culture, taste, budget and access all shape what meals look like. Fresh, frozen, canned and dried options can all play a role.',
    ],
    related: ['processed-foods', 'micronutrients', 'fats'], source: who,
  },
  {
    id: 'sleep-nutrition', name: 'Sleep and nutrition', category: 'Food and well-being',
    summary: 'Sleep and food both support growth, attention and recovery.',
    points: [
      'Caffeine can interfere with falling asleep and can still have effects hours after a drink.',
      'Hunger or digestive discomfort can make it harder to settle down. Ongoing sleep problems are worth discussing with a trusted adult or clinician.',
    ],
    related: ['caffeine', 'alcohol', 'meal-timing'], training: ['recovery'],
    source: 'American Academy of Pediatrics, Sleep and Health',
  },
  {
    id: 'eating-disorders', name: 'Eating disorder awareness', category: 'Food and well-being',
    summary: 'Eating disorders are treatable health conditions that can affect people of any body size or background.',
    points: [
      'Persistent distress about eating, feeling out of control around food, or feeling driven to exercise despite illness or injury can be reasons to ask for help.',
      'Reach out for help if eating, exercise or body image is causing distress. A trusted adult, school counselor or health professional can help you take the first step.',
    ],
    myth: { claim: 'You can tell who has an eating disorder by looking at them.', fact: 'Someone can be struggling at any body size and deserves support.' },
    related: ['sport-performance', 'nutrient-variety'], source: 'National Institute of Mental Health, Eating Disorders: What You Need to Know',
  },
]

export const nutritionLearnHref = '#/nutrition/learn'
export const nutritionTopicHref = (id: string) => nutritionLearnHref + '/' + id

export const nutritionDisclaimer =
  'General education, not medical or dietary advice. Talk to a doctor or registered dietitian for personal guidance.'

const topicsById = new Map(nutritionTopics.map(topic => [topic.id, topic]))
export const nutritionTopicById = (id: string) => topicsById.get(id)

export function nutritionTopicReturnHref(id: string | null, principleId: string) {
  return id && nutritionTopicById(id)?.training?.includes(principleId) ? nutritionTopicHref(id) : undefined
}

const searchText = (text: string) => text.toLowerCase().replace(/-/g, ' ')

const searchIndex = nutritionTopics.map(topic => ({
  topic,
  text: searchText([topic.name, topic.category, topic.summary, ...topic.points, topic.myth?.claim, topic.myth?.fact].join(' ')),
}))

export function searchNutritionTopics(query: string, category: string) {
  const words = searchText(query).trim().split(/\s+/)
  return searchIndex.filter(({ topic, text }) =>
    (!category || topic.category === category) && words.every(word => text.includes(word)),
  ).map(({ topic }) => topic)
}
