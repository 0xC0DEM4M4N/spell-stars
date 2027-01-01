import {
  Accessibility,
  AudioLines,
  BadgeCheck,
  BookOpen,
  Brain,
  CalendarDays,
  ClipboardCheck,
  GraduationCap,
  Grid2x2,
  Landmark,
  ListPlus,
  MessageCircleQuestion,
  NotebookText,
  Printer,
  QrCode,
  Save,
  ScrollText,
  SlidersHorizontal,
  Sparkles,
  SpellCheck2,
  Trophy,
  Volume2,
} from "lucide-react";

// Long-form copy that used to live on the home page. Each page under
// /how-it-works, /for-educators and /faq renders its own slice of this.

// The "why use it" tiles on the home page (components/KeyFeatures.jsx). Only
// say here what the site does today: each line is checked against the code.
// `big` tiles lead the grid. `body` may be a function of { totalWords }.
export const KEY_FEATURES_HEADING = ["What you get, free."]; // one line each
export const KEY_FEATURES_LEDE =
  "Free for Reception to Year 6. Progress is remembered on each device, you can use any word list, and the text is easy to read for everyone.";

export const KEY_FEATURES = [
  {
    id: "progress",
    big: true,
    icon: Save,
    title: "Progress saves itself",
    body: "Every word you practise is remembered on this device. Close the tab, come back tomorrow, and the words that need another go are waiting. Sharing a device? Add a name for each child and their progress stays apart. You don't need an account.",
    to: "/how-it-works",
    cta: "See how a session works",
  },
  {
    id: "sync",
    big: true,
    icon: QrCode,
    title: "Use it on more than one device",
    body: "Two ways. Sign in with the same email address on each device, and your lessons and series are there on all of them; for that we store your email address and your lessons. If you would rather we stored nothing, save a QR code, a link or a file and open it on the other device. That takes a few more steps, but it works just as well, and it carries your practice progress too.",
    to: "/sync",
    cta: "See both ways",
  },
  {
    id: "custom",
    big: true,
    icon: ListPlus,
    title: "Your words, your lesson",
    body: "Paste this week's school spellings and get a quiz, a word search, a crossword, a dictation and sheets to print, in up to six versions, for exactly those words. Lessons stay on your device and travel with your backup.",
    to: "/make?tab=words",
    cta: "Make a lesson",
  },
  {
    id: "years",
    icon: GraduationCap,
    title: "Ready-made for every year",
    body: ({ totalWords }) =>
      (totalWords ? totalWords.toLocaleString("en-GB") + " different words" : "Word lists") +
      " from Reception to Year 6, matched to the National Curriculum and laid out week by week. Reception starts with letter sounds.",
  },
  {
    id: "adaptive",
    icon: Brain,
    title: "Practice that adapts",
    body: "A six-box spaced-repetition system brings back the words you got wrong sooner, and lets the ones you know drop away.",
  },
  {
    id: "listen",
    icon: Volume2,
    title: "Hear it, then spell it",
    body: "Each word is read aloud by your device's voice, set to British English and slower for Reception. Or try \"Guess from the meaning\": a crossword-style clue, no audio.",
  },
  {
    id: "wordsearch",
    icon: Grid2x2,
    title: "Word searches and crosswords",
    body: "Word searches that fit the year, small and upright for the youngest children and bigger with diagonal and backwards words for older ones. Or solve a crossword made from the week's words, with clues from each word's sentence or meaning. Play on screen, or print one.",
  },
  {
    id: "dictation",
    icon: AudioLines,
    title: "Dictation",
    body: "Press Listen and a sentence is read aloud, slowly, steadily or at normal speed. It stays covered until it has been read, so a child writes first and checks after. The sentences use that week's own words: very short for Reception, getting longer each year. You can ask for new ones, and choose another language.",
  },
  {
    id: "paper",
    icon: Printer,
    title: "On screen or on paper",
    body: "Print the word list, a handwriting sheet, a word search, a crossword or a game sheet, with the answers, and follow the look, cover, write, check routine away from the screen.",
    to: "/offline-journey",
    cta: "See the paper routine",
  },
  {
    id: "badges",
    icon: Trophy,
    title: "Badges and status levels",
    body: "Every correct answer earns a point. Points build into one of nine status levels — from Letter Explorer up to an uncapped Galaxy rank — each shown as its own animal badge. Crosswords and word searches add milestone, gold-star and speed badges too, from on-screen play or the printed offline routine.",
    to: "/progress",
    cta: "See your progress",
  },
  {
    id: "dyslexia",
    icon: SpellCheck2,
    title: "Dyslexia-friendly",
    body: "A theme with a cream background, soft grey text and extra spacing, and a choice of Lexend or OpenDyslexic lettering.",
  },
  {
    id: "accessible",
    icon: Accessibility,
    title: "Easy to see and use",
    body: "A high-contrast theme, three text sizes, a reduce-motion switch that also follows your device, and clear outlines for keyboard use. The settings button is on every page.",
  },
  {
    id: "free",
    icon: BadgeCheck,
    title: "Free, and no account needed",
    body: "Nothing to pay for. Open a year and start. An account is optional, for using your lessons on more than one device.",
  },
];

