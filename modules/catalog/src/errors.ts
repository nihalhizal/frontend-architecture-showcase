/** Thrown on purpose by the crash demo flag; the shell's module boundary must contain it. */
export class SimulatedCatalogCrash extends Error {
  override readonly name = 'SimulatedCatalogCrash';
}
