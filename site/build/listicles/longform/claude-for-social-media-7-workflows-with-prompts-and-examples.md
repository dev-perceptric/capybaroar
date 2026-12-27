---
title: Claude for Social Media Marketing: 7 Workflows with Prompts
desc: Seven ways to use Claude for social media marketing, each with a prompt to copy and an example answer. Includes how to connect Claude to your calendar.
keyword: claude for social media marketing
tags: claude, ai, prompts, workflows
kind: guide
product: arrowsterr
cover: {"type": "template", "bg": "paper"}
publish: 2027-03-03T09:17:00Z
---
Claude is a patient helper for the parts of social media marketing that need reading and thinking, such as long documents, messy notes or a month of numbers. Here you'll find seven jobs to give it, each with a prompt you can copy and a short example of what comes back, so you know what a good answer looks like before you try.

The examples all come from one made-up business, a pottery studio that runs evening classes. Four of the workflows need nothing but the chat window. The other three use a connection to your calendar, and that part takes a few minutes to set up.

::answer
You can use Claude for social media to find topics in customer questions, interview you for post ideas, turn long documents into posts and review drafts. Connected to a scheduler through MCP, it can also save drafts to your calendar, read your results and help with comments.

- Claude has a free plan, and it includes connectors.
- Claude can't post to a network alone. It needs a connected tool for that.
::end

## How to Write Claude Prompts for Social Media

