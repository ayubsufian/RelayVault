export const openingPolicyDescription = (limit: number, recipientCount: number) => {
  if (recipientCount < 1) return 'Add recipient emails to set the opening limit.';
  if (limit >= recipientCount) return 'Each recipient link can reveal the instructions once.';
  if (limit === 1) {
    return 'Each link works once. The first link opened reveals the instructions; all remaining links then stop working.';
  }
  return `Each link works once. The first ${limit} links opened can reveal the instructions; all remaining links stop working when the limit is reached.`;
};
