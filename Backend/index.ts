import express from "express";
const { tavily } = require("@tavily/core");
import OpenAI from "openai";
import { PROMPT_TEMPLATE, SYSTEM_PROMPT } from "./prompt";
import { prisma } from "./db";

const app = express();
const client = tavily({ apiKey: process.env.TAVILY_API_KEY });

const openai = new OpenAI({
  apiKey: process.env.AI_GATEWAY_API_KEY,
  baseURL: "https://integrate.api.nvidia.com/v1",
});

app.use(express.json());

app.post("/singup" , async (req, res) => {
  
})

app.post("/singin" , async (req, res) => {
    
})

// past convo title for side bar
app.get("/conversations" , async (req, res) => {
    
})

// past convo 
app.get("/conversation/:conversationId" , async (req, res) => {
    
})

app.post("/deepquery_ask", async (req, res) => {
  // get the query from the user
  const query = req.body.query; // todo: give me the best rust resources => rust resources

  // make sure user has access/cradit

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

  for await (const chunk of completion) {
    res.write(chunk.choices[0]?.delta?.content || "");
  }

  res.write("\n<Sources>\n");

  // also stream back the sources and thge follow up questions (which we can get from another parallel LLM call)

  // webSearchResult.forEach((result: any) => res.write(JSON.stringify(result)));
  res.write(
    JSON.stringify(webSearchResult.map((result: any) => ({ url: result.url }))),
  );

  res.write("\n</source>\n");
  // closed the stream
  res.end();
});

app.post("/deepquery_ask/follow_up", async (req,res) => {
    // get the existing caht from the db
    // forword the full histry to the llm
    // do context engineering here
    // stream the response to the user

})

app.listen(3000);


// add auth 
// add a database layer using supabase
// add a credit system (user/credit/conversation table)
// add stripe payment
