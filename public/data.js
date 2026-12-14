// Infinite Library — catalog. All texts are public domain, from Project Gutenberg.
window.IL_ROOMS = [
  { id: 'hall', name: 'Grand Hall', short: 'Hall', color: '#d9b26a', blurb: 'The rotunda beneath the glass dome, ringed by three galleries.' },
  { id: 'science', name: 'Science Library', short: 'Science', color: '#7fb3a8', blurb: 'Brass orrery, star charts and the natural philosophers.' },
  { id: 'cs', name: 'Computer Science Library', short: 'Computing', color: '#8aa2c8', blurb: 'Difference engines, logic machines and the first programmers.' },
  { id: 'history', name: 'History Library', short: 'History', color: '#c9925b', blurb: 'Stone colonnades, a great globe and the chroniclers of empire.' },
  { id: 'philosophy', name: 'Philosophy Library', short: 'Philosophy', color: '#b7a6d6', blurb: 'Marble busts in quiet light. Questions older than books.' },
  { id: 'literature', name: 'Literature Library', short: 'Literature', color: '#d68a7a', blurb: 'Green reading lamps, long tables and the great novels.' },
  { id: 'math', name: 'Mathematics Library', short: 'Mathematics', color: '#a9c27a', blurb: 'Floating solids turning slowly over the reading desks.' },
  { id: 'art', name: 'Art and Creativity Library', short: 'Art', color: '#e0a3b8', blurb: 'Easels, sculpture and the notebooks of masters.' },
  { id: 'personal', name: 'Personal Library', short: 'Personal', color: '#e6c27a', blurb: 'Your own shelf, by the fire. Saved books appear here.' },
  { id: 'forbidden', name: 'Forbidden Archives', short: 'Forbidden', color: '#b0453c', blurb: 'A fictional sealed wing of gothic horror, behind an iron gate.' }
];

