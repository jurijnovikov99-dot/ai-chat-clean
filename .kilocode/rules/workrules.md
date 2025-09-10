# Work Rules for AI Chat Clean Project

## ABSOLUTE RULES
1. **NO PLACEHOLDERS** - No TODO, FIXME, XXX, "...", pass
2. **COMPLETE FEATURES** - Every feature must be fully working
3. **TYPE SAFETY** - TypeScript types for all data
4. **ERROR HANDLING** - Try/catch on all API calls
5. **RESPONSIVE** - Must work on mobile

## CODE STANDARDS

### React Components
- Functional components only
- Use custom hooks for logic
- Props must have TypeScript interfaces
- No inline styles - use Tailwind

### API Endpoints
- RESTful naming
- Proper status codes
- Request validation
- Error responses in consistent format

### Chat Specific
- Messages must be stored in session
- Support streaming responses
- Handle connection errors gracefully
- Show typing indicators

## FORBIDDEN
- Direct DOM manipulation
- Global variables
- Synchronous API calls
- Hardcoded API keys
- Console.log in production