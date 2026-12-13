# Your Docket with Siri (Apple Shortcuts)

Your Docket has a private web address that answers in plain words. Apple Shortcuts can open it and Siri can speak the answer. You need three shortcuts: one to hear what is next, one to tick the top task and one to add a task.

## 1. Get your private address

1. On the site, open **People** and tap your own card.
2. In the row of buttons at the bottom of your card, tap **Private address for Siri**.
3. Your address appears under the card. Press and hold it, then tap **Copy**.

Tap **Private address for Siri** again to hide it. The address is yours alone. Anyone who has it can read your Docket and change it, so don't send it to anyone. It ends in `?docket=` followed by a long code. Below it is written as `YOUR-ADDRESS`.

Each shortcut below is built in the **Shortcuts** app on iOS 18. Reading uses the address as it is. Ticking and adding send it a form (a POST); simply opening the address never changes anything.

## 2. "What's next" (hear the next three)

1. Open **Shortcuts**, then tap **+** at the top right.
2. Tap **Search Actions**, type `Get Contents of URL`, and tap it.
3. Tap the blue **URL** in the action, paste `YOUR-ADDRESS`, then tap **Done** on the keyboard.
4. Tap **Search Actions**, type `Speak Text`, and tap it. It speaks **Contents of URL** on its own.
5. Tap the name at the top, tap **Rename**, type `What's next`, and tap **Done**.

Say "Hey Siri, what's next". Siri reads the next three tasks in the order the site shows them, then how long everything due now takes, for example: "Next: Water the plants, then Pay the cleaner, then Post the parcel. All 3 due now take about 35 minutes." Ticked tasks are left out.

To hear a single task's own lines (a prayer, or a reading task's notes), use `YOUR-ADDRESS&do=read&what=Wisdom` as the URL instead.

## 3. "Tick it" (tick the top task)

1. Tap **+** to make a new shortcut. Add **Get Contents of URL** and paste `YOUR-ADDRESS` into **URL**, as above.
2. Tap the **>** arrow on that action to show more.
3. Tap **Method** and choose **POST**.
4. Tap **Request Body** and choose **Form**.
5. Tap **Add new field**, choose **Text**. Type `do` as the key and `tick` as the value.
6. Add **Speak Text**.
7. Rename the shortcut `Tick it`.

Say "Hey Siri, tick it". The first task of "What's next" is ticked as a tap on the site ticks it (a repeating task only for the time due now), and Siri says "Done:" and its name.

## 4. "Add a task"

1. Tap **+** to make a new shortcut. Search for `Dictate Text` and tap it.
2. Add **Get Contents of URL** and paste `YOUR-ADDRESS` into **URL**.
3. Tap the **>** arrow on it. Set **Method** to **POST** and **Request Body** to **Form**.
4. Tap **Add new field**, choose **Text**. Type `do` as the key and `add` as the value.
5. Tap **Add new field** again, choose **Text**. Type `words` as the key. Tap the value box, then tap **Dictated Text** in the bar above the keyboard.
6. Add **Speak Text**.
7. Rename the shortcut `Add a task`.

Say "Hey Siri, add a task", then the task, for example "Car: book the service". It is saved as a task added on the site is: made by you and shared with you, with no date. "Car" becomes its category and the title is "book the service". Siri says "Added" and its title.

## Ticking a task by its name

As "Tick it", but with two form fields: `do` set to `done`, and `what` set to **Dictated Text** (add **Dictate Text** first). Only tasks due now or today count. If two tasks have the same name, or no task has it, Siri says so and nothing is ticked.

## A new address

If the address has got out, open your card, tap **Private address for Siri**, then tap **Make a new address** under it. The old address stops working at once and says "That is not your docket address." Paste the new one into your three shortcuts.
