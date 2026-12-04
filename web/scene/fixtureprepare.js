// Copyright (c) Meta Platforms, Inc. and affiliates.

// GH-1000 / NS4-HC-01: post-startup, detached material preparation. No imports,
// scene attachment, rendering, readiness writes or render-loop holds. The caller
// owns cancellation and the old fixture until the returned receipt is ready.
export async function prepareFixture({ group, renderer, scene, camera, viewTarget,
  cubeCam, cubeRT, hallKeys, fade, lightSetKey, alive, budgetMs, onCompile } = {}) {
  if (!group?.isGroup || group.parent || typeof alive !== 'function' || !alive()) throw new Error('fixture-not-detached');
  if (typeof renderer?.compile !== 'function'
    || renderer.extensions?.get?.('KHR_parallel_shader_compile') == null) throw new Error('parallel-compile-unavailable');
  if (typeof fade?.prepareDetached !== 'function') throw new Error('missing-fade-preparation');
  if (!cubeCam?.children?.[0] || !cubeRT || !viewTarget || !(budgetMs > 0)) throw new Error('missing-render-context');
  const start = performance.now();
  const programs = new Set();
  const variants = [];
  const environment = scene.environment, fog = scene.fog, override = scene.overrideMaterial;
  const shadowType = renderer.shadowMap.type, clipping = renderer.clippingPlanes;
  const output = renderer.outputColorSpace;

  // Three compiles in the target's colour/tone-map context. It may create both
  // sides of a transparent material; retain EVERY program, not just the final
  // currentProgram (which changes again when the next variant is issued).
  const issue = (cam, target, label) => {
    const previous = renderer.getRenderTarget();
    const face = renderer.getActiveCubeFace(), mip = renderer.getActiveMipmapLevel();
    const before = new Set(renderer.info.programs ?? []);
    const t0 = performance.now();
    try {
      renderer.setRenderTarget(target);
      const materials = renderer.compile(group, cam, scene);
      if (!(materials instanceof Set) || materials.size === 0) throw new Error('empty-compile');
      for (const material of materials) {
        const props = renderer.properties.get(material);
        if (!props?.currentProgram || !props.programs?.size) throw new Error('missing-program');
        for (const program of props.programs.values()) {
          if (typeof program?.isReady !== 'function') throw new Error('missing-program-readiness');
          programs.add(program);
        }
      }
    } finally {
      renderer.setRenderTarget(previous, face, mip);
    }
    const made = (renderer.info.programs ?? []).filter((p) => !before.has(p)).map((p) => [p.id, p.type]);
    variants.push(label);
    onCompile?.({ t: t0, variant: label, programs: made, ms: performance.now() - t0 });
  };
  // Visit both hall masks in one task. Never leave temporary hall keys or a
  // target/mask change in the live scene across an await. The cube camera keeps
  // its own layer mask; the authored fixture is what env bakes actually see.
  const contexts = (visit) => {
    const mask = camera.layers.mask, on = camera.layers.isEnabled(1);
    const keys = [];
    const view = (label) => { keys.push(label + ':' + lightSetKey()); visit?.(camera, viewTarget, label); };
    try {
      view(on ? 'hall-open' : 'hall-closed');
      if (on || hallKeys) {
        if (on) camera.layers.disable(1);
        else { hallKeys.join(); camera.layers.enable(1); }
        view(on ? 'hall-closed' : 'hall-open');
      }
      camera.layers.mask = cubeCam.children[0].layers.mask;
      keys.push('cube:' + lightSetKey());
      visit?.(cubeCam.children[0], cubeRT, 'cube');
    } finally {
      camera.layers.mask = mask;
      if (!on && hallKeys) hallKeys.remove();
    }
    return keys.sort().join('|');
  };
  const contextKey = contexts();
  fade.prepareDetached(group, (variant) => {
    contexts((cam, target, label) => {
      if (variant === 'authored' || label !== 'cube') issue(cam, target, variant + ':' + label);
    });
  });
  const cpuMs = performance.now() - start;
  // A timeout is a refusal, never an attach permit. The GH-1174 render hold's
  // timeout releases play, so its finally callback cannot certify these meshes.
  await new Promise((resolve, reject) => {
    const check = () => {
      try {
        if (!alive() || group.parent) throw new Error('construction-cancelled');
        if (renderer.getContext().isContextLost()) throw new Error('context-lost');
        if (performance.now() - start >= budgetMs) throw new Error('compile-timeout');
        for (const program of programs) if (!program.isReady()) { setTimeout(check, 10); return; }
        resolve();
      } catch (error) { reject(error); }
    };
    check();
  });
  const isCurrent = () => alive() && !group.parent && !renderer.getContext().isContextLost()
    && environment === scene.environment && fog === scene.fog && override === scene.overrideMaterial
    && shadowType === renderer.shadowMap.type && clipping === renderer.clippingPlanes
    && output === renderer.outputColorSpace && contextKey === contexts();
  if (!isCurrent()) throw new Error('render-context-changed');
  return { ready: true, isCurrent, cpuMs, waitMs: performance.now() - start - cpuMs,
    programs: programs.size, variants };
}
