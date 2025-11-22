import OpenAI from 'openai';
import { RequestHandler } from 'express';
import { ServerError } from '../types';
import { STARWARS_DB_SCHEMA } from '../starwars-schema.js';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});



function cleanSqlQuery(response: string): string {
  return response
  .replace(/```sql\n?/gi, '') // Remove ```sql
  .replace(/```\n?/g, '') // Remove closing ```
  .replace(/^\s*sql\s*/gi, '') // Remove leading 'sql' keyword
  .trim(); // Remove whitespace
}


const SQL_GENERATION_INSTRUCTIONS = `You are a SQL query generator for a Star Wars database. Convert natural language queries into valid PostgreSQL SQL queries.

CRITICAL RULES:
1. ALWAYS use table aliases and qualify column names (e.g., p.name, s.name)
2. Use "public." schema prefix for all table names
3. NEVER use ambiguous column references, both people and species have "name" columns!
4. Junction tables use person_id (NOT people_id)
5. Return ONLY the SQL query, no explanations, no markdown, no code blocks
6. Use proper JOIN syntax with correct foreign key relationships

CORRECT EXAMPLES:
- "Who has white eyes?" → SELECT p.name FROM public.people p WHERE p.eye_color = 'white';
- "What films did Luke Skywalker appear in?" → SELECT f.title FROM public.films f JOIN public.people_in_films pf ON f._id = pf.film_id JOIN public.people p ON pf.person_id = p._id WHERE p.name = 'Luke Skywalker';
- "Show me all droids" → SELECT p.name FROM public.people p JOIN public.species s ON p.species_id = s._id WHERE s.name = 'Droid';
- "What planet is Luke from?" → SELECT pl.name FROM public.planets pl JOIN public.people p ON pl._id = p.homeworld_id WHERE p.name = 'Luke Skywalker';`;

export const queryOpenAI: RequestHandler = async (_req, res, next) => {
  console.log('\n [OpenAI Controller] Generating SQL with AI');
  
  const { naturalLanguageQuery } = res.locals;
  
  if (!naturalLanguageQuery) {
    console.log('  ❌ [OpenAI Controller] No query received');
    const error: ServerError = {
      log: 'OpenAI query middleware did not receive a query',
      status: 500,
      message: { err: 'An error occurred before querying OpenAI' },
    };
    return next(error);
  }

  console.log('   [OpenAI Controller] Query:', naturalLanguageQuery);

  try {
    // Construct the system prompt by combining instructions + schema
    const systemPrompt = `${SQL_GENERATION_INSTRUCTIONS}

DATABASE SCHEMA:
${STARWARS_DB_SCHEMA}`;

    // Store prompt instructions for logging
    res.locals.promptInstructions = systemPrompt;

    console.log('  🚀 [OpenAI Controller] Calling OpenAI API...');
    const completion = await openai.chat.completions.create({
      messages: [
        {
          role: 'system',
          content: systemPrompt,
        },
        {
          role: 'user',
          content: naturalLanguageQuery,
        },
      ],
      model: 'gpt-4o',
      logprobs: true,
      top_logprobs: 2,
      temperature: 0,
      max_tokens: 300,
    });

    const rawResponse = completion.choices[0]?.message?.content?.trim();
    const logprobs = completion.choices[0]?.logprobs;

    // Log the top logprobs if available (without bytes)
    console.log('   [OpenAI Controller] Top LogProbs:', JSON.stringify(logprobs?.content?.slice(0, 3), (key, value) => key === 'bytes' ? undefined : value, 2));

    if (!rawResponse) {
      console.log('  ❌ [OpenAI Controller] Empty AI response');
      const error: ServerError = {
        log: 'OpenAI did not return a completion',
        status: 500,
        message: { err: 'An error occurred while querying OpenAI' },
      };
      return next(error);
    }

    // Clean the response to remove markdown formatting
    const cleanedSqlQuery = cleanSqlQuery(rawResponse);
    console.log('   [OpenAI Controller] Generated SQL:', cleanedSqlQuery);

    res.locals.databaseQuery = cleanedSqlQuery;
    return next();
  } catch (error) {
    console.log('  ❌ [OpenAI Controller] API call failed:', error);
    const serverError: ServerError = {
      log: `queryOpenAI: ${error}`,
      status: 500,
      message: { err: 'An error occurred while querying OpenAI' },
    };
    return next(serverError);
  }
};

export const explainSqlQuery: RequestHandler = async (req, res, next) => {
  console.log('\n💡 [OpenAI Controller] Explaining SQL Query');
  
  const { sqlQuery } = req.body;
  if (!sqlQuery) {
    const error: ServerError = {
      log: 'explainSqlQuery: No SQL query provided',
      status: 400,
      message: { err: 'SQL query is required for explanation' },
    };
    return next(error);
  }

  try {
    const systemPrompt = `You are a SQL expert. Explain SQL queries in a simple, concise way that's easy to understand. Briefly explain key SQL keywords (SELECT, JOIN, WHERE, etc.) and how the tables relate to each other in the context of the query.

DATABASE SCHEMA:
${STARWARS_DB_SCHEMA}`;

    console.log('  🚀 [OpenAI Controller] Calling OpenAI API for explanation...');
    const completion = await openai.chat.completions.create({
      messages: [
        {
          role: 'system',
          content: systemPrompt,
        },
        {
          role: 'user',
          content: `Explain this SQL query in 2-3 sentences. Include what the key SQL keywords do and how the tables are connected:\n\n${sqlQuery}`,
        },
      ],
      model: 'gpt-4o',
      temperature: 0.3,
      max_tokens: 200,
    });

    const explanation = completion.choices[0]?.message?.content?.trim();

    if (!explanation) {
      const error: ServerError = {
        log: 'OpenAI did not return an explanation',
        status: 500,
        message: { err: 'Failed to generate explanation' },
      };
      return next(error);
    }

    console.log('   [OpenAI Controller] Explanation generated successfully');
    res.status(200).json({ explanation });
  } catch (error) {
    console.log('  ❌ [OpenAI Controller] Explanation failed:', error);
    const serverError: ServerError = {
      log: `explainSqlQuery: ${error}`,
      status: 500,
      message: { err: 'An error occurred while generating explanation' },
    };
    return next(serverError);
  }
};

