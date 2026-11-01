import type { GameMap } from "../types";
import { acasa } from "./acasa";
import { casa } from "./casa";
import { padure } from "./padure";
import { restaurant } from "./restaurant";
import { scoala } from "./scoala";

// ordinea de pe ecranul de alegere; id-ul e si slug-ul capitolului din baza de date
export const MAPS: GameMap[] = [casa, acasa, scoala, padure, restaurant];

export const mapById = (id: string | null | undefined) => MAPS.find((m) => m.id === id) ?? MAPS[0];
