/** Mała mapka na stronie głównej (T-172): wspólne rzutowanie dla tła (scripts/grafiki) i kropek z ofertami. */
export const MAPKA = { w: 1120, h: 700 }
const Y = [54.285, 54.585]
const SPAN = ((Y[1] - Y[0]) * (MAPKA.w / MAPKA.h)) / 0.583
const X0 = 18.6 - SPAN / 2

export const naMapke = (x: number, y: number): [number, number] => [
    Math.round(((x - X0) / SPAN) * MAPKA.w),
    Math.round(((Y[1] - y) / (Y[1] - Y[0])) * MAPKA.h),
]
