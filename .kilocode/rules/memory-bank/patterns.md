# Patterns & Best Practices

## Message Handling
```typescript
interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: Date;
  model?: string;
}
```

## API Call Pattern
```typescript
try {
  setLoading(true);
  const response = await api.sendMessage(message);
  handleResponse(response);
} catch (error) {
  showError(error.message);
} finally {
  setLoading(false);
}
```

## Streaming Pattern
Use Server-Sent Events or WebSockets for streaming responses