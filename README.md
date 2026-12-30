# Automatio for mail (Thunderbird add-on)

Open a message and press the Automatio button to summarize it, list what it asks of you, draft a reply, or ask your own question. A draft opens in a compose window. Nothing is sent by the add-on.

[Automatio](https://automatio.ai) is one AI agent for automation, coding and research, in one chat.

## Set up

1. Make an API key at <https://automatio.ai/integrations?tab=api-keys>. Starting is free: 1,000 credits, no card. Paid plans start at $18 a month.
2. Paste it in the add-on's options.

## What leaves your computer

Only when you press a button: the sender, subject and text of the open message (and your question) go to automatio.ai. Attachments are not sent. The key is stored in your Thunderbird profile. See the [privacy policy](https://automatio.ai/privacy).

## Build and test

`./build.sh` makes `dist/automatio-mail.xpi`. `node --test test/*.test.mjs` runs the unit tests. CI also runs `e2e/run.sh`, which installs the add-on in a real Thunderbird.

Support: support@automatio.ai
