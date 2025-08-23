import { RequestHandler } from 'express';
import OpenAI from 'openai';
import { ServerError } from '../types';
import { STARWARS_DB_SCHEMA } from '../starwars-schema.js';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

/**
 * Cleans OpenAI response to extract pure SQL query
 * Removes markdown code blocks and extra formatting
 */
function cleanSqlQuery(response: string): string {
  return response
    .replace(/```sql\n?/gi, '') // Remove ```sql
    .replace(/```\n?/g, '') // Remove closing ```
    .replace(/^\s*sql\s*/gi, '') // Remove leading 'sql' keyword
    .trim(); // Remove whitespace
}

export const queryOpenAI: RequestHandler = async (_req, res, next) => {
  const { naturalLanguageQuery } = res.locals;
  if (!naturalLanguageQuery) {
    const error: ServerError = {
      log: 'OpenAI query middleware did not receive a query',
      status: 500,
      message: { err: 'An error occurred before querying OpenAI' },
    };
    return next(error);
  }

  try {
    const completion = await openai.chat.completions.create({
      model: 'gpt-4o',
      messages: [
        {
          role: 'system',
          content: STARWARS_DB_SCHEMA,
        },
        {
          role: 'user',
          content: naturalLanguageQuery,
        },
      ],
      temperature: 0,
      max_tokens: 300,
    });

    const rawResponse = completion.choices[0]?.message?.content?.trim();

    if (!rawResponse) {
      const error: ServerError = {
        log: 'OpenAI returned empty response',
        status: 500,
        message: { err: 'Failed to generate SQL query' },
      };
      return next(error);
    }

    // Clean the response to remove markdown formatting
    const cleanedSqlQuery = cleanSqlQuery(rawResponse);

    if (!cleanedSqlQuery) {
      const error: ServerError = {
        log: 'Failed to extract valid SQL from OpenAI response',
        status: 500,
        message: { err: 'Failed to generate valid SQL query' },
      };
      return next(error);
    }

    res.locals.databaseQuery = cleanedSqlQuery;
    return next();
  } catch (error) {
    console.error('OpenAI API error:', error);
    const serverError: ServerError = {
      log: `OpenAI API error: ${error}`,
      status: 500,
      message: { err: 'Failed to process query with AI' },
    };
    return next(serverError);
  }
};
