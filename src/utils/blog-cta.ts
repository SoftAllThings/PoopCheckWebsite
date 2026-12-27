/**
 * Posts that get a mid-article CTA, with copy written for that post's intent.
 *
 * Why a map instead of importing <AppCTA/> into each MDX file: the triage set
 * shifts every quarter as rankings move. Membership living in one file means a
 * re-triage is a one-line edit, not ten MDX edits plus ten copies of the markup.
 *
 * Seeded with the top 10 posts by impressions — 88% of blog impressions and 92%
 * of blog clicks. Every one is a "look at your own stool" query, where scanning
 * is genuinely the reader's next action rather than an interruption.
 *
 * Measured baseline before this shipped: blog landing sessions converted to a
 * store click at 0.57%, against the homepage's 17.79%.
 *
 * Dec 2026: the thirteen posts published since that seed had no entry, although
 * three of them (orange stool, undigested food, waking up at night) had become
 * top-ten posts by clicks. They are added below, and the blog-writer agent now
 * adds an entry with every post it ships, so membership no longer waits for a
 * quarterly re-triage.
 */
export const MID_ARTICLE_CTA: Record<string, { heading: string; body: string }> = {
  'pencil-thin-stools-when-to-worry': {
    heading: 'Not sure if the shape actually changed?',
    body: 'Most people are comparing against memory. Scan a photo and compare it against your own logged baseline instead of guessing.',
  },
  'mucus-in-stool': {
    heading: 'Track how often it actually happens',
    body: 'Occasional mucus is normal; a pattern is what matters. Log each entry and see the trend rather than reacting to one day.',
  },
  'exercise-and-bowel-movements': {
    heading: 'See how your training affects your gut',
    body: 'Log stool type alongside your training days and watch how consistency, transit and Bristol type move together.',
  },
  'how-hydration-affects-stool': {
    heading: 'Find out if dehydration is your pattern',
    body: 'Hydration shows up in stool consistency within a day or two. Track Bristol type over a week and the link gets obvious.',
  },
  'black-stool-causes': {
    heading: 'Document the colour before it changes',
    body: 'Colour is hard to describe to a doctor from memory. A dated photo log gives you something concrete to show.',
  },
  'high-protein-diet-constipation': {
    heading: 'Check whether your diet shift is the cause',
    body: 'Log Bristol type through a diet change and you will see within a week whether protein or fiber is the real variable.',
  },
  'what-causes-floating-stool': {
    heading: 'Is it every time, or just occasionally?',
    body: 'Floating stool matters mainly when it persists. Log it and find out whether this is a pattern or a one-off.',
  },
  'fermented-foods-vs-probiotic-supplements': {
    heading: 'Find out which one works for you',
    body: 'The only honest test is your own gut. Track Bristol type and regularity across a few weeks of each.',
  },
  'fiber-and-stool-consistency': {
    heading: 'See your fiber changes in the data',
    body: 'Consistency responds to fiber within days. Log each entry and watch your Bristol distribution shift.',
  },
  'yellow-stool-causes': {
    heading: 'Track the colour over a week',
    body: 'One yellow stool means little; a run of them means something. A dated log tells you which one you have.',
  },
  'orange-stool-causes': {
    heading: 'Is it orange every time, or just today?',
    body: 'One orange stool usually traces back to food. Log the colour for a week and you will know whether it is a one-off or a pattern worth raising with a doctor.',
  },
  'undigested-food-in-stool': {
    heading: 'See whether it keeps happening',
    body: 'Undigested food now and then is normal. Log each bowel movement with a photo and you will see how often it actually shows up.',
  },
  'waking-up-to-poop-at-night': {
    heading: 'How often does it actually wake you?',
    body: 'Night-time bowel movements matter most when they keep happening. A dated log shows whether this is an occasional night or a pattern to raise with a doctor.',
  },
  'foamy-stool-causes-and-when-to-worry': {
    heading: 'A one-off, or a pattern?',
    body: 'Foamy stool matters mainly when it persists. Log it with a photo and find out whether it keeps coming back.',
  },
  'alternating-constipation-diarrhea': {
    heading: 'See the pattern instead of remembering it',
    body: 'Swings between hard and loose stool are easier to judge on a calendar than from memory. Log the Bristol type each time and the rhythm becomes visible.',
  },
  'pebble-poop-what-it-means': {
    heading: 'Check whether your changes are working',
    body: 'Log the Bristol type each day while you adjust water and fiber, and see whether your stool moves from Type 1 toward Type 3 or 4.',
  },
  'pale-stool-causes-and-when-to-worry': {
    heading: 'Record the colour while you can see it',
    body: 'Pale stool is hard to describe from memory. A dated photo log gives you something concrete to show a doctor.',
  },
  'sticky-poop-what-it-means': {
    heading: 'Is it every time, or now and then?',
    body: 'Sticky stool matters mainly when it lasts. Log each bowel movement and see whether it is a pattern or a one-off.',
  },
  'feeling-incomplete-bowel-movement': {
    heading: 'Track how often it happens',
    body: 'The feeling is easier to judge over two weeks than on one bad day. Log each bowel movement with its Bristol type and see how often it comes up.',
  },
  'bloating-vs-constipation': {
    heading: 'Find out which one it is for you',
    body: 'A week of logged bowel movements shows whether frequency and stool type are part of the picture, or whether it is bloating alone.',
  },
  'period-poop-why-it-happens': {
    heading: 'See how your cycle shows up in your gut',
    body: 'Log stool type through a full cycle and you will see which days change, and by how much.',
  },
  'why-does-alcohol-make-me-poop': {
    heading: 'See how long your gut takes to settle',
    body: 'Log stool type the morning after and on the days that follow. The pattern tells you more than one rough morning.',
  },
  'poopmaxxing-explained': {
    heading: 'Measure it instead of guessing',
    body: 'If you are changing fiber, water or routine, log the Bristol type each day and see whether anything actually moves.',
  },
  'light-brown-vs-dark-brown-poop': {
    heading: 'Is today lighter, or just different from memory?',
    body: 'Shade is hard to compare from one day to the next without a reference. A dated photo log reads the brown for you and shows whether it is drifting or holding steady.',
  },
  'seeds-in-poop': {
    heading: 'Seeds every time, or only sometimes?',
    body: 'Visible seeds now and then are normal fibre. Log a week of bowel movements with a photo and you will see whether this tracks one food or every bathroom trip.',
  },
  'red-stool-causes': {
    heading: 'Is today food, or is it blood?',
    body: 'Pigment tints evenly and clears in a day or two; blood streaks or coats. A dated photo log reads the colour for you and shows whether this is a one-off or a pattern worth taking to a doctor.',
  },
  'mushy-poop-what-it-means': {
    heading: 'One mushy day, or most days of the week?',
    body: 'Type 6 now and then is normal; most days is the pattern a doctor can act on. Log the Bristol type each bowel movement and the picture reads itself across a week.',
  },
  'oily-stool-causes-and-when-to-worry': {
    heading: 'One greasy morning, or a run of them?',
    body: 'Oily stool after a rich meal usually clears in a day or two. Log colour and consistency across a couple of weeks and the pattern tells you whether this tracks diet or belongs in a doctor appointment.',
  },
  'travel-constipation': {
    heading: 'Back to baseline, or still off a week later?',
    body: 'Travel constipation clears within a day or two of your normal routine. Log Bristol type and frequency across the trip and the week after — the two patterns side by side show whether this is the trip or something more.',
  },
};

export const hasMidArticleCta = (slug: string): boolean => slug in MID_ARTICLE_CTA;
