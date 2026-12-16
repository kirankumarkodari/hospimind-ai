import { fixedClock, systemClock } from '@hospimind/domain';
import { isMock } from './apiMode';

/** The only source of "now" in the web app. Sample data is frozen on one morning. */
export const clock = isMock ? fixedClock() : systemClock;
