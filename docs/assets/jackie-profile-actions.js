const canonical = value => JSON.stringify(value, (_, item) =>
  item && typeof item === 'object' && !Array.isArray(item)
    ? Object.fromEntries(Object.keys(item).sort().map(key => [key,item[key]])) : item);

export function matchesJackiePreset(candidate, preset) {
  const name = `Jackie - ${preset.profileName.replace(/^Jackie - /,'')}`;
  return (candidate.profileName === name || candidate.profileName?.startsWith(name + ' (')) &&
    Object.keys(preset).filter(key => key !== 'profileName').every(key =>
      canonical(candidate[key]) === canonical(preset[key]));
}

export async function runJackieAction(data, useNow, api) {
  if (useNow && !await api.saveCurrent())
    throw Error('Could not save your current profile. Nothing applied.');
  const library = useNow ? await api.readLibrary() : null;
  let index = library?.profileList.findIndex(profile => matchesJackiePreset(profile,data.profile)) ?? -1;
  if (index < 0) {
    const result = await api.importFile(data);
    if (!result?.success || !Number.isInteger(result.profileIndex))
      throw Error(result?.error || 'Import failed.');
    index = result.profileIndex;
  }
  if (useNow) {
    let success = false;
    api.notify({type:'start',index});
    try {
      success = await api.applyProfile(index) === true;
      if (!success) throw Error('Profile was imported, but applying it to the keyboard failed.');
    } finally { api.notify({type:'finish',index,success}); }
  }
  return index;
}
