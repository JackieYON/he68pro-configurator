// Lighting-only operation: no key, macro, game-mode or actuation commands.
export async function applyLightingTheme(theme, sendReport, deviceId) {
  if (!deviceId) throw Error('Connect your keyboard first.');
  const effect = structuredClone(theme?.ledEffect);
  const colors = structuredClone(theme?.customLedData);
  if (effect?.mode !== 128 || !Array.isArray(colors) || colors.length !== 128)
    throw Error('Invalid lighting preset.');
  const fields = ['mode','red','green','blue','driverSetting','secondaryRed',
    'secondaryGreen','secondaryBlue','colorMode','brightness','speed','direction',
    'effectModeType','checkCodeL','checkCodeH'];
  for (const field of fields)
    if (!Number.isInteger(effect[field]) || effect[field] < 0 || effect[field] > 255)
      throw Error('Invalid lighting effect value.');
  for (const [i, color] of colors.entries())
    if (color.ledId !== i || ['red','green','blue'].some(key =>
      !Number.isInteger(color[key]) || color[key] < 0 || color[key] > 255))
      throw Error('Invalid per-key color table.');
  if (await sendReport('setLEDEffect', deviceId, effect) !== true)
    throw Error('Could not select custom lighting mode.');
  if (await sendReport('setCustomLEDData', deviceId, colors) !== true)
    throw Error('Could not finish writing the lighting colors.');
  return {effect, colors};
}
