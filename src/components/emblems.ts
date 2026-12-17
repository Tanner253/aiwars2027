// Original lab insignia in a 32×32 view box. Used both in the SVG badges and
// on the enamel face of the 3D coins so both surfaces use the same artwork.
export type Inlay = { path: string; rotation?: number; color?: string; stroke?: number };

export const emblems: Record<string, Inlay[]> = {
  OAI: Array.from({length:5},(_,i)=>({
    path:"M11 7.7a5 5 0 0 1 10 0v7a5 5 0 0 1-10 0z", rotation:i*72, stroke:2.2,
  })),
  ANT: [{ path:"M1 26 11 6h5L8 26zm11 0 6-13 6 13zm6-20h5l9 20h-5z" }],
  GOO: [
    ...["#ff735c","#ffd34a","#44cf89","#4489ff"].map((color,i)=>({
      path:"M15 2A14 14 0 0 0 2 15H9A7 7 0 0 1 15 9Z", color, rotation:90*i,
    })),
    { path:"M12 16a4 4 0 1 0 8 0 4 4 0 1 0-8 0", color:"#4489ff" },
  ],
  META: [{ path:"M2 8q3-5 9 0l5 5 5-5q6-5 9 0v16q-3 5-9 0l-5-5-5 5q-6 5-9 0z" }],
  XAI: [{ path:"M3 27 22 5h7L10 27zm0-22h7l5 6-4 4zm14 16 4-5 8 11h-7z" }],
};
