export const EASE_CUBIC = [0.77, 0, 0.175, 1] as const;
export const EASE_OUT = [0.23, 1, 0.32, 1] as const;

export const DURATION = {
  swap: 0.16,
  disclosure: 0.22,
} as const;

export const SPRING_SNAPPY = {
  type: "spring",
  stiffness: 420,
  damping: 38,
  mass: 0.6,
} as const;

export const SPRING_SMOOTH = {
  type: "spring",
  stiffness: 220,
  damping: 30,
  mass: 0.5,
} as const;
