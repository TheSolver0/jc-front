/**
 * Contrat commun à tous les algorithmes cryptographiques du jeu.
 * La V1 n'enregistre que César ; Vigenère, substitution, etc. pourront
 * s'ajouter via le registre sans toucher aux composants.
 */
export interface CipherAlgorithm<P = unknown> {
  id: string;
  /** Nom affiché au joueur. */
  label: string;
  encrypt(plaintext: string, params: P): string;
  decrypt(ciphertext: string, params: P): string;
  /** Description de la clé telle qu'affichée dans le terminal (« Décalage : 4 »). */
  describeKey(params: P): string;
}

export interface AlgorithmRef<P = unknown> {
  id: string;
  params: P;
}
