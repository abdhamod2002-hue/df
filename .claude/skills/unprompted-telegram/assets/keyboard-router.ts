import type { Bot, Context } from "grammy";

type Handler = (ctx: Context, action: string, rest: string[]) => Promise<void>;

const PAGE_SIZE = 6;

function clampPage(page: number, total: number) {
  const last = Math.max(0, Math.ceil(total / PAGE_SIZE) - 1);
  return Math.min(Math.max(0, page), last);
}

function menuKeyboard() {
  return {
    inline_keyboard: [
      [
        { text: "Rooms", callback_data: "menu:rooms" },
        { text: "My orders", callback_data: "orders:list:0" },
        { text: "Help", callback_data: "menu:help" }
      ],
      [{ text: "Home", callback_data: "menu:home" }]
    ]
  };
}

function ordersKeyboard(page: number, total: number) {
  const safe = clampPage(page, total);
  const last = Math.max(0, Math.ceil(total / PAGE_SIZE) - 1);
  return {
    inline_keyboard: [
      [
        { text: "Prev", callback_data: `orders:list:${Math.max(0, safe - 1)}` },
        { text: `${safe + 1} / ${last + 1}`, callback_data: "orders:noop" },
        { text: "Next", callback_data: `orders:list:${Math.min(last, safe + 1)}` }
      ],
      [{ text: "Home", callback_data: "menu:home" }]
    ]
  };
}

async function editOrReply(ctx: Context, text: string, keyboard: unknown) {
  try {
    await ctx.editMessageText(text, { reply_markup: keyboard });
  } catch {
    await ctx.reply(text, { reply_markup: keyboard });
  }
}

const routes: Record<string, Handler> = {
  menu: async (ctx, action) => {
    if (action === "home") {
      await editOrReply(ctx, "Studio room. Pick a slot to start.", menuKeyboard());
      return;
    }
    if (action === "help") {
      await editOrReply(ctx, "Tap a slot to hold it for ten minutes.", menuKeyboard());
      return;
    }
    await editOrReply(ctx, "Choose a room.", menuKeyboard());
  },
  orders: async (ctx, action, rest) => {
    if (action === "noop") return;
    const page = Number.parseInt(rest[0] ?? "0", 10);
    const total = 3;
    const safe = clampPage(Number.isNaN(page) ? 0 : page, total);
    await editOrReply(ctx, `Page ${safe + 1} of ${Math.max(1, Math.ceil(total / PAGE_SIZE))}.`, ordersKeyboard(safe, total));
  },
  pay: async (ctx, action, rest) => {
    if (action === "start") {
      const slot = rest[0] ?? "missing";
      await editOrReply(ctx, `Confirm the deposit for slot ${slot}.`, {
        inline_keyboard: [
          [
            { text: "Confirm 40 Stars", callback_data: `pay:check:${slot}` },
            { text: "Back", callback_data: "menu:rooms" }
          ]
        ]
      });
      return;
    }
    await editOrReply(ctx, "Receipt sent. The slot is yours.", menuKeyboard());
  }
};

export function registerRouter(bot: Bot) {
  bot.on("callback_query:data", async (ctx) => {
    await ctx.answerCallbackQuery();

    const [namespace, action = "", ...rest] = ctx.callbackQuery.data.split(":");
    const handler = routes[namespace];

    if (!handler) {
      await ctx.answerCallbackQuery({ text: "That button expired. Reopen from the menu." });
      return;
    }

    try {
      await handler(ctx as Context, action, rest);
    } catch {
      await ctx.reply("That action failed. Nothing was charged. Try again from the menu.");
    }
  });
}
