import { stitchCategories, stitchSchema, type Stitch } from './model'
import { patternRevisions } from './stitch-patterns'

export const cyc = 'https://www.craftyarncouncil.com/standards/crochet-abbreviations'
const sarah = (slug: string) => 'https://sarahmaker.com/crochet-' + slug + '/'
const daisy = (slug: string) => 'https://daisyfarmcrafts.com/' + slug + '/'
type Details = Pick<Stitch, 'abbreviation' | 'instructions' | 'name'> & Partial<Stitch>

function entry(id: string, category: number, name: string, instructions: string, details: Partial<Details> = {}): Stitch {
  return {
    id, name, instructions, abbreviation: '', terminology: 'US', notes: '', tutorial: '', photos: [],
    category: stitchCategories[category], entryType: 'Individual Stitch', difficulty: 'Easy', ...details,
  }
}
function pattern(id: string, category: number, name: string, instructions: string, details: Partial<Details> = {}) {
  return entry(id, category, name, instructions, { entryType: 'Stitch Pattern', ...details })
}

export const legacyUSInstructions = [
  'Yarn over and pull through the loop on the hook.',
  'Insert your hook, yarn over, and pull through the stitch and the loop on your hook.',
  'Insert your hook, yarn over and pull up a loop. Yarn over and pull through both loops.',
  'Yarn over, insert your hook, yarn over and pull up a loop. Yarn over and pull through all three loops.',
  'Yarn over, insert your hook, yarn over and pull up a loop. Yarn over and pull through two loops twice.',
]

