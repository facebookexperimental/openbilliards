// Copyright (c) Meta Platforms, Inc. and affiliates.

// Serialized into the app by the construction gate. Observe actual Three
// dispose events; neither this observer nor its verdict disposes a resource.
export function observeFixtureDisposal(meshes) {
  if (!Array.isArray(meshes) || meshes.length === 0) throw new Error('Outgoing fixture meshes are required');
  const geometries = new Set(), materials = new Set();
  for (const mesh of meshes) {
    geometries.add(mesh.geometry);
    for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) materials.add(material);
  }
  const resources = new Set([...geometries, ...materials]), disposed = new Set(), attached = [];
  const onDispose = event => { if (resources.has(event.target)) disposed.add(event.target); };
  const census = set => ({
    total: set.size,
    disposed: [...set].filter(resource => disposed.has(resource)).length,
    missing: [...set].filter(resource => !disposed.has(resource)).map(resource => resource.uuid),
  });
  const close = () => {
    for (const resource of attached) resource.removeEventListener('dispose', onDispose);
  };
  try {
    for (const resource of resources) {
      if (!resource || typeof resource.addEventListener !== 'function' || typeof resource.removeEventListener !== 'function')
        throw new Error('Outgoing fixture resource cannot report disposal');
      attached.push(resource);
      resource.addEventListener('dispose', onDispose);
    }
    return {
      read: () => ({ geometries: census(geometries), materials: census(materials), ok: disposed.size === resources.size }),
      close,
    };
  } catch (error) {
    close();
    throw error;
  }
}

// The Node regression uses this same arm through a VM-backed CDP evaluator.
export async function checkFixtureLiveSwitch(c, waitSettled, expectedMeshes) {
  if (!Number.isInteger(expectedMeshes) || expectedMeshes <= 0) throw new Error('Expected rebuilt fixture mesh count is required');
  await c.eval(`(() => {
    if (window.__obFixtureDisposal998) throw new Error('Fixture disposal observation already active');
    window.__obFixtureDisposal998 = (${observeFixtureDisposal.toString()})(__lighting.fixtureMeshes());
    return true;
  })()`);
  let disposal;
  try {
    await c.eval("(__lighting.apply('canopy_panel', 1), true)");
    // A staged compile applies/reverts without disposal. Observe until the
    // real commit and its follow-up settle, on both staged and immediate paths.
    if (!await waitSettled(c)) throw new Error('Canopy switch did not settle');
    disposal = await c.eval('window.__obFixtureDisposal998.read()');
  } finally {
    await c.eval('(() => { window.__obFixtureDisposal998.close(); delete window.__obFixtureDisposal998; return true; })()');
  }
  const absent = await c.eval("!__dbg.scene.getObjectByName('obStudioHousing0')");
  await c.eval("(__lighting.apply('auto', 1), true)");
  if (!await waitSettled(c)) throw new Error('Studio return did not settle');
  const rebuilt = await c.eval(`__lighting.state().fixture === 'pdt_studio' && __lighting.fixtureMeshes().length === ${expectedMeshes}`);
  return { absent, rebuilt, disposal, ok: absent && rebuilt && disposal.ok };
}
