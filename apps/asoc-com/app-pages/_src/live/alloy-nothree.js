// Alloy's document model imports two names from three for its sketch tools, which this piece never calls.
export class Vector2 { constructor(x = 0, y = 0) { this.x = x; this.y = y; } }
export const ShapeUtils = { triangulateShape() { throw new Error('sketch tools are not in this piece'); } };