const previousReferenceStitches: Stitch[] = [
  entry('reference-0', 0, 'Chain', legacyUSInstructions[0], { abbreviation: 'ch', difficulty: 'Beginner', source: cyc, tips: 'Keep foundation chains loose enough to insert your hook on the first row.' }),
  entry('reference-1', 0, 'Slip stitch', legacyUSInstructions[1], { abbreviation: 'sl st', difficulty: 'Beginner', source: cyc, tips: 'Avoid pulling a slip stitch tight when you need to work into it later.' }),
  entry('reference-2', 0, 'Single crochet', legacyUSInstructions[2], { abbreviation: 'sc', difficulty: 'Beginner', source: cyc, turningChain: 'Often ch 1, uncounted.' }),
  entry('reference-3', 0, 'Half double crochet', legacyUSInstructions[3], { abbreviation: 'hdc', difficulty: 'Beginner', source: daisy('half-double-crochet-stitch'), turningChain: 'Often ch 2. Follow the pattern for whether it counts.' }),
  entry('reference-4', 0, 'Double crochet', legacyUSInstructions[4], { abbreviation: 'dc', difficulty: 'Beginner', source: cyc, turningChain: 'Often ch 3, counted unless the pattern says otherwise.' }),
  entry('reference-treble', 0, 'Treble crochet', 'Yarn over twice, insert the hook and pull up a loop. Yarn over and pull through two loops three times.', { abbreviation: 'tr', aliases: ['Triple crochet'], source: cyc, turningChain: 'Often ch 4, counted unless specified otherwise.' }),
  entry('reference-double-treble', 0, 'Double treble crochet', 'Yarn over three times, insert the hook and pull up a loop. Yarn over and pull through two loops four times.', { abbreviation: 'dtr', source: cyc }),
  entry('reference-extended-sc', 0, 'Extended single crochet', 'Insert hook and draw up a loop. Yarn over and pull through one loop. Yarn over and pull through the remaining two.', { abbreviation: 'esc', source: cyc }),
  entry('reference-extended-hdc', 0, 'Extended half double crochet', 'Yarn over, insert the hook and pull up a loop. Yarn over and pull through one loop, then yarn over and pull through all three.', { abbreviation: 'ehdc', source: cyc }),
  entry('reference-extended-dc', 0, 'Extended double crochet', 'Yarn over, insert hook and pull up a loop. Yarn over and pull through one loop, then complete two pull-through-two steps.', { abbreviation: 'edc', source: cyc }),
  entry('reference-back-loop', 0, 'Back-loop-only stitches', 'Work the named stitch through only the back strand of the top V. The front strand stays visible.', { abbreviation: 'BLO', aliases: ['Back loop only', 'Back loop'], source: cyc, additionalCategories: [stitchCategories[4]] }),
  entry('reference-front-loop', 0, 'Front-loop-only stitches', 'Work the named stitch through only the front strand of the top V, the strand nearest you.', { abbreviation: 'FLO', aliases: ['Front loop only'], source: cyc }),
  entry('reference-hdc-third-loop', 4, 'Half double crochet in the third loop', 'Find the horizontal bar below the top V of the previous half double crochet. Work into that bar to push the top V forward.', { aliases: ['Camel stitch'], tips: 'In turned rows the visible bar may face you. Check your pattern’s orientation.' }),
  entry('reference-sc-increase', 0, 'Single crochet increase', 'Work two single crochets into the same stitch. The increase consumes one base stitch and produces two.', { abbreviation: 'inc', aliases: ['2 sc in one stitch'], source: cyc }),
  entry('reference-dc-increase', 0, 'Double crochet increase', 'Work two double crochets into the same base stitch. Count both tops when working the following row.', { aliases: ['2 dc in one stitch'] }),
  entry('reference-sc-decrease', 0, 'Single crochet two together', 'Pull up a loop in each of the next two stitches. Yarn over and pull through all three loops.', { abbreviation: 'sc2tog', aliases: ['Single crochet decrease'], source: cyc }),
  entry('reference-hdc-decrease', 0, 'Half double crochet two together', 'Yarn over, draw up a loop in each of the next two stitches, then yarn over and draw through all four loops. Some patterns yarn over before the second insertion too.', { abbreviation: 'hdc2tog', source: cyc }),
  entry('reference-dc-decrease', 0, 'Double crochet two together', 'Work a double crochet up to its final pull-through in each of two stitches. Yarn over and pull through all three remaining loops.', { abbreviation: 'dc2tog', aliases: ['Double crochet decrease'], source: cyc }),
  entry('reference-tr-decrease', 0, 'Treble crochet two together', 'Work a treble crochet up to its final pull-through in each of two stitches. Yarn over and pull through the three loops left.', { abbreviation: 'tr2tog', source: cyc }),
  entry('reference-invisible-decrease', 0, 'Invisible single crochet decrease', 'Insert the hook under the front loop of each of the next two stitches. Yarn over and draw through those loops, then yarn over and draw through the last two.', { aliases: ['Invisible decrease', 'Amigurumi decrease'] }),
  entry('reference-fsc', 0, 'Foundation single crochet', 'Start with ch 2 and draw up a loop in the second chain. Draw yarn through one loop to make the base chain, then through both loops to finish the sc.', { aliases: ['fsc', 'Chainless single crochet foundation'], repeat: 'For each following stitch, insert under both strands of the previous base chain before repeating the two pull-throughs.' }),
  entry('reference-fhdc', 0, 'Foundation half double crochet', 'Start with ch 2. Yarn over, draw up a loop in the second chain, draw through one loop to make the base chain, then yarn over and draw through all three.', { aliases: ['fhdc', 'Chainless half double crochet foundation'], repeat: 'Insert under both strands of the previous base chain to begin each following hdc.' }),
  entry('reference-fdc', 0, 'Foundation double crochet', 'Start with ch 3, yarn over, and draw up a loop in the third chain. Make the base chain with a pull-through-one, then finish with two pull-through-two steps.', { aliases: ['fdc', 'Chainless double crochet foundation'], repeat: 'Insert under both strands of the preceding base chain to start the next stitch.' }),
  entry('reference-magic-ring', 0, 'Magic ring', 'Make an adjustable yarn loop, draw up the working yarn and make the starting chain. Work the first round around the ring and the tail, then pull the tail to close it.', { aliases: ['Magic circle', 'Adjustable ring', 'Adjustable loop'], source: sarah('magic-ring'), additionalCategories: [stitchCategories[9]], tips: 'Weave the tail securely after closing the ring.' }),
  entry('reference-standing-dc', 0, 'Standing double crochet', 'Place a slip knot on the hook, yarn over while holding the knot, insert into the target stitch, and complete a double crochet.', { aliases: ['Standing dc', 'Standing stitch'], tips: 'Useful when joining a new color. Unlike a turning chain, the stitch has a regular top V.' }),
  entry('reference-herringbone-hdc', 0, 'Herringbone half double crochet', 'Yarn over and insert the hook. Draw yarn through the fabric and directly through the next loop on the hook. Yarn over and draw through the two loops left.', { aliases: ['Herringbone stitch', 'HBhdc'], tips: 'The herringbone double crochet adds a pull-through-one before the final pull-through-two.' }),
  entry('reference-herringbone-dc', 0, 'Herringbone double crochet', 'Yarn over, insert the hook, and draw yarn through the fabric and the first loop on the hook. Yarn over and pull through one loop, then yarn over and pull through the last two.', { aliases: ['HBdc'], source: daisy('herringbone-stitch') }),
  entry('reference-linked-dc', 0, 'Linked double crochet', 'Draw up a loop through the horizontal bar of the previous dc, then draw up another through the next base stitch. Yarn over and pull through two loops twice.', { aliases: ['Linked dc', 'Ldc'], tips: 'At the start of a row, use a strand of the starting chain in place of the previous horizontal bar.' }),
  entry('reference-stacked-sc', 0, 'Stacked single crochet', 'Make a single crochet in the first stitch. Insert the hook under the left vertical strand of that sc and make another sc into it.', { aliases: ['Stacked sc', 'Chainless turning stitch'], tips: 'For left-handed work, use the corresponding right strand. This can stand in for a double crochet at the row edge.' }),
  pattern('reference-moss', 0, 'Moss stitch', 'Alternate one single crochet and one chain. In the next row, work each single crochet into a chain space and chain over each single crochet.', { aliases: ['Linen stitch', 'Granite stitch', 'Woven stitch'], source: sarah('moss-stitch'), additionalCategories: [stitchCategories[5]], turningChain: 'Ch 2 is a common edge. Use the same setup and edge rule throughout.' }),
  pattern('reference-lemon-peel', 0, 'Lemon peel stitch', 'Alternate single crochet and double crochet. On subsequent rows, single crochet into each double crochet and double crochet into each single crochet.', { aliases: ['Seed stitch', 'Griddle stitch'], source: daisy('griddle-stitch'), tips: 'Designers may use these names for other textures. This version shifts sc and dc every row.', multiple: 'An even number of working stitches.', turningChain: 'Ch 1, uncounted, for this even-width variation.' }),
  pattern('reference-suzette', 0, 'Suzette stitch', 'Work a single crochet and a double crochet in one stitch, skip one, and repeat. End with a single crochet. On later rows place each pair in a single crochet and skip the double crochet.', { multiple: 'An odd number of working stitches.', turningChain: 'Ch 1, uncounted.' }),
  pattern('reference-even-moss', 0, 'Even moss stitch', 'Alternate slip stitch and half double crochet. In later rows align slip stitches with slip stitches and half double crochets with half double crochets.', { source: daisy('even-moss-stitch'), tips: 'Keep slip stitches loose. This texture uses hdc and slip stitch, unlike moss stitch with chains.' }),
  pattern('reference-sedge', 0, 'Sedge stitch', 'Make a single crochet, half double crochet and double crochet in one stitch. Skip two stitches between groups. In later rows place groups into the single crochets below.', { source: daisy('sedge-stitch'), tips: 'Use a single crochet at the row edge as specified in the chosen setup.' }),
  pattern('reference-spider', 0, 'Spider stitch', 'Work single crochet, ch 1, single crochet into one location. Skip a stitch between groups, then work each later group into a ch-1 space.', { source: daisy('spider-stitch'), additionalCategories: [stitchCategories[5]] }),
  pattern('reference-wattle', 0, 'Wattle stitch', 'Combine single crochet, ch 1 and double crochet in one location. Skip two stitches between groups, then put later groups into the chain spaces.', { source: daisy('wattle-stitch'), additionalCategories: [stitchCategories[5]] }),

  entry('reference-dc-shell', 1, 'Five-double-crochet shell', 'Work five complete double crochets into a single stitch or space. All five stitches keep their own tops.', { abbreviation: 'sh', aliases: ['5-dc shell', 'Shell stitch'], source: daisy('shell-stitch') }),
  entry('reference-v-dc', 1, 'Double crochet V-stitch', 'Work dc, ch 1, dc into the same stitch or chain space. The chain between the two legs is the insertion point for stacked V-stitches.', { aliases: ['V-stitch', 'Double crochet V'], additionalCategories: [stitchCategories[5]], tips: 'Some patterns omit the chain or use ch 2. Follow the stated variant.' }),
  entry('reference-v-hdc', 1, 'Half double crochet V-stitch', 'Work hdc, ch 1, hdc in one location. On a later row, work the new group into the preceding ch-1 space.', { aliases: ['Hdc V-stitch'], source: daisy('half-double-crochet-v-stitch'), tips: 'Some patterns use two half double crochets with no chain. Follow the designer’s spacing.' }),
  entry('reference-open-shell', 1, 'Split shell', 'Work two dc, ch 2, two dc in the same space. The center opening gives the fan a place to stack on later rows.', { aliases: ['Open shell', '2 dc ch 2 2 dc shell'], additionalCategories: [stitchCategories[5]] }),
  pattern('reference-solid-shell', 1, 'Offset shell stitch pattern', 'Alternate five-dc shells and single crochet anchors, leaving two unused stitches between adjacent anchor and shell locations.', { source: daisy('shell-stitch'), repeat: 'On the next row center a single crochet over each shell and place shells into the preceding single crochets. Use half shells at edges where needed.' }),
  pattern('reference-stacked-v', 1, 'Paired double crochet V-stitches', 'Work pairs of double crochets with no chains between the two stitches of a pair. Leave a gap between pairs on the foundation row.', { aliases: ['Double crochet V-stitch without chains'], source: daisy('double-crochet-v-stitch'), repeat: 'Split each pair by working the next two double crochets between its posts. Keep one double crochet at each edge.', turningChain: 'Ch 3, counted as the first edge stitch.', additionalCategories: [stitchCategories[5]] }),
  pattern('reference-catherines-wheel', 1, 'Catherine’s wheel', 'Build offset wheels from seven-double-crochet shells and seven double crochets closed together. Chain arches span the sides of each wheel, and short single crochet sections separate them.', { source: daisy('catherines-wheel-stitch'), aliases: ["Catherine's wheel", 'Wheel stitch'], multiple: 'For the linked version, chain a multiple of ten plus seven.', repeat: 'Alternate shell rows and joined-cluster rows. Make each new shell in the loop that closed a preceding cluster, and use split wheels at alternating row ends.', difficulty: 'Intermediate', additionalCategories: [stitchCategories[2]] }),

  entry('reference-puff', 2, 'Puff stitch', 'Yarn over and draw a tall loop through the same space three times. Yarn over and draw through all seven loops. Chain one to close if the pattern calls for it.', { aliases: ['Three-loop puff'], source: sarah('puff-stitch'), steps: ['Yarn over and lift a loop from the same space three times.', 'Hold the seven loops at equal height.', 'Draw yarn through all seven loops. Add the closing chain if specified.'], tips: 'Loop count and closing chain vary. Draw each loop to the same height.' }),
  entry('reference-bobble', 2, 'Five-double-crochet bobble', 'Work the first part of five double crochets into one stitch, stopping before each final pull-through. Yarn over and close all six loops together.', { abbreviation: 'bo', source: sarah('bobble-stitch'), aliases: ['5-dc bobble', 'Bobble stitch'], tips: 'A short stitch on either side makes the bobble project. Check which side the designer wants raised.' }),
  entry('reference-popcorn', 2, 'Five-double-crochet popcorn', 'Complete five double crochets in one location. Drop the working loop, insert the hook through the first dc, catch the dropped loop, and pull it through.', { abbreviation: 'pc', source: sarah('popcorn-stitch'), aliases: ['Popcorn stitch', '5-dc popcorn'], tips: 'Insert from the side on which the bump should sit.' }),
  entry('reference-dc-cluster', 2, 'Three-double-crochet cluster', 'In the same space, start three double crochets and leave each final loop on the hook. Yarn over and pull through the four loops together.', { abbreviation: 'CL', source: cyc, aliases: ['3-dc cluster', 'Cluster stitch'], tips: 'Some clusters span multiple stitches. The entry describes a single-space version.' }),
  entry('reference-tr-cluster', 2, 'Three-treble-crochet cluster', 'Start three treble crochets in the same space, stopping before the last pull-through of each. Yarn over and draw through all four loops.', { aliases: ['3-tr cluster'], tips: 'A pattern can use clusters across several stitches instead of a shared base.' }),
  pattern('reference-puff-ribs', 2, 'Puff stitches in chain spaces', 'Alternate puffs with chain spaces across the row, using individual edge stitches to keep the sides straight.', { repeat: 'On later rows place puffs in the chain spaces below, repeating the same spacing.', tips: 'Use the same number of drawn-up loops for every puff.' }),
  pattern('reference-bobble-grid', 2, 'Bobble dot pattern', 'Work bobbles at regular intervals in a single crochet background. Make the other stitches in the row single crochets.', { repeat: 'Work a plain single crochet row between bobble rows. Shift the bobble positions for staggered dots.', difficulty: 'Intermediate' }),

  entry('reference-spike-sc', 3, 'Single crochet spike stitch', 'Insert the hook into the chosen stitch a row or more below the working edge. Pull the loop up to the current height and finish as a single crochet.', { aliases: ['Long single crochet', 'Spike stitch'], tips: 'Keep the tall loop relaxed so it does not shorten the fabric.' }),
  pattern('reference-spike-stripes', 3, 'Alternating spike stitch stripes', 'Use single crochets for the background. In an accent row alternate a regular single crochet with a one-row-deep single crochet spike.', { multiple: 'An even number of stitches for evenly spaced pairs.', repeat: 'Work plain rows between accent rows. Keep the spike aligned with its own column.' }),
  pattern('reference-spike-stepped', 3, 'Stepped spike stitch pattern', 'Against a single crochet background, repeat short stitch, one-row spike, two-row spike, one-row spike.', { multiple: 'A multiple of four, with any planned edge stitches added.', repeat: 'Work enough plain rows to provide base stitches for the deepest spikes before repeating the accent row.', difficulty: 'Intermediate' }),
  pattern('reference-mosaic-overlay', 3, 'Overlay mosaic crochet', 'Work background single crochet in back loops and reach down into a reserved front loop with a double crochet to overlay the motif.', { aliases: ['Overlay mosaic', 'Mosaic crochet'], repeat: 'Follow an overlay chart. In a common flat method, start each row from the same side and alternate colors.', tips: 'Each overlay stitch uses one matching column. Do not make a second stitch in the same column on the current row.', difficulty: 'Advanced', additionalCategories: [stitchCategories[6]] }),

  entry('reference-fpdc', 4, 'Front post double crochet', 'Yarn over. Pass the hook from front to back and out to the front around the post below, then complete a double crochet.', { abbreviation: 'FPdc', source: cyc, aliases: ['Front post dc'] }),
  entry('reference-bpdc', 4, 'Back post double crochet', 'Yarn over. Pass the hook from back to front and out to the back around the post below, then complete a double crochet.', { abbreviation: 'BPdc', source: cyc, aliases: ['Back post dc'] }),
  entry('reference-fphdc', 4, 'Front post half double crochet', 'Yarn over, pass the hook front to back to front around the post below, and draw up a loop. Yarn over and draw through all three loops.', { abbreviation: 'FPhdc', source: cyc }),
  entry('reference-bphdc', 4, 'Back post half double crochet', 'Yarn over, pass the hook back to front to back around the post below, then draw up a loop and finish as a half double crochet.', { abbreviation: 'BPhdc', source: cyc }),
  entry('reference-fptr', 4, 'Front post treble crochet', 'Yarn over twice and pass the hook front to back to front around the post. Draw up a loop and finish with three pull-through-two steps.', { abbreviation: 'FPtr', source: cyc, additionalCategories: [stitchCategories[6]] }),
  entry('reference-bptr', 4, 'Back post treble crochet', 'Yarn over twice and pass the hook back to front to back around the post. Draw up a loop and finish with three pull-through-two steps.', { abbreviation: 'BPtr', source: cyc }),
  pattern('reference-post-ribbing', 4, 'Post stitch ribbing', 'Alternate front and back post double crochet after a setup row of double crochet.', { aliases: ['FPdc BPdc ribbing', '1 by 1 ribbing'], repeat: 'Work each raised post from the side it faces. In turned rows this changes which post insertion creates each rib.' }),
  pattern('reference-blo-ribbing', 4, 'Back-loop single crochet ribbing', 'Work short rows of single crochet through the back loop to make stretchy sideways ribs.', { aliases: ['SC BLO ribbing', 'Crochet ribbing'], turningChain: 'Ch 1, uncounted.', repeat: 'Repeat a constant-width row, keeping both edges even.' }),
  pattern('reference-slip-ribbing', 4, 'Back-loop slip stitch ribbing', 'Work slip stitch through the back loop across each short row.', { source: daisy('slip-stitch-back-loop'), turningChain: 'Ch 1, uncounted.', tips: 'Use a relaxed hand or a larger hook so the next row is easy to enter.' }),
  pattern('reference-waffle', 4, 'Waffle stitch', 'Make a double crochet setup row. Between the edge double crochets, alternate rows of one FPdc and two dc with rows of one dc and two FPdc.', { source: sarah('waffle-stitch'), multiple: 'Start with a chain in multiples of three plus two for this version.', repeat: 'On the first texture row, start with an edge dc, repeat FPdc and two dc, then end with FPdc and edge dc. On the second texture row, start with edge dc, repeat dc and two FPdc, then end with two dc. Repeat the two texture rows.', turningChain: 'Ch 2, uncounted, before each texture row.', difficulty: 'Intermediate' }),
  pattern('reference-basketweave', 4, 'Basketweave stitch', 'After a double crochet setup row, alternate blocks of four front post stitches and four back post stitches.', { source: daisy('basketweave-stitch'), multiple: 'Chain a multiple of eight plus four for the linked version.', repeat: 'Keep each block raised or recessed for several rows, taking the working side into account. Then reverse raised and recessed columns.', difficulty: 'Intermediate' }),
  pattern('reference-alpine', 4, 'Alpine stitch', 'Use alternating single crochet and texture rows. In a texture row alternate double crochet into the current row with front post double crochet around a double crochet two rows below.', { repeat: 'Work a plain single crochet row and then another texture row. Stagger the post stitches over the regular double crochets of the previous texture row.', tips: 'Pull post loops up to row height. An extended post stitch can help if the fabric cups.', difficulty: 'Intermediate' }),

  pattern('reference-sc-mesh', 5, 'Single crochet mesh', 'Alternate single crochet and chain spaces to create an open grid. Skip the chosen number of foundation stitches beneath each chain space.', { aliases: ['Crochet mesh', 'Open mesh'], source: daisy('mesh-stitch'), repeat: 'For aligned mesh, stack single crochet over single crochet and chain over each previous space. Offset mesh, such as moss stitch, places stitches in spaces instead.' }),
  pattern('reference-dc-mesh', 5, 'Double crochet mesh', 'Make a double crochet, ch 1, skip one stitch, then make another double crochet. Continue to the edge.', { aliases: ['Dc mesh'], repeat: 'For a square grid, stack each double crochet over a double crochet and chain over each space.' }),
  pattern('reference-filet', 5, 'Filet crochet mesh', 'In a three-column grid, an open cell is ch 2, skip two columns, dc. A filled cell replaces those chains with two dc and ends at the next grid post.', { aliases: ['Filet crochet', 'Open and filled mesh'], multiple: 'Three stitch columns per cell, plus the first grid post.', repeat: 'Follow the chart in the direction of work and share the boundary post of neighboring cells.', difficulty: 'Intermediate' }),
  pattern('reference-trellis', 5, 'Chain arch trellis', 'Make equally sized chain arches between single crochet anchors across the fabric.', { aliases: ['Diamond mesh', 'Chain-loop mesh'], repeat: 'On later rows anchor into the middle of each preceding arch. Use partial edge arches as needed to hold the width.', tips: 'Choose one arch length and use it consistently unless the pattern specifies shaping.' }),
  pattern('reference-block', 5, 'Block stitch', 'Alternate a row of three-dc groups with a row of chain arches separated by single crochet anchors.', { aliases: ['Crochet block stitch'], repeat: 'Put the next three-dc groups in the chain arches and place the next anchors between groups.', additionalCategories: [stitchCategories[1]] }),
  pattern('reference-granny-stripe', 5, 'Granny stripe', 'Work groups of three double crochets across a row, separated by open spaces formed between the groups.', { repeat: 'On the next row work groups in those spaces. Alternate full and partial groups at the ends to preserve the edge.', additionalCategories: [stitchCategories[9]] }),

  entry('reference-crossed-dc', 6, 'Crossed double crochet pair', 'Skip a stitch and double crochet in the next stitch. Reach back to the skipped stitch and make a double crochet there.', { aliases: ['Crossed dc', 'X stitch', 'Cross stitch'], tips: 'Reaching in front or behind gives different crossing directions.' }),
  entry('reference-crossed-tr', 6, 'Crossed treble crochet pair', 'Skip one stitch and make a treble crochet in the next. Reach across the completed stitch and make a treble crochet in the skipped stitch.', { aliases: ['Crossed tr'], tips: 'Keep enough slack in the second stitch to cross without distorting the first.' }),
  pattern('reference-crossed-dc-fabric', 6, 'Crossed double crochet rows', 'Work crossed double crochet pairs across an even-width interior, with one ordinary double crochet at each edge.', { multiple: 'Two interior stitches per crossed pair, plus two edge stitches.', repeat: 'Repeat crossed rows for an open texture or alternate with plain rows.' }),
  pattern('reference-two-post-cable', 6, 'Two-post crochet cable', 'Cross a front post treble around the second post first. Then work another around the skipped first post, crossing in front or behind as directed.', { aliases: ['Two-stitch cable', '2-stitch cable'], difficulty: 'Intermediate', additionalCategories: [stitchCategories[4]], repeat: 'Work straight post columns between crossing rows.' }),
  pattern('reference-four-post-cable', 6, 'Four-post crochet cable', 'Skip two posts, make front post trebles around the next two, then return to the skipped posts in order to cross the two pairs.', { aliases: ['Four-stitch cable', '2-over-2 cable'], difficulty: 'Advanced', additionalCategories: [stitchCategories[4]], tips: 'Keep each pair in order and use the same crossing direction for a consistent cable.' }),
  pattern('reference-interlocking-filet', 6, 'Interlocking filet crochet', 'Build two filet meshes so one sits in the gaps of the other. In each color, work through a foreground or background opening while always anchoring into the same color below.', { aliases: ['Interlocking crochet', 'Double filet'], difficulty: 'Advanced', additionalCategories: [stitchCategories[5]], tips: 'Use an interlocking chart with explicit front and back placement. A conventional filet chart does not specify those moves.' }),

  pattern('reference-dc-wave', 7, 'Double crochet ripple', 'Use increases at each crest and decreases at each valley, with equal runs of double crochet between them. For one example, work three dc, dc2tog twice, three dc, and 2 dc in each of the next two stitches.', { aliases: ['Ripple stitch', 'Gentle ripple'], source: daisy('simple-ripple-stitch'), multiple: 'Twelve positions per interior repeat. Follow the linked version’s setup for the edges.', repeat: 'Keep the valleys over valleys and crests over crests. Use half shaping at ends to maintain the total.', difficulty: 'Intermediate' }),
  pattern('reference-sc-chevron', 7, 'Single crochet chevron', 'Form a sharp peak with 3 sc in one stitch and a valley with sc3tog. Place equal runs of plain sc between the peak and valley.', { aliases: ['Zigzag stitch', 'Sharp chevron'], repeat: 'Maintain the same peak and valley columns, using half shaping at the outer edges.', difficulty: 'Intermediate', tips: 'Count between shaping points instead of relying on the visual angle.' }),
  pattern('reference-granny-ripple', 7, 'Granny ripple', 'Work granny groups along each slope. Build peaks by placing two groups in the peak space, separated by chains, and form valleys by skipping groups.', { aliases: ['Granny chevron'], additionalCategories: [stitchCategories[9]], difficulty: 'Intermediate', repeat: 'Repeat the slope groups into the spaces of the previous row. Match the number of groups added and skipped.' }),
  pattern('reference-corn-row-chevron', 7, 'Corn row chevron', 'Use 13 single crochets on each slope, three single crochets in one stitch at the peak, and two skipped stitches at each full valley.', { source: daisy('corn-row-chevron-stitch'), aliases: ['Back-loop chevron', 'Ridged chevron'], multiple: 'Chain a multiple of 29 plus three for the linked version.', repeat: 'After the foundation row, work the single crochet slopes through back loops. Use sc2tog at each row end and keep the peak and valley positions aligned.', turningChain: 'Ch 1, uncounted.', additionalCategories: [stitchCategories[4]], difficulty: 'Intermediate' }),

  pattern('reference-sc-border', 8, 'Single crochet border', 'Work one single crochet into each regular stitch along a straight edge. Along row ends, space stitches by fabric height so the edge lies flat.', { aliases: ['Plain sc edging'], tips: 'A square corner often takes three sc in one point. Add or remove stitches when the edge ruffles or pulls.' }),
  entry('reference-crab', 8, 'Reverse single crochet', 'Without turning, work single crochet in the opposite direction from your usual travel. Insert into the adjacent stitch behind your current position and finish a single crochet.', { aliases: ['Crab stitch', 'Reverse sc'], tips: 'Working in reverse causes the loops to twist into a cord.' }),
  entry('reference-picot', 8, 'Three-chain picot', 'Chain three, then slip stitch into the first of those chains to form a small point.', { aliases: ['Ch-3 picot'], tips: 'Some patterns anchor to the base stitch instead of the first chain.' }),
  pattern('reference-shell-border', 8, 'Scalloped shell border', 'Anchor with single crochet, skip two stitches, work five double crochets into the next stitch, skip two, then anchor again.', { aliases: ['Scalloped edging', 'Shell edging'], multiple: 'Six edge positions between successive anchors in this version.', additionalCategories: [stitchCategories[1]], tips: 'Test spacing before a corner and adjust it so a shell or anchor lands where intended.' }),
  pattern('reference-picot-border', 8, 'Picot edging', 'Work a single crochet base row. In the next row make a three-chain picot after every third single crochet.', { aliases: ['Picot border'], repeat: 'Keep the spacing consistent along straight edges. Adjust the corner spacing as needed.' }),
  pattern('reference-slip-edging', 8, 'Slip stitch edging', 'Work a relaxed slip stitch through each edge stitch to add a tidy outline with minimal height.', { aliases: ['Slip stitch border'], tips: 'Use a larger hook if the edging draws in.' }),
  pattern('reference-surface-slip', 8, 'Surface slip stitch', 'Hold yarn behind the fabric and pull a loop to the front. Insert the hook through the next gap and pull the working yarn through the fabric and existing loop.', { aliases: ['Surface crochet', 'Surface embroidery'], repeat: 'Continue through adjacent gaps following the outline.', tips: 'Avoid pulling tightly. Remove the hook and draw the tail to the back to finish.' }),

  pattern('reference-classic-granny', 9, 'Classic granny square', 'In a center ring, work four groups of three double crochets with a chain space at each corner.', { aliases: ['Traditional granny square', 'Three-dc granny square'], source: 'https://sarahmaker.com/crochet-a-granny-square/', repeat: 'Work two groups with a corner chain between them in each corner. Work one group in each side space.', additionalCategories: [stitchCategories[5]], tips: 'Turning between rounds can reduce skew. Side spaces may use ch 1 or none, depending on the pattern.' }),
  pattern('reference-solid-granny', 9, 'Solid granny square', 'Start with four double crochet sides separated by corner spaces. Increase at the corners and work a double crochet in every stitch across each side.', { repeat: 'In each ch-2 corner work 2 dc, ch 2, 2 dc. Maintain the side stitches between corners.', tips: 'Check for the first side stitch immediately after each corner group.' }),
  pattern('reference-mitered-granny', 9, 'Mitered granny square', 'Begin with a small granny square. Work back and forth across two adjoining sides only, keeping the corner increase between them.', { aliases: ['Mitred granny square'], repeat: 'Expand the same two sides on each pass, working three-dc groups into side spaces and two groups into the center corner.', difficulty: 'Intermediate' }),
  pattern('reference-sunburst-granny', 9, 'Sunburst granny square', 'Make a circular double crochet center, build a round of puffs, then a round of clusters. Square the circle using taller stitches at the four corners and shorter stitches at the side centers.', { aliases: ['Sunburst square', 'Sunflower granny square'], source: sarah('sunburst-granny-square'), additionalCategories: [stitchCategories[2]], difficulty: 'Intermediate', tips: 'Sunflower designs vary. Use a selected round count and squaring plan rather than mixing patterns.' }),
  pattern('reference-circle-square', 9, 'Circle-to-square motif', 'Divide a flat circle into four equal arcs. Place the tallest stitches at each future corner and progressively shorter stitches toward each side midpoint.', { aliases: ['Circle in a square'], repeat: 'After the squaring round, continue with square corner increases and even side stitches.', difficulty: 'Intermediate' }),
  pattern('reference-granny-join', 9, 'Join granny squares as you go', 'On the final round of a new motif, replace selected spacer chains with joins into the matching spaces of the completed motif.', { aliases: ['Join as you go', 'JAYG'], repeat: 'Join along the shared edge and keep the two corner groups that belong to the new square.', difficulty: 'Intermediate', tips: 'Lay out the squares first so the final motif joins the correct faces and edges.' }),
]

