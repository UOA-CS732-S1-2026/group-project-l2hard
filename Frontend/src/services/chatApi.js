const defaultHeaders = {
  'Content-Type': 'application/json',
};

const buildAuthHeaders = () => {
  const token = localStorage.getItem('token');

  if (!token) return defaultHeaders;

  return {
    ...defaultHeaders,
    Authorization: `Bearer ${token}`,
  };
};

const parseJsonResponse = async (response) => {
  const text = await response.text();
  const data = text ? JSON.parse(text) : null;

  if (!response.ok) {
    throw new Error(data?.msg || data?.error || 'Request failed');
  }

  return data;
};

export const requestChatResponse = async (messages, { userLocation = null } = {}) => {
  const response = await fetch('/api/ai/chat', {
    method: 'POST',
    headers: buildAuthHeaders(),
    body: JSON.stringify({ messages, userLocation }),
  });

  return parseJsonResponse(response);
};

export const requestConversationTitle = async (messages) => {
  const response = await fetch('/api/ai/title', {
    method: 'POST',
    headers: buildAuthHeaders(),
    body: JSON.stringify({ messages }),
  });

  return parseJsonResponse(response);
};