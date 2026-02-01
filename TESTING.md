# Testing Guide

## Quick Start

### Run All Tests
```bash
npm test
```

### Run Tests in Watch Mode
```bash
npm run test:watch
```

### Run Tests with Coverage
```bash
npm run test:coverage
```

## Test Structure

```
__tests__/
├── api/
│   └── chat.test.ts          # Chat API business logic tests
├── components/
│   ├── ChatInput.test.tsx    # ChatInput component tests
│   └── MessageList.test.tsx  # MessageList component tests
└── server/
    ├── openai.test.ts        # OpenAI integration tests
    └── rate-limit.test.ts    # Rate limiting tests
```

## Current Test Coverage

- ✅ **21 tests passing**
- ⚠️ **2 tests** require environment setup (OpenAI API key)
- **91% pass rate**

### Test Categories

1. **Component Tests** (17 tests)
   - ChatInput: User interactions, disabled states, keyboard shortcuts
   - MessageList: Rendering, streaming, markdown support

2. **Server Logic Tests** (4 tests)
   - Rate limiting: Free/paid users, limit enforcement
   - System prompt: Safety guidelines, user preferences
   - Content moderation: OpenAI integration

3. **API Tests** (2 tests)
   - Chat endpoint business logic
   - Request validation

## Setting Up Test Environment

For full integration testing, create `.env.test`:

```env
OPENAI_API_KEY=sk-test-your-test-key
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

## Running Specific Tests

```bash
# Run only component tests
npm test -- __tests__/components

# Run only server tests
npm test -- __tests__/server

# Run a specific test file
npm test -- ChatInput.test.tsx

# Run tests matching a pattern
npm test -- --testNamePattern="should disable"
```

## Debugging Tests

```bash
# Run with verbose output
npm test -- --verbose

# Run a single test file
npm test -- __tests__/components/ChatInput.test.tsx

# Update snapshots (if using snapshot testing)
npm test -- -u
```

## CI/CD Integration

Add to your CI pipeline:

```yaml
# Example GitHub Actions
- name: Run tests
  run: npm test -- --ci --coverage --maxWorkers=2
```

## Known Issues

1. **OpenAI Integration Tests**: Require valid API key in test environment
2. **Rate Limit Time-Based Tests**: Require time mocking for full coverage

These are non-blocking and don't affect production functionality.

## Adding New Tests

1. Create test file in appropriate `__tests__/` subdirectory
2. Follow naming convention: `*.test.ts` or `*.test.tsx`
3. Import testing utilities:
   ```typescript
   import { render, screen } from '@testing-library/react';
   import userEvent from '@testing-library/user-event';
   ```
4. Run tests to verify

## Best Practices

- ✅ Test user behavior, not implementation details
- ✅ Use `screen.getByRole` for accessibility
- ✅ Mock external dependencies (API calls, database)
- ✅ Keep tests focused and independent
- ✅ Use descriptive test names

## Resources

- [Jest Documentation](https://jestjs.io/)
- [React Testing Library](https://testing-library.com/react)
- [Next.js Testing](https://nextjs.org/docs/testing)