export const normalizeStitchText = (value: string) => value.trim().toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()

const previousReferenceById = new Map(previousReferenceStitches.map(stitch => [stitch.id, stitch]))
const protectedFields = ['instructions', 'steps', 'multiple', 'repeat', 'turningChain', 'tips', 'source'] as const
const techniqueLinks: Record<string, string[]> = {
  'reference-magic-ring': ['reference-0', 'reference-1', 'reference-2'],
}

export function reviseReferenceStitch(stitch: Stitch): Stitch {
  const previous = previousReferenceById.get(stitch.id)
  if (!previous || stitch.terminology !== 'US') return stitch
  if (stitch.id === 'reference-magic-ring' && protectedFields.every(field =>
    JSON.stringify(stitch[field]) === JSON.stringify(previous[field]))) {
    return {
      ...stitch, instructions: 'Use an adjustable loop to start crocheting in the round, then tighten it after the first set of stitches.',
      steps: [
        'Leave a tail about 4–6 inches long.',
        'Wrap the working yarn around two fingers so it crosses over the tail and forms an adjustable loop.',
        'Pinch where the strands cross to keep the loop from slipping.',
        'Slide the hook under the front strand and over the back strand.',
        'Catch the working yarn and draw a loop through the ring.',
        'Yarn over and pull through the loop on the hook to make ch 1.',
        'Work the stitches specified by your pattern into the ring, crocheting over both the ring and the tail.',
        'Pull the tail to close the center.',
        'Weave the tail through the first-round stitches to secure the ring.',
      ],
      tips: 'The securing chain normally does not count when starting with sc. For other starting stitches, use the setup and counting rule in your pattern.',
      source: 'https://www.interweave.com/wp-content/uploads/Magic_or_Adjustable_Ring-1.pdf',
      relatedStitchIds: stitch.relatedStitchIds ?? techniqueLinks[stitch.id],
    }
  }
  if (previous.entryType !== 'Stitch Pattern') {
    const links = techniqueLinks[stitch.id]
    return links && !stitch.relatedStitchIds && stitch.instructions === previous.instructions
      ? { ...stitch, relatedStitchIds: links } : stitch
  }
  if ((stitch.needsResearch !== undefined && !(stitch.id === 'reference-alpine' && stitch.needsResearch)) ||
      protectedFields.some(field => JSON.stringify(stitch[field]) !== JSON.stringify(previous[field]))) return stitch
  const patch = patternRevisions[stitch.id]
  if (!patch) return { ...stitch, needsResearch: true }
  return {
    ...stitch, ...patch, needsResearch: false,
    aliases: patch.aliases ? [...new Set([...(stitch.aliases ?? []), ...patch.aliases])] : stitch.aliases,
    relatedStitchIds: stitch.relatedStitchIds ?? patch.relatedStitchIds,
  }
}

