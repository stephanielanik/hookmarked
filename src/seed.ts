import { newProject, type Project, type Stitch } from './model'

export const referenceStitches: Stitch[] = [
  ['Chain', 'ch', 'US', 'Yarn over and pull through the loop on the hook.'],
  ['Slip stitch', 'sl st', 'US', 'Insert your hook, yarn over, and pull through the stitch and the loop on your hook.'],
  ['Single crochet', 'sc', 'US', 'Insert your hook, yarn over and pull up a loop. Yarn over and pull through both loops.'],
  ['Half double crochet', 'hdc', 'US', 'Yarn over, insert your hook, yarn over and pull up a loop. Yarn over and pull through all three loops.'],
  ['Double crochet', 'dc', 'US', 'Yarn over, insert your hook, yarn over and pull up a loop. Yarn over and pull through two loops twice.'],
  ['Double crochet', 'dc', 'UK', 'Insert your hook, yarn over and pull up a loop. Yarn over and pull through both loops.'],
  ['Half treble crochet', 'htr', 'UK', 'Yarn over, insert your hook, yarn over and pull up a loop. Yarn over and pull through all three loops.'],
  ['Treble crochet', 'tr', 'UK', 'Yarn over, insert your hook, yarn over and pull up a loop. Yarn over and pull through two loops twice.'],
].map(([name, abbreviation, terminology, instructions], index) => ({
  id: 'reference-' + index, name, abbreviation, terminology: terminology as Stitch['terminology'], instructions,
  notes: '', tutorial: '', photos: [],
}))

export function exampleProjects(): Project[] {
  const examples = [
    { illustration: 'blanket', name: 'Sunday Morning Blanket', status: 'In Progress', type: 'Blanket', section: 'Main body', row: '38', hook: '6.0 mm', yarn: 'Eucalyptus wool blend', worked: '2026-12-12', repeat: '4', next: 'Start row 38 with a chain 2, then work the ribbed repeat.', time: '30 minutes', easy: true },
    { illustration: 'cardigan', name: 'The Juniper Cardigan', status: 'In Progress', type: 'Garment', section: 'Left sleeve', row: '22', hook: '5.0 mm', yarn: 'Juniper merino', worked: '2026-12-10', repeat: '', next: 'Check the sleeve length after the next repeat.', time: '1 hour' },
    { illustration: 'cushion', name: 'Terra Granny Cushion', status: 'Hibernating', type: 'Home', section: 'Back panel', row: '12', hook: '4.0 mm', yarn: 'Clay cotton', worked: '2026-11-22', repeat: '', next: 'Join the two panels with a slip stitch seam.', time: '20 minutes', quick: true, nearly: true },
    { illustration: 'tote', name: 'Market Day Tote', status: 'Finished', type: 'Accessories', section: 'Handles', row: '24', hook: '4.5 mm', yarn: 'Natural cotton', worked: '2026-11-16', repeat: '', next: '', time: '' },
  ] as const
  return examples.map(({ illustration, name, status, type, time, ...checkpoint }, index) => {
    const project = newProject()
    return { ...project, id: 'example-' + index, illustration, name, status, type, time,
      easy: 'easy' in checkpoint, quick: 'quick' in checkpoint, nearly: 'nearly' in checkpoint,
      completed: status === 'Finished' ? checkpoint.worked : '',
      checkpoint: { ...project.checkpoint, ...checkpoint } }
  })
}
