/**
 * Routes drawn over the territory map (see TerritoryMap.tsx).
 *
 * Points live in the render's own pixel space, 2400 × 1344 — the space the map
 * image was exported in, so a point measured on the image can be typed in here
 * as is. The overlay is an SVG scaled to the image, so the lines follow it at
 * every screen size and inside the mobile pinch-zoom.
 *
 * To change a route — roadworks, a closed path, a new entrance — edit the
 * points below. Nothing is baked into the image any more.
 *
 * Easier still: open originals/unused-code/tools/route-editor.html (local only) in a browser, drag the points
 * on the map itself, press «Получить код» and paste the two blocks back here.
 *
 * CAR_ROUTES  — solid red: the drive in and the roads on site.
 * WALK_ROUTES — dotted yellow: the walk from the metro and the paths on site.
 * `fade: true` lets a route dissolve towards its first point, which is how the
 * avenue reads as running off into the distance.
 */

export interface Route {
  /** Short name, for finding the right line when editing. */
  id: string;
  points: [number, number][];
  /** Fade out towards the first point (used for the road into the distance). */
  fade?: boolean;
}

export const MAP_W = 2400;
export const MAP_H = 1344;

export const CAR_ROUTES: Route[] = [
  { id: 'territory-loop', points: [[2285, 1225], [2277, 1185], [2252, 1154], [1625, 1002], [1429, 957], [1241, 914], [1208, 915], [1181, 931], [1088, 1027], [1043, 1039], [1006, 1031], [867, 1003], [232, 874], [174, 860], [167, 828], [198, 805], [363, 724], [397, 715], [432, 716], [600, 752], [781, 795], [909, 824], [956, 835], [1080, 864], [1392, 933], [2243, 1131], [2275, 1114], [2294, 1054]] },
  { id: 'anm-entrance', points: [[2327, 538], [2303, 583], [1835, 536], [1798, 557], [1730, 674], [1749, 692], [1823, 704], [2100, 739], [2291, 767], [2308, 828]] },
  { id: 'avenue', fade: true, points: [[2398, 107], [2339, 124], [2305, 148], [2326, 319], [2330, 470], [2322, 640], [2311, 804], [2300, 950], [2291, 1103], [2286, 1261], [2277, 1344]] },
];

export const WALK_ROUTES: Route[] = [
  { id: 'from-metro', points: [[2400, 408], [2340, 418], [2290, 450], [2278, 600], [2270, 720], [2264, 843], [2250, 980], [2236, 1090], [2224, 1143], [2210, 1230], [2200, 1336]] },
  { id: 'anm-entrance', points: [[2277, 599], [2105, 590], [1912, 607], [1836, 609], [1689, 630], [1676, 646], [1669, 689], [1585, 810], [1627, 846], [1624, 893], [1593, 959]] },
  { id: 'through-territory', points: [[342, 678], [535, 726], [796, 785], [997, 832], [1100, 857], [1200, 878], [1260, 890], [1400, 920], [1462, 933], [1604, 964], [1693, 981], [1770, 1000], [1880, 1025], [2010, 1055], [2121, 1078], [2236, 1103]] },
  { id: 'embankment', points: [[7, 824], [118, 781], [213, 732], [318, 687], [388, 654]] },
  { id: 'park', points: [[0, 1188], [196, 1199], [443, 1208], [619, 1213], [833, 1213], [984, 1208], [1067, 1240], [1154, 1239], [1206, 1255], [1204, 1302], [1171, 1351]] },
  { id: 'walk-6', points: [[851, 1343], [975, 1269], [1055, 1233]] },
];
