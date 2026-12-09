import type { PlainMessageKey } from './translate.ts';

// Room snapshots carry English labels and errors. Keep those strings stable so
// editing English copy in the catalog cannot break translation in older rooms.
const WIRED_MESSAGES = {
  'lesson.hint.add': 'Add the two numbers.',
  'lesson.hint.differenceOfSquares':
    'The sum times the difference equals the difference of the squares. You can also solve both groups first.',
  'lesson.hint.distribution': 'Multiply each number inside the brackets by the number outside, then combine the results.',
  'lesson.hint.multiply': 'Multiply to find the total in equal groups.',
  'lesson.hint.multiplyFirst': 'Multiply the pair next to × first. Then add or subtract.',
  'lesson.hint.parentheses': 'Work out what is inside ( ) first. Then multiply.',
  'lesson.hint.subtract': 'Take the second number away.',
  'lesson.hint.threeNumbers': 'Work from left to right. Find the first total, then use the last number.',
  'lesson.title.differenceOfSquares': 'Difference of squares',
  'lesson.title.distribution': 'Distributive property',
  'lesson.title.multiply': 'Multiply two numbers',
  'lesson.title.multiplyFirst': 'Multiply first',
  'lesson.title.parentheses': 'Parentheses first',
  'lesson.title.threeNumbers': 'Add or subtract three numbers',
  'lesson.title.twoNumbers': 'Add or subtract two numbers',
  'lesson.title.addition': 'Add two numbers',
  'lesson.title.subtraction': 'Subtract two numbers',
  'lesson.title.division': 'Divide whole numbers',
  'lesson.title.compound': 'Add and subtract several numbers',
  'lesson.hint.divide': 'Find how many are in each equal group.',
  'lesson.hint.compound': 'Work from left to right, one operation at a time.',
  'mode.magneticSprint': 'Magnetic Sprint',
  'mode.sideShooter': 'Seizure Gallery',
  'passage.hazard.scrap': 'Wide mouth · Floating scrap',
  'passage.hazard.saw': 'Tighter mouth · Debris and saw',
  'passage.hazard.mines': 'Tight roll gate · Lethal mines',
  'passage.hazard.pillars': 'Narrow mouth · Pillars and debris',
  'passage.hazard.rollGates': 'Tight mouth · Roll gate and low barriers',
  'passage.name.bypass': 'Flood Bypass',
  'passage.name.pressure': 'Pressure Line',
  'room.error.crewNotReady': 'The crew is still getting ready.',
  'room.error.full': 'This crew is full.',
  'room.error.fastMathLive': 'The Fast Math clock runs throughout the round.',
  'room.error.hostSetsMode': 'Only the room host can change the game mode.',
  'room.error.hostOnly': 'Only the room host can launch.',
  'room.error.inProgress': 'This crew is already on a run.',
  'room.error.invalidCode': 'Crew code expired or was entered incorrectly.',
  'room.error.leaderOnly': 'Only the squad leader can pause or resume the crew.',
  'room.error.leaderSetsContract': 'Only the squad leader can change the contract format or difficulty.',
  'room.error.noActiveRun': 'There is no run to pause or resume.',
  'room.error.pilotDisconnected': 'That pilot is disconnected.',
  'room.error.pilotTaken': 'That pilot is already in the crew.',
  'room.error.seatExpired': 'Your previous seat expired. Join the crew again from the bay.',
  'stage.arbitration': 'Arbitration Detail',
  'stage.exit': 'Salvage Exit',
  'stage.foodCourt': 'Unlicensed Food Court',
  'stage.galleryCheckpoint': 'Gallery · Checkpoint',
  'stage.galleryCrossfire': 'Gallery · Crossfire',
  'stage.galleryDive': 'Gallery · Dive Patrol',
  'stage.galleryGuard': 'Gallery · Center Guard',
  'stage.galleryLowSweep': 'Gallery · Low Sweep',
  'stage.galleryStagger': 'Gallery · Staggered Patrol',
  'stage.impound': 'Impound Patrol',
  'stage.inspection': 'Entry Inspection',
  'stage.intake': 'Sewage Intake',
  'stage.jointProperty': 'Joint Property',
  'stage.maintenanceJunction': 'Maintenance Junction',
  'stage.overflowJunction': 'Overflow Junction',
  'stage.propertyJunction': 'Joint Property Junction',
  'stage.salvageJunction': 'Salvage Junction',
  'stage.shieldRecovery': 'Shield Recovery',
  'stage.sprintChicane': 'Sprint · Chicane',
  'stage.sprintDrain': 'Sprint · Drain Line',
  'stage.sprintLongBank': 'Sprint · Long Bank',
  'stage.sprintSpillway': 'Sprint · Spillway',
  'stage.sprintSwitchback': 'Sprint · Switchback',
  'stage.sprintUtility': 'Sprint · Utility Loop',
} as const satisfies Partial<Record<PlainMessageKey, string>>;

export type WireTextKey = keyof typeof WIRED_MESSAGES;
export type RoomErrorKey = Extract<WireTextKey, `room.error.${string}`>;

export const wireTextKeys = Object.keys(WIRED_MESSAGES) as WireTextKey[];
const keysByText = new Map<string, WireTextKey>(wireTextKeys.map(key => [WIRED_MESSAGES[key], key]));

export function wireText(key: WireTextKey): string {
  return WIRED_MESSAGES[key];
}

export function keyForWireText(text: string): WireTextKey | undefined {
  return keysByText.get(text);
}