A good Claude prompt says what you want and why, and it keeps different kinds of material in labeled sections. Anthropic, the company behind Claude, suggests thinking of it as [a smart new employee who doesn't have your context](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices), so it helps to explain things you'd normally take for granted.

Those labels look like `<notes>` and `</notes>`. They may remind you of code, but they work like folders with names on the front, so Claude can tell your instructions apart from the text you pasted. You'll see them in most of the prompts below.

## Claude for Social Media Content Creation: Workflows 1 to 4

You can use Claude for content creation with nothing but the chat window. These four workflows help you find topics, draft posts and check your writing.

### 1. Find social media topics in customer questions

The questions customers send you are a good source of post topics. This prompt groups them by the worry behind them, which tends to give you better topics than grouping by product.

::prompt Claude prompt for post topics from customer questions
<questions>
[Paste emails, comments and things people asked in person. Remove names.]
</questions>

Group these questions by the worry behind them. For each group, give me:
1. The worry, in the words a customer would use
2. How many questions fit it
3. Two post ideas that would calm it, one line each

I'm doing this because our posts talk about our classes, and I'd like them to talk about what people feel before they book.
::end

::note What Claude might answer
**The worry:** "Will I be the only one who can't do it?" (9 questions)

**Post ideas:** A photo of everyone's first bowl from last week, wobbles included. Or a short note from the teacher about the pot that collapsed during her own first class.
::end

Notice the last lines of the prompt. Claude [can generalize from a reason](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices), so a sentence about why you're asking often does more than another rule.

### 2. Get post ideas by letting Claude interview you

If blank pages make you freeze, answering questions is a lot easier. You talk, and Claude turns it into a post afterwards.

::prompt Claude prompt for a post interview
You're a friendly reporter for a local paper, and I run [business].
Ask me about [something that happened this week], one question at a time. Ask 5 questions at most, and follow up when I say something surprising.
When we're done, write a post for [network] using mostly my own words. Leave out anything I said that was dull.
::end

::note Example of a Claude interview
**Claude:** What went wrong with the kiln on Tuesday?

**You:** It shut itself off at 2 AM and we lost 11 mugs.

**Claude:** What did you tell the people who made them?

That second question is where the post is. The studio's draft opened with "Eleven people made a mug last week, and I had to call every one of them."
::end

### 3. Turn a long document into a week of posts

Claude handles long text well, and the order of your prompt helps. Anthropic advises [putting the long document at the top and your request at the end](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices), so this prompt runs that way.

::prompt Claude prompt to turn a document into five posts
<document>
[Paste the guide, report, talk or article]
</document>

<readers>
[Who they are and what they already know]
</readers>

Find 5 ideas in the document that these readers could use this week. For each one:
- Quote the passage it comes from
- Write a post for [network] of 60 to 100 words
- Suggest a photo I could take with my phone

Leave out ideas that need the rest of the document to make sense.
::end

::note What Claude might answer
**From the document:** "Clay remembers how you handled it, so a bent handle can bend back in the kiln."

**The post:** Your mug's handle was straight when you left on Thursday. Then it went in the kiln and came out leaning. Clay remembers... (the draft goes on, and ends with how to dry a handle so it stays put)

**Photo:** Two handles side by side, one straight and one leaning.
::end

There's a longer version of this method in [turning one blog post into 20 social posts](/blog/how-to-use-ai-to-repurpose-one-blog-post-into-20-social-posts).

### 4. Review a social media post before you publish

When you know your business well, it's hard to spot what might confuse a newcomer. Claude can read your draft as people who don't know it yet.

::prompt Claude prompt to review a post as three readers
<draft>
[Paste your post]
</draft>

Read this as three different people: [a beginner who's nervous], [a regular who knows us well], and [someone scrolling who has never heard of us].
For each one, tell me the word or line where they'd stop reading, and what they'd still want to know.
Then suggest the smallest change that helps all three. Don't rewrite the whole post.
::end

::note What Claude might answer
**The nervous beginner** stops at "throwing", because it sounds like something you could get wrong. She'd want to know whether an apron is provided.

**Smallest change:** Replace "learn throwing" with "make your first bowl on the wheel", and add "aprons are here".
::end

## How to Connect Claude to Your Social Media Calendar

You connect Claude to a social media calendar by adding your scheduler as a connector in Claude's settings. After that, Claude can save drafts there for you, so you don't have to copy and paste them. The connection uses MCP (Model Context Protocol), [an open standard](https://modelcontextprotocol.io/docs/getting-started/intro) that lets AI apps work with other tools.

These are the steps for Capybaroar at the time of writing. Capybaroar is our own scheduler, and other tools with an MCP server connect in much the same way.

1. In Claude, open your settings and go to [**Connectors**](https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp).
2. Click **+ Add**, then **Add custom connector**.
3. Paste `https://app.capybaroar.com/api/mcp`, continue, and name it Capybaroar.
4. Sign in to Capybaroar when it asks, pick your workspace and click **Allow**.
5. Start a chat, click **+**, choose **Connectors** and switch Capybaroar on for that conversation.

Claude's free plan has room for one custom connector, so you can try this without paying for Claude. If you're on a Team or Enterprise plan, an owner adds the connector first.

::capy agent | Let Claude save drafts to your social media calendar | Once it's connected, Claude can see your channels, find open times and save drafts. Nothing goes out until you ask it to schedule. | /claude | See Claude and Capybaroar together

## Claude for Social Media Management: Workflows 5 to 7

With your calendar connected, Claude can plan a week of drafts, read your results and help you answer comments.

### 5. Plan a week of social media drafts

::prompt Claude prompt for a week of drafts
Use Capybaroar. Look at my channels and at what I've posted in the last 30 days.
Next week we have: [news, dates, anything people should know].
Plan one post a day from Monday to Friday. Don't repeat a topic from the last two weeks. Write each post to fit its channel and that channel's length limit.
Save them as drafts at my next queue times. Then list the day, the channel and the first line of each.
::end

::note What Claude might answer
Five drafts are on your calendar. **Mon, Instagram:** "Everyone's first bowl leans." **Tue, LinkedIn:** "We stopped teaching mugs in week one, and here's why." (three more follow)

I left Friday's price out because you didn't give me one.
::end

Photos are the one thing to add yourself. Claude [can't send files through a custom connector](https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp), so upload your pictures in Capybaroar and drop them into the drafts there.

### 6. Analyze last month's social media results

::prompt Claude prompt to analyze monthly results
Use Capybaroar to get my results for the last 30 days and the 30 days before that.
Tell me in plain words what changed and which posts had the most to do with it.
Separate what the numbers show from what you're guessing. If a channel has too few posts to judge, say so.
End with two things to try next month.
::end

::note What Claude might answer
**What the numbers show:** Your three highest posts all had a person's hands in the picture.

**What I'm guessing:** Hands may make the class feel easier to picture. Three posts is a small group, so I'd treat this as a hunch.

**To try:** Two more hands photos on weekday mornings, and one post with no people in it to compare.
::end

If results are what you came for, our guide to [Claude social media analytics](/blog/claude-social-media-analytics-with-mcp) goes further.

### 7. Answer social media comments

::prompt Claude prompt to sort and answer comments
Use Capybaroar to list the open comments in my Inbox.
Sort them into: needs an answer today, can wait, and just being nice.
For the first group, draft a reply to each one in our voice, under 40 words. Show me the drafts and wait. Send only the ones I approve.
If anyone sounds upset, don't draft anything. Put those at the top so I can answer them myself.
::end

::note What Claude might answer
**For you to answer:** One person says their finished vase was cracked at pickup.

**Draft, for a question about parking:** "There's free parking behind the bakery after 6. The studio door is the blue one on the left."

Shall I send it?
::end

This works for the networks [the Capybaroar Inbox](/social-media-inbox) covers, such as Instagram, Facebook, Threads and LinkedIn Pages. YouTube comments are in the Inbox too, but only people can read and answer them there. It handles comments and replies, so your Instagram messages stay in the Instagram app for now.

## What to Check When You Use Claude for Social Media

Claude writes with the same calm confidence when it's right and when it's wrong, so its drafts need a check from you before they go out. A few habits make that easier:

- Check names, prices and dates in every draft, because a wrong opening time can cost someone a trip.
- Ask it to separate facts from guesses, as in workflow 6. It'll usually be honest when you give it the room.
- Keep apologies, bad news and anything legal for yourself. People deserve to hear those from a person.
- Start with "save as drafts" and stay there for a few weeks. You can let it do more once you've seen how it does.

::product arrowsterr | Workflow 3 turns an article into posts, and it's even more useful when that article also brings people in from Google and AI answers.

## Conclusion

Claude is useful for social media marketing when you bring the facts and let it help with the sorting and drafting. For an easy start, take a question someone asked you this week and run it through workflow 1. If you like the topic it finds, let Claude interview you about it, and you'll have a post that nobody else could've written.

When you're ready for more to copy, we've put together [12 Claude prompts for social media](/blog/claude-prompts-for-social-media). Your first try may feel a bit clumsy, and that's fine. First bowls usually do.

## FAQ

### Do I need to pay for Claude to use it for social media?
No. The free plan includes web search, files and connectors, with limits on how much you can use every few hours and every week. If you hit those limits often, Pro is $17 a month billed yearly, or $20 month to month.

### Is Claude better than ChatGPT for social media?
Both write good posts when they get good material. The best way to choose is to give each one the same prompt with your own facts and see which draft you'd change less.

### Can Claude see my Instagram or LinkedIn account?
Only through a tool you connect, and only what that tool shows it. You can switch a connector off for a chat, or remove it in Claude's settings.

### Can Claude make pictures for my posts?
Through Capybaroar's MCP link it can make pictures and short videos with AI credits, which are pay as you go. If a picture looks like a real photo, check whether the network wants an AI label on it.
