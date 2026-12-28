# ChatGPT app

Capybaroar's MCP server works as a ChatGPT plugin: it signs in with OAuth (PKCE S256, dynamic client registration, discovery at `/.well-known/oauth-protected-resource` and `/.well-known/oauth-authorization-server`), every tool has `readOnlyHint`, `destructiveHint` and `openWorldHint`, and apps that sign in get `securitySchemes` on each tool.

What apps that sign in get differently from API keys:
- Making AI pictures, videos and audio is hidden (`DIRECTORY_HIDDEN` in `src/lib/oauth/rules.ts`).
- Errors about a plan's limit give the reason only, with no offer to upgrade or buy credits (`src/lib/api/planText.ts`, OpenAI's rule 5.1).

Tools that publish, send, overwrite or delete have `destructiveHint: true` for everyone (OpenAI's rule 6.3), so ChatGPT and Claude ask before running them.

## Steps

1. **Verify the business** (Perceptric) on platform.openai.com, in the organization settings.
2. **Put this version live first**, because OpenAI scans the live server's tools.
3. **Pack the plugin:** `npm run chatgpt-plugin` makes `capybaroar-chatgpt-plugin-<version>.zip` from `chatgpt-plugin/` and the skills in `claude-plugin/skills/`.
4. **Upload it** at https://platform.openai.com/plugins (Upload new or existing plugin). The MCP server has to be in the first ZIP, and it is.
5. **Domain check:** OpenAI gives a challenge token. Put it on the app server as `OPENAI_APPS_CHALLENGE=<token>` and redeploy; `https://app.capybaroar.com/.well-known/openai-apps-challenge` then answers with it.
6. **Connect the server** under MCPs, wait for the scan and fix what it finds.
7. **Review details:** add the demo video's link and the test account, then Submit for review. Once it's approved, press Publish.

The listing text, review test cases and release notes are in `chatgpt-plugin/plugin.json`. Change them there, raise `version` and upload a new ZIP. A listing can't mention prices, free trials or plans.

## Test account

A demo workspace with at least 2 connected channels (Bluesky and Mastodon work without app reviews), a few published posts with results, and one campaign. No two-step sign-in and no emailed codes. Enter the email and password in the review form, not in the package.

The review cases need a Bluesky channel, and no Facebook or YouTube channel.

## Running cost

$0 at Beta and Growth: the same MCP server and sign-in as Claude.
