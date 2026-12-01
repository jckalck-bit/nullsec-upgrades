'use strict';
// Keep native eligibility, batching and decay; scale the native gain only.
function patchNativeIndexPolicy(source, config) {
  source=source.replace(/\r\n/g,'\n');
  for(const [kind,expression,value] of [
    ['military','kills * INDEX_RULES.militaryPointsPerNpcKill * getGainMultiplier()',config.militaryMultiplier],
    ['industrial','volume * INDEX_RULES.industrialPointsPerCubicMeter * getGainMultiplier()',config.indexMultiplier],
  ]) {
    if(!Number.isFinite(value)||value<0||value>100)throw Error('Invalid '+kind+' multiplier');
    if(source.split(expression).length!==2)throw Error('Native '+kind+' gain anchor mismatch');
    source=source.replace(expression,expression+' * '+JSON.stringify(value));
  }
  for (const [kind, input, rule, value] of [['military','kills','militaryPointsPerNpcKill',config.militaryMultiplier],['industrial','volume','industrialPointsPerCubicMeter',config.indexMultiplier]]) {
    const original = `  return addGain(\n    solarSystemID,\n    "${kind}",\n    ${input} * INDEX_RULES.${rule} * getGainMultiplier() * ${JSON.stringify(value)},\n  );`;
    if(source.split(original).length!==2) throw Error('Native gain observation anchor mismatch '+kind);
    source=source.replace(original,`  const nativeGain = ${input} * INDEX_RULES.${rule} * getGainMultiplier();
  const points = nativeGain * ${JSON.stringify(value)};
  const accepted = addGain(solarSystemID, "${kind}", points);
  if (globalThis.__nullsecUpgrades.observing()) globalThis.__nullsecUpgrades.observe("index.gain", {systemID:solarSystemID,kind:"${kind}",input:${input},nativeGain,multiplier:${JSON.stringify(value)},points,accepted});
  return accepted;`);
  }
  const anchor='    if (!next) continue;\n    entry.military -= military;';
  if(source.split(anchor).length!==2) throw Error('Native settlement observation anchor mismatch');
  source=source.replace(anchor,`    if (!next) continue;
    if (globalThis.__nullsecUpgrades.observing()) globalThis.__nullsecUpgrades.observe("index.settled", {systemID,military,industrial,before:current,after:next.devIndices});
    entry.military -= military;`);
  const decayStart='    const loss = days * decayPerDay;\n    state.upsertSystemState(system.solarSystemID, {';
  const decayEnd='    }, { suppressStructureSync: true });\n    systems += 1;';
  if(source.split(decayStart).length!==2||source.split(decayEnd).length!==2)throw Error('Native decay observation anchor mismatch');
  source=source.replace(decayStart,'    const loss = days * decayPerDay;\n    const nullsecDecayResult = state.upsertSystemState(system.solarSystemID, {').replace(decayEnd,`    }, { suppressStructureSync: true });
    if (globalThis.__nullsecUpgrades.observing()) globalThis.__nullsecUpgrades.observe("index.decay", {systemID:system.solarSystemID,days,decayPerDay,loss,before:current,after:nullsecDecayResult?.devIndices});
    systems += 1;`);
  return source;
}
module.exports={patchNativeIndexPolicy};
