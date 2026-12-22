# Your Docket with Siri (Apple Shortcuts)

Your Docket has a private web address that answers in plain words. Apple Shortcuts can open it and Siri can speak the answer. One shortcut, **Family**, is all you need: you say what you want in your own words and it does it. The three single-job shortcuts further down still work and are optional.

## 1. Get your private address

1. On the site, open **People** and tap your own card.
2. In the row of buttons at the bottom of your card, tap **Private address for Siri**.
3. Your address appears under the card. Press and hold it, then tap **Copy**.

Tap **Private address for Siri** again to hide it. The address is yours alone. Anyone who has it can read your Docket and change it, so don't send it to anyone. It ends in `?docket=` followed by a long code. Below it is written as `YOUR-ADDRESS`.

Each shortcut below is built in the **Shortcuts** app on iOS 18. Reading uses the address as it is. Ticking and adding send it a form (a POST); simply opening the address never changes anything.

## 2. The one shortcut: "Family"

Build it once in the **Shortcuts** app on iOS 18:

1. Open **Shortcuts**, then tap **+** at the top right.
2. Tap **Search Actions**, type `Dictate Text`, and tap it.
3. Tap **Search Actions**, type `Get Contents of URL`, and tap it.
4. Tap the blue **URL** in that action, paste `YOUR-ADDRESS`, then tap **Done** on the keyboard.
5. Tap the **>** arrow on that action to show more. Tap **Method** and choose **POST**. Tap **Request Body** and choose **Form**.
6. Tap **Add new field**, choose **Text**. Type `do` as the key and `ask` as the value.
7. Tap **Add new field** again, choose **Text**. Type `words` as the key. Tap the value box, then tap **Dictated Text** in the bar above the keyboard.
8. Tap **Search Actions**, type `If`, and tap it. It takes **Contents of URL** on its own.
9. Tap **Condition** and choose **begins with**. Tap **Text** and type `https://`.
10. Tap **Search Actions**, type `Open URLs`, and tap it. Drag it so it sits between **If** and **Otherwise**. It opens **Contents of URL**.
11. Tap **Search Actions**, type `Speak Text`, and tap it. Drag it so it sits between **Otherwise** and **End If**. Tap its blue text and choose **Contents of URL**.
12. Tap the name at the top, tap **Rename**, type `Family`, and tap **Done**.

Say "Hey Siri, Family". Siri listens; say what you want. It answers out loud, or for "show" opens the task's card on the site, where its full words are (a prayer's text, a reading's notes).

What you can say (your own words are fine; these are the words it listens for):

| Say | It does |
| --- | --- |
| "What are my tasks?" / "What's next?" | Says the next three due, in the site's order. No length total is said. |
| "Show me my current tasks" / "My tasks with descriptions" | Says the next three, each with its description (its notes). |
| "What's left in my 8-hourly cycle?" / "What's left this round?" | Says the repeating tasks still due now (only the 8-hourly ones if you say 8-hourly). |
| "What one-off tasks do I have?" | Says your tasks with no date and no repeat that are not yet done. |
| "Give me a push exercise" (or pull, legs, core) | Says one exercise from that task's notes (one per line). Each day it moves to the next one in the list. |
| "Show me the next task" / "Show my tasks" | Opens the top task's card on the site. |
| "Add book the car service" | Adds a one-off task, as the site's add does ("Car: book the service" puts it in the category car). |
| "Mark water the plants done" / "Water the plants done" | Ticks that task (due now or today), as a tap on the site does. |
| "Done" | Ticks the top task. |
| "Delete sort the shed" / "Delete the task about the shed" | Deletes that task (you can only delete your own). |
| "Share book the boiler with *account name*" / "Share this task with *account name*" (this task = the top one, the one "show" opens) | Adds that account to the task's people. The name must be an existing account's exact name. |

### Reading, with your place kept

Your **Bible reading** task (a chapter each round) and your **Writings** task (the works listed in its notes, one per line, a part each round) remember where you are. The place is kept as an ordinary entry on the task, so you can see it on the card.

