import "server-only";
import { z } from "zod";
import { Prisma, type PrismaClient } from "~/generated/prisma/client";
import { rankMoments } from "~/server/memory/_utils/rank-moments";
import { recallWords } from "~/server/memory/_utils/recall-words";

const maxMoments = 8;
const maxFound = 50;
const maxTextLength = 400;

const recalledMessage = z.object({
  id: z.string(),
  role: z.string(),
  text: z.string(),
  at: z.coerce.date(),
});

export type RecalledMessage = z.infer<typeof recalledMessage>;

const foundRow = z.object({
  id: z.string(),
  words: z.array(z.object({ word: z.string(), weight: z.number() })),
  window: z.array(recalledMessage),
});

/**
 * Finds the moments of all a bot's chats that fit a question, best first, each a few messages in a row.
 * docs/how-it-works.md says how they rank.
 */
export const recallMoments = async (
  db: PrismaClient,
  input: {
    botId: string;
    query: string;
    after?: Date;
    before?: Date;
    excludeIds?: string[];
  },
): Promise<RecalledMessage[][]> => {
  const words = recallWords(input.query);
  const byDateOnly = words.length === 0;
  if (byDateOnly && input.after === undefined && input.before === undefined)
    return [];
  // An array, not a join, so the indexes that start with threadId still do the work.
  const inTheseChats = Prisma.sql`"threadId" = ANY(ARRAY(SELECT id FROM "Thread" WHERE "botId" = ${input.botId}))`;
  const fits = Prisma.sql`id <> ALL(${input.excludeIds ?? []}::text[])
    AND metadata->>'forgotten' IS NULL
    AND "createdAt" >= ${input.after ?? new Date(0)}
    AND "createdAt" < ${input.before ?? new Date("9999-01-01")}`;
  const searchable = Prisma.sql`${inTheseChats} AND ${fits}`;
  // What was said around a match, in its own chat.
  const nearby = Prisma.sql`"threadId" = best."threadId" AND ${fits}`;
  const scored = byDateOnly
    ? Prisma.sql`SELECT id, 0::float8 AS score, '[]'::jsonb AS words FROM "Message" WHERE ${searchable}`
    : Prisma.sql`
      SELECT id, sum(weight) AS score, jsonb_agg(jsonb_build_object('word', word, 'weight', weight)) AS words
      FROM matches JOIN rarity USING (word)
      GROUP BY id`;
  const asMessage = Prisma.sql`jsonb_build_object('id', id, 'role', role, 'at', "createdAt" AT TIME ZONE 'UTC',
    'text', left(message_words(parts), ${maxTextLength}))`;
  const rows = await db.$queryRaw`
    WITH wanted AS MATERIALIZED (
      SELECT word, plainto_tsquery('english', word) AS term
      FROM unnest(${words}::text[]) AS word WHERE numnode(plainto_tsquery('english', word)) > 0
    ), exact AS MATERIALIZED (
      SELECT word, id FROM wanted CROSS JOIN LATERAL (
        SELECT id FROM "Message"
        WHERE to_tsvector('english', message_words(parts)) @@ wanted.term AND ${searchable}
      ) AS message
    ), similar_spelling AS MATERIALIZED (
      SELECT word, id FROM wanted CROSS JOIN LATERAL (
        SELECT id FROM "Message" WHERE message_text(parts) %> wanted.word AND ${searchable}
      ) AS message
      WHERE NOT EXISTS (SELECT 1 FROM exact WHERE exact.word = wanted.word)
    ), matches AS (
      SELECT * FROM exact UNION ALL SELECT * FROM similar_spelling
    ), rarity AS (
      SELECT word, ln(1 + (SELECT count(*) FROM "Message" WHERE ${inTheseChats})::float8 / count(*)) AS weight
      FROM matches GROUP BY word
    ), scored AS (${scored}
    ), best AS (
      SELECT message.id, "threadId", "createdAt", score, words
      FROM scored JOIN "Message" AS message USING (id)
      ORDER BY score DESC, "createdAt" DESC LIMIT ${maxFound}
    )
    SELECT best.id, best.words, near.window
    FROM best CROSS JOIN LATERAL (
      SELECT jsonb_agg(message ORDER BY at) AS window FROM (
        (SELECT "createdAt" AS at, ${asMessage} AS message FROM "Message"
          WHERE ${nearby} AND "createdAt" <= best."createdAt" AND "createdAt" > best."createdAt" - interval '6 hours'
          ORDER BY "createdAt" DESC LIMIT 3)
        UNION ALL
        (SELECT "createdAt", ${asMessage} FROM "Message"
          WHERE ${nearby} AND "createdAt" > best."createdAt" AND "createdAt" < best."createdAt" + interval '6 hours'
          ORDER BY "createdAt" LIMIT 2)
      ) AS around
    ) AS near
    ORDER BY best.score DESC, best."createdAt" DESC`;
  const found = z.array(foundRow).parse(rows);
  const messages = new Map(
    found.flatMap(({ window }) =>
      window.map((message) => [message.id, message]),
    ),
  );
  return rankMoments(
    found.map(({ window, ...message }) => ({
      ...message,
      window: window.map(({ id }) => id),
    })),
    maxMoments,
  ).map((moment) =>
    moment.flatMap((id) => {
      const message = messages.get(id);
      return message === undefined ? [] : [message];
    }),
  );
};
