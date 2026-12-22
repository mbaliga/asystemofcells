// Made-up papers and made-up stories. Nobody here is real. Photos are CC0 (see img/credits.json).
export const PAPERS = [
  { id: 'harbour', title: 'The Harbour Post', region: 'Europe' },
  { id: 'ridge', title: 'Ridge & Valley', region: 'Asia' },
  { id: 'evening', title: 'Evening Ledger', region: 'Americas' },
  { id: 'southern', title: 'Southern Standard', region: 'Africa' },
  { id: 'longtide', title: 'Long Tide', region: 'Australia/Pacific' },
  { id: 'crossing', title: 'The Crossing', region: 'Middle East' },
].map((p) => ({ ...p, url: `https://${p.id}.example/feed.xml`, enabled: true, addedAt: 0 }));
// [paper, hours ago, category, by, title, photo or 0, already read, paragraphs]
export const STORIES = [
  ['harbour', 1, 'Politics', 'Ines Halloran', 'Council votes to keep the old harbour open to small boats', 17, 1, [
    'The council voted nine to six on Monday to keep the inner harbour open to boats under twelve metres, ending an extremely bitter argument over what the water is for.',
    'Critics slammed the plan as a disastrous giveaway to a handful of boat owners. Supporters insisted it was the only way to stop the quay becoming a car park with a view.',
    'The government will pay for a new slipway. Work starts in March and should take ten weeks. The ferry will use the outer pier until then.',
    'About two hundred people came to listen. Most stayed until the end, and a good number of them walked home along the wall.']],
  ['ridge', 2, 'Climate', 'Tenzin Baruah', 'The glacier above Lumra lost eleven metres this summer', 46, 0, [
    'Surveyors who climb to the same painted rock each October found the ice eleven metres further back than last year. It is the largest single step since the records began in 1968.',
    'The village below takes its water from the melt. For now there is more of it, which is the part people find hard to explain to visitors.',
    'A second reservoir is planned. Farmers want it dug before the next monsoon, and the district says the drawings are ready.']],
  ['longtide', 2, 'Culture', 'Moana Teura', 'A net thrown the old way, and a queue of children to learn it', 22, 1, [
    'On Thursdays the lagoon belongs to the under-twelves. They stand in a row with a weighted net each and try to make it open like a plate.',
    'The festival that brought the teachers here ended in June. The teachers stayed.',
    'It takes about a year to throw well, they say, and about a morning to throw badly and enjoy it.']],
  ['evening', 3, 'Business', 'Carla Whitcombe', 'Shops on Alder Street ask for one quiet hour', 0, 0, [
    'Forty traders have signed a letter asking for deliveries to stop between one and two in the afternoon, so that customers can hear each other.',
    'The market association brushed off the idea last spring. It has now apparently changed its mind, and a trial will run through February.',
    'Early figures from a similar trial two towns over showed trade slightly up and complaints sharply down.']],
  ['southern', 3, 'Sport', 'Lerato Mabuza', 'Lane five, and the coach who will not use a stopwatch', 32, 1, [
    'She counts instead. Out loud, in a flat voice, while eight runners go past her and pretend not to listen.',
    'Two of them qualified for the championship last week. The stadium clock agreed with her both times.',
    'Numbers on a screen make them race the screen, she says. I would like them to race each other.']],
  ['harbour', 4, 'Science', 'Piet Ravn', 'A telescope in a car park finds a new comet', 69, 0, [
    'The dome sits between the recycling bins and the bicycle racks behind the college. On a clear night in November it caught a smudge that was not on any chart.',
    'Astronomers at two larger observatories confirmed it within the week. It will be brightest in April, low in the west, and visible with ordinary binoculars.',
    'The research group has five members and one good chair.']],
  ['crossing', 5, 'Conflict', 'Samir Haddad', 'Ceasefire holds for a third night along the river', 0, 0, [
    'Both sides reported a quiet night. Aid lorries crossed the lower bridge from six in the morning and were still crossing at dusk.',
    'Officials warned that the calm was fragile. Families have begun walking back in daylight to look at their houses, and leaving before dark.',
    'Talks continue on Wednesday. The monitors have asked for one more week before anyone uses the word peace.']],
  ['ridge', 5, 'Technology', 'Asha Pillai', 'The phone repair stall that writes its own software', 0, 1, [
    'There are three stools, one lamp and a laptop held together with a hinge from a cupboard. From here two brothers keep phones alive that their makers gave up on six years ago.',
    'Their app checks a battery in about a minute and says, in plain words, whether it is worth replacing. It is open source, and four hundred other stalls now use it.',
    'Nobody at the companies that built the phones has been in touch.']],
  ['evening', 6, 'Politics', 'Dominic Araya', 'Governor signs the library bill after a heated night', 13, 0, [
    'The bill keeps every branch open until eight on weekdays. It passed by a single vote after what one lawmaker called a shocking and utterly unnecessary fight.',
    'Opponents denounced the cost. The governor hailed it as a landmark, clearly pleased, and signed it at a reading table with a borrowed pen.',
    'The first late evening is on the ninth. There will be soup.']],
  ['longtide', 7, 'Climate', 'Jarrah Quinn', 'Sea grass is coming back to the bay, slowly and in patches', 26, 0, [
    'Volunteers have planted forty thousand shoots by hand since 2022. About a third of them held.',
    'That is a good result, according to the scientists who told them to expect a tenth.',
    'From the cliff you can now see it as a darker green, in the shape of nothing in particular.']],
  ['southern', 8, 'Business', 'Thabo Nkosi', 'Small coffee growers sell direct, and keep more of it', 60, 1, [
    'The cooperative used to sell to one buyer, who set the price on the day. This year it sold to thirty-one.',
    'Nothing about the coffee changed. What changed was a drying shed, a scale everyone trusts, and a shared phone.',
    'The economy of the valley still depends on rain. But growers say they can now afford to wait for a better offer.']],
  ['crossing', 9, 'Culture', 'Leila Aramesh', 'The cinema with one projector and no roof', 5, 0, [
    'It opens when the wind drops. Some weeks that is every night, and some weeks it is not at all.',
    'The programme is whatever film the owner has fallen for. Last month it was a silent one, and the audience supplied the voices.',
    'There are eighty seats and, on a good evening, about two hundred people.']],
  ['harbour', 10, 'Health', 'Ines Halloran', 'Night nurses get a room with a window', 0, 0, [
    'The hospital has turned a store cupboard into a place to sleep for twenty minutes. It has two beds, a door that closes and a view of the car ferry.',
    'Patients noticed first, one nurse said. People who have slept answer the bell differently.']],
  ['ridge', 11, 'Culture', 'Meera Joshi', 'What the bridge sounds like when nobody is on it', 31, 0, [
    'An artist has spent a year recording it. Loud in the morning, she says, even empty. Best at about four.',
    'The album runs for thirty-eight minutes and has no music on it that anybody played.']],
  ['evening', 12, 'Technology', 'Owen Strand', 'A town runs its buses with software it can read', 0, 0, [
    'The old supplier claimed the timetable was a trade secret. The town asked for its data back, waited, and then wrote its own.',
    'It took two people eight months. The buses are not faster. They do now arrive when the sign says they will.']],
  ['longtide', 14, 'Science', 'Dr Hana Solberg', 'Koalas found where nobody had thought to look', 70, 1, [
    'A survey for an owl turned up eleven of them, asleep, in a strip of forest behind a freight yard.',
    'The study has been extended by a year. The owl has still not been found.']],
  ['southern', 15, 'Politics', 'Grace Okonjo', 'Turnout rises in the election nobody campaigned for', 0, 0, [
    'The ward vote had no posters, no rally and two candidates who are cousins. Seventy-one in a hundred people voted.',
    'It was about the well. Everybody uses the well.']],
  ['crossing', 16, 'Business', 'Yusuf Karam', 'The last ice seller in the port is hiring', 63, 0, [
    'Fishermen switched to machines and then, when the machines broke, switched back. Revenue has doubled in a year.',
    'He needs two people who can lift and one who can do sums before sunrise.']],
  ['harbour', 18, 'Sport', 'Piet Ravn', 'The team that lost by nineteen and got a parade', 0, 0, [
    'It was their first match in eleven years. The pitch had been a lake, then a field for goats, then a dispute.',
    'They scored once, in the eightieth minute, and the noise was heard at the ferry.']],
  ['ridge', 20, 'Health', 'Asha Pillai', 'A clinic that comes up the hill on Tuesdays', 19, 0, [
    'Two nurses, one mule and a cold box of vaccine. The road was meant to reach the upper villages in 2019.',
    'They saw ninety patients last week. Most of them came to ask one question and stayed for tea.']],
  ['evening', 22, 'Climate', 'Carla Whitcombe', 'Wildfire crews train where the last one stopped', 0, 0, [
    'The line is still there: grey on one side, green on the other, exactly as wide as a road.',
    'New crews are brought to stand on it. After that, the instructors say, the rest of the course goes quicker.']],
  ['longtide', 23, 'General', 'Moana Teura', 'Lost bottle, found bottle, and forty years between', 24, 0, [
    'The note inside asked whoever found it to write back. She did, not expecting much.',
    'The answer came in the same handwriting, a little larger.']],
];
