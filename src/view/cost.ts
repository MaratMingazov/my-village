// What a frame costs. Frames in a second say little: the screen allows no more than 60 or 120 of them, however much time is left. So this measures the time itself.
import type * as THREE from 'three';

const EVERY = 10; // measures the graphics card once in so many frames
interface Timer { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number }

export function createCost(renderer: THREE.WebGLRenderer) {
  const gl = renderer.getContext() as WebGL2RenderingContext, timer = gl.getExtension('EXT_disjoint_timer_query_webgl2') as Timer | null; // not every browser has it
  renderer.info.autoReset = false; // a frame has several pictures: shadows, the island, the stack
  let query: WebGLQuery | null = null, waits = false, frame = 0, begun = 0;
  const cost = { cpu: 0, gpu: null as number | null, calls: 0, triangles: 0 }; // cpu, gpu: milliseconds, smoothed. gpu: null if it is not known
  const mix = (old: number, now: number) => old ? old + (now - old) * .1 : now;
  return {
    cost,
    measured: false, // somebody wants to know
    begin() {
      renderer.info.reset();
      begun = performance.now();
      if (query && waits && gl.getQueryParameter(query, gl.QUERY_RESULT_AVAILABLE)) {
        if (!gl.getParameter(timer!.GPU_DISJOINT_EXT)) cost.gpu = mix(cost.gpu ?? 0, gl.getQueryParameter(query, gl.QUERY_RESULT) / 1e6);
        gl.deleteQuery(query);
        query = null;
        waits = false;
      }
      if (this.measured && timer && !query && frame++ % EVERY === 0) gl.beginQuery(timer.TIME_ELAPSED_EXT, query = gl.createQuery()!);
    },
    end() {
      if (query && !waits) { gl.endQuery(timer!.TIME_ELAPSED_EXT); waits = true; }
      cost.cpu = mix(cost.cpu, performance.now() - begun);
      Object.assign(cost, { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles });
    },
  };
}
