# FlowZone manual test guide

The app is running locally at [http://localhost:3000](http://localhost:3000).

## Get started

1. Sign in with an allowed Google account.
2. On **Today**, press **Add**, type `Email Alex tomorrow`, and tap **Tomorrow**.
3. Open **Inbox** and find the task. Open it to edit details, add a step, or mark it complete.

## Things to try

- Press **Add** on Today, type a task and tap **Today**. Press **Start** and try the timer and “park a thought” option.
- Create a **Project**, then add or group tasks under it.
- Write a **Journal** entry and link it to a task. An old `/notes` address should open the Journal.
- On a phone, open **Projects** from the top of **Inbox**.
- In **Quit**, start a plan, answer the check-in, ride out an urge, and write down a slip. The total should never drop. Pick your country in **Urgent help**.
- In **Settings**, switch between light and dark themes and review accessibility and privacy options.
- In **Settings → AI**, choose **Continue with ChatGPT** and approve FlowZone's requested plan access in ChatGPT. Return to FlowZone, enable **Tasks and chat**, then try the assistant. This uses your ChatGPT plan allowance and follows its limits; it does not require an API key.
- Try the app at a narrow mobile width and with keyboard navigation (Tab, Enter, and Escape).
- After Today has loaded once, a database outage should leave its last saved copy visible as read-only.

## Notes

- AI and notifications are optional; they may be unavailable unless configured.
- ChatGPT plan sign-in is for a local FlowZone instance. Disconnect it in **Settings → AI**; to revoke the app's ChatGPT permission too, use your ChatGPT account's connected apps/settings.
- If Settings shows **This page is taking a pause**, restart `npm run dev`, then hard-refresh with **Ctrl+Shift+R**. If it returns, copy the first real error from the browser console or app terminal; never share callback URLs, codes, or tokens.
- This local app uses the database and sign-in settings in `.env.local`. Treat anything you add as real account data.
- To stop the app, press **Ctrl+C** in the terminal running `npm run dev`.
