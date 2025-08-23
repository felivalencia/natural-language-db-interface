import 'dotenv/config';

const questions: string[] = [
  "Who has white eyes?",
  "Show me one droid", 
  "What is the name of the Jedi master Yoda?",
  "What planet is Luke from?",
  "Who is the first person from Tatooine?",
  "What is C-3PO?",
  "Who is from Sullust?", 
  "What is the smallest temperate planet?",
  "Who is Han Solo?",
  "What species is Nien Nunb?"
];

const answers: string[] = [
  'Sly Moore',
  'C-3PO',
  'Yoda', 
  'Tatooine',
  'Luke Skywalker',
  'Droid',
  'Nien Nunb',
  'Stewjon',
  'Han Solo',
  'Sullustan'
];

describe('Hunting the Hunter tests', () => {
  questions.forEach((question, index) => {
    it(`should return the correct answer for question ${index + 1}`, async () => {
      const response = await fetch('http://localhost:3000/api', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          naturalLanguageQuery: question,
        }),
      });
      
      expect(response.ok).toBe(true);
      expect(response.status).toBe(200);
      // parse the response body as JSON
      const data = await response.json();
      expect(data.databaseQueryResult).toEqual([{ name: answers[index] }]);
    });
  });
});
