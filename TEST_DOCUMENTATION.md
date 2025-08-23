# 🧪 Test Suite Documentation

## Overview
This project contains three comprehensive test files that validate different layers of the Star Wars database query system. Each test file focuses on a specific controller or integration aspect.

---

## 📁 Test Files Structure

### 1. `naturalLanguageController.test.ts`
**🎯 Purpose:** Tests the natural language query parsing middleware

#### What it tests:
- ✅ Validates that `naturalLanguageQuery` is provided in request body
- ✅ Ensures the query is a string type
- ✅ Confirms proper middleware flow when valid input is received

#### Test Setup:
```typescript
beforeEach(() => {
  req = { body: {} };
  res = { locals: {} };
  next = jest.fn();
});
```

#### Test Cases:
1. **Error handling** when no query is provided
2. **Type validation** for non-string queries  
3. **Success flow** with valid string queries

---

### 2. `databaseController.test.ts`
**🎯 Purpose:** Tests the PostgreSQL database interaction middleware

#### What it tests:
- ✅ Database query validation (must be SELECT statements only)
- ✅ Successful query execution and result handling
- ✅ Error handling for database connection issues
- ✅ Security measures preventing non-SELECT operations

#### Test Setup:
```typescript
// Mocks the PostgreSQL pool
jest.mock('pg', () => {
  const mPool = { query: jest.fn() };
  return { Pool: jest.fn(() => mPool) };
});

beforeEach(() => {
  req = {};
  res = { locals: {} };
  next = jest.fn();
  mockPool = new pg.Pool();
  jest.clearAllMocks();
});
```

#### Test Cases:
1. **Missing query** error handling
2. **Non-SELECT statement** security validation
3. **Successful query** execution with mock data
4. **Database error** handling

---

### 3. `openaiController.test.ts`
**🎯 Purpose:** Tests the OpenAI integration middleware

#### What it tests:
- ✅ OpenAI API call validation
- ✅ SQL query extraction from AI responses
- ✅ Error handling for API failures
- ✅ Response parsing and validation

#### Test Setup:
```typescript
// Mocks the OpenAI SDK
jest.mock('openai', () => {
  const mOpenAI = {
    chat: { completions: { create: jest.fn() } }
  };
  return jest.fn(() => mOpenAI);
});

beforeEach(() => {
  req = {};
  res = { locals: {} };
  next = jest.fn();
  mockOpenAI = new OpenAI();
  jest.clearAllMocks();
});
```

#### Test Cases:
1. **Missing input** validation
2. **Empty AI response** handling
3. **Successful SQL extraction** from markdown-formatted responses
4. **API error** handling

---

### 4. `qc.test.ts` (Quality Control)
**🎯 Purpose:** End-to-end integration tests

#### What it tests:
- ✅ Complete API workflow from natural language to database results
- ✅ Real HTTP requests to the running server
- ✅ Predefined question-answer pairs for consistency validation

#### Test Setup:
```typescript
// No mocking - tests real API endpoints
const questions = ["Who has white eyes?", "Show me one droid", ...];
const answers = ['Sly Moore', 'C-3PO', ...];

// Tests each question-answer pair
questions.forEach((question, index) => {
  it(`should return correct answer for question ${index + 1}`, async () => {
    // Makes real HTTP POST request
    const response = await fetch('http://localhost:3000/api', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ naturalLanguageQuery: question })
    });
  });
});
```

---

## 🎭 Jest Mock Functions (`jest.fn()`)

### What is `jest.fn()`?
`jest.fn()` creates a **mock function** (also called a "spy") that:
- ✅ **Tracks calls:** Records how many times it was called and with what arguments
- ✅ **Replaces real functions:** Substitutes actual implementations during testing
- ✅ **Provides assertions:** Allows you to verify function behavior
- ✅ **Controls return values:** Can be programmed to return specific values

### How it's used in our tests:

#### 1. **Mocking Express `next()` function:**
```typescript
next = jest.fn();

// Later in tests, we can verify:
expect(next).toHaveBeenCalled();
expect(next).toHaveBeenCalledWith(errorObject);
```

#### 2. **Mocking database queries:**
```typescript
(mockPool.query as jest.Mock).mockResolvedValue(queryResult);

// Verifies the query was called with correct SQL:
expect(mockPool.query).toHaveBeenCalledWith(
  "SELECT name FROM public.people WHERE eye_color = 'white';"
);
```

#### 3. **Mocking OpenAI API calls:**
```typescript
(mockOpenAI.chat?.completions.create as jest.Mock).mockResolvedValue({
  choices: [{ message: { content: "```sql\nSELECT ...\n```" } }]
});
```

### Key Jest Mock Methods:
- **`.mockResolvedValue()`** - Makes async function return a resolved Promise
- **`.mockRejectedValue()`** - Makes async function return a rejected Promise  
- **`.toHaveBeenCalled()`** - Asserts the function was called
- **`.toHaveBeenCalledWith()`** - Asserts function was called with specific arguments
- **`.mockClear()`** - Resets call history (used in `jest.clearAllMocks()`)

### Why use `jest.fn()`?
1. **🔒 Isolation:** Prevents actual API calls or database connections during testing
2. **⚡ Speed:** Mock functions execute instantly vs. real network calls
3. **🎯 Control:** You decide exactly what the function returns
4. **📊 Verification:** Confirms your code calls functions correctly
5. **💰 Cost:** Avoids charges from external APIs during testing

---

## 🔄 Jest Lifecycle Hooks

### `beforeEach()`
- **Purpose:** Runs before each individual test case
- **Usage:** Sets up fresh mock objects, clears previous test state
- **Found in:** All test files for consistent test isolation

### `afterEach()` / `afterAll()` / `beforeAll()`
- **Status:** Not currently used in these test files
- **Potential uses:** Database cleanup, server startup/shutdown, global mock resets

---

## 🧩 Test Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    Test Flow Overview                        │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  naturalLanguageController.test.ts                         │
│  ├── Validates input parsing                               │
│  └── Sets res.locals.naturalLanguageQuery                  │
│                        ↓                                   │
│  openaiController.test.ts                                  │
│  ├── Processes natural language                            │
│  └── Sets res.locals.databaseQuery                         │
│                        ↓                                   │
│  databaseController.test.ts                                │
│  ├── Executes SQL query                                    │
│  └── Sets res.locals.databaseQueryResult                   │
│                        ↓                                   │
│  qc.test.ts                                                │
│  └── End-to-end validation                                 │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

---

## 🚀 Running Tests

```bash
# Run all tests
npm test

# Run specific test file
npm test naturalLanguageController.test.ts
npm test databaseController.test.ts  
npm test openaiController.test.ts
npm test qc.test.ts

# Run with coverage
npm test -- --coverage
```

---

## 🎯 Key Testing Patterns

- **🔄 Mocking:** External dependencies (OpenAI, PostgreSQL) are mocked for unit tests
- **🔍 Integration:** `qc.test.ts` tests the complete system without mocks
- **🛡️ Error Handling:** Each controller has comprehensive error case coverage
- **📊 State Management:** Tests verify proper `res.locals` data flow between middlewares
- **🔐 Security:** Database tests ensure only SELECT queries are allowed

This testing strategy ensures both individual component reliability and end-to-end system functionality! ✨
