// Stands in for the one call Alloy's cell pattern makes to d3-delaunay: the Voronoi cell of point i, clipped to a box.
// A cell is the box cut by the perpendicular bisector to every other point, which is the same polygon by definition.
export class Delaunay {
  constructor(p) { this.p = p; }
  static from(p) { return new Delaunay(p); }
  voronoi([x0, y0, x1, y1]) {
    const p = this.p;
    return { cellPolygon(i) {
      let poly = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; const a = p[i];
      for (let j = 0; j < p.length && poly.length; j++) {
        if (j === i) continue; const b = p[j], nx = b[0] - a[0], ny = b[1] - a[1], c = (b[0] * b[0] + b[1] * b[1] - a[0] * a[0] - a[1] * a[1]) / 2, out = [];
        for (let k = 0; k < poly.length; k++) { const u = poly[k], v = poly[(k + 1) % poly.length], du = nx * u[0] + ny * u[1] - c, dv = nx * v[0] + ny * v[1] - c; if (du <= 0) out.push(u); if ((du <= 0) !== (dv <= 0)) { const t = du / (du - dv); out.push([u[0] + (v[0] - u[0]) * t, u[1] + (v[1] - u[1]) * t]); } }
        poly = out;
      }
      return poly.length >= 3 ? [...poly, poly[0]] : null;
    } };
  }
}