export const FEATURES = [
  {
    icon: Sparkles,
    title: "Practice",
    body: "Type each spelling, hear it read aloud, get instant feedback — with a spaced-repetition engine underneath, so words you got wrong come back sooner than ones you've nailed.",
  },
  {
    icon: AudioLines,
    title: "Dictation",
    body: "The site reads short sentences aloud at a speed you choose, and each one is only shown once it has been read. The sentences are built from the week's own words and get longer with the year group, from a few words in Reception to a full line by Year 6. Press New sentences for a different set.",
  },
  {
    icon: Grid2x2,
    title: "Word search and crossword",
    body: "A wordsearch scaled to the year — small grids with no diagonals for the youngest years, bigger grids with backwards and diagonal placements once reading fluency catches up. Or a crossword built from the same words, with a clue for each one.",
  },
  {
    icon: BookOpen,
    title: "Letter of the day",
    body: "Reception starts before whole words: one grapheme a day, with a picture-matching game to find everything that makes that sound, before moving on to spelling words.",
  },
  {
    icon: CalendarDays,
    title: "Your pace, your call",
    body: "Practice this week's list, everything covered this term, or the whole year so far — the page opens on this week by the school calendar, and any other week is a swipe away.",
  },
];

export const SESSION_STEPS = [
  {
    step: "01",
    title: "Pick a year and a week",
    body: "Reception through Year 6, each mapped to the National Curriculum's programmes of study — DfE English Appendix 1 statutory word lists for Years 1–6, and the Letters and Sounds phonics framework for Reception. Weeks follow the school's autumn, spring and summer terms.",
  },
  {
    step: "02",
    title: "Practice the words",
    body: "Type each word, hear it read aloud at a year-appropriate pace, and get instant feedback. Underneath, a lightweight spaced-repetition engine (SRS-lite) tracks every word through six boxes — get one wrong and it comes back around sooner; get it right a few times and it drops away.",
  },
  {
    step: "03",
    title: "Meet the word properly",
    body: "Every word comes with a definition and an example sentence, so children see it used in context — not just memorising letters, but building real vocabulary alongside the spelling.",
  },
  {
    step: "04",
    title: "Reinforce with a word search or crossword",
    body: "A wordsearch grid scaled to the year group — small and upright for the youngest years, bigger with backwards and diagonal words once reading fluency catches up. Or a crossword made from the week's words, where each clue is the word's example sentence with the word left blank, or its meaning. Print either one, or play it on screen. For writing practice, try Dictation: the site reads a sentence made from the week's words, and the child writes it before it is shown.",
  },
  {
    step: "05",
    title: "Review on your terms",
    body: "Come back to this week's list, everything covered so far this term, or the whole year to date. Progress is saved as you go, so due words resurface automatically next time.",
  },
];

