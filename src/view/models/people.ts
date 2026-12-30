// People. What everybody looks like is in a file of their own.
// A person is one unit high and looks along +z. The parts of every limb are measured from its joint, how the joints turn is in view/people.ts.
import { farmer } from './farmer';
import type { Part } from './parts';

export type Joint = 'body' | 'head' | 'armL' | 'armR' | 'legL' | 'legR' | 'tool' | 'load';
export type Work = 'chop' | 'hoe' | 'hammer' | 'carry';
// long: from the hand to the end of the tool, load: only there while it is carried
// joints: where they are, if not as in JOINTS, rest: how the tool is turned when it lies on the shoulder
export interface Person { work: Work; long: number; rest?: number; joints?: Partial<Record<Joint, [number, number, number]>>; limbs: Partial<Record<Joint, Part[]>> }

// where a joint is on the one it hangs on: arms, the head and the load on the body, the tool in the right hand
export const JOINTS: Record<Joint, { on: Joint | null; at: [number, number, number] }> = {
  legL: { on: null, at: [-.075, .34, 0] }, legR: { on: null, at: [.075, .34, 0] }, body: { on: null, at: [0, .34, 0] },
  head: { on: 'body', at: [0, .33, 0] }, armL: { on: 'body', at: [-.17, .27, 0] }, armR: { on: 'body', at: [.17, .27, 0] }, load: { on: 'body', at: [.19, .37, 0] },
  tool: { on: 'armR', at: [0, -.27, 0] },
};
export const LEG = .34;

export const PEOPLE = { farmer };
