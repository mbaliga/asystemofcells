// The slicing engine's door. Everything the page knows about slicing goes through slice(); nothing else in this folder
// depends on which engine it is.
export const PROOF = () => 'Look through the layers before you print. <b>No printer has run a file from this page yet.</b>'
export const SOURCE = ''
/** job: { printer, settings, models: [{ name, pos, x, y }], sample }; step(0..1, text). Resolves to { gcode, report }. */
export async function slice(job, step) {
  if (window.PRINT_PREVIEW) return window.PRINT_PREVIEW.slice(job, step)
  throw new Error('Slicing is not here yet.')
}