// A recommended offline routine that sits alongside the on-screen session
// above -- SRS-lite covers spaced repetition and recall on a screen, but
// spelling is ultimately tested (and mostly used) with a pencil, so the
// site also points people at the classic look/cover/write/check sequence,
// bookended by tools this app already has (word search, print sheet,
// audio pronunciation).
export const WEEKLY_ROUTINE = [
  {
    step: "01",
    icon: Grid2x2,
    title: "Word search first",
    body: "Start with this week's word search, on screen or printed. It only asks a child to recognise a word, not produce it from memory, so it's a low-pressure way to get the shapes of the words familiar before anything harder.",
  },
  {
    step: "02",
    icon: Sparkles,
    title: "Play the practice game",
    body: "Type each word, hear it read aloud, get instant feedback. This is the first proper recall step — SRS-lite quietly tracks which words are shaky, so those are the ones that resurface soonest. Once the words feel familiar, the week's crossword is a good next step: it asks for each word from a clue, rather than from a list.",
  },
  {
    step: "03",
    icon: Printer,
    title: "Print the practice sheet",
    body: "Take the list off the screen. Handwriting engages a different kind of memory to typing, and it's how spelling actually gets tested at school — a purely on-screen routine skips that rehearsal.",
  },
  {
    step: "04",
    icon: NotebookText,
    title: "Look, cover, write, check",
    body: "For each word: look at it, say it out loud, cover it up, write it from memory, then uncover and check. Get it wrong? Just repeat the word, not the whole list — that's the bit that's easy to skip but does most of the work.",
  },
  {
    step: "05",
    icon: MessageCircleQuestion,
    title: "Finish with a verbal test",
    body: "No page in sight — say the word (use the app's listen button if you're not sure how it's pronounced) and have them spell it back or write it down cold. It's the closest thing to how it'll actually be tested, and the real check on whether it's stuck.",
  },
];

export const VOCAB_CARDS = [
  {
    icon: NotebookText,
    title: "Definitions",
    body: "Every word is paired with a clear, age-appropriate definition — so children learn what a word means, not only how it's spelled.",
  },
  {
    icon: ScrollText,
    title: "Example sentences",
    body: "Each word appears in context, in a sentence a child would actually recognise — the fastest way to make a new word stick.",
  },
  {
    icon: Landmark,
    title: "Word origins",
    body: "For the older years, words come with a short note on where they come from — the Latin, Greek or Old English root behind them — so children understand a word's true meaning, not just its letters.",
  },
];

