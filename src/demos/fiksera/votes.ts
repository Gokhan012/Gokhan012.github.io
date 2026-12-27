export interface VoteItem {
  id: string;
  votes: number;
  voted: boolean;
}

export const VOTE_WEIGHT = 3;

/** Toggles a vote for the given idea and returns the items sorted by descending votes. */
export function toggleVote(items: readonly VoteItem[], id: string): VoteItem[] {
  const updated = items.map((item) => {
    if (item.id !== id) return item;
    const voted = !item.voted;
    return {
      ...item,
      voted,
      votes: item.votes + (voted ? VOTE_WEIGHT : -VOTE_WEIGHT),
    };
  });
  return updated.sort((a, b) => b.votes - a.votes);
}
