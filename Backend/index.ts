import express from "express";
import { tavily } from "@tavily/core";
import OpenAI from "openai";
import { PROMPT_TEMPLATE, SYSTEM_PROMPT } from "./prompt.js";
import { prisma } from "./db.js";
import { middleware } from "./auth.js";
import { createSupabaseClient } from "./client.js";
import cors from "cors"

const app = express();
const client = tavily({ apiKey: process.env.TAVILY_API_KEY });

const openai = new OpenAI({
  apiKey: process.env.AI_GATEWAY_API_KEY,
  baseURL: "https://integrate.api.nvidia.com/v1",
});

app.use(express.json());
app.use(cors())

// temporary debug route — remove after auth issue is resolved
const debugSupabase = createSupabaseClient();
app.get("/_debug_auth", async (req, res) => {
  const token = req.headers.authorization;
  let result;
  try {
    const { data, error } = await debugSupabase.auth.getUser(token ?? undefined);
    result = { hasUser: !!data?.user, userId: data?.user?.id ?? null, error: error?.message ?? null };
  } catch (e: any) {
    result = { threw: String(e?.message ?? e) };
  }
  let dbResult;
  try {
    await prisma.$queryRaw`SELECT 1`;
    dbResult = "ok";
  } catch (e: any) {
    dbResult = String(e?.message ?? e).slice(0, 300);
  }
  res.json({
    receivedHeader: typeof token === "string" ? `${token.slice(0, 24)}...len=${token.length}` : token,
    supabaseUrlSet: !!process.env.BUN_PUBLIC_SUPABASE_URL,
    supabaseKeyLen: (process.env.BUN_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "").length,
    result,
    dbResult,
  });
});

app.post("/singup", middleware, async (req, res) => {
  // auth is handled by supabase oauth; the middleware validates the token
  // and syncs the user into our db. nothing extra to create here.
  res.json({ success: true, userId: req.userId });
})

app.post("/singin" ,middleware, async (req, res) => {
  res.json({ success: true, userId: req.userId });
})

// past convo title for side bar
app.get("/conversations" ,middleware,  async (req, res) => {
    const localUser = await prisma.user.findFirst({
        where: { supabaseId: req.userId },
    });

    if (!localUser) {
        res.json({ conversations: [] });
        return;
    }

    const conversations = await prisma.conversation.findMany({
        where: {
            userId: localUser.id,
        },
        select: {
            id: true,
            title: true,
            slug: true,
        },
    });

    res.json({ conversations });
})

// past convo 
app.get("/conversation/:conversationId" ,middleware, async (req, res) => {
    const conversationId = String(req.params.conversationId);

    const localUser = await prisma.user.findFirst({
        where: { supabaseId: req.userId },
    });

    if (!localUser) {
        res.status(403).json({ msg: "User not found" });
        return;
    }

    const conversation = await prisma.conversation.findFirst({
        where: {
            id: conversationId,
            userId: localUser.id,
        },
        include: {
            messages: {
                orderBy: {
                    createdAt: "asc",
                },
            },
        },
    });

    if (!conversation) {
        res.status(404).json({ msg: "Conversation not found" });
        return;
    }

    res.json(conversation);
})

