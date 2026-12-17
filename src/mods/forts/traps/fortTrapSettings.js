// @ts-check
// Ported from Bunnyfall (Killbow/bunnyfall, AGPL-3.0) by the dff-bunnyfall kit. Fort traps need Bunnyfall's Dungeon
// Systems mod, which Daggerfall Forever does not have, so every trap group stays off and forts are built without them.
import { NO_TRAPS } from './fortTrapLaw.js';

export const fortTrapsBase = () => false;
/** @returns {{ ambush: boolean, gimmicks: boolean, secondWays: boolean, entrances: boolean, ladders: boolean }} */
export function fortTrapFlags() { return { ...NO_TRAPS }; }
export const anyFortTraps = () => false;
