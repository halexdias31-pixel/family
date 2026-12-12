# Your Docket with Siri (Apple Shortcuts)

Your Docket has a private web address that answers in plain words. Apple Shortcuts can open it and Siri can speak the answer. You need three shortcuts: one to hear what is next, one to add a task and one to mark a task done.

## 1. Get your private address

1. On the site, open **People** and tap your own card.
2. In the row of buttons at the bottom of your card, tap **Private address for Siri**.
3. Your address appears under the card. Press and hold it, then tap **Copy**.

Tap **Private address for Siri** again to hide it. The address is yours alone. Anyone who has it can read your Docket and change it, so don't send it to anyone. It ends in `?docket=` followed by a long code. Below it is written as `YOUR-ADDRESS`.

## 2. "What's next" (read your Docket)

1. Open the **Shortcuts** app and tap **+**.
2. Add the action **Get Contents of URL**. In the URL box, paste `YOUR-ADDRESS`.
3. Add the action **Speak Text**. It speaks the output of the step before (the Contents of URL).
4. Name the shortcut **What's next**.

To use it, say "Hey Siri, what's next". Siri reads out the task due now and how many are left.

To hear a single task's own lines (a prayer, or a reading task's notes), use `YOUR-ADDRESS&do=read&what=Wisdom` instead. Leave out `&what=…` to hear what is due now.

## 3. "Add to Docket"

1. Make a new shortcut and add **Ask for Input**. Set its prompt to *What should I add?*
2. Add **Get Contents of URL**. In the URL box, type `YOUR-ADDRESS&do=add&what=`. Then tap the end of the box and insert the **Provided Input** variable.
3. Add **Speak Text**.
4. Name it **Add to Docket**.

Say "Hey Siri, add to Docket" and then the task, for example "Car: book the service". The task is saved like a task added on the site: "Car" becomes its category and the title is "book the service". The new task has no date or tick.

## 4. "Done" (mark a task done)

1. Make a new shortcut and add **Ask for Input**. Set its prompt to *Which one is done?*
2. Add **Get Contents of URL**. In the URL box, type `YOUR-ADDRESS&do=done&what=`. Then insert the **Provided Input** variable at the end.
3. Add **Speak Text**.
4. Name it **Done**.

Say "Hey Siri, done", then the task's name. Capitals and spaces don't matter. Only tasks due now or today count. The site's own tick is recorded, and for a lesson that is today's lesson. If two tasks have the same name, or no task has it, Siri tells you so and nothing is ticked.

## A new address

If the address has got out, open your card, tap **Private address for Siri**, then tap **Make a new address** under it. The old address stops working at once and says "That is not your docket address." Paste the new one into your three shortcuts.
