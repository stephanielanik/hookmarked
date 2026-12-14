import type { Stitch } from './model'

type PatternRevision = Pick<Stitch, 'instructions'> & Partial<Pick<Stitch,
  'source' | 'steps' | 'multiple' | 'repeat' | 'turningChain' | 'tips' | 'aliases' | 'relatedStitchIds'>>

export const patternRevisions: Record<string, PatternRevision> = {
  'reference-bobble-grid': {
    aliases: ['Bubble dot pattern', 'Staggered bobble dots'],
    source: 'https://crochet.guide/projects/bobble-blanket',
    instructions: 'A small staggered practice swatch adapted from Crochet.guide’s bobble blanket. Each dot is a five-double-crochet bobble worked into one stitch on the wrong side. Start five dc in that stitch, leaving the final loop of each unfinished dc on the hook. Yarn over and draw through all six loops to close. Count the bobble as one stitch and work into its top on the next row.',
    multiple: 'Chain 20 for the practice swatch. For a wider swatch, chain a multiple of 4 (at least 12). With 4n chains, every row has 4n − 1 stitches.',
    turningChain: 'Chain 1 and turn before Rows 2–5 and each repeated row. The chain does not count.',
    steps: [
      'Row 1 (RS): Single crochet in the second chain from the hook and in every chain across. Mark this face as the right side. 19 sc.',
      'Row 2 (WS): Sc in the first 3 stitches. Work [bobble in the next stitch, sc in the next 3 stitches] 4 times. Dots are at stitches 4, 8, 12, and 16 as you work. 15 sc + 4 bobbles = 19 stitches.',
      'Row 3 (RS): Sc in every stitch, including the top of each bobble. 19 sc.',
      'Row 4 (WS): Sc in the first 5 stitches. Work [bobble in the next stitch, sc in the next 3 stitches] 3 times, then sc in the final 2 stitches. Dots are at stitches 6, 10, and 14. 16 sc + 3 bobbles = 19 stitches.',
      'Row 5 (RS): Sc in every stitch. 19 sc.',
    ],
    repeat: 'Repeat Rows 2–5 as a block and finish after a plain row. For 4n starting chains, work the four-stitch bracket n − 1 times on Row 2 and n − 2 times on Row 4. For aligned dots instead of the source’s staggered layout, work Row 2 again in place of Row 4. Keep both plain rows. Fasten off and weave in the tails.',
    relatedStitchIds: ['reference-bobble', 'reference-2'],
  },
  'reference-sunburst-granny': {
    source: 'https://sarahmaker.com/crochet-sunburst-granny-square/',
    instructions: 'Work four joined rounds with the right side facing. Use the tutorial’s magic ring or make its chain-ring alternative: ch 5 and slip stitch into the first chain. Work the foundation stitches into the center of either ring.',
    steps: [
      'Round 1 — Center: Ch 3 to count as the first dc. Work 15 more dc into the ring. Tighten the magic ring if used, then slip stitch to the top of the starting chain. Fasten off. 16 dc.',
      'Round 2 — Puffs: Slip stitch the next color into any dc and ch 2 for height. Make one puff in that dc and in each remaining dc. For each puff, yarn over and draw up a loop in the same stitch three times, then draw yarn through all seven loops and ch 1 to close. Slip stitch to the first puff and fasten off. 16 puffs and 16 ch-1 spaces.',
      'Round 3 — Clusters: Join the next color in a ch-1 space and ch 2. Make a three-dc cluster in that space and ch 2. In each of the other 15 spaces, close four partial dc together and ch 2. Slip stitch to the starting cluster and fasten off. 16 clusters and 16 ch-2 spaces.',
      'Round 4 — Square: Join the outer color in a ch-2 space. Ch 4 to count as a tr and add 2 tr there. Across the next three spaces work 3 dc, 3 hdc, and 3 dc respectively. In the next space place [3 tr, ch 3, 3 tr] for a corner. Repeat the side and full corner twice more. Work the fourth side the same way, then add 3 tr and ch 3 in the starting space to finish the split corner. Slip stitch to the top of the starting ch 4. 60 stitches (24 tr, 24 dc, 12 hdc) plus four ch-3 corner spaces.',
      'Finishing: Cut the yarn and pull the tail through the last loop. Weave in the ends, secure the center tail, and block the square flat if needed.',
    ],
    tips: 'The closing ch 1 on each puff provides the next round’s space. The linked three-dc cluster explains the first cluster of Round 3. Use four partial dc for each of the remaining clusters in this variation. Starting chains in Rounds 2 and 3 do not add another puff or cluster.',
    relatedStitchIds: ['reference-magic-ring', 'reference-puff', 'reference-dc-cluster', 'reference-4', 'reference-3', 'reference-treble'],
  },
  'reference-moss': {
    instructions: 'In this offset mesh the single crochets land in the chain spaces of the preceding row.',
    multiple: 'Chain an even number, such as 16.',
    turningChain: 'Ch 2 after each row, then turn.',
    steps: [
      'Row 1: Sc in the fourth chain from the hook. Repeat [ch 1, skip one chain, sc in the next chain] to the end. With ch 16, work 7 sc with 6 interior ch-1 spaces.',
      'Row 2: Sc in the first ch-1 space, then repeat [ch 1, skip the next sc, sc in the next ch-1 space]. Put the final sc in the starting chain space at the far edge.',
    ],
    repeat: 'Repeat Row 2, using the previous turning-chain space for the last sc.',
    relatedStitchIds: ['reference-0', 'reference-2'],
  },
  'reference-lemon-peel': {
    instructions: 'Make the alternating single and double crochet texture called griddle stitch by the linked source. This is an even-width variation.',
    multiple: 'Chain an odd number, such as 17, for an even number of working stitches.',
    steps: [
      'Row 1: Sc in the second chain. Alternate dc and sc in successive chains, ending with dc. 16 stitches for the swatch.',
      'Row 2: Ch 1 and turn. Sc in the first dc, then dc in the following sc. Repeat this pair to the edge. 16 stitches.',
    ],
    repeat: 'Repeat Row 2. Each sc lands on a dc and each dc lands on an sc.',
    relatedStitchIds: ['reference-2', 'reference-4'],
  },
  'reference-even-moss': {
    instructions: 'Build the texture by keeping slip stitches above slip stitches and half double crochets above half double crochets.',
    multiple: 'Chain an even number, such as 16.',
    turningChain: 'Ch 1 and turn. The chain does not count.',
    steps: [
      'Row 1: Starting in the second chain, work [sl st, hdc] in successive chains until one remains. Slip stitch in the last chain. 15 stitches.',
      'Row 2: Ch 1 and turn. Work [sl st in sl st, hdc in hdc] across, ending with a slip stitch in the last stitch. 15 stitches.',
    ],
    repeat: 'Repeat Row 2.',
    relatedStitchIds: ['reference-1', 'reference-3'],
  },
  'reference-sedge': {
    instructions: 'A sedge group for this variation is sc, hdc, then dc in the same stitch. Use a partial group at the starting edge.',
    multiple: 'Chain a multiple of 3, such as 12.',
    turningChain: 'Ch 1, uncounted.',
    steps: [
      'Row 1: Put hdc and dc in the second chain. Repeat [skip 2 chains, work a sedge group in the next chain] until one chain remains. Sc in that last chain. With ch 12, work 12 stitches.',
      'Row 2: Ch 1 and turn. Put hdc and dc in the first sc. Repeat [skip the next hdc and dc, work a sedge group in the next sc] until one sc remains. Sc in that last stitch. 12 stitches.',
    ],
    repeat: 'Repeat Row 2. The partial group and final sc balance the edges.',
    relatedStitchIds: ['reference-2', 'reference-3', 'reference-4'],
  },
  'reference-spider': {
    instructions: 'A spider group is sc, ch 1, sc in one location. The center chain takes the next group.',
    multiple: 'Chain an odd number, such as 11.',
    turningChain: 'Ch 2 and turn.',
    steps: [
      'Row 1: Make a group in the third chain from the hook. Repeat [skip one chain, group in the next] until two chains remain. Skip one, then sc in the final chain. Ch 11 gives four groups, one edge sc, and the beginning chain edge.',
      'Row 2: Make one group in each ch-1 space without working into the group legs. Sc in the far turning-chain edge. Keep four groups and one edge sc.',
    ],
    repeat: 'Repeat Row 2 with the same edges.',
    relatedStitchIds: ['reference-0', 'reference-2'],
  },
  'reference-wattle': {
    instructions: 'A wattle group is sc, ch 1, dc into one location. In the repeat, put each group in the preceding group’s chain space.',
    multiple: 'Chain a multiple of 3, such as 12.',
    turningChain: 'Ch 2 and turn after each row.',
    steps: [
      'Row 1: Put a group in the third chain. Skip two chains between groups. When three chains remain, skip two and sc in the final chain. Ch 12 gives three groups and one edge sc.',
      'Row 2: Skip the first edge stitch and work one group into each ch-1 space. Sc into the far turning chain. Three groups and one edge sc.',
    ],
    repeat: 'Repeat Row 2.',
    relatedStitchIds: ['reference-2', 'reference-4'],
  },
  'reference-solid-shell': {
    instructions: 'This offset version alternates five-dc shells and single-crochet anchors. The shells shift by half a repeat on each row.',
    multiple: 'Chain 6n + 2 for n full shells on the first row. For example, ch 20 for three.',
    steps: [
      'Row 1: Sc in the second chain. Repeat [skip 2, 5 dc in the next chain, skip 2, sc in the next chain]. For ch 20, 19 stitches.',
      'Row 2: Ch 3 and turn (counts as dc), then 2 dc in the first sc. Sc in the center dc of the next shell. Between shells, place 5 dc in each interior sc and sc in the center of the next shell. Finish with 3 dc in the last sc. 19 stitches.',
      'Row 3: Ch 1 and turn (uncounted). Sc in the first dc. Put 5 dc in each sc below and sc into each intervening shell center. After the last full shell, sc in the top of the starting ch 3. 19 stitches.',
    ],
    repeat: 'Repeat Rows 2 and 3.',
    relatedStitchIds: ['reference-dc-shell', 'reference-2'],
  },
  'reference-stacked-v': {
    instructions: 'Use two dc in the same place, with no chain between them. Subsequent pairs split the two posts of the previous pair.',
    multiple: 'Chain an even number, such as 12.',
    steps: [
      'Row 1: Put 2 dc into the fourth chain. Skip one chain, place the next pair, and continue until two chains remain. Skip one and dc in the last chain. Ch 12 gives four pairs and two edge dc when the starting chains are counted.',
      'Row 2: Ch 3 and turn. Work 2 dc between the posts of each pair. Dc in the top of the far turning chain. Four pairs and two edge dc.',
    ],
    repeat: 'Repeat Row 2.',
    relatedStitchIds: ['reference-4', 'reference-v-dc'],
  },
  'reference-blo-ribbing': {
    instructions: 'Work the ribs sideways. Each row creates one narrow rib and its length sets the depth of the band.',
    multiple: 'Any starting width. Chain 11 for ten working stitches.',
    steps: [
      'Row 1: Sc in the second chain and in each remaining chain. 10 sc.',
      'Row 2: Ch 1 and turn. Work 1 sc in the back loop of each stitch. 10 sc.',
    ],
    repeat: 'Repeat Row 2 until the strip is long enough.',
    relatedStitchIds: ['reference-2', 'reference-back-loop'],
  },
  'reference-slip-ribbing': {
    instructions: 'Use a relaxed tension so the hook can enter the slip stitches on the following row.',
    multiple: 'Any starting width. Chain 11 for ten working stitches.',
    steps: [
      'Row 1: Slip stitch in the second chain and in each remaining chain. 10 slip stitches.',
      'Row 2: Ch 1 and turn. Slip stitch in the back loop of each stitch. 10 slip stitches.',
    ],
    repeat: 'Repeat Row 2 for the desired length.',
    relatedStitchIds: ['reference-1', 'reference-back-loop'],
  },
  'reference-waffle': {
    instructions: 'Offset the front post stitches across two texture rows. The stitch count stays constant.',
    multiple: 'Chain 3n + 2. Chain 17 for a 15-stitch swatch.',
    steps: [
      'Row 1: Dc in the third chain and in every following chain. 15 dc.',
      'Row 2: Ch 2, turn, and dc in the first stitch. Repeat [FPdc, dc, dc] until two stitches remain. Work FPdc in the next stitch and dc in the last. 15 stitches.',
      'Row 3: Ch 2, turn, and dc in the first stitch. Repeat [dc, FPdc, FPdc] until two stitches remain. Make one dc in each of the last two. 15 stitches.',
    ],
    repeat: 'Repeat Rows 2 and 3.',
    relatedStitchIds: ['reference-fpdc', 'reference-4'],
  },
  'reference-basketweave': {
    instructions: 'Make one block with four raised and four recessed posts. Switch the order after four texture rows to reverse the blocks.',
    multiple: 'Chain 8n + 4. Chain 12 for one complete eight-post repeat and two edge stitches.',
    turningChain: 'Ch 3 at the start of Rows 2 onward, counted as the first edge dc.',
    steps: [
      'Row 1: Dc in the fourth chain and each remaining chain. Count the three skipped chains as one dc. 10 stitches.',
      'Rows 2–5: Ch 3, turn, skip the edge stitch under the chain, then work [FPdc around each of the next 4 posts, BPdc around each of the next 4 posts]. Dc into the top of the far turning chain. 10 stitches on each row.',
      'Rows 6–9: Work as before, but start the interior with 4 BPdc and follow with 4 FPdc. Keep both edge dc. 10 stitches on each row.',
    ],
    repeat: 'Repeat Rows 2–9. On a wider swatch, repeat the eight-post sequence between the edges.',
    relatedStitchIds: ['reference-fpdc', 'reference-bpdc', 'reference-4'],
  },
  'reference-sc-mesh': {
    instructions: 'Work an aligned mesh with each single crochet stacked above the preceding single crochet.',
    multiple: 'Chain an even number, such as 12.',
    turningChain: 'Ch 1, uncounted.',
    steps: [
      'Row 1: Sc in the second chain. Repeat [ch 1, skip a chain, sc in the next chain]. Ch 12 yields 6 sc and 5 spaces.',
      'Row 2: Ch 1 and turn. Sc in the first sc. Repeat [ch 1, skip the space, sc in the next sc]. 6 sc and 5 spaces.',
    ],
    repeat: 'Repeat Row 2.',
    relatedStitchIds: ['reference-0', 'reference-2'],
  },
  'reference-block': {
    source: 'https://daisyfarmcrafts.com/box-block-stitch/',
    instructions: 'Use the linked boxed-block variation: five double crochets in each chain arch, separated on the next row by pairs of single crochets.',
    multiple: 'Chain 5n + 3. Chain 13 for two boxes.',
    steps: [
      'Row 1: Sc in the second chain and in each remaining chain. 12 sc.',
      'Row 2: Ch 1 and turn. Sc in the first two stitches, then repeat [ch 3, skip 3 stitches, sc in the next 2 stitches] twice. Two arches and six sc.',
      'Row 3: Ch 3 and turn (first edge dc). Work 5 dc in each ch-3 arch. Dc in the far edge sc. 12 stitches.',
      'Row 4: Ch 1 and turn. Sc in the first two stitches. Repeat [ch 3, skip 3 stitches, sc in the next 2 stitches] twice, with the final sc in the top of the turning chain. Two arches and six sc.',
    ],
    repeat: 'Repeat Rows 3 and 4.',
    relatedStitchIds: ['reference-0', 'reference-2', 'reference-4'],
  },
  'reference-crossed-dc-fabric': {
    instructions: 'Use ordinary double crochet for the two edges. Between them, skip a stitch, dc in the next stitch, then reach back and dc in the skipped stitch.',
    multiple: 'Chain an even number of at least 6. For a swatch, ch 12.',
    steps: [
      'Row 1: Dc in the fourth chain and in every remaining chain. Count the starting chains as the first edge dc. 10 stitches.',
      'Row 2: Ch 3 and turn (first edge dc). After skipping the stitch under the turning chain, work crossed pairs over the next 8 stitches. Dc in the top of the far turning chain. 4 pairs and 2 edges, 10 stitches total.',
    ],
    repeat: 'Repeat Row 2, working the crossed pairs over the next two stitch tops in their fabric order.',
    relatedStitchIds: ['reference-crossed-dc', 'reference-4'],
  },
  'reference-corn-row-chevron': {
    instructions: 'A practice swatch of the source’s steep back-loop chevron. Start with one peak between two half valleys.',
    multiple: 'Chain 29n + 3 for n peaks. Chain 32 for one peak.',
    turningChain: 'Ch 1 and turn after every row, uncounted.',
    steps: [
      'Row 1: Starting in the second chain, sc2tog over the first two working chains, sc in the next 13, 3 sc in the next chain, sc in the next 13, then sc2tog over the final two. 31 stitches.',
      'Row 2: Work the same sequence into the back loops of the 31 stitches from Row 1. 31 stitches.',
    ],
    repeat: 'Repeat Row 2 for one peak. To make multiple peaks, use 29n + 3 chains and insert a full valley (skip 2 stitches) between adjacent peak groups. The two outer sc2tog stay at the ends.',
    relatedStitchIds: ['reference-sc-decrease', 'reference-back-loop'],
  },
  'reference-sc-border': {
    instructions: 'Start with a prepared rectangular edge or an evenly spaced setup round. Join yarn along a straight side, ch 1, and work one single crochet per base stitch. At each designated corner stitch work 3 sc instead of one.',
    repeat: 'Join to the first sc with a slip stitch and fasten off, or continue another round. For another round, use the middle stitch in each corner group as the new corner. If you assign one base stitch to each corner, the finished round adds eight stitches.',
    relatedStitchIds: ['reference-2', 'reference-1'],
  },
  'reference-shell-border': {
    instructions: 'Practice on a straight edge with 6n + 1 prepared stitches. With 13 stitches, join at the first position, ch 1 and sc there. Repeat [skip two positions, work a five-dc shell in the next, skip two, sc in the next] twice. Fasten off. The edging has 2 shells and 3 anchors.',
    repeat: 'Repeat the six-position bracket once per additional shell. Around corners, space the base round first so the shell or an anchor lands at the intended corner.',
    relatedStitchIds: ['reference-dc-shell', 'reference-2'],
  },
  'reference-picot-border': {
    instructions: 'On a prepared straight edge with 12 working stitches, join yarn, ch 1 and sc in the first stitch and every stitch across. Immediately after stitches 3, 6, 9, and 12, make a three-chain picot. Fasten off. 12 sc and 4 picots.',
    multiple: 'For complete three-stitch repeats, use a multiple of three prepared edge stitches.',
    repeat: 'Keep the same spacing along a longer edge. Adjust placement at corners to suit the shape.',
    relatedStitchIds: ['reference-picot', 'reference-2'],
  },
  'reference-slip-edging': {
    instructions: 'With the right side facing, join the yarn in the first of 12 prepared edge stitches. Work one loose slip stitch in each prepared stitch, including the first if the join did not count as a stitch. End with 12 slip stitches and fasten off.',
    repeat: 'On a closed edge, join to the first stitch and keep the join separate from the stitch count.',
    relatedStitchIds: ['reference-1'],
  },
  'reference-surface-slip': {
    instructions: 'Use an existing fabric as the base. Mark a line of six gaps along the surface. Hold your yarn behind the fabric and draw a loop through the first gap.',
    steps: [
      'Insert the hook from front to back through the next gap. Catch the yarn and pull it through the fabric and directly through the loop on the hook.',
      'Repeat in the remaining gaps. Six gaps give a starting loop plus five surface slip stitches. Pull the final tail to the back and weave it in.',
    ],
    relatedStitchIds: ['reference-1'],
  },
  'reference-solid-granny': {
    source: 'https://sarahmaker.com/solid-granny-square/',
    instructions: 'Start in a magic ring or make a five-chain ring. This practice version uses the same ch-2 corner construction as the linked tutorial, with each later round begun at a corner.',
    steps: [
      'Round 1: Ch 3 to count as a dc, then make 2 dc and ch 2 into the ring. Work [3 dc, ch 2] into the ring three more times. Join to the top of the starting chain. 12 dc and four ch-2 corners.',
      'Round 2: Slip stitch to a corner space. Ch 3 (counts as dc), then make dc, ch 2, 2 dc in that corner. Dc in each of the 3 stitches on the next side. Work [2 dc, ch 2, 2 dc] into the next corner. Repeat side and corner around, ending with the last three side dc. Join to the starting chain. 28 dc and four ch-2 corners.',
    ],
    repeat: 'For each later round, use the same four-dc corner group and make one dc in every stitch along each side. Each round adds 16 dc. Fasten off after the final join and weave in the ends.',
    relatedStitchIds: ['reference-magic-ring', 'reference-4', 'reference-1'],
  },
  'reference-classic-granny': {
    instructions: 'This variation starts from a magic ring and uses ch-3 corners and ch-1 side spaces. Turn between joined rounds as in the linked tutorial.',
    steps: [
      'Round 1: Ch 3 (first dc) and work 2 dc in the ring. Work [ch 3, 3 dc into ring] three times. Ch 3 and slip stitch to the top of the starting chain. 12 dc and 4 corner spaces.',
      'Round 2: Turn and join yarn in a corner. Ch 3 and make 2 dc in that corner. Ch 1, then in the next corner form [3 dc, ch 3, 3 dc]. Repeat that side-chain and corner sequence at the next two corners. Ch 1, add 3 dc and ch 3 in the starting corner, then slip stitch to the starting ch 3. 24 dc, 4 corners, 4 side spaces.',
      'Round 3: Turn and start another split corner the same way. Along each side, work 3 dc in the side space and separate the groups with ch 1. Make the usual double group at each corner. Finish the split corner and join. 36 dc, 4 corners, 8 side spaces.',
    ],
    repeat: 'For later rounds use two groups separated by ch 3 in every corner and one group in each side space. Add 12 dc per round. Fasten off and weave in the tails.',
    relatedStitchIds: ['reference-magic-ring', 'reference-4', 'reference-1'],
  },
}
