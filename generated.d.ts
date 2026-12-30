// plik powstaje przed budowaniem (scripts/wagi-zdjec.mjs), poza git
declare module '@/generated/wagi.json' {
    const wagi: Record<string, number>
    export default wagi
}
