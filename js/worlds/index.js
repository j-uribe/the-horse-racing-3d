import classic from "./classic.js";
import xmas from "./xmas.js";
import desert from "./desert.js";
import moon from "./moon.js";
import neon from "./neon.js";
import ocean from "./ocean.js";
import volcano from "./volcano.js";
import candy from "./candy.js";

export const WORLDS = Object.fromEntries([classic, xmas, desert, moon, neon, ocean, volcano, candy].map((w) => [w.key, w]));
