import { AppLogo } from "~/app/_components/connections/app-logo";
import {
  IconCircleCheck,
  IconLock,
  IconPlus,
  IconSearch,
} from "~/design-system/icons";

const gmail = (
  <AppLogo name="Gmail" logoUrl="https://logos.composio.dev/api/gmail" />
);

const ring =
  "flex items-center justify-center rounded-control bg-action text-on-action ring-4 ring-action-wash";

/** The steps of connecting an app, each with a small picture of the screen it happens on. */
export const connectGuideSteps = [
  {
    title: "Pick an app",
    text: "Search for it below, then press +.",
    picture: (
      <div className="flex w-full flex-col gap-2">
        <div className="flex items-center gap-2 rounded-control border border-line bg-surface px-2.5 py-1.5 text-label text-ink [&_svg]:size-4 [&_svg]:text-ink-tertiary">
          <IconSearch />
          Gmail
        </div>
        <div className="flex items-center gap-2.5 rounded-box border border-line bg-surface p-2.5">
          {gmail}
          <span className="flex-1 text-label font-medium text-ink">Gmail</span>
          <span className={`${ring} size-7 [&_svg]:size-4`}>
            <IconPlus />
          </span>
        </div>
      </div>
    ),
  },
  {
    title: "Sign in on its page",
    text: "The app's own sign-in opens. Your password never comes to us.",
    picture: (
      <div className="w-full overflow-hidden rounded-box border border-line bg-surface">
        <div className="flex items-center gap-1.5 border-b border-line bg-sunken px-2.5 py-1.5 text-caption text-ink-secondary [&_svg]:size-3">
          <IconLock />
          accounts.google.com
        </div>
        <div className="flex flex-col items-center gap-2 p-3">
          <span className="text-caption text-ink-secondary">
            Allow access to your email?
          </span>
          <span className={`${ring} px-4 py-1 text-label`}>Allow</span>
        </div>
      </div>
    ),
  },
  {
    title: "Come back here",
    text: "It now shows under Connected. Remove it whenever you like.",
    picture: (
      <div className="flex w-full flex-col gap-2 rounded-box border border-line bg-surface p-2.5">
        <div className="flex items-center gap-2.5">
          {gmail}
          <span className="text-label font-medium text-ink">Gmail</span>
        </div>
        <div className="flex items-center gap-1.5 rounded-inner border border-positive-line bg-positive-wash px-2 py-1 text-caption text-positive-ink [&_svg]:size-3.5">
          <IconCircleCheck />
          you@gmail.com
        </div>
      </div>
    ),
  },
  {
    title: "Just ask",
    text: "In any chat, in plain words. It opens the right app itself.",
    picture: (
      <div className="flex w-full flex-col gap-2 text-caption">
        <span className="self-end rounded-bubble bg-action px-3 py-1.5 text-on-action">
          Any important email today?
        </span>
        <span className="self-start rounded-bubble bg-bubble-bot px-3 py-1.5 text-ink ring-1 ring-line">
          Two. Your internship reply came in.
        </span>
      </div>
    ),
  },
];
