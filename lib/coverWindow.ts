// Number of fixed-width cards intersecting or preceding the viewport, plus five ahead.
export function coverWindow(left: number, width: number, stride: number) {
  return Math.ceil((Math.max(0, left) + width) / stride) + 5;
}
