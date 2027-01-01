import "server-only";
import { redis } from "~/server/clients/redis";
import { db } from "~/server/db";
import { removeGoneGuests } from "~/server/guests/remove-gone-guests";
import { sendRoutineFired } from "~/server/routines/send-routine-fired";
import type { RoutineFiredMessage } from "~/server/routines/routine-fired.schema";
import { runRoutine } from "~/server/routines/run-routine";
import { tickRoutines } from "~/server/routines/tick-routines";

/** Runs every 15 minutes: starts the routines that are due, then clears out guests who have gone. */
export const tickDueRoutines = async () => {
  const now = new Date();
  await tickRoutines({ db, sendRoutineFired, now });
  await removeGoneGuests(db, now);
};

export const runFiredRoutine = (message: RoutineFiredMessage) =>
  runRoutine(message, { db, store: redis, now: new Date() });
