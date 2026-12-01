'use strict';
function applyStrategicStartup(sov, world, corporations, thresholds, gm, currentFileTime, observation) {
  const days = thresholds?.[4];
  if (!Number.isSafeInteger(days) || days <= 0 || sov.getStrategicIndexLevel(days) !== 5) {
    throw new Error('Invalid native strategic index threshold');
  }
  const ticksPerDay = 864000000000n;
  const cutoff = currentFileTime() - BigInt(days) * ticksPerDay;
  let changed = 0;
  for (const state of sov.listAllSovereigntySystemStates()) {
    const id = Number(state.solarSystemID);
    if (!state.claimStructureID || !state.corporationID || !sov.getSystemSovClaim(id)) continue;
    const system = world.getSolarSystemByID(id);
    if (!system || !(Number(system.securityStatus ?? system.security) <= 0)) continue;
    if (corporations.isNpcCorporationID(state.corporationID)) continue;
    const corp = corporations.getCorporationRecord(state.corporationID);
    if (!corp || corp.deleted || corp.isNPC !== false) continue;
    const claimTime = BigInt(state.claimTime || "0");
    // Repair beta6 states whose counter is already 5 but client claim age is not.
    if (claimTime > 0n && claimTime <= cutoff && sov.getStrategicIndexLevel(state.devIndices?.claimedForDays) === 5) continue;
    // Preserve older genuine claims rather than shortening their age.
    const age = claimTime > 0n && claimTime <= cutoff ? Number((currentFileTime() - claimTime + ticksPerDay - 1n) / ticksPerDay) : days;
    const result = gm.setSystemClaimAge(id, age);
    const next = result?.data?.system;
    if (!result?.success || !next || sov.getStrategicIndexLevel(next.devIndices?.claimedForDays) !== 5 || BigInt(next.claimTime || "0") <= 0n || BigInt(next.claimTime) > currentFileTime() - BigInt(days) * ticksPerDay) {
      throw new Error(`Strategic index update failed for ${id}: ${result?.errorMsg || "invalid resulting claim age"}`);
    }
    changed++;
    if(observation?.active()) observation.emit("strategic.updated",{systemID:id,previousClaimTime:String(claimTime),claimTime:String(next.claimTime),before:state.devIndices,after:next.devIndices,requestedDays:age});
  }
  return changed;
}
module.exports = { applyStrategicStartup };