export const FAQS = [
  {
    q: "What year groups does Startling Spelling cover?",
    a: "Every year of primary school — Reception through to Year 6 — each with its own word list, difficulty and pacing.",
  },
  {
    q: "How much practice does my child actually need?",
    a: "Little and often works best — around 10 minutes a day is enough to work through a week's words and keep due reviews ticking over, rather than one long session.",
  },
  {
    q: "Is it aligned to what school is teaching?",
    a: "Yes. Word lists follow the DfE National Curriculum's English Appendix 1 statutory spelling lists for Years 1–6, and the Letters and Sounds phonics framework for Reception, structured across the same autumn, spring and summer terms as the school year.",
  },
  {
    q: "Can I use the spellings my child's school sets?",
    a: "Yes. Choose \"Paste your own words\" in the footer (or the \"Add your own lesson\" card with the years on the home page), paste the words, and you get a practice quiz, a word search, a crossword and print sheets for exactly those words. Where a word is in our year lists it also gets a meaning and a sentence. Lessons stay on your device and are included when you save a backup. You can also build a lesson from spelling rules and keep lessons together in a series.",
  },
  {
    q: "Can I use it with a curriculum outside the UK?",
    a: "Yes. The ready-made lists are based on the UK curriculum, but you can make your own lessons from any words you choose, or from spelling rules, and group them into series, for example one per child or one per term. Your own lessons get the same practice, word search, crossword and print sheets. Words are read aloud in British English by default; in the listening settings you can pick another voice that is installed on your device.",
  },
  {
    q: "Can I install it as an app on my computer?",
    a: "Yes. In Chrome or Edge, use the install icon at the right of the address bar (or the \"Install as an app\" link in the footer). On a Mac, Chrome puts \"Startling Spelling\" in your Applications folder so it opens in its own window and you can keep it in the Dock. In Safari, choose File, then Add to Dock. Once you have opened a few pages, the app keeps working without a connection. Your lists, series and progress stay on that device and are separate from the ones in your browser, so save a backup from one and restore it in the other if you want them to match.",
  },
  {
    q: "What is the spaced-repetition system (SRS-lite)?",
    a: "A simple six-box Leitner system. Every word starts in box one; get it right and it moves up a box with a longer gap before it's due again; get it wrong and it drops back down. Over time, practice naturally focuses on the words that still need it.",
  },
  {
    q: "What does Startling Spelling include?",
    a: "Ready-made weekly lists for Reception to Year 6, and your own lessons, made from any words you paste in or from spelling rules. For each lesson there's a practice quiz (listen and spell, or guess from the meaning), a word search, a crossword, a dictation and print sheets. Progress is saved as you go and can be backed up or moved to another device. There are dyslexia-friendly and high-contrast themes, three text sizes and a reduce-motion switch. It's free, with no account.",
  },
  {
    q: "Is it dyslexia-friendly and accessible?",
    a: "There's a dyslexia-friendly theme with a cream background, soft grey text and extra spacing, and you can choose Lexend or OpenDyslexic lettering. There's also a high-contrast theme, three text sizes and a reduce-motion switch, which starts from your device's own setting. Open the round settings button at the bottom left of any page; your choices are remembered on that device.",
  },
  {
    q: "Can it read the words aloud?",
    a: "Yes. Practice reads each word using your device's built-in voice, set to British English, and slower for Reception. You can replay it as often as you like. Dictation reads whole sentences too, at a slow, steady or normal speed. If a browser has no speech support the button says so, and \"Guess from the meaning\" works without sound for words that have a definition.",
  },
  {
    q: "I can't hear the words in practice mode — what should I check?",
    a: "First, the basics: your device isn't muted or on silent, its volume is turned up, and (on iPhone/iPad) the little side mute switch is off. If that's all fine, open the listening settings — the small ear icon next to \"Hear word\" in Listen mode — and check the volume slider there isn't turned down, and try \"Hear an example\" to test it directly. That panel also lets you change the speed and pick a different voice, in case the current one is too quiet or hard to hear. If it's still silent, your browser may not support text-to-speech at all; the \"Hear word\" button will say so, and \"Guess from the meaning\" mode works without any audio for words that have a definition.",
  },
  {
    q: "How do the crosswords work?",
    a: "Each week's words make a crossword, and so does any lesson of your own. Every word gets a clue: by default the word's example sentence with the word blanked out, or you can switch to its meaning. Type into the grid, use the arrow keys or tap a clue to move about, and use Check, Reveal word or Reveal all if you get stuck. Press New puzzle for a fresh layout. You can print it too, and the printout has a second page with the answers. Where a term or a whole year has more than 15 words, each puzzle uses a different selection of them.",
  },
  {
    q: "How does dictation work?",
    a: "Open Dictation on any week, or on a lesson of your own. You'll see a few covered blocks. Press Listen on one and the site reads the sentence aloud, at the speed you choose: Slow, Steady or Normal. Write it down, and when it has finished reading the sentence is shown so you can check it. Press Again to hear it once more, or New sentences for a different set. Every sentence uses words from that lesson, and they get longer with the year group: very short for Reception (when words begin, later in the year), a short sentence for Year 1, a full sentence from Year 2, and two or three of the week's words in one longer sentence by Years 5 and 6.",
  },
  {
    q: "Can dictation be in another language?",
    a: "Yes. Choose a language in the dictation window (British or American English, Welsh, French, Spanish, German or Italian) and the sentences are read in a voice for that language, if your device has one installed. The sentences come from each word's own example sentence, so for a lesson of your own in another language, add an example sentence after each word, like this: bonjour | Bonjour, comment ça va ? Without one, a simple sentence such as \"Le mot est bonjour.\" is read instead.",
  },
  {
    q: "Does dictation use AI?",
    a: "Not unless you choose it. The usual sentences are built on your device from each word's example sentence, so nothing is sent anywhere. Where the site has it switched on, there's also a \"Write an AI story\" button. For a week from the ready-made lists, the first person to press it gets a new set written by an AI, and it is kept. Everyone after gets that set straight away, then the next saved one when they press again, and a new one is only written once every saved set has been seen. Asking for a new set needs you to be signed in, with a daily limit. For a lesson of your own, the sets are written for you and kept on your device only. Only the words, the year group and the language are sent, never names or progress. The sentences read as one short, gentle story, using only words your year group has met by that week. Every sentence is checked for the lesson's words, suitable language and difficulty, and the usual sentences stay if anything goes wrong. It's worth reading AI sentences through before you use them.",
  },
  {
    q: "Is it free?",
    a: "Yes. There's nothing to pay for.",
  },
  {
    q: "Do I need an account?",
    a: "No. Open a year and start, and progress is kept in the browser on the device you practise on. An account is optional: sign in with the same email address on each device and your lessons and series are there on all of them. For that we store your email address and your lessons. If you would rather we stored nothing, a QR code, a link or a file moves everything, including practice progress, with a few more steps.",
  },
  {
    q: "Where is my child's progress saved?",
    a: "In the browser on the device they're practising on, so it carries over every time they come back on that device. Browsers can clear a site's saved data if it isn't used for a while, or if you clear your history, so it's worth saving a backup from the \"Save or move progress\" page (linked in the footer and the settings menu).",
  },
  {
    q: "Can more than one child use the same device?",
    a: "Yes. Open the learner button next to the site name (top right) and add a name for each child — each one gets their own separate progress on that device, and you can switch between them any time. If a device is shared and nobody's added a second name yet, everything is saved as one “Learner 1” until you do.",
  },
  {
    q: "How do I use it on another device, or back up progress?",
    a: "Open \"Save or move progress\" and choose a backup file, a link or a QR code, then open it on the other device. Your own lessons and series come with it. You'll see what would change before anything is saved, and you can undo it for ten minutes afterwards. The link holds the progress itself rather than storing it on a server, so anyone who has the link can see which words have been practised — send it only to people you trust. Once there's a lot of progress it won't fit in a QR code, and for a whole year the backup file is the safest choice.",
  },
  {
    q: "What happens if my child practises on two devices?",
    a: "Each device keeps its own progress until you combine them. Restoring a backup can merge the two, keeping the more practised record of each word, or replace what's on the device with the backup. The current week is left alone unless you choose to copy it.",
  },
  {
    q: "What should we do away from the screen?",
    a: "There's a five-step weekly routine: word search, the practice game, a printed sheet, look-cover-write-check, and a spoken test at the end. The digital journey and offline journey pages set out both halves, and every word search has a print button. The site needs an internet connection to load, so print the week's sheets first if you'll be offline.",
  },
  {
    q: "Does paper practice count towards progress and badges?",
    a: "Yes. Each week's card has an \"Offline routine\" checklist underneath the word list — a printed word search, a printed crossword, look-cover-write-check and a verbal test. Ticking a step off marks every word in that week as correctly practised for real, the same as a digital answer, and the two puzzle steps feed the same milestone and gold-star badges a digital crossword or word search would. There's an optional \"no mistakes\" tick alongside those two for the gold star, and each step only ever counts once per week, so it's safe to revisit the card later without double-counting.",
  },
  {
    q: "What are badges and status levels?",
    a: "Every correct answer — on screen or on paper — adds to a running points total, and those points move a learner up through nine status levels, from Letter Explorer through to an uncapped Galaxy rank, each shown as its own animal badge. On top of that, finishing crosswords and word searches earns milestone badges (10, 25, 50 completed), a gold star for a clean run with no mistakes, gold streak badges, and a couple of speed badges for a fast, clean solve. See them all, and how close the next one is, on \"My progress\" — open the learner button next to the site name and it's the first thing in the menu.",
  },
  {
    q: "Do the words come with definitions and example sentences for every year?",
    a: "Reception, Year 1 and Year 2 have them for every word today. Years 3 to 6 are being filled in.",
  },
  {
    q: "What is look, cover, write, check — and why do it?",
    a: "A five-step way of learning a spelling by heart: look at the word, say it out loud, cover it up, write it from memory, then uncover it and check what you wrote against the original. It works because writing from memory — not copying — is what actually builds the recall a spelling test needs; copying a word can feel productive without teaching your hand and eye to produce it unaided. If the check turns up a mistake, repeat just that word, not the whole list, and try again. Every writing practice print sheet has this as a reminder strip at the top, and it's also step 4 of the offline routine on the offline journey page.",
  },
];