export const referenceStitches = previousReferenceStitches.map(reviseReferenceStitch)
const referenceById = new Map(referenceStitches.map(stitch => [stitch.id, stitch]))

export function enrichLegacyStitch(stitch: Stitch): Stitch {
  const reference = referenceById.get(stitch.id)
  if (!reference || stitch.terminology !== 'US' || stitch.category || stitch.name !== reference.name) return stitch
  const { aliases, category, additionalCategories, entryType, difficulty } = reference
  const construction = stitch.instructions === reference.instructions
    ? { source: reference.source, tips: reference.tips, turningChain: reference.turningChain }
    : {}
  return { aliases, category, additionalCategories, entryType, difficulty, ...construction, ...stitch }
}

export function matchesStitch(stitch: Stitch, filters: {
  query?: string; category?: string; difficulty?: string; entryType?: string; favorite?: boolean; recent?: boolean
} = {}) {
  if (stitch.terminology !== 'US') return false
  const terms = normalizeStitchText(filters.query ?? '').split(' ').filter(Boolean)
  const searchable = normalizeStitchText([stitch.name, stitch.abbreviation, ...(stitch.aliases ?? [])].join(' '))
  return terms.every(term => searchable.includes(term)) &&
    (!filters.category || [stitch.category ?? stitchCategories[0], ...(stitch.additionalCategories ?? [])].some(category => category === filters.category)) &&
    (!filters.difficulty || (stitch.difficulty ?? 'Easy') === filters.difficulty) &&
    (!filters.entryType || (stitch.entryType ?? 'Individual Stitch') === filters.entryType) &&
    (!filters.favorite || Boolean(stitch.favorite)) && (!filters.recent || Boolean(stitch.viewedAt))
}

export function pristineReference(stitch: Stitch) {
  const reference = referenceById.get(stitch.id)
  if (!reference || stitch.favorite) return false
  const { viewedAt: _viewedAt, favorite: _favorite, ...stored } = stitch
  const { viewedAt: _referenceViewedAt, favorite: _referenceFavorite, ...original } = reference
  return JSON.stringify(stitchSchema.parse(stored)) === JSON.stringify(stitchSchema.parse(original))
}
