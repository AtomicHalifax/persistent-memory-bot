import { list } from "~/server/api/routers/chat/list";
import { markRead } from "~/server/api/routers/chat/mark-read";
import { remove } from "~/server/api/routers/chat/remove";
import { rename } from "~/server/api/routers/chat/rename";
import { stop } from "~/server/api/routers/chat/stop";
import { createTRPCRouter } from "~/server/api/trpc";

export const chatRouter = createTRPCRouter({
  list,
  markRead,
  rename,
  remove,
  stop,
});