export const EDUCATOR_NOTES = [
  {
    icon: ClipboardCheck,
    title: "Suggested weekly check",
    body: "Read the word, use it in a sentence, ask the child to write it down — testing a word in context catches children who can pattern-match a list without being able to use the word correctly.",
  },
  {
    icon: CalendarDays,
    title: "Pacing",
    body: "Each year's weeks are spread across autumn, spring and summer with room for INSET days and assessment weeks. A child who's ahead can move into the term or whole-year scope rather than waiting for the calendar — the pace is set by you, not a fixed date.",
  },
  {
    icon: SlidersHorizontal,
    title: "Differentiation",
    body: "Drop back to a single week and repeat it until the SRS-lite boxes show it's sticking, or jump ahead to the term/whole-year scope for confident spellers. Try asking \"what's the rule?\" before naming it — showing a week's list and letting a child spot the shared pattern suits those ready to reason about spelling, not just memorise it.",
  },
  {
    icon: Printer,
    title: "Worksheets, on demand",
    body: "Press Print on any week or lesson for word searches, crosswords and game sheets, with answers. Print up to six different versions, so children sitting together get different puzzles with the same words. On screen, the practice timer can switch to countdown mode for a bit of gentle pressure once a list is well known.",
  },
  {
    icon: Trophy,
    title: "Badges without the pressure",
    body: "Status levels and badges only ever go up — a wrong answer can't cost one, so there's nothing to lose by trying. They're genuinely grounded in practice, too: points are just the words got right, so a status change is a real, visible marker of how much a child has actually done, on screen or on paper.",
  },
];

// /about: the story behind the site. Three things it stands for.
export const ABOUT_PILLARS = [
  {
    icon: BookOpen,
    title: "Know the word",
    body: "Where a word comes from and what it means is part of spelling it. Every word comes with its meaning and an example sentence, so it sticks.",
  },
  {
    icon: Printer,
    title: "Paper and pen still count",
    body: "Learning is moving online, and sometimes that's right. But writing by hand matters too, so everything can be printed and the site works offline as well as online.",
  },
  {
    icon: Accessibility,
    title: "Open to everyone",
    body: "Free, no account needed, and built to be easy to read and use whatever your needs, with options for text size, colour, dyslexia-friendly type and reduced motion.",
  },
];