window.IL_BOOKS = [
  // Science
  { id: '1228', room: 'science', title: 'On the Origin of Species', author: 'Charles Darwin', year: 1859,
    desc: 'Darwin’s case that species change over generations through natural selection, built from pigeons, barnacles and island finches.',
    concepts: ['evolution', 'natural selection', 'heredity', 'observation', 'scientific method'] },
  { id: '14474', room: 'science', title: 'The Chemical History of a Candle', author: 'Michael Faraday', year: 1861,
    desc: 'Six Christmas lectures for young people that unfold all of chemistry from one burning candle.',
    concepts: ['chemistry', 'combustion', 'experiment', 'scientific method', 'energy'] },
  { id: '30155', room: 'science', title: 'Relativity: The Special and General Theory', author: 'Albert Einstein', year: 1916,
    desc: 'Einstein’s own popular account of relativity for readers without advanced mathematics. Translated by Robert W. Lawson.',
    concepts: ['relativity', 'space and time', 'geometry', 'physics', 'energy'] },
  // Computer science
  { id: '57532', room: 'cs', title: 'Passages from the Life of a Philosopher', author: 'Charles Babbage', year: 1864,
    desc: 'Babbage’s memoir, including his own account of the Difference and Analytical Engines — the first designs for a programmable computer.',
    concepts: ['computing machines', 'automation', 'invention', 'mathematics of machines', 'scientific method'] },
  { id: '4238', room: 'cs', title: 'On the Economy of Machinery and Manufactures', author: 'Charles Babbage', year: 1832,
    desc: 'A study of how machines and the division of labour transform production — the ancestor of operations research.',
    concepts: ['automation', 'division of labour', 'economics', 'computing machines', 'systems'] },
  { id: '4763', room: 'cs', title: 'The Game of Logic', author: 'Lewis Carroll', year: 1886,
    desc: 'Carroll teaches syllogisms with a board, counters and absurd examples — formal logic as play.',
    concepts: ['logic', 'syllogism', 'reasoning', 'diagrams'] },
  // History
  { id: '731', room: 'history', title: 'The Decline and Fall of the Roman Empire, Vol. 1', author: 'Edward Gibbon', year: 1776,
    desc: 'The first volume of Gibbon’s monumental history, from the age of the Antonines to the crises of the third century.',
    concepts: ['empire', 'rome', 'power', 'religion', 'historiography'] },
  { id: '2707', room: 'history', title: 'The Histories, Vol. 1', author: 'Herodotus', year: -430,
    desc: 'The “father of history” on Croesus, Cyrus and the origins of the war between Greeks and Persians. Translated by G. C. Macaulay.',
    concepts: ['historiography', 'ancient greece', 'persia', 'war', 'empire'] },
  { id: '132', room: 'history', title: 'The Art of War', author: 'Sun Tzu', year: -500,
    desc: 'Thirteen chapters on strategy, deception and winning without fighting. Translated with commentary by Lionel Giles.',
    concepts: ['strategy', 'war', 'power', 'leadership'] },
  // Philosophy
  { id: '2680', room: 'philosophy', title: 'Meditations', author: 'Marcus Aurelius', year: 180,
    desc: 'The private notebook of a Roman emperor practising Stoicism: duty, impermanence and the discipline of the mind.',
    concepts: ['stoicism', 'ethics', 'self', 'rome', 'leadership'] },
  { id: '1497', room: 'philosophy', title: 'The Republic', author: 'Plato', year: -375,
    desc: 'Socrates asks what justice is and builds an ideal city to find out. Includes Jowett’s introduction and analysis.',
    concepts: ['justice', 'ethics', 'politics', 'ancient greece', 'knowledge'] },
  { id: '59', room: 'philosophy', title: 'Discourse on the Method', author: 'René Descartes', year: 1637,
    desc: 'Descartes doubts everything he can and rebuilds knowledge from “I think, therefore I am.”',
    concepts: ['reason', 'knowledge', 'scientific method', 'self', 'geometry'] },
  // Literature
  { id: '1342', room: 'literature', title: 'Pride and Prejudice', author: 'Jane Austen', year: 1813,
    desc: 'Elizabeth Bennet and Mr Darcy misjudge each other across ballrooms and drawing rooms in Austen’s sharpest comedy.',
    concepts: ['society', 'love', 'irony', 'character'] },
  { id: '84', room: 'literature', title: 'Frankenstein', author: 'Mary Shelley', year: 1818,
    desc: 'A young scientist gives life to a creature and abandons it. The first great novel of science and its consequences.',
    concepts: ['creation', 'science and ethics', 'gothic', 'self', 'invention'] },
  { id: '11', room: 'literature', title: 'Alice’s Adventures in Wonderland', author: 'Lewis Carroll', year: 1865,
    desc: 'Alice falls down a rabbit hole into a world of nonsense logic, shifting size and mad tea parties.',
    concepts: ['logic', 'imagination', 'childhood', 'language'] },
  { id: '2701', room: 'literature', title: 'Moby-Dick', author: 'Herman Melville', year: 1851,
    desc: 'Ishmael ships aboard the Pequod under Captain Ahab, who hunts the white whale that took his leg.',
    concepts: ['obsession', 'nature', 'fate', 'knowledge'] },
  { id: '1661', room: 'literature', title: 'The Adventures of Sherlock Holmes', author: 'Arthur Conan Doyle', year: 1892,
    desc: 'Twelve cases for the consulting detective of Baker Street, from a royal scandal to a speckled band.',
    concepts: ['reasoning', 'observation', 'mystery', 'character'] },
  // Mathematics
  { id: '201', room: 'math', title: 'Flatland', author: 'Edwin A. Abbott', year: 1884,
    desc: 'A square in a two-dimensional world meets a sphere and learns to imagine the third dimension.',
    concepts: ['dimensions', 'geometry', 'imagination', 'society'] },
  { id: '28696', room: 'math', title: 'Symbolic Logic', author: 'Lewis Carroll', year: 1896,
    desc: 'Carroll’s textbook of formal logic, with diagrams, propositions and famously ridiculous syllogisms.',
    concepts: ['logic', 'syllogism', 'diagrams', 'reasoning'] },
  // Art
  { id: '5000', room: 'art', title: 'The Notebooks of Leonardo da Vinci', author: 'Leonardo da Vinci', year: 1519,
    desc: 'Leonardo on perspective, light and shade, colour and the human figure. Edited and translated by Jean Paul Richter.',
    concepts: ['painting', 'perspective', 'observation', 'light', 'invention'] },
  { id: '30325', room: 'art', title: 'The Elements of Drawing', author: 'John Ruskin', year: 1857,
    desc: 'Three letters to beginners on learning to see: outline, shade, colour and composition.',
    concepts: ['drawing', 'perspective', 'light', 'observation'] },
  { id: '25326', room: 'art', title: 'Lives of the Painters, Sculptors and Architects, Vol. 1', author: 'Giorgio Vasari', year: 1550,
    desc: 'The first art history: Vasari’s lives of Cimabue, Giotto and the early Renaissance masters. Translated by Gaston de Vere.',
    concepts: ['painting', 'renaissance', 'architecture', 'historiography'] },
  // Forbidden Archives (fictional section, real public-domain gothic fiction)
  { id: '345', room: 'forbidden', title: 'Dracula', author: 'Bram Stoker', year: 1897,
    desc: 'Letters, diaries and cuttings trace a Transylvanian count’s arrival in England.',
    concepts: ['gothic', 'fear', 'mystery', 'modernity'] },
  { id: '43', room: 'forbidden', title: 'Strange Case of Dr Jekyll and Mr Hyde', author: 'Robert Louis Stevenson', year: 1886,
    desc: 'A London lawyer investigates the bond between a respected doctor and a brutal stranger.',
    concepts: ['gothic', 'self', 'science and ethics', 'mystery'] },
  { id: '68283', room: 'forbidden', title: 'The Call of Cthulhu', author: 'H. P. Lovecraft', year: 1928,
    desc: 'Scattered notes reveal a cult and something vast sleeping beneath the Pacific.',
    concepts: ['fear', 'cosmic horror', 'knowledge', 'mystery'] }
];

