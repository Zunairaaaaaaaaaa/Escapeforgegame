// Lights Out solver: which cells to press so every light ends off.
// Pressing cell j flips j and its up/down/left/right neighbours, so this is a linear system
// over GF(2): for every cell i,  sum(x_j over j that affect i) = on[i]  (mod 2).
export function solveLights(on, n) {
  const N = n * n
  const rows = []
  for (let i = 0; i < N; i++) {
    const r = Array(N + 1).fill(0)
    const ri = Math.floor(i / n), ci = i % n
    for (const [dr, dc] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const rr = ri + dr, cc = ci + dc
      if (rr >= 0 && rr < n && cc >= 0 && cc < n) r[rr * n + cc] = 1
    }
    r[N] = on[i] ? 1 : 0
    rows.push(r)
  }
  const pivotCol = []
  let row = 0
  for (let col = 0; col < N && row < N; col++) {
    const p = rows.findIndex((r, k) => k >= row && r[col])
    if (p < 0) continue
    ;[rows[row], rows[p]] = [rows[p], rows[row]]
    for (let k = 0; k < N; k++) if (k !== row && rows[k][col]) for (let c = col; c <= N; c++) rows[k][c] ^= rows[row][c]
    pivotCol[row] = col
    row++
  }
  for (let k = row; k < N; k++) if (rows[k][N]) return null // no solution
  const presses = Array(N).fill(false)
  for (let k = 0; k < row; k++) presses[pivotCol[k]] = !!rows[k][N] // free variables stay 0
  return presses
}
