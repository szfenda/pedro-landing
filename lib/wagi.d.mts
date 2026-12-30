/** adres → bajty; 0 = serwer nie podał rozmiaru */
export type Wagi = Record<string, number>
export function sprawdzWagi(adresy: string[], ms: number): Promise<Wagi>
