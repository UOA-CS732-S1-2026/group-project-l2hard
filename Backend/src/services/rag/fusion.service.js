export const fuseRetrievalScores = (groups = {}) => {
  const fusedById = new Map();

  Object.entries(groups).forEach(([groupName, entries]) => {
    (entries || []).forEach((entry, index) => {
      const current = fusedById.get(entry.documentId) || {
        documentId: entry.documentId,
        document: entry.document,
        totalScore: 0,
        breakdown: {},
      };

      const weightedScore = entry.score + Math.max(0, 1 - index * 0.05);
      current.totalScore += weightedScore;
      current.breakdown[groupName] = Number(weightedScore.toFixed(4));
      fusedById.set(entry.documentId, current);
    });
  });

  return [...fusedById.values()].sort((left, right) => right.totalScore - left.totalScore);
};
