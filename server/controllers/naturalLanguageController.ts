import { Request, RequestHandler } from 'express';
import { ServerError } from '../types';

export const parseNaturalLanguageQuery: RequestHandler = async (
  req: Request<unknown, unknown, Record<string, unknown>>,
  res,
  next
) => {
  console.log('\n🎯 [NL Controller] Parsing natural language query');
  
  if (!req.body.naturalLanguageQuery) {
    console.log('  ❌ [NL Controller] No query provided');
    const error: ServerError = {
      log: 'Natural language query not provided',
      status: 400,
      message: { err: 'An error occurred while parsing the user query' },
    };
    return next(error);
  }

  const { naturalLanguageQuery } = req.body;

  if (typeof naturalLanguageQuery !== 'string') {
    console.log('  ❌ [NL Controller] Invalid query type');
    const error: ServerError = {
      log: 'Natural language query is not a string',
      status: 400,
      message: { err: 'An error occurred while parsing the user query' },
    };
    return next(error);
  }

  console.log('  ✅ [NL Controller] Query parsed:', naturalLanguageQuery);
  res.locals.naturalLanguageQuery = naturalLanguageQuery;
  return next();
};