app.post("/deepquery_ask",middleware,  async (req, res) => {
  // get the query from the user
  const query = req.body.query; // todo: give me the best rust resources => rust resources

  // make sure user has access/cradit

  //resolve the local user id (req.userId is the supabase auth id)
  const localUser = await prisma.user.findFirst({
    where: { supabaseId: req.userId },
  });

  if (!localUser) {
    res.status(403).json({ msg: "User not found" });
    return;
  }

  //create the conversation + store the user message
  const conversation = await prisma.conversation.create({
    data: {
      title: query.slice(0, 60) || "New chat",
      slug: crypto.randomUUID(),
      userId: localUser.id,
    },
  });

  await prisma.messages.create({
    data: {
      content: query,
      role: "User",
      conversationId: conversation.id,
    },
  });

  //check if we have web indexd for similar query

  // web search to geather sources ( via tavily )
  const webSearchResponse = await client.search(query, {
    searchDepth: "advanced",
  });

  const webSearchResult = webSearchResponse.results;

  // do some context engineerring on the prompt + web search resoponse (DONE)
  const prompt = PROMPT_TEMPLATE.replace(
    "{{WEB_SEARCH_RESULTS}}",
    JSON.stringify(webSearchResult),
  ).replace("{{USER_QUERY}}", query);

  // hit the LLM and stream back the response
  const completion = await openai.chat.completions.create({
    model: "openai/gpt-oss-20b",
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: prompt },
    ],
    temperature: 1,
    top_p: 1,
    max_tokens: 4096,
    stream: true,
  });

  let answer = "";
  for await (const chunk of completion) {
    const content = chunk.choices[0]?.delta?.content || "";
    answer += content;
    res.write(content);
  }

  //store the assistant reply
  await prisma.messages.create({
    data: {
      content: answer,
      role: "Assistent",
      conversationId: conversation.id,
    },
  });

  res.write("\n<Sources>\n");

  // also stream back the sources and thge follow up questions (which we can get from another parallel LLM call)

  // webSearchResult.forEach((result: any) => res.write(JSON.stringify(result)));
  res.write(
    JSON.stringify(webSearchResult.map((result: any) => ({ url: result.url }))),
  );

  res.write("\n</source>\n");

  //stream back the conversation id so the client can continue the chat
  res.write(`\n<conversationId>${conversation.id}</conversationId>\n`);
  // closed the stream
  res.end();
});

app.post("/deepquery_ask/follow_up",middleware, async (req,res) => {
    // get the existing chat from the db
    const { conversationId, query } = req.body;

    if (!conversationId || !query) {
        res.status(400).json({ msg: "conversationId and query are required" });
        return;
    }

    const localUser = await prisma.user.findFirst({
        where: { supabaseId: req.userId },
    });

    if (!localUser) {
        res.status(403).json({ msg: "User not found" });
        return;
    }

    const conversation = await prisma.conversation.findFirst({
        where: {
            id: conversationId,
            userId: localUser.id,
        },
        include: {
            messages: {
                orderBy: {
                    createdAt: "asc",
                },
            },
        },
    });

    if (!conversation) {
        res.status(404).json({ msg: "Conversation not found" });
        return;
    }

    // forward the full history to the llm
    const history = conversation.messages.map((msg) => ({
        role: msg.role === "User" ? ("user" as const) : ("assistant" as const),
        content: msg.content,
    }));

    // web search for fresh context
    const webSearchResponse = await client.search(query, {
        searchDepth: "advanced",
    });

    const webSearchResult = webSearchResponse.results;

    // do context engineering here
    const prompt = PROMPT_TEMPLATE.replace(
        "{{WEB_SEARCH_RESULTS}}",
        JSON.stringify(webSearchResult),
    ).replace("{{USER_QUERY}}", query);

    // save the user's follow up message
    await prisma.messages.create({
        data: {
            content: query,
            role: "User",
            conversationId: conversation.id,
        },
    });

    // stream the response to the user
    const completion = await openai.chat.completions.create({
        model: "openai/gpt-oss-20b",
        messages: [
            { role: "system", content: SYSTEM_PROMPT },
            ...history,
            { role: "user", content: prompt },
        ],
        temperature: 1,
        top_p: 1,
        max_tokens: 4096,
        stream: true,
    });

    let answer = "";
    for await (const chunk of completion) {
        const content = chunk.choices[0]?.delta?.content || "";
        answer += content;
        res.write(content);
    }

    // save the assistant reply
    await prisma.messages.create({
        data: {
            content: answer,
            role: "Assistent",
            conversationId: conversation.id,
        },
    });

    res.write("\n<Sources>\n");
    res.write(
        JSON.stringify(webSearchResult.map((result: any) => ({ url: result.url }))),
    );
    res.write("\n</source>\n");
    res.end();
})

if (!process.env.VERCEL) {
  app.listen(3001);
}

export default app;


// add auth 
// add a database layer using supabase
// add a credit system (user/credit/conversation table)
// add stripe payment
