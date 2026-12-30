import "server-only";
import type { ChannelModule } from "~/modules/channels/types";
import { slackChannel } from "~/modules/channels/slack/channel";

export const channelModules: readonly ChannelModule[] = [slackChannel];
