const chunkText = (text = '', maxWords = 28) => {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  const chunks = [];

  for (let index = 0; index < words.length; index += maxWords) {
    chunks.push(words.slice(index, index + maxWords).join(' '));
  }

  return chunks.filter(Boolean);
};

export const buildDocumentChunks = (documents = [], maxWords = 28) =>
  documents.flatMap((document) =>
    chunkText(document.content, maxWords).map((content, index) => ({
      id: `${document.id}:chunk:${index}`,
      documentId: document.id,
      type: document.type,
      content,
      metadata: document.metadata,
      source: document.source,
    }))
  );
