import { caesar } from "./caesar";
import type { AlgorithmRef, CipherAlgorithm } from "./types";

const registry = new Map<string, CipherAlgorithm<any>>();

export function registerAlgorithm(algo: CipherAlgorithm<any>): void {
  registry.set(algo.id, algo);
}

export function getAlgorithm(id: string): CipherAlgorithm<any> {
  const algo = registry.get(id);
  if (!algo) throw new Error(`Algorithme inconnu : ${id}`);
  return algo;
}

export function encryptWith(ref: AlgorithmRef, plaintext: string): string {
  return getAlgorithm(ref.id).encrypt(plaintext, ref.params);
}

export function decryptWith(ref: AlgorithmRef, ciphertext: string): string {
  return getAlgorithm(ref.id).decrypt(ciphertext, ref.params);
}

registerAlgorithm(caesar);
