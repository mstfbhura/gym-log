// Muscle map shapes (left side; the right side is mirrored) and badge icons,
// ported from the original FITCORE app.

export const SHAPES: Record<"front" | "back", Record<string, string>> = {
  front: {
    "shoulders": "M76 70Q58 68 52 90Q56 100 64 98Q66 84 76 76Z",
    "chest": "M98 74L80 74Q68 80 70 96Q76 110 98 108Z",
    "biceps": "M52 100Q46 118 48 136Q56 140 62 134Q66 116 64 100Q58 98 52 100Z",
    "forearms": "M47 140Q40 162 40 186Q46 190 52 186Q58 164 61 140Q54 136 47 140Z",
    "obliques": "M84 112Q74 114 74 130Q76 156 86 176L86 112Z",
    "quads": "M97 206Q80 204 74 216Q68 250 76 290Q86 296 94 290Q99 250 98 210Z",
    "calves": "M76 306Q70 330 74 368Q80 373 86 368Q92 336 90 306Q84 302 76 306Z",
  },
  back: {
    "rear delts": "M74 74Q58 70 52 92Q58 100 66 96Q68 84 78 78Z",
    "lats": "M76 84Q66 104 72 132Q80 152 94 162L96 146Q84 128 82 112Z",
    "upper back": "M98 98L90 80L81 82Q80 100 86 114L98 120Z",
    "lower back": "M98 124L90 122Q88 146 94 172L98 172Z",
    "triceps": "M52 100Q46 118 48 136Q56 140 62 134Q66 116 64 100Q58 98 52 100Z",
    "forearms": "M47 140Q40 162 40 186Q46 190 52 186Q58 164 61 140Q54 136 47 140Z",
    "glutes": "M98 180Q80 176 74 190Q72 210 82 218Q94 220 98 210Z",
    "hamstrings": "M96 224Q80 222 74 232Q70 260 78 290Q88 294 94 288Q98 256 98 228Z",
    "calves": "M76 302Q66 324 72 350Q80 358 88 350Q94 324 90 302Q84 298 76 302Z",
  },
};

export const ICONS: Record<string, string> = {
  dumb: "M3 9v6M6 6v12M18 6v12M21 9v6M6 12h12",
  cal: "M4 6h16v14H4zM4 10h16M8 3v5M16 3v5",
  flame: "M12 3c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5 0 2 1 3 2 3 0-3-1-6 1-9.5z",
  bolt: "M13 2L4 14h7l-1 8 9-12h-7z",
  crown: "M3 8l4 4 5-7 5 7 4-4-2 11H5z",
  mount: "M3 20l6-10 4 6 3-4 5 8z",
  trophy: "M7 4h10v5a5 5 0 0 1-10 0zM7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4M12 14v4M8 21h8",
  star: "M12 3l2.8 5.8 6.2.9-4.5 4.4 1 6.3-5.5-2.9-5.5 2.9 1-6.3L3 9.7l6.2-.9z",
  target: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z",
  drop: "M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z",
  cam: "M4 8h3l2-3h6l2 3h3v11H4zM12 11a3 3 0 1 0 0 6 3 3 0 0 0 0-6z",
  chat: "M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z",
};
