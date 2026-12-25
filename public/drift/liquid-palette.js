// Surface and horizon use the shader's display RGB. Fog uses Three.js sRGB hex.
const ocean = { surface: [.05,.52,.79], horizon: [.51,.76,.92], fog: 0x106785 }
const methane = { surface: [.49,.34,.045], horizon: [.79,.60,.18], fog: 0x514010 }
const protoMars = { surface: [.14,.39,.36], horizon: [.51,.69,.59], fog: 0x184541 }

export function liquidPalette(field) {
  if (field.methane) return methane
  return field.earth || field.oceanWorld ? ocean : protoMars
}