| Say | It does |
| --- | --- |
| "Next reading" / "Give me my Bible reading" / "Give me the Fathers" | Gives the next part after your place. A Bible chapter opens on the site to read; Siri says "Genesis 3. Say done when finished." |
| "Give me Genesis 3" / "Give me Ignatius to the Romans" | Gives that part by its name. |
| "Done" (after a reading) | Keeps that part as your place and ticks the task for this round. |
| "Skip" / "I already did this" | Moves your place on one part, without ticking. |
| "I already did that, give me the next one" | Moves your place on, and gives the part after it. |
| "Go back" | Moves your place back one part. |

The Bible's chapters are in the order of the edition the site shows. A work in your Writings list that the site has no card for is said by its title and part, for example "Ignatius to the Romans, Chapter 3".

A task's name can be part of it ("mark plants done" finds "Water the plants"). If more than one task fits, Siri says up to three of them and changes nothing: say it again with more of the name. If none fits, or no account has that name, Siri says so and changes nothing. Anything else, and Siri says what it can do.

How it works: the address reads what you said by a short fixed list of phrases (backend/docket-ask.gs), no AI. Asking only works as a POST, so opening the address in a browser never changes anything.

### Other assistants

Any assistant that can send a web form can use the same address the same way: a POST to `YOUR-ADDRESS` with the fields `do` = `ask` and `words` = what you said. The answer is plain text to speak; if it starts with `https://`, open that line instead.

## Optional: three single-job shortcuts

These are the older way, one shortcut per job. They still work.

### "What's next" (hear the next three)

1. Open **Shortcuts**, then tap **+** at the top right.
2. Tap **Search Actions**, type `Get Contents of URL`, and tap it.
3. Tap the blue **URL** in the action, paste `YOUR-ADDRESS`, then tap **Done** on the keyboard.
4. Tap **Search Actions**, type `Speak Text`, and tap it. It speaks **Contents of URL** on its own.
5. Tap the name at the top, tap **Rename**, type `What's next`, and tap **Done**.

Say "Hey Siri, what's next". Siri reads the next three tasks in the order the site shows them, for example: "Next: Water the plants, then Pay the cleaner, then Post the parcel." No length total is said. Ticked tasks are left out.

To hear a single task's own lines (a prayer, or a reading task's notes), use `YOUR-ADDRESS&do=read&what=Wisdom` as the URL instead.

### "Tick it" (tick the top task)

1. Tap **+** to make a new shortcut. Add **Get Contents of URL** and paste `YOUR-ADDRESS` into **URL**, as above.
2. Tap the **>** arrow on that action to show more.
3. Tap **Method** and choose **POST**.
4. Tap **Request Body** and choose **Form**.
5. Tap **Add new field**, choose **Text**. Type `do` as the key and `tick` as the value.
6. Add **Speak Text**.
7. Rename the shortcut `Tick it`.

Say "Hey Siri, tick it". The first task of "What's next" is ticked as a tap on the site ticks it (a repeating task only for the time due now), and Siri says "Done:" and its name.

### "Add a task"

1. Tap **+** to make a new shortcut. Search for `Dictate Text` and tap it.
2. Add **Get Contents of URL** and paste `YOUR-ADDRESS` into **URL**.
3. Tap the **>** arrow on it. Set **Method** to **POST** and **Request Body** to **Form**.
4. Tap **Add new field**, choose **Text**. Type `do` as the key and `add` as the value.
5. Tap **Add new field** again, choose **Text**. Type `words` as the key. Tap the value box, then tap **Dictated Text** in the bar above the keyboard.
6. Add **Speak Text**.
7. Rename the shortcut `Add a task`.

Say "Hey Siri, add a task", then the task, for example "Car: book the service". It is saved as a task added on the site is: made by you and shared with you, with no date. "Car" becomes its category and the title is "book the service". Siri says "Added" and its title.

### Ticking a task by its name

As "Tick it", but with two form fields: `do` set to `done`, and `what` set to **Dictated Text** (add **Dictate Text** first). Only tasks due now or today count. If two tasks have the same name, or no task has it, Siri says so and nothing is ticked.

## A new address

If the address has got out, open your card, tap **Private address for Siri**, then tap **Make a new address** under it. The old address stops working at once and says "That is not your docket address." Paste the new one into your Family shortcut (and any of the optional ones you use).
