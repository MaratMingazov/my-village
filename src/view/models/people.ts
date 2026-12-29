// People. They are seen from far away, so what counts is the outline, the color of the clothes and what they hold.
// A person is one unit high and looks along +z. The parts of every limb are measured from its joint, how the joints turn is in view/people.ts.
import { P, type Part } from './parts';

export type Joint = 'body' | 'head' | 'armL' | 'armR' | 'legL' | 'legR' | 'tool' | 'load';
export type Work = 'chop' | 'hoe' | 'hammer' | 'carry';
// long: from the hand to the end of the tool, load: only there while it is carried
export interface Person { work: Work; long: number; limbs: Partial<Record<Joint, Part[]>> }

// where a joint is on the one it hangs on: arms, the head and the load on the body, the tool in the right hand
export const JOINTS: Record<Joint, { on: Joint | null; at: [number, number, number] }> = {
  legL: { on: null, at: [-.075, .34, 0] }, legR: { on: null, at: [.075, .34, 0] }, body: { on: null, at: [0, .34, 0] },
  head: { on: 'body', at: [0, .33, 0] }, armL: { on: 'body', at: [-.17, .27, 0] }, armR: { on: 'body', at: [.17, .27, 0] }, load: { on: 'body', at: [.19, .37, 0] },
  tool: { on: 'armR', at: [0, -.27, 0] },
};
export const LEG = .34;

const EYE = '#3a2b26', WOOD = '#a98461', DARK = '#7c5a42', IRON = '#8d99a3', STRAW = '#e8c468', STRAW_DARK = '#c39a48', BOOT = '#5f4334';

const leg = (cloth: string, boot = BOOT) => [P('cyl', 0, -.15, 0, .062, .3, .062, cloth), P('rbox', 0, -.3, .02, .12, .08, .17, boot)];
const arm = (sleeve: string, skin: string) => [P('cyl', 0, -.11, 0, .05, .24, .05, sleeve), P('ball', 0, -.25, 0, .046, .05, .046, skin)];
const face = (skin: string) => [P('ball', 0, .14, 0, .15, .16, .145, skin), P('ball', 0, .12, .15, .026, .026, .026, skin), ...[-1, 1].map(s => P('ball', s * .055, .16, .134, .018, .024, .014, EYE))];
const torso = (cloth: string, belt: string, trim: string) => [P('cyl', 0, .16, 0, .155, .32, .125, cloth), P('cyl', 0, -.02, 0, .175, .11, .145, cloth), P('cyl', 0, -.07, 0, .18, .025, .15, trim), P('cyl', 0, .06, 0, .163, .035, .133, belt)];
// long is the way from the hand to the end of the handle, which goes along +y
const handle = (long: number) => P('cyl', 0, long / 2 - .06, 0, .018, long + .12, .018, WOOD);

const lumberjack: Person = {
  work: 'chop', long: .4,
  limbs: {
    legL: leg('#5a6478'), legR: leg('#5a6478'), armL: arm('#c4533f', '#e3ae88'), armR: arm('#c4533f', '#e3ae88'),
    body: torso('#c4533f', '#5f4334', '#a84332'),
    head: [...face('#e3ae88'), P('ball', 0, .2, -.03, .16, .13, .15, '#5a3a28'), P('ball', 0, .055, .06, .12, .11, .1, '#5a3a28'), P('ball', 0, -.02, .08, .075, .08, .06, '#5a3a28')],
    tool: [handle(.38), P('box', .05, .33, 0, .13, .1, .03, IRON), P('box', .12, .33, 0, .02, .14, .025, '#c3ccd3')],
  },
};
const farmer: Person = {
  work: 'hoe', long: .47,
  limbs: {
    legL: leg('#f1e6cf', DARK), legR: leg('#f1e6cf', DARK), armL: arm('#fbf5e6', '#efc09a'), armR: arm('#fbf5e6', '#efc09a'),
    body: [P('cyl', 0, .16, 0, .14, .32, .115, '#4f7fb0'), P('cyl', 0, -.06, 0, .2, .26, .18, '#4f7fb0'), P('cyl', 0, -.18, 0, .205, .025, .185, '#3f6a97'), P('box', 0, -.04, .165, .2, .22, .03, '#fbf5e6', { rx: -.12 }), P('cyl', 0, .07, 0, .15, .035, .125, '#fbf5e6')],
    head: [...face('#efc09a'), P('ball', 0, .15, -.05, .155, .15, .13, '#b9793f'), P('ball', -.11, .01, -.02, .045, .11, .045, '#b9793f'), P('ball', .11, .01, -.02, .045, .11, .045, '#b9793f'),
      P('cyl', 0, .245, -.03, .235, .025, .235, STRAW, { rx: -.22 }), P('cyl', 0, .3, -.04, .14, .11, .14, STRAW, { rx: -.22 }), P('cyl', 0, .267, -.035, .146, .03, .146, '#c4533f', { rx: -.22 })],
    tool: [handle(.5), P('box', 0, .43, .06, .12, .025, .13, IRON, { rx: .25 })],
  },
};
const craftsman: Person = {
  work: 'hammer', long: .24,
  limbs: {
    legL: leg('#7a6a5c'), legR: leg('#7a6a5c'), armL: arm('#f0e4cb', '#e8b894'), armR: arm('#f0e4cb', '#e8b894'),
    body: [...torso('#f0e4cb', '#5f4334', '#dccfb4'), P('box', 0, .13, .115, .2, .22, .035, '#8a5a3c', { rx: -.06 }), P('box', 0, -.05, .145, .24, .17, .03, '#8a5a3c', { rx: -.08 })],
    head: [...face('#e8b894'), ...[-1, 1].flatMap(s => [P('ball', s * .145, .14, -.02, .05, .07, .07, '#f4f1ea'), P('ball', s * .15, .08, -.03, .04, .05, .05, '#f4f1ea')]), P('ball', 0, .1, -.11, .12, .08, .06, '#f4f1ea'), P('ball', 0, .085, .145, .065, .025, .03, '#f4f1ea')],
    tool: [handle(.24), P('box', 0, .2, 0, .07, .075, .17, IRON)],
  },
};
const carrier: Person = {
  work: 'carry', long: 0,
  limbs: {
    legL: leg('#8a6a48', DARK), legR: leg('#8a6a48', DARK), armL: arm('#fbf5e6', '#f0c4a2'), armR: arm('#fbf5e6', '#f0c4a2'),
    body: torso('#2f8f96', STRAW_DARK, '#257780'),
    head: [...face('#f0c4a2'), P('ball', 0, .21, -.03, .16, .12, .15, '#e07a34'), P('gem', .05, .31, .03, .07, .06, .07, '#e07a34'), P('gem', -.05, .3, .04, .06, .05, .06, '#e88a42')],
    load: [P('cyl', 0, 0, 0, .075, .62, .075, DARK, { rx: Math.PI / 2 }), ...[-1, 1].map(s => P('cyl', 0, 0, s * .312, .058, .012, .058, '#e6c79a', { rx: Math.PI / 2 }))],
  },
};
export const PEOPLE = { lumberjack, farmer, craftsman, carrier };
