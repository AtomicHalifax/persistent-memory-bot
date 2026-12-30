import "server-only";
import { z } from "zod";
import { Prisma, type PrismaClient } from "~/generated/prisma/client";
import { recallWords } from "~/server/memory/_utils/recall-words";

const maxResults = 5;
const maxTextLength = 500;

const recalledRow = z.object({
  id: z.string(),
  role: z.string(),
  text: z.string(),
  at: z.date(),
  reply: z.string().nullable(),
});

export type RecalledMessage = z.infer<typeof recalledRow>;

/**
 * Finds messages anywhere in a bot's chat, best match first; docs/HOW-IT-WORKS.md says how they rank. A person's
 * message comes with the reply after it, which often holds the answer. `minShare` drops matches with too few words.
 */
export const recallMessages = async (
  db: PrismaClient,
  input: {
    threadId: string;
    query: string;
    after?: Date;
    before?: Date;
    excludeIds?: string[];
    minShare?: number;
  },
): Promise<RecalledMessage[]> => {
  const words = recallWords(input.query);
  const byDateOnly = words.length === 0;
  if (byDateOnly && input.after === undefined && input.before === undefined)
    return [];
  const searchable = Prisma.sql`"threadId" = ${input.threadId}
    AND id <> ALL(${input.excludeIds ?? []}::text[])
    AND metadata->>'forgotten' IS NULL
    AND "createdAt" >= ${input.after ?? new Date(0)}
    AND "createdAt" < ${input.before ?? new Date("9999-01-01")}`;
  const scored = byDateOnly
    ? Prisma.sql`SELECT id, 0::float8 AS score FROM "Message" WHERE ${searchable}`
    : Prisma.sql`
      SELECT id, sum(weight) AS score FROM matches JOIN rarity USING (word)
      GROUP BY id HAVING count(*) >= (SELECT count(*) FROM wanted) * ${input.minShare ?? 0}::float8`;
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
      SELECT word, ln(1 + (SELECT count(DISTINCT id) FROM matches)::float8 / count(*)) AS weight
      FROM matches GROUP BY word
    ), scored AS (${scored}
    ), best AS (
      SELECT message.id, role, parts, "createdAt", score
      FROM scored JOIN "Message" AS message USING (id)
      ORDER BY score DESC, "createdAt" DESC LIMIT ${maxResults}
    )
    SELECT best.id, best.role, best."createdAt" AS at,
      left(message_words(best.parts), ${maxTextLength}) AS text,
      left(message_words(next.parts), ${maxTextLength}) AS reply
    FROM best LEFT JOIN LATERAL (
      SELECT parts FROM "Message"
      WHERE best.role = 'user' AND "threadId" = ${input.threadId} AND "createdAt" > best."createdAt"
        AND role = 'assistant' AND metadata->>'forgotten' IS NULL
      ORDER BY "createdAt" LIMIT 1
    ) AS next ON true
    ORDER BY best.score DESC, best."createdAt" DESC`;
  return z.array(recalledRow).parse(rows);
};
