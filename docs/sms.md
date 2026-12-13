# Texting (Twilio): reminders only, built but off

`backend/sms.gs` holds one sender, `smsSend_(to, body)`. It sends nothing until all of `TWILIO_SID`, `TWILIO_TOKEN` and `TWILIO_FROM` are set. No page, web request, trigger or nightly job calls it; the only way to send is `smsTest()`, run by hand in the Apps Script editor. Keys and numbers live only in Script Properties, never in this repository.

## Set the four properties
Apps Script editor → **Project Settings** (gear, left) → **Script Properties** → **Add script property**, once each:

| Property | Value |
| --- | --- |
| `TWILIO_SID` | the Account SID from the Twilio console (starts `AC`) |
| `TWILIO_TOKEN` | the Auth Token from the Twilio console |
| `TWILIO_FROM` | your Twilio number in E.164 (`+` and country code), or a sender name of 1–11 letters, digits or spaces with at least one letter |
| `TWILIO_TEST_TO` | the phone that should receive the test, in E.164 |

Then **Save script properties**. Remove any one of the first three to switch texting off again.

## Run the test
Apps Script editor → **Editor** (`< >`) → choose `smsTest` in the function menu at the top → **Run** (allow the permissions the first time) → **View → Logs** (or the Execution log below). The log shows only ok/status and the last two digits of the number, never the token.

## Trial account limits
- A trial sends only to numbers you have verified in the Twilio console (Phone Numbers → Verified Caller IDs).
- Every trial text starts with "Sent from your Twilio trial account".
- A sender name usually needs an upgraded (paid) account; on a trial use your Twilio number as `TWILIO_FROM`.

## Scope
`appsscript.json` already asks `script.external_request`, so no new permission. Texts are capped at 1,600 characters. `tools/checks/sms-off.js` keeps it off, unreachable from the web, and free of secrets.

## Reminders only; never to Young Giants

Texts are only booking/appointment reminders (`smsRemind_`), and `SMS_REMINDERS_ON_` is `false`: off for everyone. Even when switched on, anyone on a lesson whose subject is in `data/settings/settings.json` `smsNever` (Young Giants), or whose own subjects fact names it, is skipped.