// ---- Expansion: 100 more public-domain works ----
(function () {
  const B = (id, room, title, author, year, desc, concepts) => window.IL_BOOKS.push({ id, room, title, author, year, desc, concepts });
  // Science
  B('2300', 'science', 'The Descent of Man', 'Charles Darwin', 1871, 'Darwin applies evolution to humanity itself and introduces sexual selection to explain traits that survival alone cannot.', ['evolution', 'natural selection', 'heredity', 'human nature']);
  B('944', 'science', 'The Voyage of the Beagle', 'Charles Darwin', 1839, 'The young naturalist’s five-year journal around the world: fossils, earthquakes, Fuegians and the Galápagos.', ['observation', 'exploration', 'nature', 'evolution']);
  B('2931', 'science', 'Evidence as to Man’s Place in Nature', 'Thomas Henry Huxley', 1863, '“Darwin’s bulldog” compares the anatomy of apes and humans and makes the case for common descent.', ['evolution', 'anatomy', 'human nature', 'observation']);
  B('2530', 'science', 'The Malay Archipelago', 'Alfred Russel Wallace', 1869, 'Eight years among the islands of Southeast Asia, where Wallace found the line dividing Asian and Australian wildlife.', ['exploration', 'natural selection', 'nature', 'observation']);
  B('1887', 'science', 'The Life of the Spider', 'Jean-Henri Fabre', 1912, 'The great observer of insects watches tarantulas, garden spiders and their webs with patience and wonder.', ['observation', 'nature', 'instinct', 'experiment']);
  B('1227', 'science', 'The Expression of the Emotions in Man and Animals', 'Charles Darwin', 1872, 'Why we blush, frown and laugh: Darwin traces facial expression back through evolution.', ['evolution', 'emotion', 'human nature', 'observation']);
  B('7333', 'science', 'Sidelights on Relativity', 'Albert Einstein', 1922, 'Two short lectures: on the ether, and on how geometry relates to the physical world.', ['relativity', 'geometry', 'physics', 'space and time']);
  B('46036', 'science', 'The Sidereal Messenger', 'Galileo Galilei', 1610, 'Galileo turns his telescope to the sky and reports mountains on the Moon and four moons of Jupiter.', ['astronomy', 'observation', 'invention', 'scientific method']);
  B('33224', 'science', 'Principles of Geology', 'Charles Lyell', 1830, 'Lyell argues the Earth was shaped by slow, ordinary forces acting over immense time — the book Darwin carried on the Beagle.', ['deep time', 'earth', 'scientific method', 'nature']);
  B('14565', 'science', 'Cosmos, Vol. 1', 'Alexander von Humboldt', 1845, 'Humboldt’s attempt to describe the whole physical universe as one connected, harmonious system.', ['nature', 'astronomy', 'earth', 'systems']);
  B('18350', 'science', 'Social Life in the Insect World', 'Jean-Henri Fabre', 1912, 'The cicada, the mantis and the dung beetle, observed closely and told with a storyteller’s charm.', ['observation', 'nature', 'instinct']);
  B('63372', 'science', 'Einstein’s Theories of Relativity and Gravitation', 'J. Malcolm Bird (ed.)', 1921, 'Prize-winning popular essays from a Scientific American contest to explain relativity in plain words.', ['relativity', 'physics', 'space and time', 'gravity']);
  B('68611', 'science', 'Science and the Modern World', 'Alfred North Whitehead', 1925, 'A philosopher traces how three centuries of science reshaped the way we think about nature and mind.', ['scientific method', 'philosophy of science', 'mathematics of nature', 'systems']);
  // Computer science, logic and machines
  B('1216', 'cs', 'Reflections on the Decline of Science in England', 'Charles Babbage', 1830, 'Babbage’s fierce critique of scientific institutions, including an early taxonomy of scientific fraud.', ['scientific method', 'institutions', 'invention']);
  B('1906', 'cs', 'Erewhon', 'Samuel Butler', 1872, 'A satirical utopia whose “Book of the Machines” asks whether machines might evolve consciousness and replace us.', ['machine intelligence', 'evolution', 'satire', 'automation']);
  B('27942', 'cs', 'A System of Logic', 'John Stuart Mill', 1843, 'Mill’s foundational work on reasoning, induction and the methods for finding causes.', ['logic', 'reasoning', 'induction', 'scientific method']);
  B('59112', 'cs', 'R.U.R. (Rossum’s Universal Robots)', 'Karel Čapek', 1920, 'The play that gave the world the word “robot” — artificial workers who rise against their makers.', ['machine intelligence', 'automation', 'creation', 'science and ethics']);
  B('69386', 'cs', 'Origin of Modern Calculating Machines', 'J. A. V. Turck', 1921, 'A history of mechanical calculators from Pascal to the key-driven adding machine.', ['computing machines', 'invention', 'arithmetic']);
  B('68991', 'cs', 'Giant Brains, or Machines That Think', 'Edmund C. Berkeley', 1949, 'One of the first popular books on electronic computers: how ENIAC and its kin work, and what they might become.', ['computing machines', 'machine intelligence', 'logic', 'automation']);
  B('72890', 'cs', 'The Eternal Moment (with “The Machine Stops”)', 'E. M. Forster', 1928, 'Includes Forster’s eerie 1909 tale of a humanity living alone in cells, served and ruled by a global Machine.', ['machine intelligence', 'automation', 'society', 'modernity']);
  B('42216', 'cs', 'On the History of Gunter’s Scale and the Slide Rule', 'Florian Cajori', 1920, 'How logarithms became a hand-held computing instrument, and the quarrel over who invented it.', ['computing machines', 'arithmetic', 'invention']);
  // History
  B('7142', 'history', 'History of the Peloponnesian War', 'Thucydides', -400, 'The war between Athens and Sparta, told by an Athenian general who tried to explain why great powers fight.', ['war', 'power', 'ancient greece', 'historiography']);
  B('10657', 'history', 'The Gallic Wars', 'Julius Caesar', -50, 'Caesar’s own crisp account of conquering Gaul — history as political self-portrait.', ['war', 'rome', 'leadership', 'empire']);
  B('7524', 'history', 'Germania and Agricola', 'Tacitus', 98, 'Tacitus describes the Germanic tribes and honours his father-in-law, governor of Roman Britain.', ['rome', 'empire', 'peoples and customs', 'historiography']);
  B('1170', 'history', 'Anabasis', 'Xenophon', -370, 'Ten thousand Greek mercenaries, stranded deep in Persia, fight their way home to the sea.', ['war', 'persia', 'leadership', 'ancient greece']);
  B('1301', 'history', 'The French Revolution', 'Thomas Carlyle', 1837, 'A thunderous, present-tense history of 1789 to 1795 that reads like an epic.', ['revolution', 'power', 'society', 'historiography']);
  B('10636', 'history', 'The Travels of Marco Polo, Vol. 1', 'Marco Polo', 1300, 'The Venetian’s journey along the Silk Road through Persia and Central Asia to the court of Kublai Khan.', ['exploration', 'silk road', 'peoples and customs', 'empire']);
  B('2850', 'history', 'The Wars of the Jews', 'Flavius Josephus', 75, 'An eyewitness history of the revolt against Rome and the destruction of Jerusalem in 70 CE.', ['war', 'rome', 'religion', 'empire']);
  B('38326', 'history', 'Ecclesiastical History of England', 'Bede', 731, 'The monk of Jarrow’s history of Christianity in Anglo-Saxon England, and the source of our AD dating.', ['religion', 'historiography', 'peoples and customs']);
  B('19725', 'history', 'The History of Rome, Books 1–8', 'Livy', -20, 'Rome’s founding legends and early wars, told as moral examples for Augustus’s age.', ['rome', 'historiography', 'war', 'leadership']);
  B('6400', 'history', 'The Lives of the Twelve Caesars', 'Suetonius', 121, 'Gossip, omens and statecraft: biographies of Rome’s first emperors from Julius Caesar to Domitian.', ['rome', 'power', 'empire', 'character']);
  B('23', 'history', 'Narrative of the Life of Frederick Douglass', 'Frederick Douglass', 1845, 'Douglass’s account of slavery, learning to read, and escaping to freedom.', ['freedom', 'justice', 'self', 'literacy']);
  B('657', 'history', 'The Anglo-Saxon Chronicle', 'Anonymous', 890, 'Year-by-year annals of England from the Roman era to the Norman age.', ['historiography', 'war', 'peoples and customs']);
  B('674', 'history', 'Plutarch’s Lives', 'Plutarch', 100, 'Paired biographies of famous Greeks and Romans, written to show how character shapes destiny.', ['character', 'leadership', 'ancient greece', 'rome']);
  // Philosophy
  B('8438', 'philosophy', 'Nicomachean Ethics', 'Aristotle', -340, 'Aristotle on happiness, virtue as a habit, friendship and the good life.', ['ethics', 'virtue', 'happiness', 'ancient greece']);
  B('1656', 'philosophy', 'Apology', 'Plato', -390, 'Socrates defends his life of questioning at the trial that will condemn him to death.', ['justice', 'knowledge', 'ancient greece', 'self']);
  B('1232', 'philosophy', 'The Prince', 'Niccolò Machiavelli', 1532, 'A blunt handbook on how rulers gain and keep power — and why being feared can be safer than being loved.', ['power', 'politics', 'leadership', 'strategy']);
  B('3207', 'philosophy', 'Leviathan', 'Thomas Hobbes', 1651, 'Without government, life is “solitary, poor, nasty, brutish and short”: Hobbes’s case for the social contract.', ['politics', 'power', 'human nature', 'social contract']);
  B('7370', 'philosophy', 'Second Treatise of Government', 'John Locke', 1689, 'Natural rights, property and consent: the theory of government behind modern democracy.', ['politics', 'freedom', 'social contract', 'justice']);
  B('9662', 'philosophy', 'An Enquiry Concerning Human Understanding', 'David Hume', 1748, 'Hume asks how we know anything about cause and effect, and finds the answer is habit, not reason.', ['knowledge', 'reason', 'induction', 'human nature']);
  B('4280', 'philosophy', 'The Critique of Pure Reason', 'Immanuel Kant', 1781, 'Kant maps the limits of reason and argues the mind shapes the very structure of experience.', ['reason', 'knowledge', 'space and time', 'self']);
  B('3800', 'philosophy', 'Ethics', 'Baruch Spinoza', 1677, 'Philosophy written like geometry: definitions and proofs leading from God-as-nature to human freedom.', ['ethics', 'reason', 'freedom', 'geometry']);
  B('4363', 'philosophy', 'Beyond Good and Evil', 'Friedrich Nietzsche', 1886, 'Nietzsche attacks the hidden prejudices of philosophers and calls for thinkers who create new values.', ['ethics', 'power', 'self', 'modernity']);
  B('1998', 'philosophy', 'Thus Spake Zarathustra', 'Friedrich Nietzsche', 1883, 'A prophet descends from the mountains to teach the Übermensch and eternal recurrence.', ['self', 'ethics', 'religion', 'modernity']);
  B('34901', 'philosophy', 'On Liberty', 'John Stuart Mill', 1859, 'Mill’s defence of free speech and individuality: power over others is justified only to prevent harm.', ['freedom', 'politics', 'society', 'ethics']);
  B('46333', 'philosophy', 'The Social Contract', 'Jean-Jacques Rousseau', 1762, '“Man is born free, and everywhere he is in chains”: Rousseau on the general will and legitimate power.', ['social contract', 'freedom', 'politics', 'justice']);
  B('216', 'philosophy', 'Tao Te Ching', 'Laozi', -400, 'Eighty-one short chapters on the Way, softness, and governing by not forcing.', ['taoism', 'ethics', 'nature', 'leadership']);
  B('3330', 'philosophy', 'The Analects', 'Confucius', -475, 'Sayings of Confucius on virtue, ritual, learning and the conduct of the gentleman.', ['virtue', 'ethics', 'leadership', 'society']);
  B('14328', 'philosophy', 'The Consolation of Philosophy', 'Boethius', 524, 'Awaiting execution, Boethius is visited by Lady Philosophy, who teaches him about fortune and true happiness.', ['happiness', 'fate', 'stoicism', 'self']);
  B('10661', 'philosophy', 'Discourses and Enchiridion', 'Epictetus', 108, 'The freed slave turned Stoic teacher: control what is yours, accept what is not.', ['stoicism', 'ethics', 'freedom', 'self']);
  // Literature
  B('1400', 'literature', 'Great Expectations', 'Charles Dickens', 1861, 'The orphan Pip, a convict on the marshes, a jilted bride in her rotting wedding dress and a mysterious fortune.', ['character', 'society', 'class', 'self']);
  B('2600', 'literature', 'War and Peace', 'Leo Tolstoy', 1869, 'Russian families live, love and fight through Napoleon’s invasion, in Tolstoy’s vast panorama of history.', ['war', 'history and fate', 'love', 'society']);
  B('2554', 'literature', 'Crime and Punishment', 'Fyodor Dostoevsky', 1866, 'A poor student commits murder to prove he is extraordinary, and is undone by his own conscience.', ['guilt', 'ethics', 'self', 'society']);
  B('1260', 'literature', 'Jane Eyre', 'Charlotte Brontë', 1847, 'A plain, fierce governess, the brooding Mr Rochester, and the secret in the attic.', ['love', 'self', 'gothic', 'freedom']);
  B('768', 'literature', 'Wuthering Heights', 'Emily Brontë', 1847, 'Heathcliff and Catherine’s wild love and revenge across two generations on the Yorkshire moors.', ['love', 'obsession', 'nature', 'gothic']);
  B('76', 'literature', 'Adventures of Huckleberry Finn', 'Mark Twain', 1884, 'Huck and Jim, an escaped slave, raft down the Mississippi in Twain’s great American novel.', ['freedom', 'society', 'childhood', 'justice']);
  B('1184', 'literature', 'The Count of Monte Cristo', 'Alexandre Dumas', 1844, 'Betrayed and imprisoned, Edmond Dantès escapes, finds a treasure and plots an elaborate revenge.', ['revenge', 'justice', 'fate', 'character']);
  B('996', 'literature', 'Don Quixote', 'Miguel de Cervantes', 1605, 'An old gentleman reads too many romances and rides out as a knight — often called the first modern novel.', ['imagination', 'irony', 'character', 'reality and illusion']);
  B('1727', 'literature', 'The Odyssey', 'Homer', -700, 'Odysseus’s ten-year voyage home from Troy past monsters, gods and temptations. Translated by Samuel Butler.', ['journey', 'fate', 'ancient greece', 'cunning']);
  B('1524', 'literature', 'Hamlet', 'William Shakespeare', 1603, 'A prince, a ghost, a murdered king — and the most famous question in English drama.', ['revenge', 'self', 'fate', 'character']);
  B('174', 'literature', 'The Picture of Dorian Gray', 'Oscar Wilde', 1890, 'A beautiful young man stays young while his portrait records every sin.', ['art and beauty', 'self', 'gothic', 'ethics']);
  B('5200', 'literature', 'Metamorphosis', 'Franz Kafka', 1915, 'Gregor Samsa wakes to find he has become an enormous insect, and his family’s love curdles.', ['self', 'society', 'modernity', 'alienation']);
  B('64317', 'literature', 'The Great Gatsby', 'F. Scott Fitzgerald', 1925, 'Jay Gatsby’s glittering parties and doomed longing for Daisy across the bay.', ['love', 'class', 'modernity', 'obsession']);
  B('246', 'literature', 'The Rubáiyát of Omar Khayyám', 'Omar Khayyám (tr. FitzGerald)', 1120, 'Quatrains of the Persian astronomer-poet on wine, time and the brevity of life.', ['poetry', 'fate', 'persia', 'impermanence']);
  B('1081', 'literature', 'Dead Souls', 'Nikolai Gogol', 1842, 'A swindler tours provincial Russia buying the names of dead serfs — a comic, sad portrait of a nation.', ['satire', 'society', 'character', 'irony']);
  // Mathematics
  B('16713', 'math', 'Amusements in Mathematics', 'Henry Ernest Dudeney', 1917, 'Over 400 puzzles in arithmetic, geometry, chess and combinatorics by England’s greatest puzzle-maker.', ['puzzles', 'arithmetic', 'geometry', 'combinatorics']);
  B('27635', 'math', 'The Canterbury Puzzles', 'Henry Ernest Dudeney', 1907, 'Chaucer’s pilgrims set each other ingenious mathematical riddles on the road to Canterbury.', ['puzzles', 'combinatorics', 'geometry']);
  B('25447', 'math', 'Mysticism and Logic', 'Bertrand Russell', 1918, 'Essays on mathematics, logic and the scientific outlook, including “A Free Man’s Worship”.', ['logic', 'reason', 'knowledge', 'philosophy of science']);
  B('23100', 'math', 'A Budget of Paradoxes, Vol. 1', 'Augustus De Morgan', 1872, 'A great logician’s witty review of circle-squarers, cranks and mathematical delusions.', ['logic', 'reasoning', 'satire', 'arithmetic']);
  B('29042', 'math', 'A Tangled Tale', 'Lewis Carroll', 1885, 'Ten short stories, each hiding a mathematical problem, with Carroll’s comments on readers’ answers.', ['puzzles', 'arithmetic', 'logic']);
  B('57359', 'math', 'The Logic of Chance', 'John Venn', 1888, 'Venn (of the diagrams) builds a theory of probability on long-run frequencies.', ['probability', 'logic', 'induction', 'diagrams']);
  B('39713', 'math', 'The Foundations of Science', 'Henri Poincaré', 1913, 'Science and Hypothesis, The Value of Science and Science and Method: how mathematicians invent and why axioms are conventions.', ['geometry', 'philosophy of science', 'reasoning', 'space and time']);
  B('22599', 'math', 'The Hindu-Arabic Numerals', 'David Eugene Smith & Louis Karpinski', 1911, 'How our ten digits and zero travelled from India through Baghdad and al-Khwārizmī of Khwarazm to Europe.', ['arithmetic', 'silk road', 'historiography', 'knowledge']);
  // Art and creativity
  B('25759', 'art', 'Lives of the Painters, Sculptors and Architects, Vol. 2', 'Giorgio Vasari', 1550, 'Vasari continues with Ghiberti, Brunelleschi, Donatello and the masters of the early Quattrocento.', ['renaissance', 'painting', 'architecture', 'historiography']);
  B('2176', 'art', 'Seven Discourses on Art', 'Joshua Reynolds', 1778, 'The first president of the Royal Academy lectures students on imitation, genius and the grand style.', ['painting', 'learning', 'art and beauty']);
  B('887', 'art', 'Intentions', 'Oscar Wilde', 1891, 'Dialogues and essays, including “The Decay of Lying”: life imitates art far more than art imitates life.', ['art and beauty', 'criticism', 'irony']);
  B('2398', 'art', 'The Renaissance', 'Walter Pater', 1873, 'Essays on Botticelli, Leonardo and Michelangelo, ending with the call to “burn always with this hard, gem-like flame”.', ['renaissance', 'art and beauty', 'painting']);
  B('769', 'art', 'The Book of Tea', 'Kakuzo Okakura', 1906, 'The tea ceremony as a doorway into Japanese aesthetics, Taoism and Zen.', ['art and beauty', 'taoism', 'impermanence', 'architecture']);
  B('64908', 'art', 'What Is Art?', 'Leo Tolstoy', 1897, 'Tolstoy argues that true art transmits feeling from one person to another and unites people.', ['art and beauty', 'emotion', 'criticism', 'ethics']);
  B('20239', 'art', 'The Ten Books on Architecture', 'Vitruvius', -25, 'The only surviving classical treatise on architecture: firmness, commodity and delight.', ['architecture', 'geometry', 'rome', 'proportion']);
  B('3773', 'art', 'Hopes and Fears for Art', 'William Morris', 1882, 'Lectures on the decorative arts, craft and why beauty in daily life matters for society.', ['art and beauty', 'craft', 'society']);
  B('5321', 'art', 'Concerning the Spiritual in Art', 'Wassily Kandinsky', 1911, 'The founder of abstract painting on colour, form and the inner necessity of art.', ['painting', 'colour', 'art and beauty', 'modernity']);
  B('4028', 'art', 'The Autobiography of Benvenuto Cellini', 'Benvenuto Cellini', 1563, 'The swaggering goldsmith and sculptor recounts brawls, popes, prison escapes and casting his Perseus.', ['renaissance', 'craft', 'character', 'self']);
  B('35898', 'art', 'The Seven Lamps of Architecture', 'John Ruskin', 1849, 'Sacrifice, truth, power, beauty, life, memory and obedience: Ruskin’s seven principles of building.', ['architecture', 'art and beauty', 'ethics']);
  B('29907', 'art', 'Modern Painters, Vol. 1', 'John Ruskin', 1843, 'Ruskin’s defence of Turner becomes a study of truth to nature in tone, colour and space.', ['painting', 'light', 'observation', 'nature']);
  // Forbidden Archives
  B('2148', 'forbidden', 'The Works of Edgar Allan Poe, Vol. 2', 'Edgar Allan Poe', 1845, 'The Fall of the House of Usher, The Pit and the Pendulum, The Tell-Tale Heart and more.', ['gothic', 'fear', 'madness', 'mystery']);
  B('10007', 'forbidden', 'Carmilla', 'Joseph Sheridan Le Fanu', 1872, 'A lonely girl in a Styrian castle befriends a beautiful, languid guest — a vampire tale older than Dracula.', ['gothic', 'fear', 'vampires']);
  B('696', 'forbidden', 'The Castle of Otranto', 'Horace Walpole', 1764, 'A giant helmet falls from the sky and crushes an heir: the very first gothic novel.', ['gothic', 'fate', 'fear']);
  B('389', 'forbidden', 'The Great God Pan', 'Arthur Machen', 1894, 'A surgeon’s experiment opens a girl’s mind to what lies behind the world, with terrible results.', ['cosmic horror', 'science and ethics', 'fear', 'knowledge']);
  B('8486', 'forbidden', 'Ghost Stories of an Antiquary', 'M. R. James', 1904, 'Scholars disturb old manuscripts, mezzotints and church treasures, and something answers.', ['fear', 'mystery', 'knowledge']);
  B('6087', 'forbidden', 'The Vampyre', 'John Polidori', 1819, 'Written the same stormy summer as Frankenstein, the tale that created the aristocratic vampire.', ['gothic', 'vampires', 'fear']);
  B('3268', 'forbidden', 'The Mysteries of Udolpho', 'Ann Radcliffe', 1794, 'Emily St. Aubert is imprisoned in a sinister Apennine castle full of veiled secrets.', ['gothic', 'fear', 'mystery', 'nature']);
  B('601', 'forbidden', 'The Monk', 'Matthew Lewis', 1796, 'A revered Madrid abbot is tempted and falls, step by step, into damnation.', ['gothic', 'religion', 'guilt', 'fear']);
  B('10002', 'forbidden', 'The House on the Borderland', 'William Hope Hodgson', 1908, 'A recluse’s journal from a house besieged by swine-things and drifting through cosmic time.', ['cosmic horror', 'deep time', 'fear']);
  B('8492', 'forbidden', 'The King in Yellow', 'Robert W. Chambers', 1895, 'Stories haunted by a forbidden play that drives its readers mad.', ['madness', 'cosmic horror', 'mystery', 'art and beauty']);
  B('209', 'forbidden', 'The Turn of the Screw', 'Henry James', 1898, 'A governess believes two children are haunted — or is she the one who is haunted?', ['fear', 'madness', 'childhood', 'reality and illusion']);
  B('14591', 'forbidden', 'Faust, Part One', 'Johann Wolfgang von Goethe', 1808, 'A scholar who has learned everything bargains his soul with Mephistopheles for one perfect moment.', ['forbidden knowledge', 'ethics', 'self', 'knowledge']);
  B('779', 'forbidden', 'Doctor Faustus', 'Christopher Marlowe', 1604, 'Marlowe’s Faustus sells his soul for twenty-four years of magic and power.', ['forbidden knowledge', 'power', 'religion', 'fate']);
  B('68236', 'forbidden', 'The Colour Out of Space', 'H. P. Lovecraft', 1927, 'A meteorite falls on a New England farm and leaves behind a colour no one can name.', ['cosmic horror', 'science and ethics', 'fear']);
  B('50133', 'forbidden', 'The Dunwich Horror', 'H. P. Lovecraft', 1929, 'In a decaying hill town, a strange boy grows far too fast and consults the Necronomicon.', ['cosmic horror', 'forbidden knowledge', 'fear']);
  B("161", "literature", "Sense and Sensibility", "Jane Austen", 1811, "Two sisters find very different ways to weather heartbreak and a sudden loss of income.", ["love","family","class"]);
  B("158", "literature", "Emma", "Jane Austen", 1815, "A talented matchmaker in a small town misreads almost every heart, including her own.", ["love","class","self"]);
  B("105", "literature", "Persuasion", "Jane Austen", 1817, "A naval officer returns eight years after Anne Elliot was persuaded to refuse his proposal.", ["love","memory","family"]);
  B("35", "literature", "The Time Machine", "H. G. Wells", 1895, "A traveller finds that humanity has split into two species in the far future.", ["space and time","evolution","class"]);
  B("36", "literature", "The War of the Worlds", "H. G. Wells", 1898, "A Martian landing near London turns the tables on an imperial power.", ["invasion","fear","empire"]);
  B("5230", "forbidden", "The Invisible Man", "H. G. Wells", 1897, "A scientist discovers how to disappear but cannot undo the experiment.", ["experiment","power","science and ethics"]);
  B("62", "literature", "A Princess of Mars", "Edgar Rice Burroughs", 1912, "John Carter wakes on Mars and is drawn into a war between its cities.", ["war","adventure","space and time"]);
  B("120", "literature", "Treasure Island", "Robert Louis Stevenson", 1883, "An innkeeper’s son takes a treasure map to sea with a crew of mutineers.", ["adventure","greed","childhood"]);
  B("74", "literature", "The Adventures of Tom Sawyer", "Mark Twain", 1876, "A riverside childhood takes a dangerous turn after a midnight visit to a graveyard.", ["childhood","adventure","friendship"]);
  B("45", "literature", "Anne of Green Gables", "L. M. Montgomery", 1908, "An imaginative orphan builds a home on a farm on Prince Edward Island.", ["childhood","imagination","family"]);
  B("55", "literature", "The Wonderful Wizard of Oz", "L. Frank Baum", 1900, "Dorothy sets out for the Emerald City with three companions seeking gifts they already possess.", ["adventure","friendship","imagination"]);
  B("113", "literature", "The Secret Garden", "Frances Hodgson Burnett", 1911, "Two lonely children restore a locked garden on the Yorkshire moors.", ["childhood","friendship","nature"]);
  B("16", "literature", "Peter Pan", "J. M. Barrie", 1911, "The Darling children fly to Neverland with a boy determined never to grow up.", ["childhood","imagination","adventure"]);
  B("215", "literature", "The Call of the Wild", "Jack London", 1903, "A stolen dog learns the harsh rules of a Yukon sled team.", ["nature","survival","instinct"]);
  B("219", "literature", "Heart of Darkness", "Joseph Conrad", 1899, "Marlow travels up the Congo River in search of an elusive ivory trader.", ["empire","power","madness"]);
  B("244", "literature", "A Study in Scarlet", "Arthur Conan Doyle", 1887, "Dr Watson meets Sherlock Holmes as a murder in an empty house tests the detective’s methods.", ["mystery","observation","deduction"]);
  B("2852", "literature", "The Hound of the Baskervilles", "Arthur Conan Doyle", 1902, "Holmes and Watson investigate a family curse on Dartmoor.", ["mystery","fear","deduction"]);
  B("1080", "philosophy", "A Modest Proposal", "Jonathan Swift", 1729, "A satirical economic proposal exposes the cruelty of treating poverty as a calculation.", ["ethics","economics","class"]);
  B("175", "forbidden", "The Phantom of the Opera", "Gaston Leroux", 1910, "A mysterious voice coaches a young singer in the Paris opera house.", ["love","gothic","music"]);
  B("1952", "forbidden", "The Yellow Wallpaper", "Charlotte Perkins Gilman", 1892, "Confined to a nursery, a writer begins to see a figure behind the wallpaper.", ["madness","reality and illusion","freedom"]);
  B("910", "literature", "White Fang", "Jack London", 1906, "A wolf-dog born in the wild encounters both human cruelty and kindness.", ["nature","survival","instinct"]);
  B("164", "literature", "Twenty Thousand Leagues under the Sea", "Jules Verne", 1870, "A naturalist explores the ocean as a captive on Captain Nemo’s submarine.", ["adventure","invention","nature"]);
  B("3296", "philosophy", "Confessions", "Augustine of Hippo", 400, "Augustine examines memory, time and the choices that led to his conversion.", ["memory","religion","self"]);
  B("20203", "history", "The Autobiography of Benjamin Franklin", "Benjamin Franklin", 1791, "Franklin recounts his apprenticeship as a printer and his experiments in civic life.", ["invention","education","experiment"]);
  B("10615", "philosophy", "An Essay Concerning Human Understanding, Vol. 1", "John Locke", 1690, "Locke asks where ideas come from and how experience shapes the mind.", ["knowledge","experience","reason"]);
})();
