export const controlScales = {
  icon: 1.1,
  content: 1.05,
} as const

export type ControlScaleVariant = keyof typeof controlScales
